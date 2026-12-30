import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase";
import { isEmailIdentifier, isPhoneIdentifier, normalizePhone } from "./auth-store";
import { computeInitials } from "@/data/accounts";
import type {
  ConstructionCompany,
  ConstructionProduct,
  MaintenanceReminder,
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

/**
 * Signs into Firebase Auth for the given SealMate account.
 * If the account doesn't exist in Firebase Auth yet (e.g. first sign-in on a fresh project),
 * automatically creates it and stores a safe profile document in `users/{uid}` (without password).
 */
export async function syncFirebaseSignIn(
  account: UserAccount
): Promise<FirebaseUser | null> {
  if (!isFirebaseConfigured()) return null;
  const auth = getFirebaseAuth();
  if (!auth) return null;

  const authEmail = toFirebaseAuthEmail(account.email || account.phone);
  const authPassword = account.password.length >= 6 ? account.password : "password123";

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
      verified: Boolean(data?.verified),
      twoFactorEnabled: false,
      defaultMaterialTier: "standard",
      companyId: data?.companyId ? String(data.companyId) : undefined,
      licenseNumber: data?.licenseNumber ? String(data.licenseNumber) : undefined,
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

export async function upsertUserProfileDoc(
  uid: string,
  account: UserAccount
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  // Never write `password` to Firestore; align strictly with firestore.rules
  const safeRole = account.role === "company" ? "company" : "homeowner";
  const safeStatus =
    account.status === "pending" || account.status === "deactivated"
      ? account.status
      : "active";

  const userRef = doc(db, "users", uid);

  try {
    const existing = await getDoc(userRef);
    const nowIso = new Date().toISOString();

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
      if (account.companyId) {
        payload.companyId = account.companyId.slice(0, 128);
      }
      if (account.licenseNumber) {
        payload.licenseNumber = account.licenseNumber.slice(0, 80);
      }
      await setDoc(userRef, payload);
    } else {
      // Only update mutable profile fields allowed by firestore.rules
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
    await setDoc(doc(db, "posts", post.id), {
      authorId: auth.currentUser.uid,
      kind: post.kind,
      authorName: post.authorName.slice(0, 100),
      authorSubtitle: (post.authorSubtitle ?? "").slice(0, 150),
      authorAvatarInitials: (post.authorAvatarInitials ?? "SM").slice(0, 4),
      authorGradient: (post.authorGradient ?? "from-teal-600 to-emerald-600").slice(0, 100),
      verified: false,
      serviceId: post.serviceId,
      location: post.location.slice(0, 120),
      headline: post.headline.slice(0, 200),
      caption: post.caption.slice(0, 3000),
      visualGradient: (post.visualGradient ?? "from-teal-700 to-slate-800").slice(0, 100),
      likes: 0,
      comments: [],
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Keep local state resilient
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

  const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
    unsubPosts?.();
    unsubPosts = null;

    if (!fbUser) {
      callbacks.onStatusChange("offline");
      return;
    }

    // Subscribe to the normalized `posts` collection to verify live Firestore connectivity
    unsubPosts = onSnapshot(
      collection(db, "posts"),
      (snapshot) => {
        callbacks.onStatusChange("connected");
        if (!snapshot.empty && callbacks.onRemotePosts) {
          const remotePosts: SocialPost[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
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
              taggedProductIds: Array.isArray(data.taggedProductIds)
                ? data.taggedProductIds
                : [],
              likes: Number(data.likes ?? 0),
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
  });

  return () => {
    unsubPosts?.();
    unsubAuth();
  };
}
