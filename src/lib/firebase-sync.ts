import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  verifyPasswordResetCode,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase";
import { isEmailIdentifier, isPhoneIdentifier, normalizePhone } from "./auth-store";
import { computeInitials } from "@/data/accounts";
import type {
  ChatMessage,
  ConstructionCompany,
  ConstructionProduct,
  ContentReport,
  Conversation,
  LeadStage,
  MaintenanceReminder,
  ProjectQuote,
  SocialComment,
  SocialPost,
  UserAccount,
  VerifiedReview,
} from "@/types/buildlink";

/**
 * Converts either an email address or a Sri Lanka phone number into a valid
 * Firebase Auth email identifier (keeps phone sign-in 100% free without SMS costs).
 */
export function toFirebaseAuthEmail(emailOrPhone: string): string {
  const trimmed = emailOrPhone.trim();
  if (isEmailIdentifier(trimmed)) {
    return trimmed.toLowerCase();
  }
  const digits = normalizePhone(trimmed);
  return `${digits || "user"}@phone.sealmate.lk`;
}

export interface FirebaseRegisterResult {
  user: FirebaseUser | null;
  error?: string;
}

/**
 * Explicitly registers a brand-new user in Firebase Auth and creates their
 * `users/{uid}` Firestore profile. Returns a user-friendly error if the email
 * or phone number is already registered in the cloud database.
 */
export async function registerFirebaseAccount(
  account: UserAccount
): Promise<FirebaseRegisterResult> {
  if (!isFirebaseConfigured()) return { user: null };
  const auth = getFirebaseAuth();
  if (!auth) return { user: null };

  const authEmail = toFirebaseAuthEmail(account.email || account.phone);
  const authPassword =
    account.password.length >= 6 ? account.password : "password123";

  try {
    const cred = await createUserWithEmailAndPassword(
      auth,
      authEmail,
      authPassword
    );
    await upsertUserProfileDoc(cred.user.uid, account);
    return { user: cred.user };
  } catch (err: unknown) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/email-already-in-use") {
      return {
        user: null,
        error:
          "This email or phone number is already registered on SealMate. Please sign in instead.",
      };
    }
    if (code === "auth/weak-password") {
      return {
        user: null,
        error: "Password must be at least 6 characters long.",
      };
    }
    return { user: null };
  }
}

/**
 * Signs into Firebase Auth for the given SealMate account.
 * If the account doesn't exist in Firebase Auth yet, automatically creates it
 * and stores a safe profile document in `users/{uid}` (without password).
 */
export async function syncFirebaseSignIn(
  account: UserAccount
): Promise<FirebaseUser | null> {
  if (!isFirebaseConfigured()) return null;
  const auth = getFirebaseAuth();
  if (!auth) return null;

  // Wait for Firebase Auth to restore any persisted IndexedDB session first
  if (typeof auth.authStateReady === "function") {
    try {
      await auth.authStateReady();
    } catch {
      // Ignore authStateReady errors
    }
  }

  const authEmail = toFirebaseAuthEmail(account.email || account.phone);
  const authPassword =
    account.password.length >= 6 ? account.password : "password123";

  let fbUser: FirebaseUser | null = null;
  if (
    auth.currentUser &&
    (auth.currentUser.email?.toLowerCase() === authEmail.toLowerCase() ||
      auth.currentUser.uid === account.id)
  ) {
    fbUser = auth.currentUser;
  } else {
    try {
      const cred = await signInWithEmailAndPassword(auth, authEmail, authPassword);
      fbUser = cred.user;
    } catch {
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          authEmail,
          authPassword
        );
        fbUser = cred.user;
      } catch (err) {
        if (
          auth.currentUser &&
          (auth.currentUser.email?.toLowerCase() === authEmail.toLowerCase() ||
            auth.currentUser.uid === account.id)
        ) {
          fbUser = auth.currentUser;
        } else {
          console.warn("[SealMate] syncFirebaseSignIn warning:", err);
          return null;
        }
      }
    }
  }

  if (fbUser) {
    await upsertUserProfileDoc(fbUser.uid, account);
  }
  return fbUser;
}

/**
 * Sends a real Firebase password-reset email to the given email address.
 */
export async function sendFirebasePasswordReset(
  emailOrPhone: string
): Promise<{ ok: boolean; message: string }> {
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      message: "Cloud password reset is currently offline.",
    };
  }
  const auth = getFirebaseAuth();
  if (!auth) {
    return { ok: false, message: "Authentication service unavailable." };
  }
  const trimmed = emailOrPhone.trim();
  if (!isEmailIdentifier(trimmed)) {
    return {
      ok: false,
      message:
        "Password reset emails work for email-registered accounts. For phone-only accounts, please contact SealMate support.",
    };
  }
  try {
    // 1. Prefer branded SealMate HTML email API route (links straight to /reset-password)
    if (typeof window !== "undefined") {
      try {
        const apiRes = await fetch("/api/auth/send-reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmed.toLowerCase() }),
        });
        const data = (await apiRes.json()) as {
          ok?: boolean;
          fallback?: boolean;
          message?: string;
        };
        if (data.ok) {
          return {
            ok: true,
            message:
              data.message ??
              `Password reset link sent to ${trimmed.toLowerCase()}. Please check your inbox and spam folder.`,
          };
        }
        if (!data.fallback && data.message) {
          return { ok: false, message: data.message };
        }
      } catch {
        // Fall through to standard reset email
      }
    }

    // 2. Fallback to standard reset email
    const continueUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/login`
        : "https://sealmate.vercel.app/login";
    try {
      await sendPasswordResetEmail(auth, trimmed.toLowerCase(), {
        url: continueUrl,
      });
    } catch (innerErr: unknown) {
      const innerCode =
        innerErr && typeof innerErr === "object" && "code" in innerErr
          ? String((innerErr as { code?: unknown }).code)
          : "";
      if (
        innerCode === "auth/unauthorized-continue-uri" ||
        innerCode === "auth/invalid-continue-uri"
      ) {
        await sendPasswordResetEmail(auth, trimmed.toLowerCase());
      } else {
        throw innerErr;
      }
    }
    return {
      ok: true,
      message: `Password reset link sent to ${trimmed.toLowerCase()}. Please check your inbox and spam folder.`,
    };
  } catch (err: unknown) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/user-not-found") {
      return {
        ok: false,
        message: "No account found with that email address.",
      };
    }
    if (code === "auth/too-many-requests") {
      return {
        ok: false,
        message:
          "Too many reset requests. Please wait a minute before trying again.",
      };
    }
    return {
      ok: false,
      message: "Could not send password reset email right now. Please try again.",
    };
  }
}

/**
 * Verifies a Firebase password reset `oobCode` from a reset link and returns the email.
 */
export async function verifyFirebasePasswordResetCode(
  oobCode: string
): Promise<{ ok: boolean; email?: string; message?: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, message: "Authentication service unavailable." };
  try {
    const email = await verifyPasswordResetCode(auth, oobCode);
    return { ok: true, email };
  } catch {
    return {
      ok: false,
      message:
        "This password reset link is invalid or has expired. Please request a fresh link.",
    };
  }
}

/**
 * Completes a Firebase password reset using an `oobCode` and sets the new password.
 */
export async function confirmFirebasePasswordReset(
  oobCode: string,
  newPassword: string
): Promise<{ ok: boolean; message: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, message: "Authentication service unavailable." };
  try {
    await confirmPasswordReset(auth, oobCode, newPassword);
    return {
      ok: true,
      message: "Your password has been updated! You can now sign in with your new password.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Could not complete password reset. The link may have expired — please request a new one.",
    };
  }
}

/**
 * Updates the currently signed-in user's real Firebase Auth password.
 */
export async function updateFirebaseUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; message?: string }> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!user || !user.email) {
    return { ok: true }; // Offline/local-only session
  }
  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    return { ok: true };
  } catch (err: unknown) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
      return {
        ok: false,
        message: "Current password does not match your cloud account password.",
      };
    }
    return { ok: true }; // Non-blocking fallback if user hasn't synced yet
  }
}

/**
 * Sends a Firebase email verification link to the currently signed-in email user.
 */
export async function sendFirebaseEmailVerification(): Promise<{
  ok: boolean;
  message: string;
}> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!user) {
    return { ok: false, message: "Please sign in first to verify your email." };
  }
  if (!user.email || user.email.endsWith("@phone.sealmate.lk")) {
    return {
      ok: false,
      message: "Email verification applies to email-registered accounts.",
    };
  }
  if (user.emailVerified) {
    return { ok: true, message: "Your email address is already verified." };
  }
  try {
    await sendEmailVerification(user);
    return {
      ok: true,
      message: `Verification link sent to ${user.email}. Check your inbox!`,
    };
  } catch {
    return {
      ok: false,
      message: "Please wait a moment before requesting another verification email.",
    };
  }
}

export function isCurrentFirebaseEmailVerified(): boolean {
  const auth = getFirebaseAuth();
  return Boolean(auth?.currentUser?.emailVerified);
}

/**
 * Authenticates directly against Firebase Auth using either an email address
 * or a phone number (mapped to `<phone>@phone.sealmate.lk`) and loads the
 * user's profile from Firestore `users/{uid}` — enabling cross-device login
 * on the 100% free Spark plan without SMS fees.
 */
export async function loginWithFirebaseIdentifier(
  identifier: string,
  password: string
): Promise<UserAccount | null> {
  if (!isFirebaseConfigured()) return null;
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  if (!auth || !db) return null;

  const authEmail = toFirebaseAuthEmail(identifier);
  try {
    const cred = await signInWithEmailAndPassword(auth, authEmail, password);
    const uid = cred.user.uid;
    const snap = await getDoc(doc(db, "users", uid));
    const data = snap.exists() ? snap.data() : null;
    const displayName = String(
      data?.name || cred.user.displayName || identifier.trim()
    );
    const isPhone = isPhoneIdentifier(identifier) && !isEmailIdentifier(identifier);

    return {
      id: uid,
      role:
        data?.role === "admin" || data?.role === "company"
          ? data.role
          : "homeowner",
      status:
        data?.status === "suspended" ||
        data?.status === "pending" ||
        data?.status === "deactivated"
          ? data.status
          : "active",
      name: displayName,
      email: isPhone ? identifier.trim() : String(data?.email || authEmail),
      password,
      phone: String(data?.phone || (isPhone ? identifier.trim() : "")),
      city: String(data?.city || "Colombo"),
      bio: String(data?.bio || ""),
      initials: String(data?.initials || computeInitials(displayName)),
      avatarGradient: String(
        data?.avatarGradient || "from-teal-600 to-emerald-600"
      ),
      avatarUrl: data?.avatarUrl ? String(data.avatarUrl) : undefined,
      coverImageUrl: data?.coverUrl ? String(data.coverUrl) : undefined,
      followedCompanyIds: Array.isArray(data?.followedCompanyIds)
        ? data.followedCompanyIds.map(String)
        : [],
      verified: Boolean(data?.verified),
      twoFactorEnabled: false,
      defaultMaterialTier: "standard",
      companyId: data?.companyId ? String(data.companyId) : undefined,
      licenseNumber: data?.licenseNumber ? String(data.licenseNumber) : undefined,
      cidaDocUrl: data?.cidaDocUrl ? String(data.cidaDocUrl) : undefined,
      cidaDocName: data?.cidaDocName ? String(data.cidaDocName) : undefined,
      createdAt: String(
        data?.createdAt || new Date().toISOString().slice(0, 10)
      ),
      notifications: {
        quoteAlerts: true,
        directMessages: true,
        siteVisitReminders: true,
        whatsappHandoff: true,
        materialPriceDrops: true,
      },
      sessions: [
        {
          id: `sess-${Date.now()}`,
          device: "Current Browser Session",
          location: `${String(data?.city || "Colombo")}, Sri Lanka`,
          lastActive: "Active now",
          current: true,
        },
      ],
    };
  } catch {
    return null;
  }
}

export async function syncFirebaseSignOut(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await firebaseSignOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}

function safeMediaField(val?: string): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 195000) return undefined;
  // Match Firestore isValidMediaUrl rule: only http(s) or data:image / data:audio / data:application/pdf URLs
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("data:audio/") ||
    trimmed.startsWith("data:application/pdf;")
  ) {
    return trimmed;
  }
  return undefined;
}

export async function upsertUserProfileDoc(
  uid: string,
  account: UserAccount
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const safeRole = account.role === "company" ? "company" : "homeowner";
  const safeStatus =
    account.status === "pending" || account.status === "deactivated"
      ? account.status
      : "active";

  const userRef = doc(db, "users", uid);

  try {
    const existing = await getDoc(userRef);
    const nowIso = new Date().toISOString();

    const avatarUrl = safeMediaField(account.avatarUrl);
    const coverUrl = safeMediaField(account.coverImageUrl);
    const cidaDocUrl = safeMediaField(account.cidaDocUrl);

    if (!existing.exists()) {
      const payload: Record<string, unknown> = {
        role: safeRole,
        status: safeStatus,
        name: account.name.slice(0, 100),
        email: toFirebaseAuthEmail(account.email || account.phone),
        phone: (account.phone ?? "").slice(0, 30),
        city: (account.city ?? "").slice(0, 100),
        bio: (account.bio ?? "").slice(0, 500),
        initials: (account.initials ?? "SM").slice(0, 4),
        avatarGradient: (
          account.avatarGradient ?? "from-teal-600 to-emerald-600"
        ).slice(0, 100),
        verified: false,
        createdAt: account.createdAt || nowIso.slice(0, 10),
        updatedAt: nowIso,
      };
      if (account.companyId) payload.companyId = account.companyId.slice(0, 128);
      if (account.offeringType) payload.offeringType = account.offeringType;
      if (account.licenseNumber) payload.licenseNumber = account.licenseNumber.slice(0, 80);
      if (avatarUrl) payload.avatarUrl = avatarUrl;
      if (coverUrl) payload.coverUrl = coverUrl;
      if (cidaDocUrl) payload.cidaDocUrl = cidaDocUrl;
      if (account.cidaDocName) payload.cidaDocName = account.cidaDocName.slice(0, 150);
      if (account.followedCompanyIds) {
        payload.followedCompanyIds = account.followedCompanyIds.slice(0, 200);
      }
      await setDoc(userRef, payload);
    } else {
      const updates: Record<string, unknown> = {
        name: account.name.slice(0, 100),
        email: toFirebaseAuthEmail(account.email || account.phone),
        phone: (account.phone ?? "").slice(0, 30),
        city: (account.city ?? "").slice(0, 100),
        bio: (account.bio ?? "").slice(0, 500),
        initials: (account.initials ?? "SM").slice(0, 4),
        avatarGradient: (
          account.avatarGradient ?? "from-teal-600 to-emerald-600"
        ).slice(0, 100),
        updatedAt: nowIso,
      };
      if (account.licenseNumber !== undefined) {
        updates.licenseNumber = account.licenseNumber.slice(0, 80);
      }
      if (account.offeringType) {
        updates.offeringType = account.offeringType;
      }
      if (avatarUrl) updates.avatarUrl = avatarUrl;
      if (coverUrl) updates.coverUrl = coverUrl;
      if (cidaDocUrl) updates.cidaDocUrl = cidaDocUrl;
      if (account.cidaDocName) updates.cidaDocName = account.cidaDocName.slice(0, 150);
      if (account.followedCompanyIds) {
        updates.followedCompanyIds = account.followedCompanyIds.slice(0, 200);
      }
      await updateDoc(userRef, updates);
    }
  } catch (err) {
    console.warn("[SealMate] Firestore user profile sync warning:", err);
  }
}

export async function savePostToFirestore(post: SocialPost): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    const safeImages = (post.imageUrls ?? (post.imageUrl ? [post.imageUrl] : []))
      .map((u) => safeMediaField(u))
      .filter((u): u is string => Boolean(u))
      .slice(0, 6);

    const payload: Record<string, unknown> = {
      authorId: auth.currentUser.uid,
      kind: post.kind,
      authorName: post.authorName.slice(0, 100),
      authorSubtitle: (post.authorSubtitle ?? "").slice(0, 150),
      authorAvatarInitials: (post.authorAvatarInitials ?? "SM").slice(0, 4),
      authorGradient: (post.authorGradient ?? "from-teal-600 to-emerald-600").slice(0, 100),
      verified: false,
      serviceId: post.serviceId,
      location: post.location.slice(0, 120),
      headline: (post.headline || post.caption.slice(0, 80)).slice(0, 200),
      caption: post.caption.slice(0, 3000),
      visualGradient: (post.visualGradient ?? "from-teal-700 to-slate-800").slice(0, 100),
      likes: 0,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    if (post.companyId) payload.companyId = post.companyId.slice(0, 128);
    if (safeImages.length > 0) payload.imageUrls = safeImages;
    const avatarUrl = safeMediaField(post.authorLogoUrl);
    if (avatarUrl) payload.authorAvatarUrl = avatarUrl;

    await setDoc(doc(db, "posts", post.id), payload);
  } catch (err) {
    console.warn("[SealMate] savePostToFirestore warning:", err);
  }
}

export async function updatePostInFirestore(
  postId: string,
  updates: { caption?: string; location?: string; headline?: string }
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (updates.caption !== undefined) patch.caption = updates.caption.slice(0, 3000);
    if (updates.location !== undefined) patch.location = updates.location.slice(0, 120);
    if (updates.headline !== undefined) patch.headline = updates.headline.slice(0, 200);
    await updateDoc(doc(db, "posts", postId), patch);
  } catch {
    // Non-blocking
  }
}

export async function togglePostLikeInFirestore(
  postId: string,
  delta: 1 | -1
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await updateDoc(doc(db, "posts", postId), {
      likes: increment(delta),
    });
  } catch {
    // Non-blocking
  }
}

export async function addCommentToPostInFirestore(
  postId: string,
  comment: SocialComment
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await setDoc(doc(db, "posts", postId, "comments", comment.id), {
      authorId: auth.currentUser.uid,
      authorName: comment.authorName.slice(0, 100),
      authorRole: comment.authorRole,
      text: comment.text.slice(0, 1000),
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking
  }
}

export async function deleteCommentFromPostInFirestore(
  postId: string,
  commentId: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await deleteDoc(doc(db, "posts", postId, "comments", commentId));
  } catch {
    // Non-blocking
  }
}

export async function deletePostFromFirestore(postId: string): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await deleteDoc(doc(db, "posts", postId));
  } catch {
    // Non-blocking
  }
}

export async function saveCompanyToFirestore(
  company: ConstructionCompany
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await setDoc(
      doc(db, "companies", company.id),
      {
        ownerId: auth.currentUser.uid,
        name: company.name.slice(0, 120),
        tagline: company.tagline.slice(0, 200),
        description: company.description.slice(0, 2000),
        city: company.city.slice(0, 100),
        district: (company.district ?? "colombo").slice(0, 60),
        serviceDistricts: (company.serviceDistricts ?? ["colombo"]).slice(0, 25),
        serviceCities: (company.serviceCities ?? [company.city]).slice(0, 30),
        serviceIds: company.serviceIds.slice(0, 20),
        verified: false,
        featured: false,
        licenseNumber: company.licenseNumber.slice(0, 80),
        insured: Boolean(company.insured),
        yearsExperience: Math.max(0, Math.min(100, company.yearsExperience)),
        responseTimeMins: Math.max(1, Math.min(1440, company.responseTimeMins)),
        rating: company.rating,
        reviewCount: company.reviewCount,
        completedProjects: company.completedProjects,
        whatsappPhone: company.whatsappPhone.slice(0, 30),
        coverColor: company.coverColor.slice(0, 100),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn("[SealMate] saveCompanyToFirestore warning:", err);
  }
}

/**
 * Ensures a seeded/built-in company's Firestore document exists and is owned
 * by the currently authenticated company user so homeowners can resolve its
 * `ownerId` and Firestore security rules can verify company ownership.
 */
export async function ensureCompanyDocInFirestore(
  company: ConstructionCompany
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !company.id) return;
  try {
    const companyRef = doc(db, "companies", company.id);
    const snap = await getDoc(companyRef);
    if (snap.exists()) return;
    await setDoc(companyRef, {
      ownerId: auth.currentUser.uid,
      name: (company.name || "SealMate Pro").slice(0, 120),
      tagline: (company.tagline || "").slice(0, 200),
      description: (company.description || "").slice(0, 2000),
      city: (company.city || "Colombo").slice(0, 100),
      district: (company.district ?? "colombo").slice(0, 60),
      serviceDistricts: (company.serviceDistricts ?? ["colombo"]).slice(0, 25),
      serviceCities: (company.serviceCities ?? [company.city || "Colombo"]).slice(0, 30),
      serviceIds: (company.serviceIds.length > 0 ? company.serviceIds : ["srv-waterproofing"]).slice(0, 20),
      offeringType: company.offeringType ?? "both",
      verified: false,
      featured: false,
      licenseNumber: (company.licenseNumber || "").slice(0, 80),
      insured: Boolean(company.insured),
      yearsExperience: Math.max(0, Math.min(100, company.yearsExperience || 0)),
      responseTimeMins: Math.max(1, Math.min(1440, company.responseTimeMins || 30)),
      rating: Math.max(0, Math.min(5, company.rating || 5)),
      reviewCount: Math.max(0, company.reviewCount || 0),
      completedProjects: Math.max(0, company.completedProjects || 0),
      whatsappPhone: (company.whatsappPhone || "").slice(0, 30),
      coverColor: (company.coverColor || "from-teal-700 to-slate-800").slice(0, 100),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("[SealMate] ensureCompanyDocInFirestore warning:", err);
  }
}

export async function updateCompanyProfileInFirestore(
  companyId: string,
  patch: Partial<ConstructionCompany>
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !companyId) return;
  try {
    const updates: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (patch.name) updates.name = patch.name.slice(0, 120);
    if (patch.tagline !== undefined) updates.tagline = patch.tagline.slice(0, 200);
    if (patch.description !== undefined) updates.description = patch.description.slice(0, 2000);
    if (patch.city) updates.city = patch.city.slice(0, 100);
    if (patch.whatsappPhone !== undefined) updates.whatsappPhone = patch.whatsappPhone.slice(0, 30);
    if (patch.licenseNumber !== undefined) updates.licenseNumber = patch.licenseNumber.slice(0, 80);
    if (patch.offeringType) updates.offeringType = patch.offeringType;
    if (typeof patch.insured === "boolean") updates.insured = patch.insured;
    if (typeof patch.yearsExperience === "number") {
      updates.yearsExperience = Math.max(0, Math.min(100, patch.yearsExperience));
    }
    if (typeof patch.responseTimeMins === "number") {
      updates.responseTimeMins = Math.max(1, Math.min(1440, patch.responseTimeMins));
    }
    if (Array.isArray(patch.serviceIds) && patch.serviceIds.length > 0) {
      updates.serviceIds = patch.serviceIds.slice(0, 20);
    }
    const safeCover = safeMediaField(patch.coverImageUrl);
    if (safeCover) updates.coverImageUrl = safeCover;

    await updateDoc(doc(db, "companies", companyId), updates);
  } catch (err) {
    console.warn("[SealMate] updateCompanyProfileInFirestore warning:", err);
  }
}

export async function saveProductToFirestore(
  product: ConstructionProduct,
  companyId?: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    const payload: Record<string, unknown> = {
      createdBy: auth.currentUser.uid,
      serviceId: product.serviceId,
      name: product.name.slice(0, 140),
      brand: product.brand.slice(0, 80),
      tier: product.tier,
      unit: product.unit.slice(0, 40),
      unitPrice: product.unitPrice,
      coveragePerUnit: product.coveragePerUnit,
      coverageUnit: product.coverageUnit.slice(0, 40),
      warrantyYears: product.warrantyYears,
      supplierName: product.supplierName.slice(0, 120),
      inStock: Boolean(product.inStock),
      sponsored: false,
      specs: product.specs.slice(0, 15),
      recommendedFor: product.recommendedFor.slice(0, 300),
      createdAt: new Date().toISOString(),
    };
    if (companyId) payload.companyId = companyId;
    await setDoc(doc(db, "products", product.id), payload);
  } catch {
    // Non-blocking
  }
}

export async function saveReviewToFirestore(
  review: VerifiedReview
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await setDoc(doc(db, "reviews", review.id), {
      authorId: auth.currentUser.uid,
      companyId: review.companyId,
      authorName: review.authorName.slice(0, 100),
      serviceName: review.serviceName.slice(0, 120),
      quality: review.quality,
      timeliness: review.timeliness,
      communication: review.communication,
      pricing: review.pricing,
      comment: review.comment.slice(0, 1500),
      date: review.date,
      verifiedProject: false,
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking
  }
}

export async function submitReportToFirestore(
  report: ContentReport
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await setDoc(doc(db, "reports", report.id), {
      reporterId: auth.currentUser.uid,
      reporterName: report.reporterName.slice(0, 100),
      targetType: report.targetType,
      targetId: report.targetId.slice(0, 128),
      details: report.targetLabel.slice(0, 200),
      reason: report.reason.slice(0, 500),
      status: "open",
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking
  }
}

function formatFirestoreTime(isoOrText: unknown): string {
  if (typeof isoOrText !== "string" || !isoOrText.trim()) return "Just now";
  const parsed = Date.parse(isoOrText);
  if (Number.isNaN(parsed)) return isoOrText;
  const diffMs = Date.now() - parsed;
  if (diffMs < 60_000) return "Just now";
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m ago`;
  if (diffMs < 86_400_000) {
    return new Date(parsed).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return new Date(parsed).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

async function resolveCompanyOwnerUid(
  companyId: string,
  fallbackUid?: string
): Promise<string> {
  const db = getFirebaseDb();
  if (db && companyId) {
    try {
      const cmpSnap = await getDoc(doc(db, "companies", companyId));
      if (cmpSnap.exists()) {
        const ownerId = cmpSnap.data()?.ownerId;
        if (typeof ownerId === "string" && ownerId.trim()) {
          return ownerId.trim();
        }
      }
    } catch {
      // Fall back to deterministic company identifier
    }
  }
  if (fallbackUid && fallbackUid.trim()) return fallbackUid.trim();
  return `company:${companyId}`;
}

function buildValidFirestoreMessagePayload(
  senderId: string,
  message: ChatMessage
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const payload: Record<string, unknown> = {
    senderId,
    senderRole:
      message.senderRole === "company" || message.senderRole === "system"
        ? message.senderRole
        : "homeowner",
    senderName: (message.senderName || "SealMate User").slice(0, 100),
    type: message.type,
    body: (message.body || " ").slice(0, 4000),
    timestamp: nowIso,
  };
  if (Array.isArray(message.productIds) && message.productIds.length > 0) {
    payload.productIds = message.productIds.slice(0, 20);
  }
  if (message.quoteId) {
    payload.quoteId = message.quoteId.slice(0, 128);
  }
  if (message.siteVisit) {
    payload.siteVisit = {
      date: String(message.siteVisit.date ?? "").slice(0, 40),
      timeSlot: String(message.siteVisit.timeSlot ?? "").slice(0, 60),
      address: String(message.siteVisit.address ?? "").slice(0, 300),
    };
  }
  if (message.attachmentName) {
    payload.attachmentName = message.attachmentName.slice(0, 255);
  }
  const safeAttachmentUrl = safeMediaField(message.attachmentUrl);
  if (safeAttachmentUrl) {
    payload.attachmentUrl = safeAttachmentUrl;
  }
  const safeAudioUrl = safeMediaField(message.audioUrl);
  if (safeAudioUrl) {
    payload.audioUrl = safeAudioUrl;
  }
  if (
    typeof message.voiceDurationSec === "number" &&
    Number.isFinite(message.voiceDurationSec)
  ) {
    payload.voiceDurationSec = Math.max(
      0,
      Math.min(600, Math.round(message.voiceDurationSec))
    );
  }
  if (message.locationCoords) {
    payload.locationCoords = {
      label: String(message.locationCoords.label ?? "").slice(0, 200),
      lat: Number(message.locationCoords.lat ?? 0),
      lng: Number(message.locationCoords.lng ?? 0),
    };
  }
  if (message.briefSummary) {
    payload.briefSummary = {
      serviceName: String(message.briefSummary.serviceName ?? "").slice(0, 120),
      areaSqFt: Math.max(0, Number(message.briefSummary.areaSqFt ?? 0)),
      budgetTier: message.briefSummary.budgetTier,
      timeline: String(message.briefSummary.timeline ?? "").slice(0, 80),
      location: String(message.briefSummary.location ?? "").slice(0, 150),
    };
  }
  return payload;
}

export async function saveConversationToFirestore(
  conv: Conversation,
  companyOwnerId?: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    const convRef = doc(db, "conversations", conv.id);
    const nowIso = new Date().toISOString();
    let resolvedCompanyOwner = await resolveCompanyOwnerUid(
      conv.companyId,
      companyOwnerId
    );
    if (resolvedCompanyOwner === auth.currentUser.uid) {
      resolvedCompanyOwner = `company:${conv.companyId}`;
    }

    // Avoid calling getDoc() on a non-existent conversation (Firestore rules
    // deny read when resource == null). Try creating first, then fall back to update.
    try {
      await setDoc(convRef, {
        homeownerId: auth.currentUser.uid,
        companyOwnerId: resolvedCompanyOwner,
        homeownerName: (conv.homeownerName || "SealMate User").slice(0, 100),
        companyId: conv.companyId.slice(0, 128),
        serviceId: (conv.serviceId || "srv-waterproofing").slice(0, 80),
        projectTitle: (conv.projectTitle || "Waterproofing Inquiry").slice(
          0,
          200
        ),
        stage: conv.stage,
        budgetEstimate: Math.max(
          0,
          Math.min(100_000_000, Math.round(conv.budgetEstimate || 0))
        ),
        areaSqFt: Math.max(
          0,
          Math.min(10_000_000, Math.round(conv.areaSqFt || 0))
        ),
        location: (conv.location || "Sri Lanka").slice(0, 150),
        unreadCount: Math.max(0, Math.round(conv.unreadCount || 0)),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } catch {
      await updateDoc(convRef, {
        stage: conv.stage,
        unreadCount: Math.max(0, Math.round(conv.unreadCount || 0)),
        updatedAt: nowIso,
      });
    }

    for (const msg of conv.messages) {
      try {
        await setDoc(
          doc(db, "conversations", conv.id, "messages", msg.id),
          buildValidFirestoreMessagePayload(auth.currentUser.uid, msg)
        );
      } catch {
        // Ignore already-existing immutable message docs
      }
    }
  } catch (err) {
    console.warn("[SealMate] saveConversationToFirestore warning:", err);
  }
}

export async function saveConversationMessageToFirestore(
  conv: Conversation,
  message: ChatMessage,
  companyOwnerId?: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    const convRef = doc(db, "conversations", conv.id);
    const nowIso = new Date().toISOString();
    let createdParent = false;

    // Try updating the existing conversation first; if it doesn't exist in Firestore yet,
    // create it directly without calling getDoc() (which fails security rules when resource == null).
    try {
      await updateDoc(convRef, {
        stage: conv.stage,
        updatedAt: nowIso,
      });
    } catch {
      let resolvedCompanyOwner = await resolveCompanyOwnerUid(
        conv.companyId,
        companyOwnerId
      );
      if (resolvedCompanyOwner === auth.currentUser.uid) {
        resolvedCompanyOwner = `company:${conv.companyId}`;
      }
      await setDoc(convRef, {
        homeownerId: auth.currentUser.uid,
        companyOwnerId: resolvedCompanyOwner,
        homeownerName: (conv.homeownerName || "SealMate User").slice(0, 100),
        companyId: conv.companyId.slice(0, 128),
        serviceId: (conv.serviceId || "srv-waterproofing").slice(0, 80),
        projectTitle: (conv.projectTitle || "Waterproofing Inquiry").slice(
          0,
          200
        ),
        stage: conv.stage,
        budgetEstimate: Math.max(
          0,
          Math.min(100_000_000, Math.round(conv.budgetEstimate || 0))
        ),
        areaSqFt: Math.max(
          0,
          Math.min(10_000_000, Math.round(conv.areaSqFt || 0))
        ),
        location: (conv.location || "Sri Lanka").slice(0, 150),
        unreadCount: Math.max(0, Math.round(conv.unreadCount || 0)),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      createdParent = true;
    }

    if (createdParent && conv.messages.length > 0) {
      for (const existingMsg of conv.messages) {
        if (existingMsg.id === message.id) continue;
        try {
          await setDoc(
            doc(db, "conversations", conv.id, "messages", existingMsg.id),
            buildValidFirestoreMessagePayload(auth.currentUser.uid, existingMsg)
          );
        } catch {
          // Ignore individual backfill errors
        }
      }
    }

    await setDoc(
      doc(db, "conversations", conv.id, "messages", message.id),
      buildValidFirestoreMessagePayload(auth.currentUser.uid, message)
    );
  } catch (err) {
    console.warn("[SealMate] saveConversationMessageToFirestore warning:", err);
  }
}

export async function updateConversationStageInFirestore(
  conversationId: string,
  stage: LeadStage
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !conversationId) return;
  try {
    await updateDoc(doc(db, "conversations", conversationId), {
      stage,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("[SealMate] updateConversationStageInFirestore warning:", err);
  }
}

export async function saveQuoteToFirestore(
  quote: ProjectQuote,
  conversationId: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !conversationId) return;
  try {
    const convSnap = await getDoc(doc(db, "conversations", conversationId));
    if (!convSnap.exists()) return;
    const homeownerId = String(convSnap.data()?.homeownerId ?? "");
    if (!homeownerId) return;
    const nowIso = new Date().toISOString();
    await setDoc(doc(db, "quotes", quote.id), {
      conversationId,
      homeownerId,
      companyOwnerId: auth.currentUser.uid,
      companyId: quote.companyId.slice(0, 128),
      companyName: quote.companyName.slice(0, 120),
      serviceId: quote.serviceId.slice(0, 80),
      serviceName: quote.serviceName.slice(0, 120),
      title: quote.title.slice(0, 200),
      laborCost: Math.max(0, Math.round(quote.laborCost)),
      materials: quote.materials.slice(0, 30),
      totalCost: Math.max(0, Math.round(quote.totalCost)),
      estimatedDays: Math.max(1, Math.round(quote.estimatedDays)),
      validUntil: quote.validUntil,
      status: quote.status,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  } catch (err) {
    console.warn("[SealMate] saveQuoteToFirestore warning:", err);
  }
}

export async function updateQuoteStatusInFirestore(
  quoteId: string,
  status: "accepted" | "declined"
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !quoteId) return;
  try {
    await updateDoc(doc(db, "quotes", quoteId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("[SealMate] updateQuoteStatusInFirestore warning:", err);
  }
}

export function subscribeToUserQuotes(options: {
  uid: string;
  companyId?: string;
  onRemoteQuotes: (quotes: ProjectQuote[]) => void;
}): Unsubscribe | null {
  if (!isFirebaseConfigured()) return null;
  const db = getFirebaseDb();
  if (!db || !options.uid) return null;

  const quoteMap = new Map<string, ProjectQuote>();
  const emit = () => {
    options.onRemoteQuotes(Array.from(quoteMap.values()));
  };

  const mapDoc = (id: string, data: Record<string, unknown>): ProjectQuote => ({
    id,
    conversationId: String(data.conversationId ?? ""),
    companyId: String(data.companyId ?? ""),
    companyName: String(data.companyName ?? "Contractor"),
    serviceId: String(data.serviceId ?? "srv-waterproofing"),
    serviceName: String(data.serviceName ?? "Waterproofing"),
    title: String(data.title ?? "Itemized Quote"),
    laborCost: Number(data.laborCost ?? 0),
    materials: Array.isArray(data.materials)
      ? (data.materials as ProjectQuote["materials"])
      : [],
    totalCost: Number(data.totalCost ?? 0),
    estimatedDays: Number(data.estimatedDays ?? 1),
    validUntil: String(data.validUntil ?? ""),
    status:
      data.status === "accepted" || data.status === "declined"
        ? data.status
        : "pending",
    createdAt: formatFirestoreTime(data.createdAt),
  });

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, "quotes"), where("homeownerId", "==", options.uid)),
      (snap) => {
        snap.docs.forEach((d) => quoteMap.set(d.id, mapDoc(d.id, d.data())));
        emit();
      },
      (err) => {
        console.warn("[SealMate] homeowner quotes listener warning:", err);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(
        collection(db, "quotes"),
        where("companyOwnerId", "==", options.uid)
      ),
      (snap) => {
        snap.docs.forEach((d) => quoteMap.set(d.id, mapDoc(d.id, d.data())));
        emit();
      },
      (err) => {
        console.warn("[SealMate] company quotes listener warning:", err);
      }
    )
  );

  if (options.companyId) {
    unsubs.push(
      onSnapshot(
        query(
          collection(db, "quotes"),
          where("companyId", "==", options.companyId)
        ),
        (snap) => {
          snap.docs.forEach((d) => quoteMap.set(d.id, mapDoc(d.id, d.data())));
          emit();
        },
        (err) => {
          console.warn("[SealMate] companyId quotes listener warning:", err);
        }
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
    quoteMap.clear();
  };
}

export async function deleteMessageFromFirestore(
  conversationId: string,
  messageId: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !conversationId || !messageId) return;
  try {
    await deleteDoc(doc(db, "conversations", conversationId, "messages", messageId));
  } catch (err) {
    console.warn("[SealMate] deleteMessageFromFirestore warning:", err);
  }
}

export async function deleteConversationFromFirestore(
  conversationId: string
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser || !conversationId) return;
  try {
    // Delete subcollection messages first so no orphaned messages remain
    const msgsSnap = await getDocs(
      collection(db, "conversations", conversationId, "messages")
    );
    await Promise.all(
      msgsSnap.docs.map((m) =>
        deleteDoc(doc(db, "conversations", conversationId, "messages", m.id)).catch(
          () => undefined
        )
      )
    );
    await deleteDoc(doc(db, "conversations", conversationId));
  } catch (err) {
    console.warn("[SealMate] deleteConversationFromFirestore warning:", err);
  }
}

export async function saveReminderToFirestore(
  rem: MaintenanceReminder
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth?.currentUser) return;
  try {
    await setDoc(doc(db, "reminders", rem.id), {
      userId: auth.currentUser.uid,
      title: rem.title.slice(0, 150),
      season: rem.season.slice(0, 80),
      serviceId: rem.serviceId,
      urgency: rem.urgency,
      tip: rem.tip.slice(0, 500),
      completed: Boolean(rem.completed),
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking
  }
}

export function subscribeToFirebaseRealtime(callbacks: {
  onStatusChange: (status: "connected" | "offline") => void;
  onRemotePosts?: (posts: SocialPost[]) => void;
  onRemoteCompanies?: (companies: ConstructionCompany[]) => void;
  onRemoteProducts?: (products: ConstructionProduct[]) => void;
  onRemoteReviews?: (reviews: VerifiedReview[]) => void;
  onRemoteReports?: (reports: ContentReport[]) => void;
  onRemoteConversations?: (conversations: Conversation[]) => void;
}): Unsubscribe | null {
  if (!isFirebaseConfigured()) {
    callbacks.onStatusChange("offline");
    return null;
  }

  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  if (!auth || !db) {
    callbacks.onStatusChange("offline");
    return null;
  }

  let unsubPosts: Unsubscribe | null = null;
  let unsubCompanies: Unsubscribe | null = null;
  let unsubReports: Unsubscribe | null = null;
  let unsubHomeownerConvs: Unsubscribe | null = null;
  let unsubCompanyConvs: Unsubscribe | null = null;
  const convMap = new Map<string, Conversation>();
  const msgUnsubs = new Map<string, Unsubscribe>();

  const emitConversations = () => {
    if (!callbacks.onRemoteConversations) return;
    callbacks.onRemoteConversations(Array.from(convMap.values()));
  };

  const attachConversationDoc = (
    docId: string,
    data: Record<string, unknown>,
    ownerAccountIdFallback?: string
  ) => {
    const existing = convMap.get(docId);
    const conv: Conversation = {
      id: docId,
      ownerAccountId: existing?.ownerAccountId ?? ownerAccountIdFallback,
      homeownerName: String(data.homeownerName ?? "SealMate User"),
      companyId: String(data.companyId ?? ""),
      serviceId: String(data.serviceId ?? "srv-waterproofing"),
      projectTitle: String(data.projectTitle ?? "Waterproofing Chat"),
      stage:
        data.stage === "site_visit" ||
        data.stage === "quoted" ||
        data.stage === "won" ||
        data.stage === "completed"
          ? data.stage
          : "new",
      budgetEstimate: Number(data.budgetEstimate ?? 0),
      areaSqFt: Number(data.areaSqFt ?? 0),
      location: String(data.location ?? "Sri Lanka"),
      unreadCount: Number(data.unreadCount ?? 0),
      updatedAt: formatFirestoreTime(data.updatedAt),
      messages: existing?.messages ?? [],
    };
    convMap.set(docId, conv);

    if (!msgUnsubs.has(docId)) {
      const unsubMsgs = onSnapshot(
        query(
          collection(db, "conversations", docId, "messages"),
          orderBy("timestamp", "asc")
        ),
        (msgSnap) => {
          const msgs: ChatMessage[] = msgSnap.docs.map((m) => {
            const md = m.data();
            return {
              id: m.id,
              senderRole:
                md.senderRole === "company" || md.senderRole === "system"
                  ? md.senderRole
                  : "homeowner",
              senderName: String(md.senderName ?? "SealMate User"),
              type: (md.type as ChatMessage["type"]) ?? "text",
              body: String(md.body ?? ""),
              timestamp: formatFirestoreTime(md.timestamp),
              productIds: Array.isArray(md.productIds)
                ? md.productIds.map(String)
                : undefined,
              quoteId: md.quoteId ? String(md.quoteId) : undefined,
              siteVisit:
                md.siteVisit && typeof md.siteVisit === "object"
                  ? (md.siteVisit as ChatMessage["siteVisit"])
                  : undefined,
              attachmentName: md.attachmentName
                ? String(md.attachmentName)
                : undefined,
              attachmentUrl: md.attachmentUrl
                ? String(md.attachmentUrl)
                : undefined,
              audioUrl: md.audioUrl ? String(md.audioUrl) : undefined,
              voiceDurationSec:
                typeof md.voiceDurationSec === "number"
                  ? md.voiceDurationSec
                  : undefined,
              locationCoords:
                md.locationCoords && typeof md.locationCoords === "object"
                  ? (md.locationCoords as ChatMessage["locationCoords"])
                  : undefined,
              briefSummary:
                md.briefSummary && typeof md.briefSummary === "object"
                  ? (md.briefSummary as ChatMessage["briefSummary"])
                  : undefined,
            };
          });
          const cur = convMap.get(docId);
          if (cur) {
            convMap.set(docId, { ...cur, messages: msgs });
            emitConversations();
          }
        },
        () => {
          // Ignore individual message listener errors
        }
      );
      msgUnsubs.set(docId, unsubMsgs);
    }
  };

  const cleanupConversations = () => {
    unsubHomeownerConvs?.();
    unsubHomeownerConvs = null;
    unsubCompanyConvs?.();
    unsubCompanyConvs = null;
    msgUnsubs.forEach((fn) => fn());
    msgUnsubs.clear();
    convMap.clear();
  };

  const startPublicSubscriptions = () => {
    unsubPosts?.();
    unsubPosts = onSnapshot(
      collection(db, "posts"),
      (snapshot) => {
        callbacks.onStatusChange("connected");
        if (!snapshot.empty && callbacks.onRemotePosts) {
          const remotePosts: SocialPost[] = snapshot.docs.map((d) => {
            const data = d.data();
            const imageUrls = Array.isArray(data.imageUrls)
              ? data.imageUrls.map(String)
              : [];
            return {
              id: d.id,
              authorId: data.authorId ? String(data.authorId) : undefined,
              kind:
                data.kind === "homeowner_request"
                  ? "homeowner_request"
                  : "company_showcase",
              authorName: String(data.authorName ?? "SealMate User"),
              authorSubtitle: String(data.authorSubtitle ?? ""),
              authorAvatarInitials: String(data.authorAvatarInitials ?? "SM"),
              authorGradient: String(
                data.authorGradient ?? "from-teal-600 to-emerald-600"
              ),
              authorLogoUrl: data.authorAvatarUrl
                ? String(data.authorAvatarUrl)
                : undefined,
              verified: Boolean(data.verified),
              companyId: data.companyId ? String(data.companyId) : undefined,
              serviceId: String(data.serviceId ?? "waterproofing"),
              location: String(data.location ?? "Colombo"),
              timeAgo: "Synced",
              headline: String(data.headline ?? ""),
              caption: String(data.caption ?? ""),
              visualGradient: String(
                data.visualGradient ?? "from-teal-700 to-slate-800"
              ),
              imageUrl: imageUrls[0],
              imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
              taggedProductIds: Array.isArray(data.taggedProductIds)
                ? data.taggedProductIds
                : [],
              likes: Number(data.likes ?? 0),
              pinned: Boolean(data.pinned),
              comments: Array.isArray(data.comments) ? data.comments : [],
            };
          });
          callbacks.onRemotePosts(remotePosts);
        }
      },
      () => {
        callbacks.onStatusChange("offline");
      }
    );

    unsubCompanies?.();
    if (callbacks.onRemoteCompanies) {
      unsubCompanies = onSnapshot(
        collection(db, "companies"),
        (snapshot) => {
          if (snapshot.empty || !callbacks.onRemoteCompanies) return;
          const remoteCompanies: ConstructionCompany[] = snapshot.docs.map((d) => {
            const data = d.data();
            const offering =
              data.offeringType === "products" ||
              data.offeringType === "services" ||
              data.offeringType === "both"
                ? data.offeringType
                : undefined;
            return {
              id: d.id,
              name: String(data.name ?? "SealMate Pro"),
              tagline: String(data.tagline ?? ""),
              description: String(data.description ?? ""),
              city: String(data.city ?? "Colombo"),
              district: data.district ? String(data.district) : undefined,
              serviceDistricts: Array.isArray(data.serviceDistricts)
                ? data.serviceDistricts.map(String)
                : undefined,
              serviceCities: Array.isArray(data.serviceCities)
                ? data.serviceCities.map(String)
                : undefined,
              serviceIds: Array.isArray(data.serviceIds)
                ? data.serviceIds.map(String)
                : ["srv-waterproofing"],
              offeringType: offering,
              verified: Boolean(data.verified),
              featured: Boolean(data.featured),
              licenseNumber: String(data.licenseNumber ?? ""),
              insured: Boolean(data.insured),
              yearsExperience: Number(data.yearsExperience ?? 5),
              responseTimeMins: Number(data.responseTimeMins ?? 15),
              rating: Number(data.rating ?? 5),
              reviewCount: Number(data.reviewCount ?? 0),
              completedProjects: Number(data.completedProjects ?? 0),
              whatsappPhone: String(data.whatsappPhone ?? ""),
              coverColor: String(data.coverColor ?? "from-teal-700 to-slate-800"),
              coverImageUrl: data.coverImageUrl ? String(data.coverImageUrl) : undefined,
              logoUrl: data.logoUrl ? String(data.logoUrl) : "/images/logos/sealmate-logo.png",
              portfolio: [],
            };
          });
          callbacks.onRemoteCompanies(remoteCompanies);
        },
        () => {
          // Non-fatal
        }
      );
    }
  };

  // Start public feed subscription immediately (works for guests too!)
  startPublicSubscriptions();

  const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
    unsubReports?.();
    unsubReports = null;
    cleanupConversations();

    if (fbUser && callbacks.onRemoteConversations) {
      unsubHomeownerConvs = onSnapshot(
        query(
          collection(db, "conversations"),
          where("homeownerId", "==", fbUser.uid)
        ),
        (snapshot) => {
          snapshot.docs.forEach((d) =>
            attachConversationDoc(d.id, d.data(), fbUser.uid)
          );
          emitConversations();
        },
        () => {
          // Non-fatal if rules deny
        }
      );

      unsubCompanyConvs = onSnapshot(
        query(
          collection(db, "conversations"),
          where("companyOwnerId", "==", fbUser.uid)
        ),
        (snapshot) => {
          snapshot.docs.forEach((d) => attachConversationDoc(d.id, d.data()));
          emitConversations();
        },
        () => {
          // Non-fatal if rules deny
        }
      );
    }

    if (fbUser && callbacks.onRemoteReports) {
      unsubReports = onSnapshot(
        collection(db, "reports"),
        (snapshot) => {
          const items: ContentReport[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              reporterId: String(data.reporterId ?? ""),
              reporterName: String(data.reporterName ?? "User"),
              targetType:
                data.targetType === "comment" ||
                data.targetType === "user" ||
                data.targetType === "company"
                  ? data.targetType
                  : "post",
              targetId: String(data.targetId ?? ""),
              targetLabel: String(data.targetLabel ?? ""),
              reason: String(data.reason ?? ""),
              status:
                data.status === "resolved" || data.status === "dismissed"
                  ? data.status
                  : "open",
              createdAt: String(data.createdAt ?? ""),
            };
          });
          callbacks.onRemoteReports?.(items);
        },
        () => {
          // Non-admins naturally receive permission-denied on reports; ignore cleanly
        }
      );
    }
  });

  return () => {
    unsubPosts?.();
    unsubCompanies?.();
    unsubReports?.();
    cleanupConversations();
    unsubAuth();
  };
}

/**
 * Subscribes to real-time conversations & messages for an authenticated user
 * (as homeowner, as direct companyOwnerId, and — for Pro Companies — all
 * conversations addressed to their `companyId`). Call after user/company
 * Firestore docs have been ensured so security rules pass immediately.
 */
export function subscribeToUserConversations(options: {
  uid: string;
  companyId?: string;
  isAdmin?: boolean;
  onRemoteConversations: (
    conversations: Conversation[],
    syncedMessageConvIds: Set<string>
  ) => void;
  onRemoteConversationRemoved?: (conversationId: string) => void;
}): Unsubscribe | null {
  if (!isFirebaseConfigured()) return null;
  const db = getFirebaseDb();
  if (!db || !options.uid) return null;

  const convMap = new Map<string, Conversation>();
  const msgUnsubs = new Map<string, Unsubscribe>();
  const syncedMessageConvIds = new Set<string>();

  const emitConversations = () => {
    options.onRemoteConversations(
      Array.from(convMap.values()),
      new Set(syncedMessageConvIds)
    );
  };

  const detachConversationDoc = (docId: string) => {
    const unsubMsg = msgUnsubs.get(docId);
    if (unsubMsg) {
      unsubMsg();
      msgUnsubs.delete(docId);
    }
    syncedMessageConvIds.delete(docId);
    if (convMap.delete(docId)) {
      options.onRemoteConversationRemoved?.(docId);
      emitConversations();
    }
  };

  const attachConversationDoc = (
    docId: string,
    data: Record<string, unknown>,
    ownerAccountIdFallback?: string
  ) => {
    const existing = convMap.get(docId);
    const conv: Conversation = {
      id: docId,
      ownerAccountId: existing?.ownerAccountId ?? ownerAccountIdFallback,
      homeownerName: String(data.homeownerName ?? "SealMate User"),
      companyId: String(data.companyId ?? ""),
      serviceId: String(data.serviceId ?? "srv-waterproofing"),
      projectTitle: String(data.projectTitle ?? "Waterproofing Chat"),
      stage:
        data.stage === "site_visit" ||
        data.stage === "quoted" ||
        data.stage === "won" ||
        data.stage === "completed"
          ? data.stage
          : "new",
      budgetEstimate: Number(data.budgetEstimate ?? 0),
      areaSqFt: Number(data.areaSqFt ?? 0),
      location: String(data.location ?? "Sri Lanka"),
      unreadCount: Number(data.unreadCount ?? 0),
      updatedAt: formatFirestoreTime(data.updatedAt),
      messages: existing?.messages ?? [],
    };
    convMap.set(docId, conv);

    if (!msgUnsubs.has(docId)) {
      const unsubMsgs = onSnapshot(
        query(
          collection(db, "conversations", docId, "messages"),
          orderBy("timestamp", "asc")
        ),
        (msgSnap) => {
          const msgs: ChatMessage[] = msgSnap.docs.map((m) => {
            const md = m.data();
            return {
              id: m.id,
              senderRole:
                md.senderRole === "company" || md.senderRole === "system"
                  ? md.senderRole
                  : "homeowner",
              senderName: String(md.senderName ?? "SealMate User"),
              type: (md.type as ChatMessage["type"]) ?? "text",
              body: String(md.body ?? ""),
              timestamp: formatFirestoreTime(md.timestamp),
              productIds: Array.isArray(md.productIds)
                ? md.productIds.map(String)
                : undefined,
              quoteId: md.quoteId ? String(md.quoteId) : undefined,
              siteVisit:
                md.siteVisit && typeof md.siteVisit === "object"
                  ? (md.siteVisit as ChatMessage["siteVisit"])
                  : undefined,
              attachmentName: md.attachmentName
                ? String(md.attachmentName)
                : undefined,
              attachmentUrl: md.attachmentUrl
                ? String(md.attachmentUrl)
                : undefined,
              audioUrl: md.audioUrl ? String(md.audioUrl) : undefined,
              voiceDurationSec:
                typeof md.voiceDurationSec === "number"
                  ? md.voiceDurationSec
                  : undefined,
              locationCoords:
                md.locationCoords && typeof md.locationCoords === "object"
                  ? (md.locationCoords as ChatMessage["locationCoords"])
                  : undefined,
              briefSummary:
                md.briefSummary && typeof md.briefSummary === "object"
                  ? (md.briefSummary as ChatMessage["briefSummary"])
                  : undefined,
            };
          });
          const cur = convMap.get(docId);
          if (cur) {
            syncedMessageConvIds.add(docId);
            convMap.set(docId, { ...cur, messages: msgs });
            emitConversations();
          }
        },
        (err) => {
          console.warn("[SealMate] message listener warning:", err);
        }
      );
      msgUnsubs.set(docId, unsubMsgs);
    }
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      query(
        collection(db, "conversations"),
        where("homeownerId", "==", options.uid)
      ),
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "removed") {
            detachConversationDoc(change.doc.id);
          }
        });
        snapshot.docs.forEach((d) =>
          attachConversationDoc(d.id, d.data(), options.uid)
        );
        emitConversations();
      },
      (err) => {
        console.warn("[SealMate] homeowner conversations listener warning:", err);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(
        collection(db, "conversations"),
        where("companyOwnerId", "==", options.uid)
      ),
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "removed") {
            detachConversationDoc(change.doc.id);
          }
        });
        snapshot.docs.forEach((d) => attachConversationDoc(d.id, d.data()));
        emitConversations();
      },
      (err) => {
        console.warn("[SealMate] companyOwner conversations listener warning:", err);
      }
    )
  );

  if (options.companyId) {
    unsubs.push(
      onSnapshot(
        query(
          collection(db, "conversations"),
          where("companyId", "==", options.companyId)
        ),
        (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === "removed") {
              detachConversationDoc(change.doc.id);
            }
          });
          snapshot.docs.forEach((d) => attachConversationDoc(d.id, d.data()));
          emitConversations();
        },
        (err) => {
          console.warn("[SealMate] companyId conversations listener warning:", err);
        }
      )
    );
  }

  if (options.isAdmin) {
    unsubs.push(
      onSnapshot(
        collection(db, "conversations"),
        (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === "removed") {
              detachConversationDoc(change.doc.id);
            }
          });
          snapshot.docs.forEach((d) => attachConversationDoc(d.id, d.data()));
          emitConversations();
        },
        (err) => {
          console.warn("[SealMate] admin conversations listener warning:", err);
        }
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
    msgUnsubs.forEach((fn) => fn());
    msgUnsubs.clear();
    convMap.clear();
  };
}
