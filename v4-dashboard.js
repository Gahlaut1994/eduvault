import { auth, db, logoutUser } from "./firebase-auth.js";
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc,
  query, where, orderBy, serverTimestamp, deleteDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const tr = (en, hi) => localStorage.getItem("eduvault_lang") === "hi" ? hi : en;
const esc = (v) => String(v ?? "");
let currentUser = null, profile = null, activeMaterials = [], activeQuizzes = [];
const team = document.getElementById("team");
const panel = document.createElement("article");
panel.className = "panel";
panel.id = "v4CloudWorkspace";
panel.style.marginTop = "14px";
team?.prepend(panel);

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function button(label, fn, cls="secondary") {
  const b = el("button", label, cls);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}
function field(label, id, placeholder="", type="text") {
  const wrap = el("label");
  wrap.append(el("span", label));
  const input = el("input");
  input.id = id; input.type = type; input.placeholder = placeholder;
  wrap.append(input);
  return wrap;
}
function showMessage(parent, message, bad=false) {
  const p = el("p", message, bad ? "warning" : "muted");
  parent.append(p);
}
function openUrl(url) {
  try { const u = new URL(url); if (["http:", "https:"].includes(u.protocol)) window.open(u.href, "_blank", "noopener"); }
  catch { alert("Valid https:// link required."); }
}
function renderBase(message) {
  panel.replaceChildren();
  panel.append(el("h2", tr("EduVault V4 Cloud Workspace","EduVault V4 क्लाउड कार्यक्षेत्र")));
  showMessage(panel, message);
}
async function getProfile(user) {
  const snap = await getDoc(doc(db, "users", user.uid));
  if (!snap.exists()) throw new Error("User profile not found.");
  return snap.data();
}
function materialCard(item, data, isAdmin) {
  const card = el("div", undefined, "entry");
  const info = el("div");
  info.append(el("strong", data.title || "Untitled material"));
  info.append(el("div", `${data.exam || ""} › ${data.subject || ""} › ${data.topic || ""}`, "meta"));
  info.append(el("div", `${data.status || "pending"} • ${data.type || "Link"}`, "meta"));
  if (data.description) info.append(el("p", data.description, "muted"));
  if (data.url) info.append(button(tr("Open resource","संसाधन खोलें"), () => openUrl(data.url)));
  card.append(info);
  const actions = el("div", undefined, "actions");
  if (isAdmin && data.status !== "approved") actions.append(button(tr("Approve","अप्रूव"), async () => {
    await updateDoc(doc(db, "materials", item.id), { status: "approved", reviewedAt: serverTimestamp(), reviewedBy: currentUser.uid });
    await loadWorkspace();
  }, "yes"));
  if (isAdmin) actions.append(button(tr("Delete","हटाएं"), async () => {
    if (confirm("Delete this material?")) { await deleteDoc(doc(db, "materials", item.id)); await loadWorkspace(); }
  }, "delete"));
  if (profile?.role === "student" && data.status === "approved") {
    actions.append(button(tr("Bookmark","बुकमार्क"), async () => {
      await setDoc(doc(db, "bookmarks", currentUser.uid, "items", item.id), {
        itemId: item.id, title: data.title || "Material", url: data.url || "", savedAt: serverTimestamp()
      });
      alert("Bookmark saved.");
    }));
    actions.append(button(tr("Mark complete","पूरा मार्क करें"), async () => {
      await setDoc(doc(db, "progress", currentUser.uid, "items", item.id), {
        itemId: item.id, type: "material", title: data.title || "Material", completed: true, updatedAt: serverTimestamp()
      });
      alert("Progress saved.");
    }, "yes"));
  }
  card.append(actions); return card;
}
function quizCard(item, data, isAdmin) {
  const card = el("div", undefined, "entry");
  const info = el("div");
  info.append(el("strong", data.title || "Quiz"));
  info.append(el("div", `${data.exam || ""} • ${data.status || "pending"}`, "meta"));
  info.append(el("p", data.question || "", "muted"));
  const answer = el("p", `Answer: ${data.answer || ""}`);
  answer.hidden = true;
  info.append(answer);
  info.append(button(tr("Show answer","उत्तर दिखाएं"), () => { answer.hidden = !answer.hidden; }, "secondary"));
  card.append(info);
  const actions = el("div", undefined, "actions");
  if (isAdmin && data.status !== "approved") actions.append(button(tr("Approve","अप्रूव"), async () => {
    await updateDoc(doc(db, "quizzes", item.id), { status: "approved", reviewedAt: serverTimestamp(), reviewedBy: currentUser.uid });
    await loadWorkspace();
  }, "yes"));
  if (isAdmin) actions.append(button(tr("Delete","हटाएं"), async () => {
    if (confirm("Delete this quiz?")) { await deleteDoc(doc(db, "quizzes", item.id)); await loadWorkspace(); }
  }, "delete"));
  if (profile?.role === "student" && data.status === "approved") actions.append(button("Mark attempted", async () => {
    await setDoc(doc(db, "progress", currentUser.uid, "items", item.id), {
      itemId: item.id, type: "quiz", title: data.title || "Quiz", completed: true, updatedAt: serverTimestamp()
    });
    alert("Quiz progress saved.");
  }, "yes"));
  card.append(actions); return card;
}
async function loadWorkspace() {
  if (!currentUser || !profile) return;
  panel.replaceChildren();
  const head = el("div", undefined, "panel-head");
  const left = el("div");
  left.append(el("h2", tr("EduVault V4 Cloud Workspace","EduVault V4 क्लाउड कार्यक्षेत्र")));
  left.append(el("p", `Signed in: ${profile.name || currentUser.email} • Role: ${profile.role.toUpperCase()}`, "muted"));
  head.append(left, button(tr("Logout","लॉगआउट"), () => logoutUser(), "danger"));
  panel.append(head);

  if (profile.role === "admin") await renderAdmin();
  if (profile.role === "faculty") await renderFaculty();
  if (profile.role === "student") await renderStudent();
}
async function renderAdmin() {
  panel.append(el("h3", tr("Member approval and roles","सदस्य अप्रूवल और रोल")));
  const usersBox = el("div", undefined, "list");
  panel.append(usersBox);
  const users = await getDocs(collection(db, "users"));
  users.forEach(snap => {
    const d = snap.data(), row = el("div", undefined, "entry"), info = el("div");
    info.append(el("strong", d.name || d.email || snap.id));
    info.append(el("div", `${d.email || ""} • ${d.role || "unassigned"} • ${d.status || "not set"}`, "meta"));
    row.append(info);
    if (snap.id !== currentUser.uid) {
      const actions = el("div", undefined, "actions");
      const select = el("select");
      [["student","Student"],["faculty","Faculty"]].forEach(([v,t]) => {
        const o = el("option",t); o.value=v; if (d.role===v) o.selected=true; select.append(o);
      });
      actions.append(select, button(tr("Approve / Save role","अप्रूव / रोल सेव करें"), async () => {
        await updateDoc(doc(db, "users", snap.id), { role: select.value, status: "approved" });
        await loadWorkspace();
      }, "yes"));
      actions.append(button(tr("Reject","रिजेक्ट"), async () => {
        if (confirm(tr("Reject this account?","क्या इस अकाउंट को रिजेक्ट करें?"))) { await updateDoc(doc(db, "users", snap.id), { status: "rejected" }); await loadWorkspace(); }
      }, "delete"));
      row.append(actions);
    }
    usersBox.append(row);
  });
  panel.append(el("h3", tr("Pending study materials","अप्रूवल के लिए लंबित सामग्री")));
  const materials = await getDocs(query(collection(db, "materials"), where("status", "==", "pending")));
  if (materials.empty) showMessage(panel, tr("No pending materials.","कोई लंबित सामग्री नहीं है।"));
  materials.forEach(s => panel.append(materialCard(s, s.data(), true)));
  panel.append(el("h3", tr("Pending quizzes","लंबित क्विज़")));
  const quizzes = await getDocs(query(collection(db, "quizzes"), where("status", "==", "pending")));
  if (quizzes.empty) showMessage(panel, tr("No pending quizzes.","कोई लंबित क्विज़ नहीं है।"));
  quizzes.forEach(s => panel.append(quizCard(s, s.data(), true)));
}
async function renderFaculty() {
  panel.append(el("h3", tr("Submit study material for approval","अध्ययन सामग्री अप्रूवल के लिए भेजें")));
  const form = el("form", undefined, "form-grid");
  form.append(field(tr("Title","शीर्षक"), "v4MatTitle", "e.g. First Law of Thermodynamics"));
  form.append(field(tr("Exam","परीक्षा"), "v4MatExam", "UPPSC Polytechnic Lecturer"));
  form.append(field(tr("Subject","विषय"), "v4MatSubject", "Thermodynamics"));
  form.append(field(tr("Topic","टॉपिक"), "v4MatTopic", "First law"));
  form.append(field(tr("Resource URL (PDF / video / Drive link)","संसाधन URL (PDF / वीडियो / Drive लिंक)"), "v4MatUrl", "https://...","url"));
  const desc = el("textarea"); desc.id="v4MatDesc"; desc.placeholder="Short description"; desc.rows=3;
  const descWrap=el("label"); descWrap.append(el("span",tr("Description","विवरण")),desc); form.append(descWrap);
  const submit=el("button",tr("+ Submit material","+ सामग्री भेजें")); submit.type="submit"; submit.className="primary"; form.append(submit);
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const title=$("v4MatTitle").value.trim(), url=$("v4MatUrl").value.trim();
    if (!title || !url) return alert(tr("Enter title and resource URL.","शीर्षक और संसाधन URL भरें।"));
    await addDoc(collection(db,"materials"), {
      title, exam:$("v4MatExam").value.trim(), subject:$("v4MatSubject").value.trim(),
      topic:$("v4MatTopic").value.trim(), url, description:$("v4MatDesc").value.trim(),
      type:/\.pdf($|\?)/i.test(url)?"PDF":"Link", ownerId:currentUser.uid,
      status:"pending", createdAt:serverTimestamp()
    });
    alert(tr("Material submitted. Admin approval is required.","सामग्री भेज दी गई। Admin अप्रूवल जरूरी है।")); await loadWorkspace();
  });
  panel.append(form);
  panel.append(el("h3",tr("Create a quiz question","क्विज़ प्रश्न बनाएं")));
  const qform=el("form",undefined,"form-grid");
  qform.append(field(tr("Quiz title","क्विज़ का शीर्षक"),"v4QuizTitle","Thermodynamics practice"));
  qform.append(field(tr("Exam / subject","परीक्षा / विषय"),"v4QuizExam","UPPSC / Thermodynamics"));
  qform.append(field(tr("Question","प्रश्न"),"v4QuizQuestion","Write one question"));
  qform.append(field(tr("Correct answer","सही उत्तर"),"v4QuizAnswer","Write the answer"));
  const qsubmit=el("button",tr("Submit quiz for approval","क्विज़ अप्रूवल के लिए भेजें")); qsubmit.type="submit"; qsubmit.className="primary"; qform.append(qsubmit);
  qform.addEventListener("submit",async e=>{
    e.preventDefault();
    const title=$("v4QuizTitle").value.trim(), question=$("v4QuizQuestion").value.trim(), answer=$("v4QuizAnswer").value.trim();
    if(!title||!question||!answer)return alert(tr("Complete all quiz fields.","क्विज़ के सभी फ़ील्ड भरें।"));
    await addDoc(collection(db,"quizzes"),{title,exam:$("v4QuizExam").value.trim(),question,answer,ownerId:currentUser.uid,status:"pending",createdAt:serverTimestamp()});
    alert(tr("Quiz submitted for Admin approval.","क्विज़ Admin अप्रूवल के लिए भेज दिया गया।")); await loadWorkspace();
  });
  panel.append(qform);
  panel.append(el("h3",tr("Your submissions","आपके सबमिशन")));
  const ownM=await getDocs(query(collection(db,"materials"),where("ownerId","==",currentUser.uid)));
  ownM.forEach(s=>panel.append(materialCard(s,s.data(),false)));
  const ownQ=await getDocs(query(collection(db,"quizzes"),where("ownerId","==",currentUser.uid)));
  ownQ.forEach(s=>panel.append(quizCard(s,s.data(),false)));
}
async function renderStudent() {
  panel.append(el("h3",tr("Approved study library","अप्रूव्ड अध्ययन लाइब्रेरी")));
  const materials=await getDocs(query(collection(db,"materials"),where("status","==","approved")));
  if(materials.empty)showMessage(panel,tr("No approved study materials yet.","अभी कोई अप्रूव्ड सामग्री नहीं है।"));
  materials.forEach(s=>panel.append(materialCard(s,s.data(),false)));
  panel.append(el("h3",tr("Approved quizzes","अप्रूव्ड क्विज़")));
  const quizzes=await getDocs(query(collection(db,"quizzes"),where("status","==","approved")));
  if(quizzes.empty)showMessage(panel,tr("No approved quizzes yet.","अभी कोई अप्रूव्ड क्विज़ नहीं है।"));
  quizzes.forEach(s=>panel.append(quizCard(s,s.data(),false)));
  panel.append(el("h3",tr("My cloud notes","मेरे क्लाउड नोट्स")));
  const noteForm=el("form",undefined,"form-grid");
  noteForm.append(field(tr("Note title","नोट का शीर्षक"),"v4NoteTitle","Revision notes"));
  const body=el("textarea");body.id="v4NoteBody";body.rows=4;body.placeholder=tr("Write your notes here","यहाँ अपने नोट्स लिखें");
  const bw=el("label");bw.append(el("span",tr("Note","नोट")),body);noteForm.append(bw);
  const save=el("button",tr("Save cloud note","क्लाउड नोट सेव करें"));save.type="submit";save.className="primary";noteForm.append(save);
  noteForm.addEventListener("submit",async e=>{
    e.preventDefault();const title=$("v4NoteTitle").value.trim(),text=$("v4NoteBody").value.trim();
    if(!title||!text)return alert(tr("Enter title and note.","शीर्षक और नोट भरें।"));
    await addDoc(collection(db,"notes",currentUser.uid,"items"),{title,body:text,updatedAt:serverTimestamp()});
    alert(tr("Note saved to cloud.","नोट क्लाउड में सेव हो गया।"));await loadWorkspace();
  });
  panel.append(noteForm);
  const notes=await getDocs(collection(db,"notes",currentUser.uid,"items"));
  notes.forEach(s=>{const d=s.data();panel.append(el("div",`${d.title}: ${d.body}`,"entry"));});
  panel.append(el("h3",tr("My bookmarks","मेरे बुकमार्क")));
  const bookmarks=await getDocs(collection(db,"bookmarks",currentUser.uid,"items"));
  if (bookmarks.empty) showMessage(panel,tr("No cloud bookmarks saved yet.","अभी कोई क्लाउड बुकमार्क नहीं है।"));
  bookmarks.forEach(s=>{
    const d=s.data(), row=el("div",undefined,"entry");
    row.append(el("strong",d.title || "Saved material"));
    if(d.url) row.append(button("Open",()=>openUrl(d.url)));
    row.append(button(tr("Remove bookmark","बुकमार्क हटाएं"),async()=>{
      await deleteDoc(doc(db,"bookmarks",currentUser.uid,"items",s.id));
      await loadWorkspace();
    },"delete"));
    panel.append(row);
  });
  panel.append(el("h3",tr("My learning progress","मेरी पढ़ाई की प्रगति")));
  const progress=await getDocs(collection(db,"progress",currentUser.uid,"items"));
  showMessage(panel,`${progress.size} learning item(s) marked complete in cloud.`);
}
onAuthStateChanged(auth, async user => {
  currentUser=user;
  if (!user) { renderBase(tr("Please log in to access your secure team workspace.","सुरक्षित टीम कार्यक्षेत्र के लिए लॉगिन करें।")); return; }
  renderBase(tr("Loading account and role...","अकाउंट और रोल लोड हो रहे हैं..."));
  try {
    profile=await getProfile(user);
    if (profile.role!=="admin" && profile.status!=="approved") {
      renderBase(`Your account is ${profile.status || "pending"}. Contact the Admin for approval.`);
      return;
    }
    await loadWorkspace();
  } catch (e) {
    renderBase("Cloud workspace error: "+e.message);
  }
});

// Re-render cloud workspace after the shared Hindi/English toggle changes.
$("langBtn")?.addEventListener("click", () => setTimeout(() => loadWorkspace().catch(e => renderBase(e.message)), 0));
