import {
  actions,
  state,
  $,
  esc,
  btn,
  go,
  card,
  badge,
  rows,
  row,
  first,
  item,
  api,
  mutate,
  write,
  field,
  dialog,
  toast,
  today,
  localDate,
  date,
  clock,
  fileURL,
  upload,
  download,
  empty,
} from "./ui.js";
export const allRoles = {
  student: "Student",
  lecturer: "Lecturer",
  mentor: "Mentor",
  canteen: "Canteen staff",
  admin: "University admin",
  management: "Management",
  librarian: "Librarian",
  lab: "Lab administrator",
  placement: "Placement officer",
  examiner: "Exam administrator",
  coordinator: "Club coordinator",
  alumni: "Alumni",
  super: "Super-admin",
};
const flow = (k, b) => mutate("flow/" + k, b);
const who = (id) =>
  [...state.members, ...state.staff].find((x) => x.id === id)?.name ||
  rows("message").find((x) => x.owner === id)?.name ||
  "Contact";
const nameList = (list) => list.map((m) => [m.id, m.name]);
actions.permissions = (id) => {
  const m = state.members.find((x) => x.id === id);
  const allowed = Object.entries(allRoles).filter(
    ([r]) => !["student", "super", "admin", m.role].includes(r),
  );
  dialog(
    "Additional access · " + m.name,
    allowed
      .map(
        ([r, label]) =>
          '<label class="checkline"><input type="checkbox" name="extra" value="' +
          r +
          '" ' +
          (m.extra.includes(r) ? "checked" : "") +
          ">" +
          esc(label) +
          "</label>",
      )
      .join("") +
      field("suspended", "Suspend account", "checkbox", m.suspended, false) +
      "<p>Applying this signs the member out on all devices.</p>",
    (f, form) =>
      flow("permissions", {
        uid: id,
        extra: new FormData(form).getAll("extra"),
        suspended: !!f.suspended,
      }),
  );
};
actions.pairMentor = () => {
  const a = state.members.filter((x) => x.role === "student"),
    b = state.members.filter(
      (x) => x.role === "mentor" || x.extra.includes("mentor"),
    );
  if (!a.length || !b.length)
    return toast("A student and a mentor must be registered first.");
  dialog(
    "Assign a mentor",
    field("student", "Mentee", nameList(a)) +
      field("mentor", "Mentor", nameList(b)),
    (f) => flow("mentee", f),
  );
};
let contact;
actions.talk = (id) => {
  contact = id;
  state.navigate("connect");
};
actions.sendMessage = async () => {
  const note = $("#messageInput").value.trim();
  if (note) await flow("message", { to: contact, note });
};
actions.taskFrom = (id) => {
  const m = row("message", id);
  dialog(
    "Save a private task",
    field("title", "Task", "text", m.note.slice(0, 120)) +
      field("due", "Due date", "date", today()),
    (f) =>
      write("task", {
        ...f,
        minutes: 30,
        done: false,
        priority: "Medium",
        source: m.id,
      }),
  );
};
function connect() {
  const people = new Set(
    state.me.role === "student"
      ? [
          ...rows("classroom").map((x) => x.owner),
          ...rows("mentee").map((x) => x.owner),
        ]
      : state.me.role === "mentor"
        ? state.members.map((m) => m.id)
        : rows("classroom").flatMap((x) => x.students),
  );
  if (!people.has(contact)) contact = [...people][0];
  const messages = rows("message")
    .filter((m) => m.owner === contact || m.to === contact)
    .reverse();
  return card(
    "Campus Connect",
    '<p>Private text between enrolled students and their lecturers or assigned mentors. Messages are stored on this server. No phone numbers needed.</p><div class="tabs">' +
      [...people]
        .map((id) =>
          btn("talk:" + id, esc(who(id)), id === contact ? "primary" : "bare"),
        )
        .join("") +
      "</div>" +
      (contact
        ? '<div class="thread">' +
          (messages
            .map((x) =>
              item(
                x.owner === state.me.id ? "You" : x.name,
                x.note,
                btn("taskFrom:" + x.id, "Save task", "link"),
              ),
            )
            .join("") || empty("No messages yet.")) +
          '</div><div class="actions"><input id="messageInput" aria-label="Message" maxlength="5000" placeholder="Write a message">' +
          btn("sendMessage", "Send", "primary") +
          "</div>"
        : empty("No assigned contacts yet.")),
  );
}
actions.mentorReply = (id, status) =>
  mutate("respond", { id, version: row("appointment", id).version, status });
function mentor() {
  return (
    card(
      "Assigned mentees",
      state.members
        .map((x) =>
          item(x.name, "Academic support", btn("talk:" + x.id, "Message")),
        )
        .join("") || empty("No assigned mentees."),
    ) +
    card(
      "Meeting requests",
      rows("appointment")
        .filter((x) => x.lecturer === state.me.id)
        .map((x) =>
          item(
            x.topic,
            date(x.date) + " · " + clock(x.time) + " · " + x.note,
            x.status === "Requested"
              ? btn("mentorReply:" + x.id + ":Accepted", "Accept") +
                  btn("mentorReply:" + x.id + ":Declined", "Decline")
              : badge(x.status),
          ),
        )
        .join("") || empty("No requests."),
    )
  );
}
const requestTypes = [
  "Bonafide certificate",
  "Leave",
  "ID replacement",
  "Grievance",
  "Revaluation",
  "Fee receipt",
  "Verification",
  "No dues",
  "Wi-Fi",
  "Maintenance",
  "Accessibility",
  "Canteen feedback",
];
actions.request = () =>
  dialog(
    "Student request",
    field("type", "Service", requestTypes) +
      field("note", "Details", "area") +
      field(
        "file",
        "Optional supporting file",
        [["", "No file"], ...nameList(rows("file"))],
        "",
        false,
      ),
    (f) => flow("request", { ...f, file: f.file || null }),
    "Send to campus office",
  );
actions.resolve = (id) =>
  dialog(
    "Respond to request",
    field("status", "Outcome", [
      "In review",
      "Approved",
      "Rejected",
      "Resolved",
    ]) + field("note", "Reason or next step", "area"),
    (body) =>
      flow("resolve", { id, version: row("request", id).version, body }),
  );
function requests() {
  const admin = state.me.role === "admin";
  return card(
    "Campus OneStop",
    "<p>Practice requests and maintenance reports. Campus approvals here do not issue official documents.</p>" +
      (rows("request")
        .map((x) =>
          item(
            x.type + " · " + x.id.slice(0, 8),
            x.name +
              " · " +
              x.note +
              " " +
              x.history.map((m) => m.status + " — " + m.note).join(" · "),
            badge(x.status) +
              (x.file
                ? '<a href="' + fileURL(x.file) + '" download>Attachment</a>'
                : "") +
              (admin && ["Submitted", "In review"].includes(x.status)
                ? btn("resolve:" + x.id, "Respond")
                : ""),
          ),
        )
        .join("") || empty("No requests yet.")),
    admin ? "" : btn("request", "New request", "primary"),
  );
}
actions.resource = () =>
  dialog(
    "New resource",
    field("title", "Resource name") + field("room", "Location"),
    (f) => flow("resource", f),
  );
actions.bookSlot = (target) =>
  dialog(
    "Book resource",
    field("date", "Date", "date", today()) +
      field("start", "Start", "time") +
      field("end", "End", "time"),
    (f) => flow("booking", { ...f, target }),
    "Reserve",
  );
actions.cancelSlot = (id) =>
  flow("cancel-booking", { id, version: row("booking", id).version });
function resources() {
  const staff = ["admin", "lab", "librarian"].includes(state.me.role);
  return (
    card(
      "Spaces and equipment",
      rows("resource")
        .map((x) =>
          item(
            x.title,
            x.room,
            staff ? "" : btn("bookSlot:" + x.id, "Reserve"),
          ),
        )
        .join("") ||
        empty(
          "A lab or university administrator can add rooms and equipment here.",
        ),
      staff ? btn("resource", "Add resource", "primary") : "",
    ) +
    card(
      staff ? "Reservations" : "Your reservations",
      rows("booking")
        .map((x) =>
          item(
            row("resource", x.target)?.title,
            x.name + " · " + date(x.date) + " " + x.start + "–" + x.end,
            staff ? "" : btn("cancelSlot:" + x.id, "Cancel"),
          ),
        )
        .join("") || empty("No reservations."),
    )
  );
}
actions.opportunity = () =>
  dialog(
    "New opportunity",
    field("title", "Position") +
      field("eligibility", "Eligibility and instructions", "area") +
      field("due", "Deadline", "date"),
    (f) => flow("opportunity", f),
  );
actions.applyJob = (target) =>
  dialog("Apply", field("note", "Application statement", "area"), (f) =>
    flow("apply", { ...f, target }),
  );
actions.updateJob = (id) =>
  dialog(
    "Application outcome",
    field("status", "Decision", ["Interview", "Selected", "Closed"]),
    (f) =>
      flow("application", {
        ...f,
        id,
        version: row("application", id).version,
      }),
  );
function placements() {
  const staff = state.me.role === "placement";
  return (
    card(
      "Placement opportunities",
      rows("opportunity")
        .map((x) =>
          item(
            x.title,
            x.eligibility + " · due " + date(x.due),
            staff || rows("application").some((a) => a.target === x.id)
              ? ""
              : btn("applyJob:" + x.id, "Apply"),
          ),
        )
        .join("") || empty("No opportunities posted."),
      staff ? btn("opportunity", "Publish", "primary") : "",
    ) +
    card(
      "Applications",
      rows("application")
        .map((x) =>
          item(
            row("opportunity", x.target)?.title,
            x.name + " · " + x.note,
            badge(x.status) + (staff ? btn("updateJob:" + x.id, "Review") : ""),
          ),
        )
        .join("") || empty("No applications."),
    )
  );
}
actions.newExam = () =>
  dialog(
    "Schedule exam",
    field("subject", "Subject") +
      field("name", "Exam name") +
      field("room", "Room") +
      field("date", "Exam date", "date") +
      field("time", "Start", "time") +
      field("max", "Maximum marks", "number", 50),
    (f) => write("assessment", { ...f, max: +f.max }),
  );
export function services(p) {
  if (p === "examination")
    return card(
      "Exam schedule",
      rows("assessment")
        .map((x) =>
          item(
            x.subject + " · " + x.name,
            date(x.date) + " " + clock(x.time) + " · " + x.room,
          ),
        )
        .join("") || empty("No exams yet."),
      btn("newExam", "Schedule", "primary"),
    );
  if (p === "insights")
    return card(
      "Campus operations",
      state.metrics
        .map((x) =>
          item(
            state.school.name,
            x.users +
              " accounts · " +
              x.orders +
              " collected orders · ₹" +
              x.gross / 100 +
              " simulated sales",
          ),
        )
        .join("") +
        item(
          "Academic activity",
          rows("timetable").length +
            " class slots · " +
            rows("assessment").length +
            " assessments",
        ) +
        item(
          "Campus services",
          rows("event").length +
            " events · " +
            rows("resource").length +
            " resources",
        ),
    );
  return { connect, mentor, requests, resources, placements }[p]();
}
