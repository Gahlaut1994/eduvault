
import { auth, db, logoutUser } from "./firebase-auth.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
  doc,
  getDoc,
  collection,
  getDocs,
  updateDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const panel = document.getElementById("v4RolePanel") ||
  document.createElement("section");

panel.id = "v4RolePanel";
panel.style.cssText = `
  max-width:1100px;
  margin:20px auto;
  padding:20px;
  background:white;
  border:1px solid #ddd;
  border-radius:14px;
  font-family:Arial,sans-serif;
`;

if (!panel.parentElement) {
  document.body.appendChild(panel);
}

function makeButton(label, action) {
  const button = document.createElement("button");
  button.textContent = label;
  button.style.cssText =
    "padding:9px 14px;margin:5px;border:0;border-radius:7px;background:#1d4ed8;color:white;";
  button.onclick = action;
  return button;
}

function addText(parent, value) {
  const p = document.createElement("p");
  p.textContent = value;
  parent.appendChild(p);
}

async function showAdmin(user) {
  panel.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = "EduVault V4 - Admin Dashboard";
  panel.appendChild(heading);

  addText(panel, "Admin: " + user.email);

  const refreshButton = makeButton("Refresh Members", () => showAdmin(user));
  panel.appendChild(refreshButton);

  const list = document.createElement("div");
  panel.appendChild(list);

  const snapshot = await getDocs(collection(db, "users"));

  if (snapshot.empty) {
    addText(list, "No team members found.");
  }

  snapshot.forEach((item) => {
    const data = item.data();
    const member = document.createElement("div");

    member.style.cssText =
      "padding:14px;margin:10px 0;border:1px solid #ddd;border-radius:10px;";

    const name = document.createElement("h3");
    name.textContent = data.email || item.id;
    member.appendChild(name);

    addText(member, "Current Role: " + (data.role || "Not assigned"));
    addText(member, "Status: " + (data.status || "Not set"));

    if (item.id !== user.uid) {
      const roleSelect = document.createElement("select");

      ["student", "faculty"].forEach((role) => {
        const option = document.createElement("option");
        option.value = role;
        option.textContent = role.toUpperCase();
        if (data.role === role) option.selected = true;
        roleSelect.appendChild(option);
      });

      member.appendChild(roleSelect);

      const approve = makeButton("Approve Member", async () => {
        try {
          await updateDoc(doc(db, "users", item.id), {
            role: roleSelect.value,
            status: "approved"
          });
          alert("Member approved successfully.");
          await showAdmin(user);
        } catch (error) {
          alert("Error: " + error.message);
        }
      });

      member.appendChild(approve);

      const reject = makeButton("Reject Member", async () => {
        if (!confirm("Reject this member?")) return;

        try {
          await updateDoc(doc(db, "users", item.id), {
            status: "rejected"
          });
          alert("Member rejected.");
          await showAdmin(user);
        } catch (error) {
          alert("Error: " + error.message);
        }
      });

      reject.style.background = "#b91c1c";
      member.appendChild(reject);
    }

    list.appendChild(member);
  });

  panel.appendChild(makeButton("Logout", () => logoutUser()));
}

onAuthStateChanged(auth, async (user) => {
  panel.replaceChildren();

  if (!user) {
    addText(panel, "Please login to continue.");
    return;
  }

  addText(panel, "Loading EduVault V4...");

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));

    if (!userSnap.exists()) {
      panel.textContent = "User profile not found. Contact Admin.";
      return;
    }

    const profile = userSnap.data();

    if (profile.role === "admin") {
      await showAdmin(user);
      return;
    }

    if (profile.status !== "approved") {
      panel.textContent =
        "Your account is " + (profile.status || "pending") +
        ". Please contact Admin.";
      return;
    }

    panel.replaceChildren();

    const title = document.createElement("h2");
    title.textContent = "EduVault V4 Dashboard";
    panel.appendChild(title);

    addText(panel, "Welcome: " + (user.email || ""));
    addText(panel, "Role: " + profile.role.toUpperCase());

    if (profile.role === "faculty") {
      addText(panel, "Faculty Workspace");
      addText(panel, "Material and Quiz management will be added next.");
    } else if (profile.role === "student") {
      addText(panel, "Student Workspace");
      addText(panel, "Library, Quiz and Progress will be added next.");
    }

    panel.appendChild(makeButton("Logout", () => logoutUser()));

  } catch (error) {
    panel.textContent = "Dashboard Error: " + error.message;
  }
});
