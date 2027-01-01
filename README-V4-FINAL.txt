# EduVault Version 4 — final package

This package keeps the existing V3 study workspace and adds the Firebase cloud team workspace.

## Features

### Existing V3 features retained
- Hindi / English interface
- Study dashboard, exam / subject / topic library and search
- Local PDF, video and image preview
- Local bookmarks and completion tracking
- Study planner, notes and flashcards
- Offline practice-question prompt generator (not a connected AI model)
- JSON backup and restore
- Installable PWA and offline app shell

### V4 cloud features
- Firebase email/password login
- Student self-registration with pending Admin approval
- Admin member approval and Student / Faculty role assignment
- Faculty submission of material links and quiz questions for approval
- Admin approval / rejection of team content
- Student access to approved material links and quizzes
- Cloud bookmarks and learning-progress records
- Student cloud notes
- Firestore role-based access rules

## Important free-plan limits

- Shared cloud content uses Firestore. The app does not upload PDF/video files into Firebase Storage.
- For team-shared PDFs/videos, Faculty should paste a shareable HTTPS link (for example, a correctly permissioned Google Drive link) into the resource URL field.
- Direct file uploads in the older V3 Library remain local to that browser/device. They are not shared with the team.
- The built-in quiz generator in V3 creates offline revision prompts; it is not generative AI. A real AI model/API normally needs a separately configured service and may have costs.
- Firebase quotas and plan rules can change. This build intentionally avoids Firebase Storage and paid AI APIs.

## Files and GitHub Pages

Upload the CONTENTS of this folder to the root of the existing GitHub Pages repository:
- index.html
- app.js
- firebase-auth.js
- v4-dashboard.js
- style.css
- manifest.json
- sw.js
- icon-192.png
- icon-512.png
- firestore.rules (reference file; not served/used by the app)

Keep your existing V3 `main` branch unchanged. Apply these files to the `version-4` branch only.

## Firebase setup — required one-time step

1. Open Firebase Console → Firestore Database → Rules.
2. Replace the rules with the complete contents of `firestore.rules`.
3. Click Publish.
4. Confirm Authentication → Sign-in method → Email/Password is enabled.
5. Confirm Authentication → Settings → Authorized domains contains `gahlaut1994.github.io`.
6. The existing Admin Firebase Auth account must have a Firestore document at `users/{ADMIN_UID}` with at least:
   - `email`: admin email
   - `name`: Admin
   - `role`: `admin`
   - `status`: `approved` (status is optional for Admin in this app)
7. Open the deployed app with `?v=4` and sign in as Admin.

## Add team members

- Faculty/Students open the app and choose **Register as Student** for a student account. The account is pending until Admin approves it.
- To create a Faculty account, first create that account in Firebase Authentication (Email/Password), then create a Firestore document at `users/{that user's UID}` with `name`, `email`, `role: faculty`, `status: pending`. Admin can then approve and assign Faculty.
- Admin can approve student registrations and assign Student or Faculty roles from Team & Admin → Cloud Workspace.
- Never give anyone the Admin role unless they are trusted.

## Deploy and refresh

1. Download this ZIP and extract it on your device/computer.
2. In GitHub, select the `version-4` branch.
3. Upload/replace the listed app files in the repository root. Do not upload the outer folder as a nested folder.
4. Commit the changes and wait for GitHub Pages to finish deploying.
5. Open `https://gahlaut1994.github.io/eduvault/?v=4` in Chrome.
6. If an old screen is cached, close the installed PWA, open the URL in Chrome, refresh, then reopen the PWA. The service worker cache name is `eduvault-v4-cache`.

## Data safety

Before replacing files, export a V3 JSON backup from Settings. Local PDF/video attachments are stored separately in browser IndexedDB and are not included in the JSON backup. Keep original files separately. Do not clear Chrome site data unless you have backed up both records and original attachments.

Firebase web configuration in `firebase-auth.js` is the normal public client configuration. Never add Firebase service-account JSON, private keys, passwords, or admin tokens to this repository.
