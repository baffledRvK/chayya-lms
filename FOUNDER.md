# Founder checklist for Chayya LMS

## Homepage and search discovery

Share https://campus-life-independent.web.app. It opens the Chayya LMS welcome page with Create account, Log in and Request school setup. The address stays the same as the earlier Campus Life site. A name typed into a search engine does not act as a direct website address. Search Console ownership is verified with your Gmail, the sitemap has been submitted, and Google URL Inspection reports the homepage is indexed. New branding can take time to appear in search results. Keep the Google verification tag in welcome.html when editing the page.

## Approve subscription customers

Open [Owner portal](https://campus-life-independent.web.app/#owner) and sign in with rohanvkalose@gmail.com. Only the verified account recorded as the project owner can manage subscriptions. The rest of this document includes earlier pilot guidance.

1. Agree on your fee and collect payment separately. In **School subscriptions**, enter the institution, plan, renewal date and payment reference. Select **Active — payment confirmed** and save. Dates run through the selected day in India time.
2. In **Approve a person**, enter their exact email, name, school, class section and role. Approve each student, lecturer and canteen staff member. Classmates and their lecturer use the same section. Canteen orders are shared only within that assigned section.
3. Give customers the [website link](https://campus-life-independent.web.app). They can create an account, verify their email and request access. After approval they sign in with their assigned portal. Approved school users leave the founder code empty.
4. Use **Edit / renew** to extend access or suspend a school. Use **Revoke** to remove a person's access. Expiry, suspension and revocation are enforced by the database. Records are retained. People who already downloaded or viewed data retain those copies.
5. The owner sees access requests and a history of subscription changes. Refresh the lists when checking new requests. A single email has one assigned workspace in this version. Changing its school, section, role or name needs a reviewed membership transfer and is not offered by this form.

This version records manual payments and expiry dates. It does not collect money, send invoices, verify a receipt with a bank or renew subscriptions automatically. No paid backend service was added. Firebase billing settings were left unchanged. The direct billing-status API returned 403 during release verification. Free-plan quotas still apply.

## Try your private pilot today

1. In Chrome or Edge, open the [student portal](https://campus-life-independent.web.app/student). Enter the campus code you chose and select **Continue with Google**. Choose your personal Gmail that owns the project. Your Google password belongs only in Google's sign-in window. Never send a password, reset link or verification code to someone helping you.
2. If the first sign-in needs a password, enter that same email and use **Set or reset password**. Follow the Firebase email, verify the address if prompted, then sign in again with your campus code. No password was assigned for you.
3. Add a fictional task such as “Read chapter 2”. Sign in with the same account on a second device. Change the task on the first and confirm the second updates without a refresh. Keep both windows online and close edit dialogs during this check.
4. Open **Profile → Download backup** and keep the file private. Log out after the test. Turn on two-step verification and review recovery information in [Google Account security](https://myaccount.google.com/security).
5. On the PC, use **Explore the demo** to try lecturer, student, canteen and other roles with sample data. The owner’s live student login cannot become a lecturer by selecting another portal. The demo is separate and cannot edit your cloud records.

## What you control

The project is [Campus Life Independent](https://console.firebase.google.com/project/campus-life-independent/overview). Your personal Gmail owns it. Verify people with project access in [Google Cloud IAM](https://console.cloud.google.com/iam-admin/iam?project=campus-life-independent). A customer should never need your Gmail, Firebase console login, private configuration or source ZIP to use your service.

Anyone with the website address can load the sign-in screen, register and request access. Firestore checks the verified email, approved role, school subscription and assigned section before allowing workspace access. The founder's existing workspace retains its code and owner lock. Customers use separate approvals, so do not share your founder code.

The hosted site uses one free Standard Firestore database with live updates in Mumbai. PC records stay in the local database. They do not automatically move online. The website syncs planner text, including text extracted from imported study materials. Avoid real student or staff information. There are no live payments or paid storage uploads. Check [usage](https://console.firebase.google.com/project/campus-life-independent/usage) during a demo. Free quotas may interrupt service.

Google login works independently of Google Workspace integrations. Google still requests review of its [Classroom terms](https://console.developers.google.com/terms/classroom) and [Workspace terms](https://console.developers.google.com/terms/workspace-api-billing-terms). The app links directly to Google services while importing is paused. You can skip this step. Do not link billing. Do not grant mailbox access until you are ready to test permissions and meet Google's review requirements.

## Selling subscriptions to institutions

**Recommended first offer** — Sell one annual subscription to the institution, with a clear number of active students, the features included, support hours and renewal date. Keep core student access included. Start with one department and a short evaluation using fictional data.

| Stage | What to do | Evidence before expanding |
| --- | --- | --- |
| Demonstration | Show a lecturer posting work, a student receiving feedback and a canteen sending a pickup update. Use the PC demo. | A department names a problem, pilot coordinator and decision date. |
| Pilot agreement | Agree on scope, permitted data, success measures, support contact and end date. Have the institution review privacy and safeguards, especially where pupils are minors. | Written approval for the agreed pilot. |
| Separate institutions | Build a school ID into membership, class, canteen, audit, file, notification and reporting permissions. Assign staff to specific sections. Keep personal planners private. | Tests using two schools with identical section names deny every cross-school read and write. |
| Student access | Replace the temporary shared pass with expiring invitations or an approved roster. Add account suspension, revocation, transfer and recovery. | A revoked user loses access and a student cannot grant themselves a staff role. |
| Subscription | Give each institution a plan, seat limit, trial end, renewal date and status. Keep a licence history. Start with offline quotes and renewal tracking. | Test trial, renewal, expiry, grace period, cancellation, export and read-only access using fictional institutions. |
| Operations | Measure simultaneous traffic, delays, support cost, database usage and storage. Test recovery from a backup and document incident handling. | Demonstrate restoration, predictable capacity, data export and an agreed exit process before selling a service commitment. |

Use the accompanying **Subscription planner.html** on your PC to compare price ideas. Enter figures you choose. The numbers are hypothetical and the tool cannot invoice or charge anyone.

Stay on the free plan for the present pilot. Review hosting capacity, customer contracts and data handling before expanding a paid service. Subscription approval and expiry are implemented. No real institution has yet been granted access, and no payment processing has been activated.
