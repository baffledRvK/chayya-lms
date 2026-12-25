import {
  state,
  actions,
  $,
  esc,
  icon,
  btn,
  go,
  plus,
  card,
  empty,
  badge,
  item,
  stat,
  edit,
  del,
  toggle,
  bar,
  rows,
  row,
  first,
  list,
  sum,
  date,
  today,
  dayName,
  clock,
  when,
  dialog,
  field,
  mutate,
  localDate,
  money,
} from "./ui.js";
const sorted = (a, key) =>
  [...a].sort((x, y) => (x[key] || "z").localeCompare(y[key] || "z"));
const classes = () => [...rows("timetable"), ...rows("lesson")];
const byDay = (d) =>
  sorted(
    classes().filter((x) => x.day === d),
    "start",
  );
const tasks = () =>
  sorted(rows("task"), "due").sort((a, b) => Number(a.done) - Number(b.done));
const timeStudied = (n = 7) =>
  sum(
    rows("focus").filter(
      (x) =>
        x.date >=
          localDate(new Date(Date.now() - (n - 1) * 86400000)).slice(0, 10) &&
        x.date <= today(),
    ),
    (x) => x.minutes,
  );
const duration = (m) =>
  m >= 60
    ? Math.floor(m / 60) + "h " + (m % 60 ? (m % 60) + "m" : "")
    : m + "m";
const records = () => rows("record").filter((x) => x.student === state.me.id);
const marks = () => [
  ...records().filter((x) => x.exam),
  ...rows("evaluation")
    .filter((x) => x.status === "Published")
    .map((x) => {
      const a = row("assignment", x.assignment);
      return {
        ...x,
        subject: row("classroom", a.classId)?.title,
        exam: a.title,
        date: a.due,
        max: a.max,
        value: x.score,
      };
    }),
];
const groups = (list, by) => Object.entries(Object.groupBy(list, by));
export function attendance() {
  return [
    ...rows("attendance"),
    ...groups(
      records().filter((x) => !x.exam),
      (x) => x.subject,
    ).map(([subject, a]) => ({
      subject,
      total: a.length,
      attended: a.filter((x) => x.value).length,
    })),
  ];
}
function grades() {
  return [
    ...rows("grade"),
    ...groups(marks(), (x) => x.subject).map(([subject, a]) => {
      const p = (sum(a, (x) => x.value) * 100) / sum(a, (x) => x.max);
      return {
        subject,
        sem: "CIE estimate",
        credits: 1,
        points:
          p >= 90
            ? 10
            : p >= 80
              ? 9
              : p >= 70
                ? 8
                : p >= 60
                  ? 7
                  : p >= 50
                    ? 6
                    : p >= 40
                      ? 5
                      : 0,
      };
    }),
  ];
}
export const gpa = (a) =>
  sum(a, (x) => x.credits)
    ? (sum(a, (x) => x.points * x.credits) / sum(a, (x) => x.credits)).toFixed(
        2,
      )
    : "—";
export const percent = (a) =>
  a.length
    ? ((sum(a, (x) => x.attended) * 100) / sum(a, (x) => x.total)).toFixed(1) +
      "%"
    : "—";
function taskLine(x, full = false) {
  return (
    '<div class="task ' +
    (x.done ? "done" : "") +
    '">' +
    toggle("task", x) +
    '<div class="grow"><strong>' +
    esc(x.title) +
    "</strong><small>" +
    esc(x.subject || "Personal") +
    (full ? " · " + x.minutes + " min" : "") +
    "</small></div>" +
    badge(
      when(x.due),
      x.due && x.due <= today()
        ? "rose"
        : x.priority === "High"
          ? "orange"
          : "neutral",
    ) +
    (full ? '<div class="actions">' + edit("task", x) + "</div>" : "") +
    "</div>"
  );
}
function scheduleLine(x, i, full = false) {
  const n = localDate().slice(11, 16),
    live = x.day === new Date().getDay() && x.start <= n && x.end > n;
  return (
    '<div class="lecture"><div class="times">' +
    clock(x.start) +
    "<small>" +
    clock(x.end) +
    '</small></div><i style="background:' +
    (x.color || ["#8765ec", "#1bb892", "#ec9948", "#608ef7"][i % 4]) +
    '"></i><div class="grow"><strong>' +
    esc(x.subject) +
    "</strong><small>" +
    icon("MapPin", 13) +
    esc(x.room || "Room pending") +
    (full
      ? " · " +
        esc(
          x.teacher ||
            state.staff.find((s) => s.id === x.owner)?.name ||
            x.course ||
            "Personal",
        )
      : "") +
    "</small></div>" +
    (live ? badge("Live", "green") : "") +
    (full && x.room
      ? btn("route:" + encodeURIComponent(x.room), "Route")
      : "") +
    (full
      ? x.owner === state.me.id
        ? edit("lesson", x)
        : badge("Faculty")
      : "") +
    "</div>"
  );
}
const link = (p, l = "View all") => go(p, l + icon("ArrowUpRight", 16));
function streak() {
  const a = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - 6 + i);
    const m = sum(
      rows("focus").filter((x) => x.date === localDate(dt).slice(0, 10)),
      (x) => x.minutes,
    );
    return { m, l: dayName(dt.getDay()) };
  });
  return (
    '<div class="chart">' +
    a
      .map(
        (x) =>
          "<div><small>" +
          x.m +
          'm</small><i style="height:' +
          Math.round((85 * x.m) / Math.max(60, ...a.map((y) => y.m))) +
          'px"></i>' +
          x.l +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
export function home() {
  const now = new Date(),
    name = (first("profile").name || state.me.name).split(" ")[0],
    a = byDay(now.getDay()),
    pending = tasks().filter((t) => !t.done),
    att = attendance();
  return (
    '<div class="hero"><div><span class="eyebrow">' +
    icon("CalendarDays", 16) +
    now.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }) +
    "</span><h1>Good " +
    (now.getHours() < 12
      ? "morning"
      : now.getHours() < 17
        ? "afternoon"
        : "evening") +
    ", " +
    esc(name) +
    "!</h1><p>" +
    (a.length
      ? "You have " +
        a.length +
        " class" +
        (a.length === 1 ? "" : "es") +
        " today."
      : "No classes today.") +
    " " +
    (pending.length
      ? pending.length +
        " task" +
        (pending.length === 1 ? " is" : "s are") +
        " on your list."
      : "You’re all caught up.") +
    '</p><div class="actions">' +
    plus("task", "Add task") +
    go("study", "Start focus " + icon("Timer", 16), "white") +
    '</div></div><img alt="" width="520" height="308" src="/quad.svg"></div>' +
    '<div class="tiles">' +
    [
      ["attendance", "Attendance", percent(att), "UserCheck", "purple"],
      ["study", "Open tasks", pending.length, "ListChecks", "orange"],
      ["grades", "Current CGPA", gpa(grades()), "GraduationCap", "green"],
      ["study", "Study this week", duration(timeStudied()), "Clock3", "blue"],
    ]
      .map(([p, ...args]) => go(p, stat(...args), "tileBtn"))
      .join("") +
    "</div>" +
    '<div class="split">' +
    card(
      icon("CalendarDays") + "Today’s classes",
      a.map((x, i) => scheduleLine(x, i)).join("") ||
        empty("Enjoy a free day. Your next class is in the timetable."),
      link("timetable", "Timetable"),
    ) +
    card(
      icon("ListTodo") + "Upcoming tasks",
      pending
        .slice(0, 4)
        .map((x) => taskLine(x))
        .join("") || empty("No upcoming tasks."),
      link("study"),
    ) +
    "</div>" +
    card(
      "Quick access",
      '<div class="quick">' +
        [
          state.hosted
            ? ["workspace", "Grid2X2", "Google tools"]
            : ["canteen", "Utensils", "Canteen"],
          ["tutor", "Sparkles", "Study guide"],
          ["map", "Map", "Campus map"],
          state.hosted
            ? ["notes", "NotebookPen", "Notes"]
            : ["files", "Folder", "My files"],
          ["money", "Wallet", "Budget"],
          state.hosted
            ? ["calendar", "CalendarDays", "Calendar"]
            : ["events", "Ticket", "Events"],
        ]
          .map(([p, i, l]) => go(p, icon(i, 21) + l, "quickBtn"))
          .join("") +
        "</div>",
    ) +
    '<div class="split">' +
    card("Study minutes", streak(), link("study")) +
    card(
      "Campus updates",
      rows("announcement")
        .slice(0, 2)
        .map((x) => item(x.title, x.note))
        .join("") || empty("No announcements."),
      state.hosted ? link("learn", "Classroom") : link("events"),
    ) +
    "</div>"
  );
}
let filter = "Open";
export function study() {
  const shown = tasks().filter(
    (t) =>
      filter === "All" ||
      (filter === "Done"
        ? t.done
        : !t.done &&
          (filter === "Open" ||
            (filter === "Today"
              ? t.due === today()
              : filter === "Upcoming"
                ? t.due > today()
                : t.due && t.due < today()))),
  );
  return (
    card(
      "My tasks",
      '<div class="tabs">' +
        ["Open", "Today", "Upcoming", "Overdue", "Done", "All"]
          .map((f) => btn("filter:" + f, f, f === filter ? "primary" : "bare"))
          .join("") +
        "</div>" +
        (shown.map((x) => taskLine(x, true)).join("") ||
          empty("No tasks in this view.")),
      plus("task", "New task"),
    ) +
    '<div class="split">' +
    card(
      "Focus timer",
      '<div class="timer" id="timer"></div><p>' +
        duration(timeStudied(1)) +
        " today · " +
        duration(timeStudied()) +
        " this week</p>",
      go("tutor", "Ask tutor"),
    ) +
    card("Last seven days", streak(), go("workspace", "Classroom")) +
    "</div>"
  );
}
actions.filter = (f) => {
  filter = f;
  state.render();
};
let weekday = new Date().getDay();
export function timetable() {
  return card(
    "Weekly timetable",
    '<div class="tabs">' +
      [1, 2, 3, 4, 5, 6, 0, "week"]
        .map((n) =>
          btn(
            "day:" + n,
            n === "week" ? "All" : dayName(n),
            weekday === n ? "primary" : "bare",
          ),
        )
        .join("") +
      "</div>" +
      [1, 2, 3, 4, 5, 6, 0]
        .filter((d) => weekday === "week" || weekday === d)
        .map(
          (d) =>
            "<h3>" +
            dayName(d) +
            "</h3>" +
            (byDay(d)
              .map((x, i) => scheduleLine(x, i, true))
              .join("") || empty("No classes scheduled.")),
        )
        .join(""),
    plus("lesson", "Add personal class"),
  );
}
actions.day = (d) => {
  weekday = d === "week" ? d : +d;
  state.render();
};
export function academics(p) {
  if (p === "attendance") {
    const a = attendance();
    return (
      card(
        "Overall attendance · " + percent(a),
        "<p>Target 80% across all classes. Faculty entries are read-only.</p>",
        plus("attendance", "Track a subject"),
      ) +
      '<div class="split">' +
      (a
        .map((x) => {
          const pct = (x.attended / x.total) * 100,
            low = pct < 80;
          return card(
            esc(x.subject),
            "<h1>" +
              pct.toFixed(1) +
              "%</h1>" +
              bar(pct, low ? "low" : "") +
              "<p>" +
              x.attended +
              " of " +
              x.total +
              " attended · " +
              (low
                ? "Attend " +
                  (4 * x.total - 5 * x.attended) +
                  " in a row to recover."
                : "You can miss " +
                  Math.floor(x.attended * 1.25 - x.total) +
                  " more.") +
              "</p>" +
              (x.id
                ? btn("mark:" + x.id + ":1", "Present") +
                  btn("mark:" + x.id + ":0", "Absent")
                : badge("Faculty")),
            x.id
              ? edit("attendance", x)
              : badge(low ? "At risk" : "On track", low ? "rose" : "green"),
          );
        })
        .join("") || empty("No subjects yet.")) +
      "</div>"
    );
  }
  if (p === "exams")
    return (
      card(
        "Exams & assessments",
        sorted([...rows("exam"), ...rows("assessment")], "date")
          .map((x) =>
            item(
              x.subject + " · " + x.name,
              date(x.date) +
                " · " +
                clock(x.time) +
                " · " +
                x.room +
                " · " +
                x.max +
                " marks",
              (x.score != null ? badge(x.score + "/" + x.max) : "") +
                (x.owner === state.me.id ? edit("exam", x) : badge("Faculty")),
            ),
          )
          .join("") || empty("No scheduled exams."),
        plus("exam", "Add exam"),
      ) +
      card(
        "Marks",
        [...marks(), ...rows("exam").filter((x) => x.score != null)]
          .map(
            (x) =>
              item(
                x.subject + " · " + (x.exam || x.name),
                date(x.date),
                badge((x.value ?? x.score) + " / " + x.max),
              ) + bar(((x.value ?? x.score) / x.max) * 100),
          )
          .join("") || empty("No results yet."),
      )
    );
  const a = grades(),
    g = first("goal"),
    c = sum(a, (x) => x.credits),
    need = g.remaining
      ? (g.target * (c + g.remaining) - sum(a, (x) => x.credits * x.points)) /
        g.remaining
      : null;
  return (
    card(
      "CGPA · " + gpa(a),
      "<p>" +
        c +
        " credits · 10 point scale. Each subject with faculty marks adds a one-credit estimate. Confirm your university’s grading policy.</p>",
      plus("grade", "Add grade"),
    ) +
    card(
      "Target planner",
      need === null
        ? "Set a goal and remaining credits."
        : "Target " +
            g.target +
            " · " +
            (need > 10
              ? "Unreachable with the remaining credits."
              : need <= 0
                ? "Goal secured."
                : "Average " +
                  need.toFixed(2) +
                  " over " +
                  g.remaining +
                  " more credits."),
      plus("goal", "Set goal"),
    ) +
    groups(a, (x) => x.sem)
      .map(([s, b]) =>
        card(
          "Semester " + esc(s) + " · SGPA " + gpa(b),
          b
            .map((x) =>
              item(
                x.subject,
                x.credits + " credits",
                badge(x.points + " points") + (x.id ? edit("grade", x) : ""),
              ),
            )
            .join(""),
        ),
      )
      .join("")
  );
}
actions.mark = (id, value) => {
  const x = row("attendance", id);
  return mutate("write", {
    kind: "attendance",
    id,
    version: x.version,
    body: {
      subject: x.subject,
      total: x.total + 1,
      attended: x.attended + Number(value),
    },
  });
};

export function desk() {
  return (
    card(
      "Class register",
      item(
        "Enrolled students",
        state.members.length + " students in this campus",
        btn("register:attendance", "Attendance") +
          btn("register:marks", "Upload marks", "primary"),
      ),
    ) +
    card(
      "Teaching schedule",
      list("timetable", (x) =>
        item(
          x.subject,
          dayName(x.day) +
            " · " +
            clock(x.start) +
            " – " +
            clock(x.end) +
            " · " +
            x.room,
          x.owner === state.me.id ? edit("timetable", x) : "",
        ),
      ),
      plus("timetable", "Add class"),
    ) +
    card(
      "Exams",
      list("assessment", (x) =>
        item(
          x.subject + " · " + x.name,
          date(x.date) +
            " · " +
            clock(x.time) +
            " · " +
            x.room +
            " · " +
            x.max +
            " marks",
          x.owner === state.me.id ? edit("assessment", x) : "",
        ),
      ),
      plus("assessment", "Schedule"),
    ) +
    card(
      "Appointments",
      list("appointment", (x) =>
        item(
          (state.members.find((y) => y.id === x.owner)?.name || "Student") +
            " · " +
            x.topic,
          date(x.date) + " " + x.time + " · " + x.note,
          x.status === "Requested"
            ? ["Accepted", "Declined"]
                .map((s) => btn("respond:" + x.id + ":" + s, s))
                .join("")
            : badge(x.status),
        ),
      ),
    ) +
    card(
      "My submissions",
      list("record", (x) =>
        item(
          x.subject + " · " + (x.exam || "Attendance"),
          date(x.date) +
            " · " +
            (state.members.find((m) => m.id === x.student)?.name || ""),
          badge(
            x.exam ? x.value + "/" + x.max : x.value ? "Present" : "Absent",
          ),
        ),
      ),
    )
  );
}
actions.respond = (id, status) =>
  mutate("respond", { id, status, version: row("appointment", id).version });
actions.register = (kind) => {
  const marks = kind === "marks",
    students = state.members;
  dialog(
    marks ? "Upload marks" : "Record attendance",
    field("subject", "Subject") +
      field("date", "Date", "date", today()) +
      (marks
        ? field("exam", "Exam") + field("max", "Maximum marks", "number", 50)
        : "") +
      students
        .map((x) =>
          field(
            x.id,
            x.name + " · " + x.usn,
            marks ? "number" : ["Present", "Absent"],
            "",
            !marks,
          ),
        )
        .join(""),
    (f) =>
      mutate("academic", {
        date: f.date,
        subject: f.subject,
        exam: f.exam || "",
        max: marks ? +f.max : 1,
        rows: students
          .filter((x) => f[x.id] !== "")
          .map((x) => ({
            student: x.id,
            value: marks ? Number(f[x.id]) : f[x.id] === "Present",
          })),
      }),
  );
};
export function plan(q) {
  if (/attend/i.test(q))
    return (
      "Overall attendance is " +
      percent(attendance()) +
      ". " +
      attendance()
        .filter((x) => x.attended / x.total < 0.8)
        .map(
          (x) =>
            x.subject +
            " needs " +
            (4 * x.total - 5 * x.attended) +
            " consecutive classes.",
        )
        .join(" ")
    );
  if (/gpa/i.test(q)) return "Your estimated CGPA is " + gpa(grades()) + ".";
  if (/exam|cie/i.test(q))
    return (
      sorted(
        [...rows("exam"), ...rows("assessment")].filter(
          (x) => x.date >= today(),
        ),
        "date",
      )
        .map((x) => x.subject + " · " + x.name + " on " + date(x.date))
        .join("\n") || "No upcoming exams."
    );
  if (/class/i.test(q))
    return (
      byDay(new Date().getDay())
        .map((x) => clock(x.start) + " · " + x.subject + " · " + x.room)
        .join("\n") || "No classes today."
    );
  if (/plan|revise|task/i.test(q))
    return (
      tasks()
        .filter((t) => !t.done)
        .slice(0, 4)
        .map(
          (x, i) =>
            i +
            1 +
            ". " +
            x.title +
            " · " +
            Math.min(60, x.minutes) +
            " minutes. Due " +
            when(x.due),
        )
        .join("\n") || "Your list is clear. Try a 25-minute revision session."
    );
}
