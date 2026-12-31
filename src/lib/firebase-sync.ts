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
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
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
  MaintenanceReminder,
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

  const authEmail = toFirebaseAuthEmail(account.email || account.phone);
  const authPassword =
    account.password.length >= 6 ? account.password : "password123";

  let fbUser: FirebaseUser | null = null;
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
    } catch {
      return null;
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
  // Respect Firestore rule cap (200k chars) to avoid doc bloat
  return val.length <= 195000 ? val : undefined;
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
      .filter((u) => u && u.length <= 195000)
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
  } catch {
    // Non-blocking (pending companies await admin activation)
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
    const snap = await getDoc(convRef);
    const nowIso = new Date().toISOString();
    if (!snap.exists() && companyOwnerId && companyOwnerId !== auth.currentUser.uid) {
      await setDoc(convRef, {
        homeownerId: auth.currentUser.uid,
        companyOwnerId,
        homeownerName: conv.homeownerName.slice(0, 100),
        companyId: conv.companyId,
        serviceId: conv.serviceId,
        projectTitle: conv.projectTitle.slice(0, 160),
        stage: conv.stage,
        budgetEstimate: conv.budgetEstimate,
        areaSqFt: conv.areaSqFt,
        location: conv.location.slice(0, 120),
        unreadCount: conv.unreadCount,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    await setDoc(doc(db, "conversations", conv.id, "messages", message.id), {
      senderId: auth.currentUser.uid,
      senderRole: message.senderRole === "company" ? "company" : "homeowner",
      senderName: message.senderName.slice(0, 100),
      type: message.type,
      body: message.body.slice(0, 2000),
      timestamp: message.timestamp,
      createdAt: nowIso,
    });
  } catch {
    // Keep local chat instant & resilient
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
  let unsubReports: Unsubscribe | null = null;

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
  };

  // Start public feed subscription immediately (works for guests too!)
  startPublicSubscriptions();

  const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
    unsubReports?.();
    unsubReports = null;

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
    unsubReports?.();
    unsubAuth();
  };
}
