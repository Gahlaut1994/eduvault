
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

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
  const user = result.user;

  const userDoc = await getDoc(doc(db, "users", user.uid));

  if (!userDoc.exists()) {
    await signOut(auth);
    throw new Error("User profile not found.");
  }

  const role = userDoc.data().role;

  if (!["admin", "faculty", "student"].includes(role)) {
    await signOut(auth);
    throw new Error("Invalid user role.");
  }

  return { user, role };
}

export function logoutUser() {
  return signOut(auth);
}

export function watchLogin(callback) {
  return onAuthStateChanged(auth, callback);
}
