# Chayya LMS • web application and PC demo

Start with [the public Chayya LMS homepage](https://campus-life-independent.web.app) or [your founder checklist](FOUNDER.md). The homepage offers account creation, login and school setup requests. School access requires a verified account, an active subscription and the owner's approval. Existing Campus Life data and backups remain compatible. See [PROGRESS.md](PROGRESS.md) for release history.

## PC demo

This build is for a student demonstration with fictional data. You can try it without a credit card, model download, Google login or public website.

## Open it on Windows

1. If using the ZIP, extract it to a short path such as `C:\CampusLife`. Keep the folders together.
2. Double-click **Start Campus Life.cmd**. Leave its window open. If a preview is already running, use that one.
3. Open [Campus Life on this computer](http://127.0.0.1:4321/). Use **Explore the demo** if the sign-in screen appears. The first visit usually opens a sample student dashboard.
4. Open **Campus Learn**. Try **Stack trace · practice**, then **Open workspace**. The text autosaves. Look for the saved version before leaving.
5. To see the lecturer side, select **Demo → Lecturer → Campus Learn**. To start with fresh examples use **Demo → Reset to fresh demo**. The guide below shows how to do this in two windows at once.

Keep the exact 127.0.0.1 address. The server checks that requests come from its own address. Opening index.html directly will not start it. A desktop or phone-sized browser window on this laptop works. A phone on Wi-Fi needs the separate protected network setup in [the engineering guide](GUIDE.md).

If the launcher cannot find Node, install [Node.js 24 LTS](https://nodejs.org/en/download) and open the launcher again. With a terminal in this folder, the equivalent local command is `node dist/server.mjs`. The compiled build already includes its web dependencies. To stop a launcher you started, press Ctrl+C in its window.

## What you have

- A shared local server, responsive web app, original DayFlow interface and Android and iOS development projects. The mobile projects are offline practice builds. They have not been installed on a phone.
- A separate Firebase project, **campus-life-independent**, for email and Google sign-in. This project's live settings exist only in the founder's working folder. The launcher uses them when `.local/owner.env` exists. The portable ZIP starts with local sign-in and an empty local database. Its temporary practice code appears in the server window. That code only works on the PC server. A demo needs neither real email nor a password.
- School records, work, notes, files, messages and simulated orders stay in the local database. The installation does not connect to the original developer's cloud. The PC demo has no real payments, live campus tracking or hosted generative model.
- **Use sample data only.** Demo users can switch roles. Do not upload private records, ID documents or links containing credentials. The sign-up form in live Firebase mode can send a real verification email.

## Run a short demonstration

1. Open **Demo → Use a second browser**. Copy the link into a private window on this same computer within 15 minutes and select **Lecturer**. Leave the original window on **Campus Learn** as Student. Normal tabs share cookies, so use a private window or different browser. Anyone with the link during that window can access the fictional sandbox.
2. In the lecturer window choose **Campus Learn → New assignment** in Data Structures. Enter a title and instructions, choose tomorrow's date and publish. The student receives the assignment. Check Calendar and DayFlow for the deadline. Close open dialogs to let pending updates appear.
3. As lecturer choose **Share material**. Add a title and the sample text “Recursion uses a base case to stop.” You can attach a small text PDF. On the student side click **Study in Studio** on this material. Ask “What does recursion use?” and press **Find answers**. Click the page number to inspect the original passage. This is exact text search. Try a term missing from the text to see the no-match response.
4. Write a response in the assignment workspace. Preview it, wait for **Text saved**, then submit. The lecturer can evaluate a separate copy, add highlights with `==text==`, save draft feedback, return for revisions or publish the score. The student can compare the original and reviewed copy under **View work**. Try the timed practice quiz separately.
5. In **Leave planner**, compare a missed class against your target. In **Connect** select the assigned mentor and send a fictional message. Switch the other window to **Mentor** and open the corresponding mentee.
6. In **Campus map** find 407. Try **Explore calibration grid** and turn left or right. **Save floor** shows the size before you keep the text map. Open **Storage** to read or remove it. The floor layout and calibration grid are illustrative.
7. Place a practice order for one Masala dosa. The sample discount reduces ₹60 to ₹54. Choose a future pickup. In the other browser select **Canteen staff**. Start preparing and mark it ready. As student open **Pickup QR**. Staff can verify the pickup using the displayed token. The same order cannot be collected twice. No money changes hands.
8. In **Campus Lab** run the sorting example or build a truth table. Switch the second window to **University admin → Operations** to see aggregate activity. **Super-admin** shows simulated fees. The demo has six switchable identities. Other role workflows use assigned accounts.

The in-app **Profile → Personal backup** covers personal planner records. It excludes files, login details and shared institutional history. Only restore a trusted file from this version. It replaces existing personal entries. For a full database snapshot, see [backup and recovery](GUIDE.md#backup-and-recovery).

## Continue development

- [Progress, tests and next tasks](PROGRESS.md) and [phases](ROADMAP.md)
- [Engineering guide](GUIDE.md) for local development, Firebase, optional AI, mobile builds, security, storage and deployment
- [Source audit](AUDIT.md), [third-party software](THIRD-PARTY.md) and [full 72-section specification](MASTER.md)

The founder's later instruction to use a separate new Firebase project overrides the older project ID printed in the master specification. Keep the original source and the working database private. Do not publish this ZIP as a public website.
