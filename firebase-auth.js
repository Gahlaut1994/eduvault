import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCJPRooi90Fgu4kWagZZWgnP5vn_H2NX04",
  authDomain: "eduvault-29b29.firebaseapp.com",
  projectId: "eduvault-29b29",
  storageBucket: "eduvault-29b29.firebasestorage.app",
  messagingSenderId: "815496810814",
  appId: "1:815496810814:web:a47e751dd2a9bd9a27dc6f",
  measurementId: "G-QG371129J6"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export async function loginUser(email, password) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  const snap = await getDoc(doc(db, "users", result.user.uid));
  if (!snap.exists()) {
    await signOut(auth);
    throw new Error("User profile not found. Ask Admin to register your account.");
  }
  const profile = snap.data();
  if (!["admin", "faculty", "student"].includes(profile.role)) {
    await signOut(auth);
    throw new Error("Invalid account role. Contact Admin.");
  }
  if (profile.role !== "admin" && profile.status !== "approved") {
    await signOut(auth);
    throw new Error("Account status: " + (profile.status || "pending") + ". Please contact Admin.");
  }
  return { user: result.user, profile };
}

export async function registerStudent(name, email, password) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "users", result.user.uid), {
    name: name.trim(), email: email.trim().toLowerCase(),
    role: "student", status: "pending", createdAt: serverTimestamp()
  });
  await signOut(auth);
  return result.user;
}

export function logoutUser() { return signOut(auth); }
export function watchLogin(callback) { return onAuthStateChanged(auth, callback); }
