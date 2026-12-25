# Engineering and operations guide

## Subscription access

The cloud Owner portal is opened with `/#owner`. `client/subscriptions.js` provides forms for schools, manual payment notes, renewal dates, approvals and access requests. Ownership comes from the existing private/access.ownerUid record. Selecting a portal never grants an owner role. The database rules implement the same authorization as the screens.

School records live in schools, email approvals in approvals, and requests in schoolRequests. Immutable campusMembers records for new customers copy their verified approval. Each section's parent record identifies its school. A school subscription must be active and have an expiresAt later than the database request time. A revoked approval or mismatched membership denies access. Membership transfers require a reviewed migration. Do not edit an approval's school or section expecting an existing planner to move.

The live Firebase project allows account creation for requesting access. Account creation alone grants no workspace permissions. The legacy ownerOnly field remains true to protect old memberships. Licensed school memberships are checked separately. Auth rules, membership grants and subscription dates must be tested with the emulator when modified. The test/cloud-check.mjs workflow covers both legacy access and paid-school access.

## Appearance and phone performance

The login portals and student dashboard use the local illustration in `web/quad.svg`. The shared styles in `web/style.css` add depth to buttons, panels, icons and menus. The DayFlow planner has matching effects in its own stylesheet. There is no new rendering library or background animation loop. The original Campus map remains in place.

The entrance and hover effects require a fine pointer, hover support, a screen wider than 800 pixels and no reduced-motion preference. Devices reporting data saver, at most four logical processors or at most 4 GB of memory skip the new transitions. The operating system's reduced-motion setting also works. Menu sheets load on approach to the screen. Browsers without visibility detection use the original full set of images.

For the next performance check, try a physical low-end Android phone on mobile data as well as desktop. Check cold startup, opening and scrolling the menu, returning to a running timer and enabling reduced motion. Compressed file sizes alone cannot measure how fast a specific device responds.

## Canteen menu

Students can open **Canteen** and pick a section or search by dish. Search also matches section names. Choose **All dishes** to reset the filter. Staff can use **Order desk → Manage menu** to mark an item sold out or restock it. Kitchen specials are separate from the printed menu. A dish that is sold out cannot be ordered. The existing orders and their preparation times remain above the menu.

The 170 entries in `src/canteen-menu.js` follow the supplied board. Each entry has its own illustration on one of seven image sheets in `web`. These are illustrative servings. Check portion sizes, recipes and prices with the canteen before accepting real orders. The separate PC demo starts with a sample stock of 20 per dish. It remembers edits and stock changes when restarted. The hosted kitchen uses a simple available or sold-out switch.

The hosted campus reads its menu from Firestore. Each record has a stable ID, such as `board-savoury-1`. Keep those IDs stable when revising dishes. `tools/menu-board.mjs` prepares only missing records for an authenticated operator. It refuses conflicting titles, sections or prices and leaves existing stock unchanged. The PC app installs the board once per school. Clearing the old practice orders was a one-time action. New orders continue to appear in history.

## Canteen preparation time

Open **Order desk** as canteen staff. On a received order, choose a rough cooking time or leave **No estimate**, then select **Start preparing**. The student's **Canteen → My orders** shows elapsed minutes and seconds and, when supplied, an approximate remaining wait. If the estimate passes, the order stays in preparation. **Mark Ready** stops the timer. Collection leaves the final cooking time unchanged.

The PC app and the Firebase site use the same display. Each screen counts from the recorded start using its own device clock. A refresh, a background tab or a late visit does not restart preparation. No database writes happen on timer ticks. For accurate elapsed time, keep devices on automatic date and time. The final duration uses both recorded timestamps. Older completed orders without a recorded start show only their status.

## How the pieces fit

The browser displays records returned by one Node process. Two signed-in people using the same process and fictional campus see the same school activity. The server checks permissions, computes order prices, manages stock and assigns immutable submission versions. Starting a second server with another database creates a different campus.

| Path | Responsibility |
| --- | --- |
| web, client/main.js, ui.js, forms.js | Shell, accessible labels, local font, search, forms, dialogs, theme, role navigation and updates |
| client/academic.js, personal.js | Dashboard, student and lecturer tools, CGPA, budgets, travel, wellbeing and reminders |
| client/learn.js, quiz.js, src/drafts.js | Classroom, enrolment, attachments, text workspace, drafts, review history, quizzes, leave planner and calendar |
| DayFlow, build-dayflow.mjs, client/dayflow.js | Original personal workspace, its tests and a local bridge from the original interface to the signed-in app |
| client/studio.js, learning.js, src/retrieval.js, gateway.js | Text extraction, matching passages, flashcards, tutor and optional local inference |
| client/services.js, campus.js, panorama.js, extra.js | Messaging, mentor, requests, resources, placement, administration, reservations, food, navigation, labs and storage |
| src/server.js, firebase.js | HTTP, sessions, login provider, host checks, TLS, stream and request limits |
| src/schema.js, domain.js, flows.js, seed.js | Validated records, transactions, authorization, class and service workflows, sample data |
| client/device.js, mobile/ | Device-local SQLite, IndexedDB snapshots and Capacitor native projects |
| dist/, test/, tools/ | Compiled app, evidence checks and private snapshot utility |

### Database and API

Node uses SQLite in WAL mode. Server startup creates missing tables. Make a snapshot before changing schema or identity mode. There is no general upgrade framework yet.

| Tables | Contents |
| --- | --- |
| schools | University ID, local or unique demo realm, branding and plan JSON, creation time |
| users, identities, auth_source | Unique email, university and roll number, primary role, optional local salt and password hash, Firebase UID mapping and provider lock |
| sessions, active_roles, extra_roles, suspended | Session digest and expiry, selected and granted roles, suspension flag |
| docs | UUID, university, owner, record kind, JSON body, version and update time. Private and shared types are described in schema.js. Workflow types are checked in flows.js |
| files | UUID, owner, university, tag, filename, photo flag and bytes |
| requests | Per-user order retry key and order ID. OneStop requests use the request kind in docs |
| audit | Actor, university, action, target and time. Used for change detection. It is neither immutable against the database operator nor a comprehensive access log |

The browser calls the same origin. GET /api/state loads the authorized view. GET /api/stream sends a revision signal when an audited action changes the school. Clients fetch a fresh authorized view and defer rendering during active editing. An eight-second fallback checks for changes if the stream disconnects. A session ending or changing roles requires reloading. Writes use JSON POST with an origin check and the active account ID. The session cookie decides who is signed in. /api/write and /api/delete handle ordinary entries. /api/flow/* controls classroom, review, messaging and service actions. /api/order and /api/status update orders. /api/file/<id> checks access on every read.

Draft text is held in the open editor until acknowledged. Interrupted saves retry while the editor stays open. A retry for identical content and version can be acknowledged again. A different stale change is refused. Export a Markdown copy before leaving or resolving a conflict. Attachments and final submissions require an explicit action. Closing the browser, losing power or losing a session can lose unacknowledged text. Reopen after a lost submission response and inspect history first.

## Accounts and access

- A sandbox has synthetic users and a separate realm. Demo role switching and invitations cannot grant access to ordinary accounts. Invitations live in memory for 15 minutes. Demo schools over 24 hours old are purged at server startup or a later demo entry. Do not put important work there.
- Local signup creates a student with a password of 12–128 characters. Passwords are hashed using Node scrypt. Firebase public signup is disabled. The protected PC instance requires the owner email and a code. PC enrolment uses the email/password provider. Email verification does not prove university membership.
- The server issues an eight-hour HTTP-only, SameSite Strict cookie, with Secure for HTTPS. The API checks suspension and membership. Signing out, suspending an account or changing its assignments revokes affected local sessions. A change made directly in Firebase is checked on subsequent sign-in. Instant remote revocation is still required for rollout.
- Students manage their own records and can read enrolled materials. Lecturers control their own classes, publish grades and see student submissions. A mentor sees assigned students. The kitchen sees orders and stock. The pickup token is withheld from kitchen views. Administrators manage their university and service requests. Management receives aggregate operations. Super-admin maintains university settings in the same realm. Librarian, lab administrator, placement officer, exam administrator, coordinator and alumni have narrower workspaces. See PROGRESS.md for limits.
- To bootstrap a trusted operator, register the intended account in the chosen mode, verify its ownership and stop the server. In a private terminal run `node --env-file=.local/owner.env dist/server.mjs grant VERIFIED_EMAIL super` with the actual verified account email. Omit the env flag for the default local database. This changes the primary role, clears additional roles and ends the account's sessions. No elevated founder login was created automatically. Never give this command or access to the database to an untrusted user.

## Rebuilding and testing

Use Node 24 with npm in this project directory. The supplied compiled server runs without npm. When editing source, rebuild before testing because integration tests import the compiled server.

```text
npm ci
npm run build
npm test
npm start
```

Run only one server per address. `npm start` uses local mode unless environment variables are already set. The Windows launcher checks for Node on PATH and an installed Codex runtime. Run `"Start Campus Life.cmd" --check` in Command Prompt to check syntax and runtime availability. Use a recent Chromium browser with WebAssembly, IndexedDB and JavaScript modules. The browser demo in README.md doubles as a manual end-to-end test. Automated tests create temporary or in-memory data.

### Firebase

Use the founder-owned [Campus Life Independent project](https://console.firebase.google.com/project/campus-life-independent/overview). The owner verified in the console was the designated personal Google account. The separate university identity is intended for academic testing only. Do not use any previous project key. The web registration is Campus Life Web. Check **Authentication → Sign-in method → Email/Password**. Verification and password reset messages use this provider.

For another private checkout, copy .env.example into .local/owner.env. Set CAMPUS_OWNER to your exact approved email and CAMPUS_ACCESS_CODE to your private campus code. Set CAMPUS_AUTH to firebase and CAMPUS_DB to .local/independent.sqlite. Under **Project settings → General → Your apps → Campus Life Web**, copy the web configuration apiKey into CAMPUS_FIREBASE_WEB_KEY. Keep that file private. The app never needs a service-account file. Start with `node --env-file=.local/owner.env dist/server.mjs`. The server checks the configured project number and domain before authentication. The REST flow is documented in [Firebase Authentication REST](https://firebase.google.com/docs/reference/rest/auth) and [Firebase API keys](https://firebase.google.com/docs/projects/api-keys).

For isolated tests install the [Firebase Emulator Suite prerequisites](https://firebase.google.com/docs/emulator-suite/install_and_configure), including a compatible JDK and Firebase CLI. Run `npm run emulators`. This uses demo-campus-life, starts Auth on 9099, Firestore on 8080, Hosting on 5080 and Storage on 9199, runs test/firebase-check.mjs plus test/cloud-check.mjs and shuts down. For manual tests run `firebase emulators:start --project demo-campus-life --only auth,firestore,storage` and start the server in another terminal with CAMPUS_AUTH=emulator and CAMPUS_DB=.local/emulator.sqlite. Open the verification URL printed by the emulator locally. No real emails are sent in emulator mode. Never share those logs. Use a different database file per identity source.

The default alias is demo-campus-life. The owner alias is campus-life-independent. The hosted site uses Firebase Authentication and Cloud Firestore directly. The PC edition continues to store data in SQLite. Cloud Storage rules remain closed. No hosted uploads.

### Owner-only web release

Use Node 24 and npm ci, then npm run build, npm test and npm run emulators. Firebase CLI 16, a compatible JDK and downloaded emulator binaries are required for the last command. A role test uses only the synthetic demo-campus-life project. A shorter timeout for local long polling resolved the observed three-tab emulator delay on retest. Test again across physical devices before a pilot. Check that your CLI account is the owner. For an approved re-release use `firebase deploy --project campus-life-independent --only "firestore:rules,hosting"`. The public directory must be dist/hosted. Review its files first. No server source, private config, logs or databases should be present. Roll back Hosting through its release history. Rules are a separate release. Restore only reviewed rules retaining the owner lock.

The public website reads its own reserved Hosting configuration and checks the expected project and web app ID. The owner-only policy is in private/access with ownerOnly set to true and ownerUid matching the verified founder identity. The code digest is in private/entry. A server rule checks a per-login proof and the operator-controlled campusMembers record before any read or change. The digest and proof documents are unreadable by web users. The short code is supplementary. Each login creates a small grant document. Define cleanup before scaling. Keep the operator's CLI, Gmail recovery and two-step verification private.

The operator helper tools/approve.cjs requires Firebase CLI libraries and the owner login. It checks IAM, refuses other addresses under the lock, cannot override roles and sends no invitations. Leave the roster unchanged. Never share .local, Firebase debug output or service credentials. The cloud application uses a single pilot section per account. Multi-school use requires explicit institution boundaries before enabling other accounts.

Google tools link out until terms and access are approved. For a future authorised activation review src/google-data.js, the enabled set in client/cloud-tools.js and the OAuth consent screen, scopes, test accounts and provider configuration. Do not add billing. Keep Gmail metadata in memory and use fictional classroom records during testing.

### Configuration

| Variable | Purpose |
| --- | --- |
| CAMPUS_PORT | Defaults to 4321 |
| CAMPUS_AUTH | local, emulator or firebase |
| CAMPUS_DB | Private SQLite path. Default .local/campus.sqlite |
| CAMPUS_FIREBASE_WEB_KEY | Needed only in firebase mode |
| CAMPUS_AI_PROVIDER, CAMPUS_AI_MODEL | Optional local inference service and exact installed model identifier |
| CAMPUS_LAN_IP, CAMPUS_TLS_CERT, CAMPUS_TLS_KEY | Optional private network IP, matching certificate and private key file paths |
| CAMPUS_MODULES, CAMPUS_MOBILE | Optional developer paths for dependencies and the mobile project. Normal builds use node_modules and mobile |

### Optional AI

Studio ranks matching sentences, shows up to four passages and lets the reader inspect their source page. No matching passages means no answer. PDFs support the first 20 text pages, up to 40,000 total characters and 30,000 per page. TXT input uses up to 30,000 characters. Scans need OCR. Make flashcards produces practice prompts from text. Narrated reading needs a local English system voice.

For optional generation, run a trusted local model already licensed for this purpose. Set CAMPUS_AI_PROVIDER to ollama for a local chat service on 127.0.0.1 port 11434 or compatible for a local chat-completions service on port 1234. Set CAMPUS_AI_MODEL to the exact model name and restart Node. Selecting **Explain** sends the question and up to four matching excerpts to that service. Check the operator's model logging policy first. Keep the variables unset for the base demo. The gateway rechecks source access, restricts requests to five per minute per user, accepts two simultaneous jobs, times out after 22 seconds and holds up to 50 results in memory for five minutes. Verify any explanation against the extracts. Only a test provider has been exercised. No weights or paid API calls are included.

## Backup and recovery

For the default local database, run `node tools/snapshot.mjs backup`. For the founder configuration run `node --env-file=.local/owner.env tools/snapshot.mjs backup`. The tool checks database integrity, copies a live SQLite database to a new file under .local/backups, removes login sessions from the copy and verifies it again. Treat all copies, including any failed output, as sensitive. They may contain messages, personal entries, local password hashes and file bytes. Only keep verified copies in encrypted private storage.

Restore a trusted snapshot to a **new file** with `node tools/snapshot.mjs restore .local/backups/NAME.sqlite .local/recovered.sqlite`. Replace NAME with the printed backup filename. Stop the current server, point CAMPUS_DB at the recovered file while retaining the same identity source and restart. Check a test sign-in and open a saved record. Switch back to the original database if necessary. External sign-in identities and browser-only downloads are outside the snapshot. There is no automatic backup schedule.

## Mobile and networks

Install dependencies for both folders, then run from the root folder as follows.

```text
npm ci
npm ci --prefix mobile
npm run mobile
cd mobile
npx cap sync
```

Use `npx cap open android` on a machine with Android Studio and SDK. Use `npx cap open ios` on a Mac with Xcode. Check identifiers, artwork, native permissions, signing and device storage on actual hardware before distribution. These projects use Capacitor 8.7.1, app.campuslife.independent and bundled assets. Android backup is disabled. The browser equivalent uses SQLite in WebAssembly with an IndexedDB snapshot. It is single-device practice, with fictional identities and no cloud transfer. Do not treat device role switching as an authorization boundary. Use a single instance. Resetting the offline demo replaces the snapshot.

For a shared phone test, an operator must configure the three LAN variables for a private IPv4 address with a matching certificate trusted on each device. Connect through HTTPS on that address and port. Never bypass trust warnings. The default HTTP address is limited to this computer. No firewall settings have been changed. Actual LAN testing is pending.

## Deployment and cost boundary

Keep dist/web and the Node server local. Only dist/hosted was designed for the independent Firebase site. A future deployment of the full PC backend needs a reviewed HTTP origin and trusted proxy configuration, TLS, a persistent application database, a private file store, session revocation, managed secrets, backups, monitoring and an abuse response process. First deploy a separate staging environment with synthetic data. Validate direct API permissions, class isolation, role changes, file downloads, stream reconnects, rollback and load under the expected concurrency. Only then consider a limited pilot. The current host check accepts only the chosen loopback or private IP. Do not remove it to publish the site.

Spark is the current no-cost plan. No billing or live payments were enabled. [Firebase plan overview](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans). A planning example for a future database with 100 daily users at 40 reads and 10 writes each would be 4,000 reads and 1,000 writes per day before extra listener traffic, rules and retries. Compare to the [Firestore pricing and quota page](https://firebase.google.com/docs/firestore/pricing). At 30 MB per user, 100 fully used file allowances could consume 3 GB before backups. Cloud Storage requires the Blaze billing plan under [Firebase’s Storage changes](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024). These figures are a planning scenario. The local pilot incurs no metered campus database or AI usage. Region, transfer, server compute, storage, verification traffic and monitoring must be priced before requesting any billing change.

## Security and scaling priorities

Use fictional data until roster verification, section boundaries for marks and schedules, retention, deletion, consent, incident handling, upload scanning, encryption of stored data and independent review are in place. Local operators can read SQLite. Messages lack end-to-end encryption. The school-wide directory, unverified university choice and ID fields are unsuitable for a real registrar. Public access would need limits by principal, origin and network. The current limits are per-process. Backups and exports need clear handling rules. Payment, identity, emergency, biometric and exam controls must be verified separately.

The service currently reads a school view into memory, filters by authorization and refreshes on changes. This fits a small demo. Replace full refreshes with paginated permission-filtered queries and per-user change streams, add indexes and migrations, move file bytes to protected object storage, use shared rate limits and queues, and profile memory and latency with realistic enrolment sizes. Separate personal and academic retention rules. Preserve the shared API contract if university-managed hosting replaces the local service.
