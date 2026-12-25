import { draftBuffer } from "../src/drafts.js";
import { quizzes } from "./quiz.js";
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
import { personalAgenda } from "./dayflow.js";
import { extractPages } from "./learning.js";
import { attendance } from "./academic.js";
const teacher = () => state.me.role === "lecturer";
const flow = (name, data) => mutate("flow/" + name, data);
const byClass = (k, id) => rows(k).filter((x) => x.classId === id);
const versions = (a) => rows("submission").filter((s) => s.assignment === a.id);
const review = (s) => rows("evaluation").find((e) => e.submission === s.id);
const member = (id) =>
  state.members.find((m) => m.id === id)?.name || "Student";
const attachment = (x) =>
  x.file
    ? '<a href="' + fileURL(x.file) + '" download>Download attachment</a>'
    : "";
const chooseFile = () =>
  '<label>Attachment · up to 5 MB<input type="file" name="attachment" accept=".txt,.pdf,.docx,.pptx,.jpg,.png"></label>';
const fileOf = async (f, tag) =>
  f.attachment?.size ? upload(f.attachment, tag) : null;
const studentList = (selected) =>
  state.members
    .filter((s) => s.role === "student")
    .map(
      (s) =>
        '<label class="checkline"><input type="checkbox" name="student" value="' +
        s.id +
        '" ' +
        (!selected || selected.includes(s.id) ? "checked" : "") +
        ">" +
        esc(s.name) +
        " · " +
        esc(s.usn) +
        "</label>",
    )
    .join("") || empty("No students registered.");
actions.classroom = (id) => {
  const old = row("classroom", id);
  dialog(
    old ? "Manage enrolment" : "New classroom",
    (old
      ? ""
      : field("title", "Subject") +
        field("section", "Department and section")) +
      "<h3>Enrolled students</h3>" +
      studentList(old?.students),
    async (f, form) => {
      const students = new FormData(form).getAll("student");
      await flow(
        old ? "enrolment" : "classroom",
        old
          ? { id, version: old.version, students }
          : { title: f.title, section: f.section, students },
      );
    },
  );
};
actions.assign = (classId) =>
  dialog(
    "Publish assignment",
    field("title", "Title") +
      field("instructions", "Instructions", "area") +
      field("rubric", "Grading rubric", "area", "", false) +
      field("due", "Deadline", "date", today()) +
      field("time", "Time", "time", "23:59") +
      field("max", "Maximum marks", "number", 20),
    (f) => flow("assignment", { ...f, classId, max: +f.max }),
    "Publish to class",
  );
actions.material = (classId) =>
  dialog(
    "Share material",
    field("title", "Title") +
      field("text", "Reading or transcript", "area", "", false) +
      chooseFile() +
      "<p>Students in this class will see the file and its readable text in Studio. PDF indexing covers up to 20 pages.</p>",
    async (f) => {
      const pages =
        f.attachment.size && /\.(pdf|txt)$/i.test(f.attachment.name)
          ? await extractPages(f.attachment)
          : [];
      if (f.text.trim()) pages.push(f.text.trim());
      const file = await fileOf(f, "Class material");
      await flow("material", { classId, title: f.title, pages, file });
    },
    "Share with class",
  );
actions.discuss = (classId) =>
  dialog(
    "Class discussion",
    field("note", "Post to this class", "area"),
    (f) => flow("discussion", { ...f, classId }),
    "Post",
  );
function versionLine(s) {
  const ev = review(s);
  return item(
    (teacher() ? member(s.owner) + " · " : "") +
      "Version " +
      s.attempt +
      (s.late ? " · Late" : ""),
    new Date(s.updated).toLocaleString("en-IN"),
    badge(
      ev
        ? ev.status + (ev.status === "Published" ? " · " + ev.score : "")
        : "Submitted",
    ) + btn("review:" + s.id, teacher() ? "Evaluate" : "View work"),
  );
}
function assignments(a) {
  const all = versions(a),
    latest = all[0],
    can = !latest || review(latest)?.status === "Returned";
  const missing = teacher()
    ? row("classroom", a.classId)
        .students.filter((id) => !all.some((x) => x.owner === id))
        .map(member)
    : [];
  return (
    '<div class="subpanel">' +
    item(
      a.title,
      "Due " + date(a.due) + " · " + clock(a.time) + " · " + a.max + " marks",
      !teacher() && can
        ? btn(
            "workspace:" + a.id,
            latest ? "Revise work" : "Open workspace",
            "primary",
          )
        : "",
    ) +
    '<p class="pre">' +
    esc(a.instructions) +
    "</p>" +
    (a.rubric ? "<p>Rubric · " + esc(a.rubric) + "</p>" : "") +
    (missing.length
      ? "<small>Awaiting work from " + esc(missing.join(", ")) + "</small>"
      : "") +
    all.map(versionLine).join("") +
    "</div>"
  );
}
export function learn() {
  return (
    card(
      "Campus Learn",
      "<p>Class materials, discussions, assignments and feedback. Deadlines appear automatically in DayFlow and Calendar.</p>",
      teacher()
        ? btn("classroom", "New classroom", "primary")
        : go("dayflow", "DayFlow"),
    ) +
    (rows("classroom")
      .map((c) =>
        card(
          esc(c.title) + " · " + esc(c.section),
          '<div class="actions">' +
            (teacher()
              ? btn("assign:" + c.id, "New assignment", "primary") +
                btn("material:" + c.id, "Share material") +
                btn("gradebook:" + c.id, "Export grades")
              : "") +
            btn("discuss:" + c.id, "Post to class") +
            "</div>" +
            "<h3>Assignments</h3>" +
            (byClass("assignment", c.id).map(assignments).join("") ||
              empty("No assignments yet.")) +
            quizzes(c) +
            "<h3>Materials</h3>" +
            (byClass("material", c.id)
              .map((x) =>
                item(
                  x.title,
                  x.pages.length + " sources or pages",
                  attachment(x) +
                    btn("source:material:" + x.id, "Study in Studio"),
                ),
              )
              .join("") || empty("Nothing shared yet.")) +
            "<h3>Class discussion</h3>" +
            (byClass("discussion", c.id)
              .map((x) => item(x.name, x.note))
              .join("") || empty("Post a question to start.")),
          teacher() ? btn("classroom:" + c.id, "Manage students") : "",
        ),
      )
      .join("") ||
      empty(
        "No enrolled classrooms. A lecturer can create one and select students.",
      ))
  );
}
actions.gradebook = (id) => {
  const grades = byClass("evaluation", id)
    .filter((x) => x.status === "Published")
    .map((x) => ({
      student: member(x.student),
      assignment: row("assignment", x.assignment).title,
      score: x.score,
      maximum: row("assignment", x.assignment).max,
    }));
  download(
    "published-marks.json",
    new Blob([JSON.stringify(grades, null, 2)], { type: "application/json" }),
  );
};
const markup = (text) =>
  esc(text)
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/__([^_]+)__/g, "<u>$1</u>")
    .replace(/==([^=]+)==/g, "<mark>$1</mark>");
actions.workspace = (id) => {
  const a = row("assignment", id),
    previous = versions(a),
    draft = rows("draft").find((x) => x.assignment === id);
  let timer,
    submitting = false;
  const initial = draft || previous[0] || {};
  const text = initial.content || "";
  dialog(
    "Workspace · " + a.title,
    "<p>" +
      esc(a.instructions) +
      '</p><div class="actions">' +
      ["Heading", "Bold", "Underline", "Highlight", "Export"]
        .map((x) => btn("format:" + x, x))
        .join("") +
      '</div><label>Your work<textarea required name="content" class="editor" maxlength="60000">' +
      esc(text) +
      '</textarea></label><small id="draftStatus" role="status">Text autosaves. Keep this window open until saved. Files attach on submission.</small><div id="recovery" hidden><button type="button" data-action="retryWork">Retry save</button> <button type="button" data-action="discardWork">Discard unsaved text</button></div><details><summary>Preview</summary><div class="pre" id="preview"></div></details>' +
      chooseFile() +
      (initial.file
        ? "<p>Previous attachment will be reused unless replaced.</p>"
        : ""),
    async (f) => {
      clearTimeout(timer);
      submitting = true;
      el.readOnly = true;
      try {
        const version = await queue.flush();
        const file = (await fileOf(f, "Coursework")) || initial.file || null;
        await flow("submit", {
          assignment: id,
          attempt: previous.length,
          content: f.content,
          file,
          version,
        });
        toast("Version " + (previous.length + 1) + " submitted.");
      } finally {
        submitting = false;
        el.readOnly = false;
      }
    },
    "Submit version " + (previous.length + 1),
  );
  const el = $("dialog textarea"),
    status = $("#draftStatus"),
    preview = $("#preview");
  preview.innerHTML = markup(text);
  const recovery = $("#recovery"),
    editor = $("#dialog");
  const queue = draftBuffer(
    text,
    draft?.version || 0,
    (content, version) =>
      api("flow/draft", {
        assignment: id,
        content,
        version,
        file: initial.file || null,
        attempt: previous.length,
      }),
    ({ dirty, version, error, blank }) => {
      recovery.hidden = !error;
      status.textContent = error
        ? error.status === 409
          ? "Another copy changed. Export your text, then close and compare with the latest version."
          : error.status && error.status < 500
            ? "Unsaved · " + error.message
            : "Unsaved · kept in this tab. Retrying automatically. Export a copy before leaving."
        : dirty
          ? blank
            ? "Add text to save."
            : "Saving…"
          : "Text saved · version " + version;
    },
  );
  const save = () => {
    clearTimeout(timer);
    return queue.flush().catch(() => {});
  };
  const retry = () => {
    if (queue.canRetry() && !submitting) save();
  };
  const warn = (e) => {
    if (queue.dirty() || submitting) {
      e.preventDefault();
      e.returnValue = true;
    }
  };
  const requestClose = async () => {
    if (submitting) return;
    await save();
    if (!queue.dirty() && el.isConnected && editor.open) editor.close();
  };
  actions.discardWork = () => {
    if (queue.saving() || submitting) return;
    if (
      window.confirm(
        "Close without saving the latest changes? Export your work first if you need it.",
      )
    )
      editor.close();
  };
  actions.retryWork = save;
  state.closeEditor = requestClose;
  const cancel = (e) => {
    e.preventDefault();
    requestClose();
  };
  const interval = setInterval(retry, 8000);
  editor.addEventListener("cancel", cancel);
  window.addEventListener("beforeunload", warn);
  window.addEventListener("online", retry);
  editor.addEventListener(
    "close",
    () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("online", retry);
      window.removeEventListener("beforeunload", warn);
      editor.removeEventListener("cancel", cancel);
      delete state.closeEditor;
      delete actions.discardWork;
      delete actions.retryWork;
      state.refresh().catch(() => toast("Reconnect to load your latest work."));
    },
    { once: true },
  );
  el.oninput = () => {
    preview.innerHTML = markup(el.value);
    queue.set(el.value);
    clearTimeout(timer);
    timer = setTimeout(save, 600);
  };
  el.onblur = () => {
    if (queue.dirty() && !submitting) save();
  };
};
actions.format = (type) => {
  const el = $("dialog textarea");
  if (el.readOnly) return;
  if (type === "Export")
    return download(
      "assignment.md",
      new Blob([el.value], { type: "text/markdown" }),
    );
  const delim = {
    Bold: "**",
    Underline: "__",
    Highlight: "==",
    Heading: "## ",
  }[type];
  el.setRangeText(
    delim +
      (el.value.slice(el.selectionStart, el.selectionEnd) || "Text") +
      (type === "Heading" ? "" : delim),
    el.selectionStart,
    el.selectionEnd,
    "end",
  );
  el.focus();
  el.oninput();
};
actions.review = (id) => {
  const s = row("submission", id),
    ev = review(s),
    a = row("assignment", s.assignment);
  const open = teacher() && (!ev || ev.status === "Draft");
  const original =
    "<h3>Original · version " +
    s.attempt +
    '</h3><div class="pre paper">' +
    markup(s.content) +
    "</div>" +
    attachment(s) +
    "<p>" +
    esc(a.rubric) +
    "</p>";
  dialog(
    a.title,
    original +
      (open
        ? '<label>Evaluation copy · use == to surround highlights<textarea name="annotation" maxlength="60000" class="editor">' +
          esc(ev?.annotation ?? s.content) +
          "</textarea></label>" +
          field("feedback", "Private feedback", "area", ev?.feedback) +
          field(
            "score",
            "Marks out of " + a.max,
            "number",
            ev?.score ?? 0,
            true,
            'max="' + a.max + '"',
          ) +
          field("status", "Decision", ["Draft", "Returned", "Published"]) +
          "<p>Draft stays private. Returned allows a new version. Publishing locks this evaluation.</p>"
        : ev
          ? "<h3>" +
            ev.status +
            " · " +
            ev.score +
            " / " +
            a.max +
            '</h3><p class="pre">' +
            esc(ev.feedback) +
            '</p><div class="pre paper">' +
            markup(ev.annotation) +
            "</div>"
          : "Awaiting lecturer review."),
    open
      ? (f) =>
          flow("evaluate", {
            ...f,
            submission: id,
            score: +f.score,
            version: ev?.version || 0,
          })
      : null,
    "Save decision",
  );
};
let period = 7,
  from = today();
actions.period = (n) => {
  period = +n;
  state.render();
};
actions.moveCal = (dir) => {
  const d = new Date(from + "T12:00");
  d.setDate(d.getDate() + period * Number(dir));
  from = dir === "0" ? today() : localDate(d).slice(0, 10);
  state.render();
};
export function calendar() {
  const items = [
    ...personalAgenda(),
    ...rows("assignment").map((x) => ({ ...x, date: x.due, type: "Learn" })),
    ...rows("task")
      .filter((x) => !x.done)
      .map((x) => ({ ...x, date: x.due, type: "Task" })),
    ...["assessment", "exam"].flatMap((k) =>
      rows(k).map((x) => ({
        ...x,
        title: x.subject + " · " + x.name,
        type: "Exam",
      })),
    ),
    ...rows("event").map((x) => ({ ...x, type: "Event" })),
    ...rows("appointment")
      .filter((x) => x.status === "Accepted")
      .map((x) => ({ ...x, title: x.topic, type: "Meeting" })),
    ...rows("booking").map((x) => ({
      ...x,
      time: x.start,
      title: row("resource", x.target)?.title,
      type: "Reservation",
    })),
    ...rows("opportunity").map((x) => ({
      ...x,
      date: x.due,
      type: "Placement",
    })),
  ];
  const result = [];
  for (let i = 0; i < period; i++) {
    const d = new Date(from + "T12:00");
    d.setDate(d.getDate() + i);
    const day = localDate(d).slice(0, 10);
    const entries = [
      ...items.filter((x) => x.date === day),
      ...["timetable", "lesson"].flatMap((k) =>
        rows(k)
          .filter((x) => x.day === d.getDay())
          .map((x) => ({
            ...x,
            title: x.subject,
            time: x.start,
            type: "Class",
          })),
      ),
    ];
    entries.sort((x, y) => (x.time || "").localeCompare(y.time || ""));
    if (entries.length)
      result.push(
        card(
          esc(
            d.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }),
          ),
          entries
            .map((x) =>
              item(
                x.title,
                [x.type, clock(x.time), x.room].filter(Boolean).join(" · "),
                (x.time && entries.some((y) => x !== y && y.time === x.time)
                  ? badge("Same time", "orange")
                  : "") +
                  (x.type === "Learn" ? go("learn", "Open") : "") +
                  (x.type === "Class" && x.room
                    ? btn("route:" + encodeURIComponent(x.room), "Route")
                    : ""),
              ),
            )
            .join(""),
        ),
      );
  }
  return (
    card(
      "From " + date(from),
      '<div class="tabs">' +
        [
          [1, "Day"],
          [7, "Week"],
          [30, "30 days"],
          [120, "Semester · 120 days"],
        ]
          .map(([n, t]) =>
            btn("period:" + n, t, period === n ? "primary" : "bare"),
          )
          .join("") +
        "</div>",
      btn("moveCal:-1", "Previous") +
        btn("moveCal:0", "Today") +
        btn("moveCal:1", "Next"),
    ) + (result.join("") || empty("No events during this period."))
  );
}
actions.route = (room) => {
  state.navigate("map");
  $("#room").value = decodeURIComponent(room);
  actions.find();
};
import { projection } from "../src/attendance.js";
export function leave() {
  const values = attendance();
  return card(
    "Leave and recovery planner",
    "<p>What-if scenario · check your department policy before taking leave. Projections cannot establish eligibility.</p>" +
      (!values.length
        ? empty("Add an attendance record first.")
        : '<div id="scenario">' +
          field(
            "subject",
            "Subject",
            values.map((a, i) => [
              i,
              a.subject + (a.id ? " · personal" : " · faculty"),
            ]),
          ) +
          field(
            "target",
            "Required percentage including buffer",
            "number",
            80,
          ) +
          field("miss", "Classes you may miss", "number", 1) +
          field("attend", "Classes you plan to attend", "number", 0) +
          '<div id="estimate" role="status"></div></div>'),
    go("attendance", "Records"),
  );
}
export function estimate() {
  const el = $("#scenario");
  if (!el) return;
  const get = (n) => +el.querySelector("[name=" + n + "]").value;
  const a = attendance()[get("subject")],
    goal = get("target"),
    m = get("miss"),
    t = get("attend");
  if (!(
    goal > 0 &&
    goal <= 100 &&
    [m, t].every((n) => Number.isInteger(n) && n >= 0 && n <= 10000)
  )) {
    $("#estimate").textContent =
      "Use a target above 0 through 100 and whole class counts.";
    return;
  }
  const p = projection(a.attended, a.total, goal, m, t);
  $("#estimate").innerHTML =
    item("Now · " + p.current.toFixed(2) + "%", a.attended + " of " + a.total) +
    item(
      "Projected · " + p.next.toFixed(2) + "%",
      p.recover
        ? isFinite(p.recover)
          ? "Attend the next " + p.recover + " classes to recover."
          : "A perfect record is no longer possible."
        : "You could miss " + p.miss + " further classes at this target.",
      badge(
        p.recover ? "Below target" : "On track",
        p.recover ? "rose" : "green",
      ),
    );
}
document.addEventListener("input", (e) => {
  if (e.target.closest("#scenario")) estimate();
});
