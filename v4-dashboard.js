
import { auth, db, logoutUser } from "./firebase-auth.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
  doc,
  getDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const panel = document.createElement("section");
panel.id = "v4RolePanel";
panel.style.cssText = `
  max-width:1100px;
  margin:15px auto;
  padding:18px;
  background:white;
  border:1px solid #dbe4ef;
  border-radius:14px;
  font-family:Arial,sans-serif;
`;

document.querySelector("main").prepend(panel);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    panel.innerHTML = "";
    return;
  }

  panel.textContent = "Loading EduVault V4...";

  try {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      panel.textContent = "User profile not found. Contact Admin.";
      return;
    }

    const role = userSnap.data().role;

    if (!["admin", "faculty", "student"].includes(role)) {
      panel.textContent = "Invalid user role.";
      return;
    }

    panel.innerHTML = `
      <h2>EduVault V4 Dashboard</h2>
      <p><b>Role:</b> ${role.toUpperCase()}</p>
      <p><b>Email:</b> ${user.email || ""}</p>
      <p>Welcome to your EduVault workspace.</p>
      <div id="v4RoleContent"></div>
      <button id="v4Logout"
        style="padding:11px 18px;background:#1d4ed8;color:white;border:0;border-radius:8px">
        Logout
      </button>
    `;

    if (role === "admin") {
      const result = await getDocs(collection(db, "users"));
      const content = document.getElementById("v4RoleContent");

      content.innerHTML = "<h3>Team Members</h3>";

      result.forEach((item) => {
        const p = document.createElement("p");
        p.textContent =
          (item.data().email || item.id) +
          " — " + (item.data().role || "No role");
        content.appendChild(p);
      });
    }

    if (role === "faculty") {
      document.getElementById("v4RoleContent").textContent =
        "Faculty workspace: Study material and quiz management.";
    }

    if (role === "student") {
      document.getElementById("v4RoleContent").textContent =
        "Student workspace: Library, quiz and learning progress.";
    }

    document.getElementById("v4Logout").onclick = async () => {
      await logoutUser();
    };

  } catch (error) {
    panel.textContent = "Dashboard error: " + error.message;
  }
});
