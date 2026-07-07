import { initializeApp, getApp, getApps } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, getFirestore, setDoc } from "firebase/firestore";
import { STORAGE_KEYS, storage } from "@/lib/storage";
import { isOnboardingComplete, type UserProfile } from "@/lib/user-profile";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export type StoredAuthUser = {
  uid?: string;
  email: string;
  name: string;
  photoURL?: string | null;
  provider?: "google" | "demo" | "local";
  remember?: boolean;
  company?: string;
};

export function toStoredAuthUser(user: User): StoredAuthUser {
  return {
    uid: user.uid,
    email: user.email ?? "",
    name: user.displayName ?? user.email?.split("@")[0] ?? "Hiring teammate",
    photoURL: user.photoURL,
    provider: "google",
  };
}

async function ensureBaseUserProfile(user: User, company = "") {
  const ref = doc(db, "users", user.uid);
  const snapshot = await getDoc(ref);
  const now = new Date().toISOString();
  if (!snapshot.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      email: user.email ?? "",
      fullName: user.displayName ?? "",
      phoneNumber: "",
      organizationName: company,
      organizationRole: "",
      organizationSize: "",
      hiringGoal: "",
      role: "admin",
      onboardingCompleted: false,
      welcomeEmailSent: false,
      welcomeEmailSentAt: null,
      welcomeEmailStatus: "pending",
      welcomeEmailQueuedAt: null,
      welcomeEmailFailedAt: null,
      welcomeEmailCorrelationId: null,
      welcomeEmailProvider: null,
      welcomeEmailProviderMessageId: null,
      welcomeEmailLastError: null,
      createdAt: now,
      updatedAt: now,
    });
    return;
  }

  await setDoc(
    ref,
    {
      uid: user.uid,
      email: user.email ?? "",
      updatedAt: now,
    },
    { merge: true },
  );
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureBaseUserProfile(result.user);
  const storedUser = toStoredAuthUser(result.user);
  storage.set(STORAGE_KEYS.auth, storedUser);
  return storedUser;
}

export async function signInWithEmail(email: string, password: string, remember = true) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  await ensureBaseUserProfile(result.user);
  const storedUser = { ...toStoredAuthUser(result.user), provider: "local" as const, remember };
  storage.set(STORAGE_KEYS.auth, storedUser);
  return storedUser;
}

export async function createAccountWithEmail({
  name,
  email,
  password,
  company,
}: {
  name: string;
  email: string;
  password: string;
  company?: string;
}) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName: name });
  await ensureBaseUserProfile(result.user, company);
  const storedUser = {
    ...toStoredAuthUser(result.user),
    name,
    provider: "local" as const,
    company,
  };
  storage.set(STORAGE_KEYS.auth, storedUser);
  return storedUser;
}

export async function getClientUserProfile(uid: string) {
  const snapshot = await getDoc(doc(db, "users", uid));
  if (!snapshot.exists()) return null;
  return snapshot.data() as UserProfile;
}

export async function getPostAuthRedirect(user: User) {
  const profile = await getClientUserProfile(user.uid).catch(() => null);
  return isOnboardingComplete(profile) ? "/dashboard" : "/onboarding";
}

export async function signOutOfFirebase() {
  await signOut(auth);
  storage.remove(STORAGE_KEYS.auth);
}

export { app, auth, db };
