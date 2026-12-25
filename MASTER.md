# CAMPUS LIFE — COMPLETE AI-POWERED UNIVERSITY OPERATING SYSTEM

## 1. PROJECT MISSION

Transform the existing Campus Life application into a comprehensive, independent, AI-powered University Operating System, initially designed for RV University but architected to support other universities in the future.

Campus Life must unify education, productivity, communication, navigation, administration, mentoring, examinations, career development, student services and artificial intelligence into one interconnected ecosystem.

The objective is to eliminate the need for multiple separate applications for university-related activities.

Build native alternatives to the academic functionality provided by:

- Google Classroom
- NotebookLM
- WhatsApp
- Online meeting platforms
- Student productivity applications
- University ERP systems
- Examination platforms
- Campus navigation applications
- Placement portals

Do not simply embed these applications or redirect users to them. Build our own interfaces, workflows, functionality and integrated experience.

Open-source libraries, appropriately licensed models and external AI APIs may be used as underlying infrastructure.

The application must have its own identity, branding, design system and architecture.

## 2. NON-NEGOTIABLE DEVELOPMENT INSTRUCTIONS

Before making changes:

1. Inspect the entire existing Campus Life repository.
2. Understand the current architecture, authentication, database, interfaces and working functionality.
3. Identify existing features, incomplete features, bugs and technical debt.
4. Preserve all existing working functionality.
5. Do not unnecessarily rewrite stable code.
6. Create a backup or version-control checkpoint before major modifications.
7. Inspect existing Firebase configurations.
8. Identify the original Dayflow source code and its dependencies.
9. Prepare a phased implementation plan.
10. Begin implementation after completing the initial assessment.

Do not stop after producing a plan.

Do not create decorative buttons that perform no action.

Do not substitute static mockups for working functionality.

Do not hardcode successful responses, fabricated AI answers, fake notifications or simulated database synchronization and present them as real.

Clearly label demonstration data and unfinished functionality.

When a dependency is unavailable, implement the appropriate architecture and interfaces, document the blocker, and continue developing independent features.

Do not silently remove features to simplify development.

## 3. EXISTING FIREBASE PROJECT

Use and inspect the existing Firebase project:

`campus-life-fcb89`

Preserve existing Firebase resources and data.

Use appropriate Firebase services where available, including:

- Firebase Authentication
- Cloud Firestore
- Realtime Database where appropriate
- Cloud Storage
- Firebase Cloud Messaging
- Cloud Functions where necessary
- Firebase Emulator Suite
- Firebase Security Rules
- App Check where supported

Do not expose privileged credentials or service-account secrets in frontend code.

Do not enable paid infrastructure or billing without explicit authorization.

Check actual service availability, quotas and costs before relying on any Firebase feature.

Architect backend services so they can eventually migrate to university-controlled infrastructure without rebuilding the entire frontend.

## 4. LOCAL DEVELOPMENT AND REAL-TIME FUNCTIONALITY

The application must work in a local development environment.

Support:

- Localhost development.
- Local Firebase emulators or equivalent local backend.
- LAN-based testing across multiple devices.
- Cloud-connected deployment using the existing Firebase project.
- Persistent database storage.
- Multiple simultaneous authenticated sessions.
- Real-time synchronization.
- Offline support for appropriate features.
- Reconnection and synchronization.
- Conflict resolution.
- Duplicate-operation prevention.

All account roles must communicate through a shared backend.

For example:

- A student places a canteen order.
- The canteen account immediately receives the order.
- Canteen staff update its status.
- The student immediately receives the updated status.
- A lecturer publishes an assignment.
- Students receive it instantly.
- Dayflow automatically adds the deadline.
- A student submits an assignment.
- The lecturer receives the submission.
- The lecturer grades it.
- The student receives the published grade.

These workflows must not require manual page refreshes.

Distinguish between local offline functionality and functionality requiring a connection to a shared backend.

## 5. AUTHENTICATION AND ACCOUNT ROLES

Implement unified authentication with role-based access control.

Support the following roles:

- Student
- Lecturer
- Mentor
- Canteen staff
- University administrator
- University management
- Librarian
- Laboratory administrator
- Placement officer
- Examination administrator
- Club coordinator
- Alumni
- System administrator

A single account may possess multiple authorized roles.

For example, a lecturer may also be a mentor.

Implement:

- University email authentication.
- Secure account onboarding.
- Account verification.
- Role assignment by authorized administrators.
- Department and section management.
- Password recovery.
- Session management.
- Device management.
- Optional multi-factor authentication.
- Account suspension and revocation.
- Audit logs.
- Backend-enforced authorization.

Never rely exclusively on frontend role checks.

Do not use shared hardcoded passwords for privileged accounts in production.

Preserve existing accounts where appropriate.

## 6. UNIFIED USER EXPERIENCE

Build a premium, modern, responsive and consistent design system.

The application should feel like a unified operating system rather than a collection of unrelated websites.

Include:

- Personalized dashboards.
- Responsive desktop, tablet and mobile layouts.
- Collapsible navigation.
- Global search.
- Universal command palette.
- Quick actions.
- Light and dark modes.
- Accessible typography.
- Smooth and efficient animations.
- Notification center.
- User-customizable widgets.
- Recent activity.
- Favorites.
- Keyboard shortcuts.
- Loading indicators.
- Skeleton screens.
- Meaningful empty states.
- Error recovery.
- Accessibility settings.
- Reduced-motion support.
- Consistent navigation between modules.

Maintain visual consistency without sacrificing the original Dayflow functionality and experience.

Prioritize responsiveness and productivity over excessive decorative animations.

# PART I — EDUCATION AND ACADEMICS

## 7. CAMPUS LEARN — OUR OWN GOOGLE CLASSROOM

Build a complete native Learning Management System.

### Lecturer functionality

Lecturers must be able to:

- Create classrooms.
- Create subject-wise and section-wise classrooms.
- Manage enrolled students.
- Publish announcements.
- Upload PDFs, PPTs, documents, images and videos.
- Create assignments.
- Attach supporting resources.
- Define assignment instructions.
- Set deadlines.
- Schedule posts.
- Create individual and group assignments.
- Create quizzes.
- Create grading rubrics.
- Allocate maximum marks.
- Monitor submissions.
- Identify missing and late submissions.
- Review student work.
- Annotate student submissions.
- Suggest corrections.
- Grade assignments.
- Provide private feedback.
- Return assignments for correction.
- Permit resubmissions.
- Maintain gradebooks.
- Export authorized academic records.
- Archive classrooms.
- Monitor syllabus completion.
- Conduct class discussions.

### Student functionality

Students must be able to:

- Access enrolled classrooms.
- Receive announcements.
- Download authorized study materials.
- View assignments.
- Complete assignments within Campus Life.
- Upload completed work.
- Submit assignments.
- View submission status.
- View deadlines.
- Receive lecturer feedback.
- View marks.
- Correct returned assignments.
- Resubmit work.
- Attempt quizzes.
- Participate in discussions.
- Ask subject-related doubts.
- Track academic progress.

### Assignment lifecycle

Implement the complete workflow:

Assignment creation → publication → student notification → student work → submission → lecturer review → annotation → grading → feedback → correction → resubmission → final evaluation.

All stages must occur inside Campus Life.

Preserve original submissions and maintain version history.

Lecturers must be able to modify an evaluation copy without silently overwriting the student's original submitted work.

Draft grades must remain private until published.

## 8. CAMPUS WORKSPACE — NATIVE ACADEMIC DOCUMENT EDITOR

Build an integrated academic workspace so students do not need to leave Campus Life to complete ordinary academic tasks.

Include:

- Rich-text document editor.
- Assignment editor.
- Report and essay editor.
- Tables.
- Mathematical equations.
- Image insertion.
- Basic diagram tools.
- Drawing and handwriting tools.
- PDF viewer.
- PDF annotation.
- Highlighting and underlining.
- Inline comments.
- Suggested edits.
- Code editor.
- Image viewer.
- Document attachments.
- Autosave.
- Version history.
- Collaborative editing where supported.
- Export to appropriate document formats.
- Submission directly to Campus Learn.

Lecturers must be able to:

- Open submissions.
- Highlight mistakes.
- Annotate documents.
- Mark handwritten answers.
- Add question-wise marks.
- Apply rubrics.
- Suggest improvements.
- Return evaluated work.
- Publish final grades.

Maintain secure document permissions and transparent modification history.

Use appropriate open-source editing libraries instead of attempting to recreate every low-level document-rendering engine from scratch.

## 9. CAMPUS AI STUDIO — OUR OWN NOTEBOOKLM-STYLE PLATFORM

Build an independent AI-powered academic learning environment.

### Source management

Support:

- Subject notebooks.
- PDF uploads.
- PPT uploads.
- Document uploads.
- Text sources.
- Authorized website sources.
- Authorized video transcripts.
- Lecture transcripts.
- Handwritten notes where supported.
- Lecturer-provided study materials.
- Source organization.
- Source selection.
- Source deletion.
- Document indexing.
- Source citations.

### AI learning functionality

Implement:

- Source-grounded AI chat.
- Accurate source citations.
- Page-level references where available.
- Document explanations.
- Chapter explanations.
- Topic-by-topic tutoring.
- Beginner and advanced learning modes.
- Step-by-step numerical problem solving.
- Engineering problem solving.
- Programming explanations.
- Exam preparation.
- Previous-year question-paper analysis.
- Frequently tested topic identification.
- Question generation.
- MCQ generation.
- Flashcards.
- Mind maps.
- Study guides.
- Briefing documents.
- Revision notes.
- Concept comparisons.
- Interactive quizzes.
- Viva simulation.
- Mock examinations.
- Adaptive difficulty.
- Spaced repetition.
- Weakness identification.
- Personalized learning recommendations.
- Multilingual explanations.
- Handwritten-answer evaluation where supported.

AI must distinguish source-supported information from general model knowledge.

Do not fabricate citations.

### Audio and video learning

Implement:

- AI-generated audio overviews.
- Educational podcasts.
- Conversational audio explanations.
- Interactive audio functionality where feasible.
- Narrated visual presentations.
- Video overviews.
- Transcript generation.
- Playback speed controls.
- Downloadable generated resources where permitted.

Initially use lightweight narrated slides and efficient audio generation instead of computationally expensive generative video.

### Academic integration

When a lecturer uploads study materials to Campus Learn, authorized students should be able to access those materials directly through Campus AI Studio.

Students must not need to manually upload the same documents again.

Allow shared generation and caching of appropriate academic resources.

Keep private notebooks separate from shared classroom resources.

### AI-assisted lecturer tools

Include:

- Assignment drafting assistance.
- Quiz generation.
- Rubric suggestions.
- Feedback suggestions.
- Potential error identification.
- Teaching material preparation.
- Academic performance insights.

Lecturers retain final authority over official grades.

## 10. AI INFRASTRUCTURE — PROVIDER-INDEPENDENT AI GATEWAY

Do not assume that the university will provide GPUs, servers, funding or paid AI subscriptions.

Build the initial functional prototype using available resources.

Implement an AI Gateway that supports interchangeable providers.

Potential backends may include:

- Available hosted AI APIs.
- Appropriately licensed open-source models.
- Small locally hosted models.
- Future university-hosted models.
- Future sponsored AI infrastructure.

Support:

- Provider configuration.
- Model selection.
- Secure server-side API calls.
- Retrieval-augmented generation.
- Document indexing.
- Embeddings.
- Source retrieval.
- Response caching.
- Shared academic resource generation.
- Background processing.
- Request queues.
- Rate limiting.
- Usage monitoring.
- Cost monitoring.
- Timeout handling.
- Graceful provider failure.
- Privacy controls.
- Configurable data retention.

Do not expose AI API keys to students.

Do not require students to install large AI models.

Do not require a dedicated GPU on student devices.

Avoid unnecessary AI requests for tasks that can be completed using deterministic algorithms.

Do not promise unlimited free AI usage when the underlying infrastructure cannot support it.

The application must remain useful when AI services are unavailable.

## 11. CAMPUS LAB — VIRTUAL ENGINEERING LABORATORIES

Build a native practical learning environment.

Include:

- C programming workspace.
- C++ programming workspace.
- Python programming workspace.
- SQL playground.
- Data structures visualizer.
- Sorting algorithm visualizer.
- Searching algorithm visualizer.
- Graph and tree visualization.
- Digital electronics simulator.
- Boolean algebra tools.
- K-map visualization and solving.
- Logic gate simulator.
- Circuit simulation.
- Engineering physics simulations.
- Mathematics graphing.
- Numerical calculation tools.
- Virtual experiments.
- Experiment instructions.
- Lab report creation.
- Lab assignment submissions.
- Project workspaces.
- Git integration where appropriate.

Execute untrusted code only inside appropriately isolated environments with resource limits.

Prefer established, appropriately licensed simulation engines.

Clearly identify the limitations and accuracy of educational simulations.

## 12. CAMPUS EXAM — EXAMINATION PLATFORM

Implement:

- Question banks.
- MCQ examinations.
- Descriptive examinations.
- Numerical examinations.
- Programming assessments.
- Timed assessments.
- Randomized questions.
- Randomized answer options.
- Configurable examination rules.
- Server-controlled examination timers.
- Automatic answer saving.
- Automatic submission.
- Objective-question grading.
- Lecturer evaluation.
- Examination rubrics.
- Results.
- Performance analytics.
- Mock examinations.
- Hall tickets.
- Examination schedules.
- Seating arrangements.
- Authorized examination administration.

Support restrictions on AI assistance during assessments.

### Campus Exam Secure

Develop a dedicated SEB-style secure examination environment.

Phase 1:

- Browser-based examination restrictions.
- Full-screen mode.
- Focus-change detection.
- Tab-switch detection.
- Examination event logs.
- Restricted in-exam navigation.
- Server-side session verification.
- Secure submission.

Phase 2:

- Optional dedicated secure desktop examination client.
- Kiosk-mode functionality.
- Application-switching restrictions where supported.
- External website restrictions.
- Screen-capture restrictions where supported.
- External display detection where supported.
- Signed examination configurations.
- Device and session verification.
- Encrypted communications.
- Unauthorized application detection where supported.
- Secure recovery following interruptions.
- Lecturer invigilation dashboard.

Phase 3:

- Independent security testing.
- University-managed device support.
- Security audits.
- Official examination deployment after authorization.

Evaluate appropriately licensed existing secure examination technologies where useful.

Do not claim the examination system is uncrackable.

Do not present browser restrictions as equivalent to operating-system-level lockdown.

High-stakes examinations require additional institutional controls and invigilation.

# PART II — PRODUCTIVITY AND PERSONAL INTELLIGENCE

## 13. COMPLETE ORIGINAL DAYFLOW INTEGRATION

Integrate the entire existing Dayflow application using its original source code.

This is mandatory.

Do not create a simplified imitation of Dayflow.

Do not replace the original application with a basic task list.

Do not embed it as an unrelated external website.

Inspect the original Dayflow repository and preserve:

- Every existing feature.
- Existing interfaces.
- Existing settings.
- Existing animations.
- Existing interactions.
- Existing productivity tools.
- Existing data where applicable.
- Existing workflows.
- Existing functionality.

Unify Dayflow with Campus Life through:

- Shared authentication.
- Shared navigation.
- Appropriate database integration.
- Consistent design.
- Secure data migration.
- Academic integrations.

Connect Dayflow with:

- Class schedules.
- Academic calendars.
- Assignments.
- Examination dates.
- Attendance requirements.
- Mentor meetings.
- Project deadlines.
- Study plans.
- Campus events.
- Personal reminders.

If the original Dayflow source code is unavailable, explicitly identify this dependency and request access. Do not falsely claim that the complete original application has been integrated.

Perform regression testing to ensure no original Dayflow features are lost.

### Personal privacy

University staff must not automatically gain access to:

- Personal notes.
- Personal finances.
- Personal tasks.
- Personal lifestyle information.
- Personal goals.
- Private productivity records.
- Private AI conversations.

Keep personal and institutional data appropriately separated.

## 14. SMART ATTENDANCE AND LEAVE PLANNER

Build an intelligent attendance planning system.

Use:

- Official section-specific timetables.
- Subject-specific attendance.
- Current attendance records.
- Total conducted classes.
- Attendance requirements.
- Working days.
- Working Saturdays.
- Holidays.
- Semester dates.
- Examination dates.
- Cancelled classes.
- Rescheduled classes.
- Additional classes.
- Configurable attendance safety buffers.

Implement:

- Current attendance percentage.
- Projected attendance percentage.
- Maximum classes that can safely be missed.
- Minimum classes required to recover attendance.
- Attendance shortage warnings.
- Subject-wise recovery plans.
- Safe leave date recommendations.
- Longest feasible leave periods.
- Holiday combinations.
- Leave simulation.
- What-if scenarios.
- Color-coded attendance calendar.
- Automatic recalculation.
- Notifications.
- AI-assisted attendance questions.

Example questions:

- Can I miss tomorrow's classes?
- How many classes must I attend to reach 85%?
- What is the longest leave I can take this month?
- What happens if I miss next Monday?
- Can I combine holidays with safe leave dates?

Use deterministic calculations for attendance mathematics.

Clearly distinguish official attendance records from projections.

Do not guarantee attendance eligibility when official records or policies are incomplete.

## 15. CAMPUS CALENDAR

Create a unified calendar integrating:

- Classes.
- Assignments.
- Examinations.
- Holidays.
- University events.
- Mentor meetings.
- Club activities.
- Personal Dayflow events.
- Placement activities.
- Resource reservations.
- Reminders.

Support daily, weekly, monthly and semester views.

Allow filtering, notifications, recurring events and conflict detection.

## 16. PROACTIVE PERSONAL AI CAMPUS AGENT

Create a personal AI assistant capable of understanding authorized academic and personal context.

The agent should:

- Explain daily schedules.
- Identify upcoming deadlines.
- Recommend study sessions.
- Identify attendance risks.
- Suggest attendance recovery plans.
- Recommend relevant learning resources.
- Prepare examination revision schedules.
- Identify timetable conflicts.
- Summarize authorized announcements.
- Suggest productivity improvements.
- Assist with campus navigation.
- Help organize assignments.
- Recommend career-development activities.
- Help schedule meetings.

Support natural-language commands.

Example:

"Plan my week so that I complete all assignments, prepare for physics and maintain my attendance above 85%."

The agent should produce a practical plan using authorized data.

Require appropriate confirmation before performing consequential actions.

Never allow the agent to bypass permissions.

## 17. CAMPUS AUTOMATIONS

Build a configurable automation engine.

Example automations:

- Assignment published → Add deadline to Dayflow.
- Examination announced → Suggest revision schedule.
- Attendance drops → Generate recovery plan.
- Class cancelled → Suggest alternative study activity.
- Canteen order ready → Notify student.
- Lecturer becomes available → Notify subscribed students.
- Mentor meeting scheduled → Add calendar event.
- Study material uploaded → Make available to authorized AI notebooks.
- Library reservation expiring → Send reminder.
- Placement opportunity published → Notify eligible students.

Support:

- Event triggers.
- Conditions.
- Actions.
- User preferences.
- Notification controls.
- Automation history.
- Duplicate prevention.
- Failure recovery.
- Disable and pause controls.

## 18. ACADEMIC TIME MACHINE

Build an academic decision simulator.

Allow students to explore hypothetical outcomes involving:

- Attendance.
- Examination performance.
- Assignment marks.
- Semester GPA.
- Cumulative GPA.
- Credit completion.
- Backlogs.
- Study time.
- Leave decisions.
- Academic goals.

Examples:

- What happens if I score 90 in my next examination?
- What GPA do I need next semester to reach a target CGPA?
- What happens if I miss three classes?
- How much improvement is mathematically possible?

Clearly label simulations and assumptions.

Do not present predictions as guaranteed outcomes.

# PART III — COMMUNICATION AND MENTORING

## 19. CAMPUS CONNECT — OUR OWN WHATSAPP-STYLE PLATFORM

Build a native real-time university communication system.

Support:

- Private messaging.
- Student-to-student messaging.
- Student-to-mentor messaging.
- Student-to-lecturer messaging.
- Class groups.
- Mentor groups.
- Club groups.
- Project groups.
- Official university channels.
- Administrative communication.

Messaging functionality:

- Real-time message delivery.
- Sent, delivered and read indicators.
- Typing indicators.
- Online status with privacy controls.
- Replies.
- Reactions.
- Message editing.
- Message deletion.
- Pinned messages.
- Search.
- File attachments.
- Images.
- Videos.
- Documents.
- Voice messages.
- Polls.
- Group administration.
- Notification settings.
- Muting.
- Blocking.
- Reporting.
- Spam prevention.

Students should not need to disclose personal phone numbers to participate in academic communication.

### Academic integrations

Support:

- Sharing assignments directly.
- Sharing study materials.
- Opening classroom content from messages.
- Sharing campus locations.
- Creating Dayflow tasks from messages with confirmation.
- Scheduling meetings.
- Organizing academic doubt-solving threads.
- Sharing project resources.

AI-generated conversation summaries must require appropriate authorization and consent.

### Advanced communication

Implement in phases:

- Voice calls.
- Video calls.
- Group calls.
- Screen sharing.
- Appropriate WebRTC infrastructure.
- TURN services where necessary.
- End-to-end encryption for private conversations where implemented and verified.

Do not claim WhatsApp-equivalent security without appropriate implementation and testing.

## 20. DEDICATED MENTOR DASHBOARD

Mentoring must be a major component of Campus Life.

Mentors should be able to:

- View assigned mentees.
- Communicate privately with mentees.
- Create mentor groups.
- View authorized academic progress.
- Monitor authorized attendance information.
- Identify students needing support.
- Schedule mentoring sessions.
- Maintain authorized meeting records.
- Track agreed academic goals.
- Track follow-up actions.
- Provide attendance guidance.
- Provide career guidance.
- Recommend learning resources.
- Receive relevant academic alerts.

Students should be able to:

- Contact their mentor.
- Request meetings.
- Discuss academic concerns.
- View agreed goals.
- Track follow-up actions.
- Share selected information voluntarily.

Mentors must not automatically access private Dayflow data, private conversations, personal finances, wellness information or AI chat history.

## 21. CAMPUS LIVE

Build native academic meeting functionality.

Support:

- Online classes.
- Mentor meetings.
- Doubt-clearing sessions.
- Project discussions.
- Group study sessions.
- Video calls.
- Voice calls.
- Screen sharing.
- Meeting chat.
- Hand raising.
- Collaborative whiteboards.
- Meeting scheduling.
- Recording with appropriate consent.
- Transcription where supported.
- AI-generated meeting notes with permission.

Implement scalable networking infrastructure in phases.

Do not assume unlimited free video conferencing infrastructure.

## 22. INTELLIGENT LECTURE COMPANION

With appropriate lecturer and participant consent, support:

- Lecture audio capture.
- Transcription.
- Lecture summaries.
- Topic identification.
- Important concept extraction.
- Timestamped notes.
- Question generation.
- Flashcard generation.
- Revision resources.
- Integration with Campus AI Studio.

Clearly communicate when recording is active.

Do not implement covert recording or unauthorized surveillance.

# PART IV — CAMPUS MAPS, VR AND DIGITAL TWIN

## 23. CAMPUS MAPS

Build a lightweight, accurate campus navigation system.

Support:

- Campus overview.
- Academic buildings.
- Classrooms.
- Laboratories.
- Library.
- Canteen.
- Administrative offices.
- Sports facilities.
- Entrances.
- Exits.
- Staircases.
- Elevators.
- Restrooms.
- Accessible routes.
- Building search.
- Classroom search.
- Floor selection.
- Indoor navigation.
- Outdoor navigation.
- Shortest-path routing.
- Accessible route alternatives.

Integrate with the timetable so students can navigate directly to their next classroom.

Use verified campus data.

Do not invent real building layouts or classroom locations.

## 24. CAMPUS VR — REAL 360-DEGREE CAMPUS EXPERIENCE

Build a Street View-style virtual campus walkthrough using actual 360-degree footage and photographs captured using a GoPro MAX or equivalent spherical camera.

Support:

- Original spherical panoramic imagery.
- Interactive 360-degree viewing.
- Connected viewpoints.
- Corridor walkthroughs.
- Building exploration.
- Floor exploration.
- Classroom navigation.
- Navigation hotspots.
- Direction indicators.
- Location labels.
- Zoom controls.
- Mobile gyroscope controls.
- Desktop mouse controls.
- Optional VR headset support.
- Optional immersive 360-degree video.

Use compressed panoramic viewpoints as the primary navigation format.

Continuous 360-degree videos should be optional.

Build the complete viewer, navigation graph, content-management system and upload pipeline before actual campus footage becomes available.

Clearly label temporary demonstration imagery.

Provide an administrator interface for:

- Uploading panoramas.
- Assigning buildings.
- Assigning floors.
- Assigning coordinates.
- Connecting viewpoints.
- Creating navigation hotspots.
- Updating outdated imagery.
- Managing image quality.
- Publishing approved campus imagery.

Obtain appropriate permissions for campus filming and publication.

Protect the privacy of individuals captured in imagery.

## 25. SELECTIVE OFFLINE MAP DOWNLOADING

Do not require students to download the entire campus VR dataset.

Support three modes:

1. Lightweight 2D navigation.
2. Online streamed 360-degree navigation.
3. Selectively downloaded offline navigation.

Allow individual downloads of:

- Entire lightweight 2D campus map.
- Specific buildings.
- Individual floors.
- Specific classrooms.
- Laboratories.
- Library.
- Canteen.
- Sports facilities.
- Frequently travelled routes.
- Individual panoramic viewpoints.

Before downloading, display:

- Actual download size.
- Available device storage.
- Selected image quality.
- Estimated download time where feasible.

Provide:

- Low, medium and high-quality options.
- Wi-Fi-only downloads.
- Download progress.
- Pause and resume.
- Cancellation.
- Automatic cache management.
- Individual map deletion.
- Downloaded-area management.
- Map version updates.
- Storage usage dashboard.

Target:

- Lightweight 2D map: approximately 20 MB or less where feasible.
- Default VR cache: approximately 200 MB or less.
- Mandatory 360-degree downloads: zero.

Actual limits must be validated using real campus imagery.

## 26. AR CAMPUS NAVIGATION

Implement optional augmented-reality navigation where device capabilities permit.

Support:

- Directional overlays.
- Building identification.
- Classroom identification.
- Route guidance.
- Campus landmarks.
- Accessible navigation assistance.

Provide a conventional map fallback.

Do not claim precise indoor positioning without suitable positioning infrastructure.

## 27. OPERATIONAL DIGITAL CAMPUS TWIN

Create a digital representation of campus facilities and operations.

Integrate available data involving:

- Buildings.
- Rooms.
- Timetables.
- Room availability.
- Laboratory availability.
- Resource bookings.
- Canteen activity.
- Maintenance reports.
- Campus events.
- Transportation.
- Facility utilization.

Clearly distinguish live verified information from estimated, manually entered or demonstration information.

Support future authorized integration with occupancy sensors and other campus infrastructure.

# PART V — CAMPUS SERVICES

## 28. CAMPUS CANTEEN

Preserve and improve existing canteen functionality.

Student features:

- Browse menus.
- View prices.
- View availability.
- Place orders.
- Select pickup options.
- View order status.
- Receive notifications.
- View order history.
- View estimated waiting times.
- Provide feedback.

Canteen staff features:

- Receive orders in real time.
- Accept or reject orders.
- Update preparation status.
- Mark orders ready.
- Manage menus.
- Manage prices.
- Manage stock.
- Mark items unavailable.
- View order queues.
- View operational analytics.

Implement real-time synchronization between students and canteen staff.

Payment functionality must use authorized payment infrastructure.

Do not simulate actual payment success.

## 29. LECTURER CONNECT

Allow students to:

- View lecturer availability.
- Request meetings.
- Schedule appointments.
- Ask academic questions.
- Receive availability notifications.
- Access office locations.
- View authorized office hours.

Allow lecturers to configure their own availability and communication preferences.

## 30. CAMPUS RESOURCE SHARING

Build a resource discovery and reservation system for:

- Library books.
- Study rooms.
- Laboratories.
- Laboratory equipment.
- Seminar halls.
- Sports facilities.
- Project equipment.
- Collaborative workspaces.
- Charging facilities where applicable.

Support:

- Availability.
- Reservations.
- Approval workflows.
- Booking limits.
- Waitlists.
- Cancellation.
- Check-in.
- Return tracking.
- Overdue reminders.
- Conflict prevention.

## 31. CAMPUS TRANSPORT

Support:

- University bus routes.
- Bus schedules.
- Pickup points.
- Transport announcements.
- Route navigation.
- Estimated arrivals where supported.
- Carpool coordination with appropriate safety controls.
- Parking information.

Live GPS tracking requires actual authorized GPS data.

Do not fabricate live vehicle locations.

## 32. CAMPUS MARKETPLACE

Build a university-community marketplace.

Support:

- Buying and selling used textbooks.
- Electronics listings.
- Study material exchanges where permitted.
- Project components.
- Student services.
- Freelancing opportunities.
- Skill exchanges.
- Lost and found.
- Listing search.
- Messaging.
- Reporting.
- Moderation.
- Listing status.

Do not expose private contact information unnecessarily.

Implement appropriate prohibited-item and fraud-prevention controls.

## 33. CAMPUS EVENTS AND CLUBS

Support:

- Club discovery.
- Club membership.
- Event announcements.
- Event registration.
- Event calendars.
- QR-based event tickets.
- Attendance verification.
- Volunteer management.
- Certificates.
- Club communication.
- Event feedback.
- Authorized student elections and polls.

Use appropriate verification and audit controls for elections.

## 34. SMART DIGITAL STUDENT ID

Implement:

- Digital university identity.
- Verified student information.
- Role identification.
- Time-limited QR verification.
- Authorized event check-in.
- Library verification.
- Campus service verification.

Do not expose unnecessary personal information through QR codes.

Physical access-control integration requires university authorization.

## 35. SMART QR ATTENDANCE

Support optional lecturer-controlled QR attendance.

Include:

- Time-limited QR codes.
- Session verification.
- Authenticated student identity.
- Duplicate prevention.
- Attendance windows.
- Lecturer review.
- Manual correction with audit history.
- Appropriate anti-sharing safeguards.

Do not claim QR attendance eliminates proxy attendance completely.

## 36. CAMPUS WALLET

Integrate appropriate expense-tracking functionality with the original Dayflow personal finance features.

Support:

- Canteen expenses.
- Personal spending categories.
- Spending history.
- Budget tracking.
- Expense analytics.
- Optional transaction records.

Keep personal finances private.

Actual stored-value wallets, transfers and payment processing require approved financial infrastructure and compliance.

# PART VI — UNIVERSITY ADMINISTRATION

## 37. CAMPUS ONESTOP

Build a paperless administrative service portal.

Support requests for:

- Bonafide certificates.
- Leave applications.
- ID card replacements.
- Grievances.
- Revaluation.
- Fee receipts.
- Document verification.
- No-dues clearance.
- Other configurable university services.

Implement:

- Digital forms.
- Supporting documents.
- Request tracking.
- Approval workflows.
- Rejection reasons.
- Status notifications.
- Authorized document issuance.
- Audit history.

Official documents require authorized institutional approval.

## 38. CAMPUS VAULT

Create a secure personal academic document locker.

Support:

- Marks cards.
- Certificates.
- Internship letters.
- Resumes.
- Academic documents.
- Project reports.
- Achievement records.
- Verified university-issued documents.
- Personal academic portfolios.

Include:

- Secure access.
- Document organization.
- Search.
- Download.
- Export.
- Sharing permissions.
- Verification where authorized.

Allow students to export their permitted personal records after graduation.

## 39. CAMPUS FEEDBACK AND MAINTENANCE

Support reporting of:

- Facility problems.
- Classroom issues.
- Wi-Fi problems.
- Canteen concerns.
- Maintenance requirements.
- Academic resource problems.
- Campus accessibility issues.

Implement:

- Tracking numbers.
- Categories.
- Priority.
- Supporting images.
- Assigned departments.
- Status tracking.
- Resolution updates.
- Feedback after resolution.
- Appropriate anonymous reporting.
- Abuse prevention.

## 40. CAMPUS ADMINISTRATION DASHBOARD

Provide authorized administrators with tools to manage:

- Students.
- Lecturers.
- Mentors.
- Departments.
- Sections.
- Subjects.
- Academic calendars.
- Timetables.
- Attendance policies.
- Classrooms.
- Facilities.
- Announcements.
- User roles.
- Resource permissions.
- Campus maps.
- Campus services.
- Examination configuration.
- Administrative workflows.

Maintain audit trails for important administrative changes.

## 41. CAMPUS INTELLIGENCE DASHBOARD

Build privacy-conscious operational analytics for authorized university management.

Include:

- Aggregate attendance trends.
- Academic performance trends.
- Resource utilization.
- Classroom utilization.
- Canteen demand.
- Administrative request resolution.
- Facility maintenance trends.
- Event participation.
- Placement trends.
- System usage.
- Service reliability.

Prefer aggregated information.

Do not provide unrestricted access to private student data.

Do not implement invasive student surveillance.

# PART VII — CAREER, INNOVATION AND COMMUNITY

## 42. CAMPUS CAREER GPS

Build an AI-assisted career-development platform.

Support:

- Skill profiles.
- Career interests.
- Career roadmaps.
- Skill-gap identification.
- Project recommendations.
- Learning recommendations.
- Resume creation.
- Resume feedback.
- Portfolio development.
- Interview preparation.
- Technical interview practice.
- Mock interviews.
- Internship discovery.
- Placement preparation.
- Progress tracking.

Recommendations must be personalized without making unsupported guarantees about employment.

## 43. CAMPUS PLACEMENTS

Provide placement officers with:

- Opportunity publishing.
- Eligibility configuration.
- Student applications.
- Application tracking.
- Interview scheduling.
- Placement announcements.
- Authorized placement analytics.

Provide students with:

- Eligible opportunities.
- Application status.
- Interview schedules.
- Preparation resources.
- Placement notifications.

## 44. CAMPUS BRIDGE — ALUMNI NETWORK

Support:

- Verified alumni accounts.
- Alumni profiles.
- Mentorship.
- Career guidance.
- Professional networking.
- Internship opportunities.
- Startup collaboration.
- Knowledge sharing.
- Alumni events.

Implement appropriate privacy and communication controls.

## 45. CAMPUS INNOVATION EXCHANGE

Build a collaboration ecosystem for:

- Startup ideas.
- Research projects.
- Hackathons.
- Engineering projects.
- Team formation.
- Skill discovery.
- Mentor discovery.
- Innovation challenges.
- Prototype showcases.
- Student entrepreneurship.
- Interdisciplinary collaboration.

Allow students to control visibility of their ideas and project information.

## 46. ACHIEVEMENT PASSPORT

Create a verified academic and extracurricular portfolio.

Include:

- Projects.
- Certifications.
- Hackathons.
- Club activities.
- Volunteering.
- Internships.
- Research.
- Competitions.
- Skills.
- Academic achievements.

Support authorized verification and portfolio export.

# PART VIII — ADVANCED CAMPUS INTELLIGENCE

## 47. CAMPUS KNOWLEDGE GRAPH

Build a structured relationship system connecting authorized information about:

- Subjects.
- Courses.
- Topics.
- Learning resources.
- Lecturers.
- Departments.
- Projects.
- Laboratories.
- Buildings.
- Events.
- Skills.
- Career opportunities.

Use the knowledge graph to improve:

- Search.
- Academic recommendations.
- AI retrieval.
- Campus navigation.
- Project discovery.
- Resource discovery.
- Career guidance.

Respect all source-level permissions.

## 48. SOURCE-CITED AI UNIVERSITY MEMORY

Build an authorized institutional knowledge assistant.

Allow users to ask questions about:

- Academic policies.
- University procedures.
- Course information.
- Campus facilities.
- Examination rules.
- Administrative services.
- Official announcements.
- Available resources.

Answers must cite appropriate authorized sources.

Clearly identify outdated, conflicting or missing information.

Do not invent university policies.

## 49. STUDENT LIFE OPERATING SYSTEM

Unify personal and university-related activities through the original Dayflow integration and Campus Life modules.

Support:

- Academic planning.
- Personal planning.
- Productivity.
- Study routines.
- Goal management.
- Career development.
- Campus activities.
- Personal reminders.
- Student services.

Personal lifestyle information must remain private unless the student explicitly chooses to share it.

## 50. CAMPUS EMERGENCY ASSISTANCE

Provide:

- Verified emergency contacts.
- Campus security contact information.
- Emergency assistance instructions.
- Accessible exit routes.
- Authorized emergency announcements.
- Optional location sharing with explicit permission.
- Quick access to relevant support services.

Do not claim to dispatch emergency services unless actual authorized infrastructure exists.

# PART IX — PERFORMANCE AND STORAGE

## 51. STRICT DEVICE STORAGE REQUIREMENTS

The default Campus Life installation and ordinary application-managed storage must target less than 2 GB per student device.

Preferred core application footprint:

Under 500 MB, excluding optional clients and downloaded content.

Aim for significantly lower storage usage wherever practical.

Include:

- Lazy loading.
- Route-level code splitting.
- Dynamic imports.
- Shared dependencies.
- Tree shaking.
- Asset compression.
- Efficient image formats.
- Optimized fonts.
- Efficient database queries.
- Pagination.
- Virtualized long lists.
- Background processing.
- Cache expiration.
- Storage monitoring.
- Optional module downloads where appropriate.

Do not bundle:

- Large AI model weights.
- Entire campus VR datasets.
- All university documents.
- All lecture recordings.
- Other users' files.
- Unnecessary duplicate dependencies.

Store shared content on appropriate backend infrastructure.

Stream or retrieve content on demand.

### Storage management dashboard

Show users:

- Core application storage.
- Cached files.
- Downloaded academic resources.
- Downloaded maps.
- Downloaded media.
- Optional module storage.
- Available storage where supported.

Allow users to:

- Clear cache.
- Delete downloads.
- Configure download quality.
- Configure automatic cleanup.
- Set storage preferences.

Additional offline downloads may exceed the default storage target only through informed user choice.

Measure actual installed size, browser storage, cache usage and optional-client sizes.

Do not report estimated sizes as measured results.

## 52. HARDWARE REQUIREMENTS

Campus Life must be designed for ordinary smartphones and laptops.

Do not require:

- Dedicated student GPUs.
- High-end gaming computers.
- Large local AI installations.
- VR headsets for ordinary campus navigation.

Provide graceful degradation for:

- Low-memory devices.
- Slow internet.
- Older supported devices.
- Limited storage.
- Unavailable AI providers.

VR headsets, advanced simulations and secure examination clients may have separate documented requirements.

## 53. OFFLINE FUNCTIONALITY

Where technically appropriate, support offline access to:

- Dayflow.
- Personal notes.
- Cached schedules.
- Downloaded study materials.
- Attendance calculations.
- Downloaded maps.
- Assignment drafts.
- Selected learning resources.

Queue appropriate changes for synchronization after reconnection.

Clearly indicate:

- Offline status.
- Pending synchronization.
- Last successful update.
- Conflicting changes.
- Unavailable live services.

Do not imply that real-time multi-user communication can operate without a shared network connection.

# PART X — SECURITY, PRIVACY AND ARCHITECTURE

## 54. SECURITY REQUIREMENTS

Implement:

- Secure authentication.
- Backend-enforced role permissions.
- Least-privilege access.
- Database security rules.
- File storage security rules.
- Input validation.
- Output sanitization.
- Protection against common web vulnerabilities.
- Rate limiting.
- Secure file uploads.
- File-type validation.
- Appropriate malware scanning where available.
- Secure API handling.
- Session expiration.
- Audit logging.
- Secure secret management.
- Dependency scanning.
- Backup and recovery procedures.

Prevent unauthorized access between:

- Different students.
- Different classrooms.
- Different departments.
- Different account roles.
- Different universities in future deployments.

Treat uploaded documents, AI sources and user-generated content as untrusted input.

Protect AI workflows against prompt injection and unauthorized data retrieval.

## 55. PRIVACY REQUIREMENTS

Separate:

- Institutional academic data.
- Personal productivity data.
- Private messages.
- Personal financial data.
- Private AI conversations.
- Administrative records.
- Public campus information.

University administrators must not automatically gain access to all personal student information.

Implement:

- Consent controls.
- Data visibility settings.
- Data retention policies.
- Appropriate deletion workflows.
- Data export.
- Recording consent.
- AI processing disclosures.
- Appropriate access logs.

Do not sell student data.

Do not introduce advertising.

Do not require student premium subscriptions for core university functionality.

## 56. SCALABLE ARCHITECTURE

Organize the application into maintainable modules with clear boundaries.

Use:

- Shared design components.
- Shared authentication.
- Shared authorization.
- Shared event infrastructure.
- Shared notification infrastructure.
- Shared academic data models.
- Independent service interfaces.
- Modular business logic.
- Typed interfaces where supported.
- Configurable environments.
- Database migrations.
- Automated testing.

Avoid unnecessary microservice complexity during the prototype.

Choose the architecture based on the existing repository and actual project requirements.

Maintain a clear path toward university-scale deployment.

# PART XI — INTEGRATION REQUIREMENTS

## 57. MODULES MUST WORK TOGETHER

The defining feature of Campus Life is deep integration.

Implement end-to-end workflows including:

### Academic workflow

Lecturer uploads material → Campus Learn publishes it → Student receives notification → AI Studio indexes authorized material → Student generates revision resources → Dayflow schedules study sessions.

### Assignment workflow

Lecturer creates assignment → Student receives it → Dayflow adds deadline → Student completes work in Workspace → Student submits → Lecturer annotates and grades → Student receives feedback.

### Attendance workflow

Lecturer updates attendance → Student dashboard updates → Attendance Planner recalculates → AI agent suggests recovery → Authorized mentor receives relevant alert where permitted.

### Navigation workflow

Student views next class → Opens classroom location → Campus Maps calculates route → Student optionally opens VR walkthrough → Navigation works with downloaded map data where available.

### Canteen workflow

Student places order → Canteen receives order → Staff update preparation status → Student receives pickup notification.

### Mentoring workflow

Student requests meeting → Mentor receives request → Meeting confirmed → Calendar updates → Campus Connect or Campus Live facilitates communication → Agreed follow-up tasks are recorded.

### Examination workflow

Examination published → Calendar updates → Dayflow suggests preparation → AI Studio provides permitted revision resources → Student completes examination → Lecturer evaluates → Published results update academic records.

### Administrative workflow

Student submits request → Authorized department receives request → Administrator updates status → Student receives notification → Approved document appears in Campus Vault where applicable.

Ensure permissions are preserved throughout every integration.

# PART XII — DEMONSTRATION AND JURY PRESENTATION

## 58. CAMPUS SANDBOX

Create a dedicated functional demonstration environment suitable for presenting Campus Life to an OpenAI jury or other evaluators.

Use clearly labelled fictional demonstration data.

Provide demo accounts for:

- Student.
- Lecturer.
- Mentor.
- Canteen staff.
- Administrator.

Allow evaluators to experience actual interconnected workflows.

The demonstration database must genuinely update when users perform actions.

Do not expose real student records.

Support resetting the demonstration environment.

## 59. FUNCTIONAL DEMONSTRATION SCENARIO

Prepare a coherent demonstration showing:

1. Student logs into Campus Life.
2. Student views a personalized dashboard.
3. Lecturer publishes an assignment from a separate account.
4. Student receives it in real time.
5. Dayflow automatically receives the deadline.
6. Lecturer uploads academic material.
7. Student uses Campus AI Studio to ask a source-grounded question.
8. AI returns an answer with valid citations.
9. Student completes and submits an assignment.
10. Lecturer reviews, annotates and grades the assignment.
11. Student receives published marks.
12. Attendance Planner calculates a feasible leave or recovery plan.
13. Student contacts a mentor through Campus Connect.
14. Student opens a campus route and 360-degree viewer.
15. Student selectively downloads a map section.
16. Student places a canteen order.
17. Canteen staff update the order.
18. Student receives the update immediately.
19. Student explores an academic simulation.
20. Administrator views authorized aggregate operational information.

Demonstrate the original Dayflow application if its source code has been supplied and integrated.

Use actual campus imagery only when available and authorized.

The demonstration must not depend on guaranteed university GPU infrastructure.

## 60. PROJECT DOCUMENTATION

Maintain:

- README.
- Architecture documentation.
- Module documentation.
- Database schema documentation.
- Authentication and authorization documentation.
- Firebase setup instructions.
- Local development instructions.
- Environment variable template.
- Emulator instructions.
- AI provider setup instructions.
- Deployment instructions.
- Security documentation.
- Storage measurement reports.
- Testing instructions.
- Known limitations.
- External dependency inventory.
- Licensing inventory.
- Implementation progress tracker.
- Demonstration instructions.

Do not include secrets in documentation.

# PART XIII — IMPLEMENTATION PHASES

## 61. PHASE 0 — REPOSITORY AUDIT

Inspect existing code, identify working features, preserve existing data, verify Firebase configuration, identify Dayflow dependencies and establish a safe implementation baseline.

## 62. PHASE 1 — CORE INFRASTRUCTURE

Implement or improve:

- Authentication.
- Role-based authorization.
- Shared backend.
- Local development.
- Real-time synchronization.
- Design system.
- Navigation.
- Notifications.
- Database security.
- Offline infrastructure.

## 63. PHASE 2 — CORE ACADEMIC ECOSYSTEM

Implement:

- Campus Learn.
- Campus Workspace.
- Complete assignment lifecycle.
- Academic calendar.
- Attendance Planner.
- Lecturer dashboards.
- Original Dayflow integration when source is available.

## 64. PHASE 3 — AI ECOSYSTEM

Implement:

- AI Gateway.
- Source-grounded AI Studio.
- Document processing.
- Citations.
- Learning tools.
- Quizzes.
- Flashcards.
- Mind maps.
- Audio overviews.
- Lightweight video overviews.
- Personal AI agent.

## 65. PHASE 4 — COMMUNICATION AND SERVICES

Implement:

- Campus Connect.
- Mentor dashboard.
- Lecturer Connect.
- Canteen.
- Resource sharing.
- Campus Automations.
- Administrative workflows.

## 66. PHASE 5 — CAMPUS NAVIGATION

Implement:

- Lightweight campus maps.
- Indoor navigation.
- VR viewer.
- Panorama management.
- Selective offline downloading.
- Actual campus imagery integration when available.

## 67. PHASE 6 — ADVANCED MODULES

Implement:

- Campus Lab.
- Campus Exam.
- Campus Career.
- Placements.
- Campus Bridge.
- Innovation Exchange.
- Campus Vault.
- Campus Feedback.
- Events and clubs.
- Marketplace.
- Academic Time Machine.
- Campus Knowledge Graph.

## 68. PHASE 7 — ADVANCED INFRASTRUCTURE

Implement where dependencies permit:

- Dedicated secure examination client.
- Advanced communication encryption.
- Voice and video calls.
- Campus Live.
- AR navigation.
- Operational digital twin.
- Intelligent Lecture Companion.
- Authorized GPS integrations.
- Advanced university infrastructure integrations.

## 69. PHASE 8 — OPTIMIZATION AND JURY READINESS

Complete:

- Performance optimization.
- Storage measurements.
- Security testing.
- Accessibility testing.
- Cross-device testing.
- Multi-role synchronization testing.
- Regression testing.
- Demo environment.
- Documentation.
- Deployment preparation.

Phases may be adjusted according to existing implementation progress and dependencies, but do not silently remove any planned module.

# PART XIV — TESTING AND ACCEPTANCE CRITERIA

## 70. REQUIRED TESTING

Implement:

- Unit tests.
- Integration tests.
- End-to-end tests.
- Authentication tests.
- Authorization tests.
- Database security-rule tests.
- File permission tests.
- Real-time synchronization tests.
- Multi-account tests.
- Offline and reconnect tests.
- Storage usage tests.
- Performance tests.
- Accessibility tests.
- Responsive layout tests.
- AI citation tests.
- Assignment workflow tests.
- Attendance calculation tests.
- Dayflow regression tests.
- Security tests.

Test with simultaneous sessions for different account roles.

Verify that unauthorized accounts cannot access protected data even through direct backend requests.

## 71. DEFINITION OF DONE

A feature is considered complete only when:

- Its interface works.
- Its underlying functionality works.
- Required data persists.
- Permissions are enforced.
- Appropriate real-time synchronization works.
- Loading and error states exist.
- Relevant tests pass.
- Mobile and desktop layouts are usable.
- Documentation exists.
- Known limitations are disclosed.

A button, mockup or static dashboard alone does not constitute a completed feature.

## 72. FINAL DELIVERY REQUIREMENTS

Provide:

- Updated working source code.
- Functional local development environment.
- Functional shared backend integration.
- Secure account-role implementation.
- Functional interconnected modules.
- Original Dayflow integration where source is available.
- Working demonstration environment.
- Actual test results.
- Actual measured storage usage.
- Performance results.
- Security findings.
- Deployment instructions.
- Remaining dependency list.
- Clearly identified incomplete features.
- Future scaling recommendations.

Maintain an implementation tracker containing:

- Module.
- Feature.
- Implementation status.
- Testing status.
- Dependencies.
- Blockers.
- Known limitations.

Never mark an unimplemented feature as complete.

# FINAL EXECUTION INSTRUCTION

Begin by auditing the existing Campus Life repository.

Preserve the existing project and all working features.

Then implement the system incrementally, prioritizing genuine functionality, integration, security, privacy and performance.

Do not merely produce another architectural proposal.

Work through the implementation phases, test completed functionality, resolve errors and maintain accurate progress documentation.

When external dependencies are unavailable, continue building independent functionality and clearly document what is required.

The ultimate objective is to create a genuinely functional, lightweight, independent and interconnected AI-powered University Operating System that can be demonstrated before receiving university funding, dedicated GPU infrastructure or official institutional integration.

Campus Life must be ambitious in functionality, disciplined in engineering, transparent about limitations and practical for ordinary students.

Build Campus Life as a unified ecosystem, not a collection of disconnected applications.