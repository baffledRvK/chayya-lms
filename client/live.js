import { menuBoard } from "./menu.js";
import {
  actions,
  api,
  state,
  card,
  item,
  btn,
  dialog,
  field,
  rows,
  row,
  date,
  money,
  empty,
  toast,
  esc,
  badge,
  today,
  localDate,
  confirm,
  download,
} from "./ui.js";
import {
  estimatePicker,
  orderStatus,
  selectedEstimate,
} from "./preparation.js";
import {
  attachmentTypes,
  readAttachment,
  releaseTime,
  rubricLimit,
  readRubric,
} from "../src/classroom.js";
const send = (key, body) => api("live/" + key, body);
const titleLimit = 'maxlength="120"';
const topicFields = (x = {}) =>
  field("topic", "Topic", "text", x.topic ?? "", false, 'maxlength="80"') +
  field(
    "link",
    "Optional resource link",
    "url",
    x.link ?? "",
    false,
    'maxlength="1500"',
  );
function validatedPost(f) {
  const values = Object.fromEntries(
    Object.entries(f).map(([k, v]) => [k, v.trim()]),
  );
  if (values.link) {
    const url = new URL(values.link);
    if (url.protocol !== "https:" || url.username || url.password)
      throw Error("Use an HTTPS link without login details in the address.");
  }
  return values;
}
function resourceLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password)
      return (
        '<p><a href="' +
        esc(url.href) +
        '" target="_blank" rel="noopener noreferrer">Open resource ↗</a></p>'
      );
  } catch {
    /* Legacy records can omit a link. */
  }
  return "";
}
function attachmentFields(x) {
  return (
    '<label>Attach a file (up to 512 KB)<input type="file" name="attachment" accept="' +
    attachmentTypes +
    '"></label>' +
    (x?.fileName
      ? field("remove", "Remove " + x.fileName, "checkbox", false, false)
      : "")
  );
}
async function attachmentInput(f) {
  return { attachment: await readAttachment(f.attachment), remove: !!f.remove };
}
const releaseValue = (x) =>
  x?.scheduledPending ? localDate(new Date(x.publishAt)).slice(0, 16) : "";
function scheduleField(x) {
  if (x && !x.scheduledPending) return "";
  return (
    field(
      "publishAt",
      "Release date and time (optional)",
      "datetime-local",
      releaseValue(x),
      false,
    ) +
    "<small>Times use this device’s time zone. Leave blank to publish immediately.</small>"
  );
}
function scheduleInput(value, x) {
  if (x?.scheduledPending) {
    if (value === releaseValue(x)) return null;
    if (!value) return 0;
  }
  return releaseTime(value);
}
function fileButton(x, bucket) {
  if (!x.fileName) return "";
  const location = x.publishAt != null ? "scheduled" : bucket;
  return btn(
    "classFile:" + location + ":" + x.id,
    "Download " + esc(x.fileName),
  );
}
actions.classFile = async (bucket, id) => {
  const f = await send("attachment", { bucket, id });
  download(f.name, new Blob([f.bytes], { type: "application/octet-stream" }));
};
function scheduleBadge(x) {
  return x.scheduledPending
    ? badge("Scheduled · " + new Date(x.publishAt).toLocaleString())
    : "";
}
actions.cancelClassSchedule = (id, kind) => {
  const x = row(kind, id);
  if (!x?.scheduledPending) return;
  confirm(
    "Cancel scheduled post?",
    "The scheduled work and its attachment will be deleted.",
    () => send("cancelSchedule", { id, fileName: x.fileName }),
    "Cancel scheduled post",
  );
};
function cancelButton(x, kind) {
  return x.scheduledPending && x.owner === state.me.id
    ? btn("cancelClassSchedule:" + x.id + ":" + kind, "Cancel schedule")
    : "";
}
function rubricText(rubric, scores) {
  if (!rubric?.length) return "";
  return (
    "<details><summary>Grading rubric</summary><ul>" +
    rubric
      .map(
        (r, i) =>
          "<li>" +
          esc(r.title) +
          " · " +
          (scores ? esc(scores[i]) + " / " : "") +
          esc(r.points) +
          " marks</li>",
      )
      .join("") +
    "</ul></details>"
  );
}
function rubricFields(x) {
  if (x && !x.scheduledPending) return rubricText(x.rubric);
  return (
    "<details><summary>Grading rubric (optional)</summary><p>Criterion marks must add up to the assignment maximum.</p>" +
    Array.from(
      { length: rubricLimit },
      (_, i) =>
        '<div class="rubric-row">' +
        field(
          "criterion" + i,
          "Criterion " + (i + 1),
          "text",
          x?.rubric?.[i]?.title ?? "",
          false,
          'maxlength="100"',
        ) +
        field(
          "points" + i,
          "Criterion " + (i + 1) + " marks",
          "number",
          x?.rubric?.[i]?.points ?? "",
          false,
        ) +
        "</div>",
    ).join("") +
    "</details>"
  );
}
let classTab = "work";
actions.liveTab = (name) => {
  classTab = name;
  state.render();
};
function gradebook(teacher) {
  const marks = rows("submission").filter(
    (s) => s.score != null && row("assignment", s.assignment),
  );
  return card(
    teacher ? "Gradebook" : "Your grades",
    marks
      .map((s) => {
        const a = row("assignment", s.assignment);
        return item(
          teacher ? s.name + " · " + a.title : a.title,
          s.score + " / " + a.max + (s.feedback ? " · " + s.feedback : ""),
          rubricText(a.rubric, s.rubricScores),
        );
      })
      .join("") || empty("Published grades will appear here."),
    teacher && marks.length ? btn("liveGradesCsv", "Download CSV") : "",
  );
}
actions.liveGradesCsv = () => {
  if (state.me.role !== "lecturer") return;
  const csvCell = (value) => {
    const s = String(value ?? "");
    return (
      '"' +
      (/^\s*[=+@-]|^[\t\r\n]/.test(s) ? "'" : "") +
      s.replaceAll('"', '""') +
      '"'
    );
  };
  const lines = rows("submission").flatMap((s) => {
    const a = row("assignment", s.assignment);
    return a && s.score != null
      ? [
          [
            s.name,
            a.title,
            s.score,
            a.max,
            s.feedback,
            a.rubric
              ?.map(
                (r, i) => r.title + " " + s.rubricScores?.[i] + "/" + r.points,
              )
              .join(" | "),
          ],
        ]
      : [];
  });
  const csv = [
    ["Student", "Assignment", "Score", "Maximum", "Feedback", "Rubric"],
    ...lines,
  ]
    .map((line) => line.map(csvCell).join(","))
    .join("\r\n");
  download(
    "chayya-gradebook.csv",
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
};
function classPost(x) {
  return card(
    esc(x.title),
    '<p class="pre">' +
      esc(x.text) +
      "</p>" +
      resourceLink(x.link) +
      fileButton(x, "classPosts") +
      "<small>" +
      esc(x.name) +
      "</small>",
    scheduleBadge(x) +
      (x.kind === "material" && !x.scheduledPending
        ? btn("source:classPost:" + x.id, "Open in Notebook")
        : "") +
      (state.me.role === "lecturer" && x.owner === state.me.id
        ? btn("newClassPost:" + x.kind + ":" + x.id, "Edit post")
        : "") +
      cancelButton(x, "classPost"),
  );
}
actions.newClassPost = (kind, id) => {
  if (!["announcement", "material"].includes(kind)) return;
  const x = id ? row("classPost", id) : null;
  dialog(
    x
      ? "Edit class post"
      : kind === "material"
        ? "Share class material"
        : "Post announcement",
    field("title", "Title", "text", x?.title ?? "", true, titleLimit) +
      field("text", "Text", "area", x?.text ?? "") +
      topicFields(x ?? {}) +
      attachmentFields(x) +
      scheduleField(x),
    async ({ attachment, remove, publishAt, ...f }) =>
      send("classPost", {
        ...validatedPost(f),
        kind,
        id,
        releaseAt: scheduleInput(publishAt, x),
        ...(await attachmentInput({ attachment, remove })),
      }),
    x ? "Save changes" : "Publish or schedule",
  );
};
export function classroom() {
  const teacher = state.me.role === "lecturer";
  const tabs = [
    ["stream", "Stream"],
    ["work", "Classwork"],
    ["marks", teacher ? "Gradebook" : "My grades"],
  ]
    .map(([k, label]) =>
      btn("liveTab:" + k, label, classTab === k ? "primary" : "soft"),
    )
    .join("");
  const top = card(
    "Chayya Classroom",
    '<div class="actions">' + tabs + "</div>",
  );
  const posts = rows("classPost");
  if (classTab === "marks") return top + gradebook(teacher);
  if (classTab === "stream") {
    const announcements = posts
      .filter((x) => x.kind === "announcement")
      .map(classPost)
      .join("");
    return (
      top +
      card(
        "Announcements",
        announcements ? "" : empty("No lecturer announcements yet."),
        teacher
          ? btn("newClassPost:announcement", "Post announcement", "primary")
          : "",
      ) +
      announcements +
      discussion()
    );
  }
  const topics = new Map();
  function add(x, html) {
    const topic = x.topic?.trim() || "General";
    if (!topics.has(topic)) topics.set(topic, []);
    topics.get(topic).push(html);
  }
  for (const x of posts.filter((p) => p.kind === "material"))
    add(x, classPost(x));
  for (const a of rows("assignment")) add(a, assignmentCard(a, teacher));
  return (
    top +
    card(
      "Classwork",
      topics.size ? "" : empty("No assignments or materials yet."),
      teacher
        ? '<div class="actions">' +
            btn("postLive", "Add assignment", "primary") +
            btn("newClassPost:material", "Share material") +
            "</div>"
        : "",
    ) +
    Array.from(
      topics,
      ([topic, entries]) =>
        '<section class="class-topic"><h2>' +
        esc(topic) +
        "</h2>" +
        entries.join("") +
        "</section>",
    ).join("")
  );
}
function assignmentCard(a, teacher) {
  const submissions = rows("submission").filter((x) => x.assignment === a.id);
  const sub = submissions
    .map((x) =>
      item(
        x.name,
        x.answer,
        (x.score != null
          ? item(x.score + " / " + a.max, x.feedback)
          : badge("Awaiting feedback")) +
          fileButton(x, "submissions") +
          (teacher ? btn("gradeLive:" + x.id, "Grade") : ""),
      ),
    )
    .join("");
  return card(
    esc(a.title),
    '<p class="pre">' +
      esc(a.instructions) +
      "</p><small>" +
      esc(
        a.name +
          " · Due " +
          date(a.due) +
          " at " +
          a.time +
          " · " +
          a.max +
          " marks",
      ) +
      "</small>" +
      resourceLink(a.link) +
      fileButton(a, "assignments") +
      rubricText(a.rubric) +
      sub,
    teacher
      ? (a.scheduledPending
          ? scheduleBadge(a)
          : badge(submissions.length + " received")) +
          (a.owner === state.me.id
            ? btn("postLive:" + a.id, "Edit assignment")
            : "") +
          cancelButton(a, "assignment")
      : sub
        ? badge(submissions[0].score != null ? "Graded" : "Submitted") +
          (submissions[0].score == null
            ? btn("submitLive:" + a.id, "Revise work")
            : "")
        : btn("submitLive:" + a.id, "Submit work", "primary"),
  );
}
actions.postLive = (id) => {
  const a = id ? row("assignment", id) : null;
  dialog(
    a ? "Edit assignment" : "New assignment",
    field(
      "title",
      "Assignment title",
      "text",
      a?.title ?? "",
      true,
      titleLimit,
    ) +
      field("instructions", "Instructions", "area", a?.instructions ?? "") +
      field("due", "Due date", "date", a?.due ?? today()) +
      field("time", "Time", "time", a?.time ?? "17:00") +
      (a && !a.scheduledPending
        ? ""
        : field(
            "max",
            "Maximum marks",
            "number",
            a?.max ?? 50,
            true,
            'max="10000"',
          )) +
      topicFields(a ?? {}) +
      attachmentFields(a) +
      scheduleField(a) +
      rubricFields(a),
    async ({
      attachment,
      remove,
      publishAt,
      title,
      instructions,
      due,
      time,
      topic,
      link,
      ...extras
    }) => {
      const releaseAt = scheduleInput(publishAt, a);
      const release = releaseAt ?? (a?.scheduledPending ? a.publishAt : 0);
      if (release && release >= new Date(due + "T" + time).getTime())
        throw Error("Set the release time before the assignment deadline.");
      const marking = {};
      if (!a || a.scheduledPending) {
        const max = Number(extras.max);
        if (!Number.isInteger(max) || max < 1 || max > 10000)
          throw Error("Enter whole-number maximum marks from 1 to 10,000.");
        Object.assign(marking, { max, rubric: readRubric(extras, max) });
      }
      return send(a ? "editAssignment" : "post", {
        ...validatedPost({ title, instructions, due, time, topic, link }),
        ...marking,
        id,
        releaseAt,
        ...(await attachmentInput({ attachment, remove })),
      });
    },
    a ? "Save changes" : "Publish or schedule",
  );
};
actions.submitLive = (id) => {
  const current = rows("submission").find(
    (s) => s.assignment === id && s.owner === state.me.id,
  );
  dialog(
    current ? "Revise submission" : "Submit assignment",
    field("answer", "Your work", "area", current?.answer ?? "", false) +
      attachmentFields(current) +
      "<p>You can revise your answer until the lecturer publishes a grade.</p>",
    async (f) => {
      const file = await attachmentInput(f);
      const answer = f.answer.trim();
      if (!answer && !file.attachment && (!current?.fileName || file.remove))
        throw Error("Write an answer or attach your work.");
      return send(current ? "revise" : "submit", {
        assignment: id,
        answer,
        ...file,
      });
    },
    current ? "Submit revision" : "Submit",
  );
};
actions.gradeLive = (id) => {
  const s = row("submission", id),
    a = row("assignment", s.assignment);
  const rubric = a.rubric || [];
  dialog(
    "Feedback for " + s.name,
    '<p class="pre">' +
      esc(s.answer) +
      "</p>" +
      fileButton(s, "submissions") +
      (rubric.length
        ? rubric
            .map((r, i) =>
              field(
                "score" + i,
                r.title + " out of " + r.points,
                "number",
                s.rubricScores?.[i] ?? "",
                true,
                'max="' + r.points + '"',
              ),
            )
            .join("")
        : field(
            "score",
            "Score out of " + a.max,
            "number",
            s.score ?? "",
            true,
            'max="' + a.max + '"',
          )) +
      field("feedback", "Feedback", "area", s.feedback || "", false),
    (f) => {
      const rubricScores = rubric.map((r, i) => Number(f["score" + i]));
      const score = rubric.length
        ? rubricScores.reduce((total, value) => total + value, 0)
        : Number(f.score);
      if (score > a.max || f.feedback.length > 1000)
        throw Error(
          "Check the score and keep feedback under 1,000 characters.",
        );
      return send("grade", {
        id,
        score,
        rubricScores,
        feedback: f.feedback,
        updated: s.updated,
        answer: s.answer,
      });
    },
    "Publish feedback",
  );
};
export function discussion() {
  return card(
    "Class discussion · " + esc(state.section),
    "<p>The 50 latest posts appear here. Everyone in this class can read your messages.</p>" +
      (rows("message")
        .map((x) =>
          item(
            x.name + " · " + new Date(x.updated).toLocaleString("en-IN"),
            x.text,
          ),
        )
        .join("") || empty("Start your class conversation.")),
    btn("speakLive", "Write message", "primary"),
  );
}
actions.speakLive = () =>
  dialog(
    "Post to your class",
    field("text", "Message", "area"),
    (f) => {
      if (!f.text.trim() || f.text.length > 1500)
        throw Error("Enter 1 to 1,500 characters.");
      return send("speak", { text: f.text.trim() });
    },
    "Post",
  );
const steps = { Received: "Preparing", Preparing: "Ready", Ready: "Collected" };
export function counter() {
  const staff = state.me.role === "canteen";
  const orders = rows("order");
  return (
    (orders.length || staff
      ? card(
          staff ? "Order desk" : "My orders",
          "<p>Campus pilot · One dish per order. No online payments.</p>" +
            (orders
              .map((x) =>
                item(
                  "#" + x.id.slice(-6) + " · " + x.title + " × " + x.quantity,
                  x.name +
                    " · " +
                    money(x.total) +
                    " · " +
                    new Date(x.updated).toLocaleString("en-IN"),
                  orderStatus(x) +
                    (staff && x.status === "Received"
                      ? estimatePicker(x.id)
                      : "") +
                    (staff && steps[x.status]
                      ? btn(
                          "advanceLive:" + x.id,
                          x.status === "Received"
                            ? "Start preparing"
                            : "Mark " + steps[x.status],
                          "primary",
                        )
                      : ""),
                ),
              )
              .join("") || empty("No orders yet.")),
        )
      : "") +
    menuBoard(
      rows("item").filter(
        (x) => staff || x.available || x.id.startsWith("board-"),
      ),
      staff,
      false,
      staff ? btn("dishLive", "Add dish", "primary") : "",
    )
  );
}
actions.dishLive = () =>
  dialog(
    "New dish",
    field("title", "Dish", "text", "", true, 'maxlength="100"') +
      field("price", "Price in whole rupees", "number"),
    (f) => send("dish", { title: f.title.trim(), price: Number(f.price) }),
  );
actions.stockLive = (id) =>
  send("stock", { id, available: !row("item", id).available });
actions.advanceLive = (id) => {
  const status = steps[row("order", id).status];
  return send("advance", {
    id,
    status,
    ...(status === "Preparing" ? selectedEstimate(id) : {}),
  });
};
actions.orderLive = (id) => {
  const dish = row("item", id);
  dialog(
    dish.title + " · " + money(dish.price) + " each",
    "<p>Practice order only. No online payments.</p>" +
      field("quantity", "Quantity", [
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "10",
      ]),
    async (f) => {
      await send("order", {
        dish: id,
        title: dish.title,
        quantity: Number(f.quantity),
        total: dish.price * Number(f.quantity),
      });
      window.scrollTo(0, 0);
      toast("Order placed");
    },
    "Place order",
  );
};
