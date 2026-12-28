EDUVAULT VERSION 3.0 - FREE LOCAL-FIRST PWA

WHAT'S NEW
- Dashboard with material count, completion percentage, pending tasks and bookmarks
- Study library with Exam / Subject / Topic organization, search and filters
- PDF preview, video player, image preview and external links
- Bookmarks, completion tracking and local approval queue
- Study Planner with due date and priority
- Quick notes, offline practice-question prompts and flashcards
- Hindi / English interface
- JSON backup and restore for records, tasks, notes and flashcards
- PWA manifest, offline cache, install prompt
- Keeps Version 1/2 record key and IndexedDB file store for upgrade compatibility

IMPORTANT LIMITATIONS
This build is local-first. Data stays in the browser/device. It does NOT yet provide secure multi-user login, shared cloud storage, real remote admin approval, or a connected generative AI model. Team and cloud setup pages explain the next backend steps. Do not treat local approval as security.

UPGRADE FROM VERSION 2
1. Keep a copy of your V2 JSON backup and original PDF/video files.
2. Extract this ZIP.
3. Upload the CONTENTS of the EduVault_Free_App folder into the ROOT of your GitHub Pages repository, replacing old files.
4. Ensure icons are inside an 'icons' folder (icons/icon-192.png and icons/icon-512.png).
5. Commit changes, wait for GitHub Pages deployment, then open https://YOUR-USERNAME.github.io/YOUR-REPO/?v=3
6. If old content remains, close the app and reopen the URL with ?v=3. The service worker cache is now eduvault-v3-cache.
7. Import your V2 JSON backup from Settings. V2 attachments are not in JSON; re-upload original PDFs/videos if the site data was cleared.

GITHUB PAGES STRUCTURE
index.html
app.js
style.css
manifest.json
sw.js
icons/icon-192.png
icons/icon-512.png

CLOUD BACKEND ROADMAP (FIREBASE)
For actual team use (5-10 members), configure Firebase Authentication, Firestore and Storage. Create roles (admin/faculty/student), enforce role-based Firestore and Storage Security Rules, restrict uploads by file type/size, and test with separate accounts. Do not expose admin privileges in client-side code. This V3 ZIP is the front-end/local foundation; cloud sync requires a separately configured backend build.
