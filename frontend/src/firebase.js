// Modular Firebase Web SDK configuration (fixed syntax & env-driven config).
// Reads exclusively from Vite environment variables (frontend/.env).
// Never place service-account private keys inside frontend/.

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPopup,
  signInWithPhoneNumber,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  ...(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
    ? { measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID }
    : {}),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId
);

let app = null;
let auth = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Maintain Firebase Auth session across page refreshes without manual localStorage tokens
  setPersistence(auth, browserLocalPersistence).catch(() => {
    // Browser may restrict persistence in private contexts
  });
}

export { app, auth };

export async function loginWithGoogle() {
  if (!auth) {
    throw new Error("Firebase is not configured. Check VITE_FIREBASE_* variables in frontend/.env.");
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, provider);
}

export function setupPhoneRecaptcha(containerId, size = "invisible") {
  if (!auth) {
    throw new Error("Firebase is not configured. Check VITE_FIREBASE_* variables in frontend/.env.");
  }
  return new RecaptchaVerifier(auth, containerId, { size });
}

export async function sendPhoneOtp(phoneNumber, appVerifier) {
  if (!auth) {
    throw new Error("Firebase is not configured. Check VITE_FIREBASE_* variables in frontend/.env.");
  }
  return signInWithPhoneNumber(auth, phoneNumber, appVerifier);
}

export async function verifyPhoneOtp(confirmationResult, code) {
  if (!confirmationResult) {
    throw new Error("Request an OTP code first.");
  }
  return confirmationResult.confirm(code);
}

export async function loginWithFirebase(email, password) {
  if (!auth) {
    throw new Error("Firebase is not configured. Check VITE_FIREBASE_* variables in frontend/.env.");
  }
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerWithFirebase(email, password, displayName = "") {
  if (!auth) {
    throw new Error("Firebase is not configured. Check VITE_FIREBASE_* variables in frontend/.env.");
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName && cred.user) {
    await updateProfile(cred.user, { displayName });
  }
  return cred;
}

export async function sendFirebasePasswordReset(email) {
  if (!auth) {
    throw new Error("Firebase is not configured. Check VITE_FIREBASE_* variables in frontend/.env.");
  }
  return sendPasswordResetEmail(auth, email);
}

export async function logoutFirebase() {
  if (!auth) return;
  await signOut(auth);
}

export async function getFirebaseIdToken(forceRefresh = false) {
  if (!auth || !auth.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
}

export function subscribeAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
