# Campus Life source audit

Reviewed the full 2,031-line HTML attachment, SHA-256 50DF4D6119F35A72F505F838C4CDDBA6133840A25320B1F8052668900D34C9D7. Both December 19 briefs give the same scope. The later 72-section master specification is preserved in MASTER.md. The upstream licence is still missing. Preserve the attribution and obtain the original terms before public distribution. No licence grant is inferred here.

## Independence boundary

- Lines 1941–1989 load Firebase JS 10.12.2 from gstatic, esm.sh or jsDelivr. Two app instances use the same unrelated project. The embedded web configuration names a project, auth domain, storage bucket, messaging sender, web app and API key. The second app is called gdata. Keep the original as offline text. Never open it as an app, run against its project, reuse its config or import its records.
- Firebase email registration, sign-in, reset and profile updates are coupled to Firestore. Collections are users (profile and full appData), students (directory), records (marks and attendance), timetable, exams and orders. Listeners run across collections. No rules are attached, so actual permissions are unknown. No bucket operations, Functions, App Check or messaging implementation was supplied.
- Lines 1990–2029 request Classroom courses, own coursework, announcements, Gmail read and Calendar read together via Google popup. They read submissions, calendar events and email metadata and auto-copy tasks. Tokens are stored in session storage, seen IDs in local storage. Reconnect only through the owner's OAuth client with separate consent for each service. Use synthetic fixtures until then.
- Lines 8–9, 1377–1424 and 1865–1912 load Google Fonts, send unmatched questions to Wikipedia, optionally forward history to an arbitrary endpoint and call Gemini, OpenAI and Anthropic directly. Provider keys can end up in browser storage, backups and server appData. Replace these with explicit opt-in and server secrets. Never copy old secrets.

## Findings by feature

- Lines 177–643 contain 21 pages. Preserve the student tools, mentor mail drafts, file handling, sample map and three role workflows. The F Block layout and menu prices are illustrative. No verified building or commercial data was supplied.
- Lines 644–1291 contain reusable forms, planners, schedule, campus contacts, routines, budgeting, metro tracking, grades, attendance, CIE and charts. Some HTML attributes interpolate untrusted strings. Inline event handlers and dynamic arithmetic evaluation make strict script controls harder. A student can edit displayed staff rows. Separate official data from personal entries.
- Lines 1292–1540 contain the local knowledge base, tutor, files, appointments and profile. The same IndexedDB store serves every user. The profile is editable, so it cannot authorize activity. Keep files scoped to the signed-in account. Avoid sending notes or questions off device by default.
- Lines 1541–1748 contain local password and session handling, reset, backups, startup and notifications. Server failure changes the trust model to a local account. A backup has only two array checks before replacing state. A delayed save can outlive a sign-out. Notifications render unescaped messages in shared storage. Validate data, isolate sessions, and reject conflicting writes.
- Lines 1749–1864 contain the F Block navigation, cart, lecturer and kitchen desks. Staff codes ship in the browser. The client selects role, price, order number and status. Records use global queries and the marks display fabricates yesterday's date. Use server membership, tenant boundaries, transactions, authoritative pricing and real assessment dates.
- Lines 1913–1939 add a second timer, homework list and navigation wrapper. Study hub minutes and dashboard minutes use different stores. Consolidate totals and ensure tasks without dates are handled consistently.

This is a static review of the supplied code. No prior cloud service was contacted or assessed.

## DayFlow and checkpoints

The original local DayFlow 1.1 archive was available in the earlier founder workspace from December 12. Its SHA-256 was 2A8C8B672AD3B811DA8866E6ADEA4231039F72DDA1EA2FD8AA3ECD365BAF8808. DayFlow/ retains the desktop source and tests. A CommonJS package boundary allows the original tests to run inside this ES module project. The original host uses Windows Forms, C# and WebView2. The web build copies the UI, adapts its host requests and links authorized campus items to the calendar. Desktop data, background tasks and credentials are excluded.

The pre-integration local checkpoint work/baseline-before-master.zip has SHA-256 7EB2D3BAB61403C741A464D58B43F0C90F600F0E155703535AA644464732DEC0. The original HTML and this checkpoint stay outside the release. MASTER.md has SHA-256 A5C9D3F7ECC4E20FE93CBD3CEC5AF19293E2A7DC22FA112A38DA0A036BBF17B3. Follow the founder’s explicit choice of a separate new Firebase project wherever a previously pasted ID conflicts.
