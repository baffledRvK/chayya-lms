import {
  state,
  rows,
  first,
  api,
  fileURL,
  upload,
  toast,
  localDate,
  today,
} from "./ui.js";
let frame, version, context, signature;
function coursework() {
  const classes = rows("classroom");
  return [
    ...rows("assignment").map((a) => ({
      id: a.id,
      course: classes.find((x) => x.id === a.classId)?.title || "Campus Learn",
      title: a.title,
      date: a.due,
      time: a.time,
      description: a.instructions,
      type: "assignment",
      done: rows("submission").some(
        (x) =>
          x.assignment === a.id &&
          x.owner === state.me.id &&
          !rows("evaluation").some(
            (y) => y.submission === x.id && y.status === "Returned",
          ),
      ),
    })),
    ...["assessment", "exam"].flatMap((k) =>
      rows(k).map((a) => ({
        id: a.id,
        course: a.subject,
        title: a.name,
        date: a.date,
        time: a.time,
        description: a.room,
        type: "exam",
        done: a.score != null,
      })),
    ),
  ];
}
function agenda() {
  const list = rows("appointment")
    .filter((x) => x.status === "Accepted")
    .map((x) => ({
      id: x.id,
      title: x.topic,
      date: x.date,
      start: x.time,
      category: "Mentoring",
    }));
  for (const m of rows("timetable")) {
    const d = new Date();
    d.setDate(d.getDate() + ((m.day + 7 - d.getDay()) % 7));
    list.push({
      id: m.id,
      title: m.subject,
      date: localDate(d).slice(0, 10),
      start: m.start,
      category: "Classes",
      description: m.room,
    });
  }
  for (const event of rows("event"))
    if (rows("ticket").some((x) => x.target === event.id))
      list.push({
        id: event.id,
        title: event.title,
        date: event.date,
        start: event.time,
        category: "Campus events",
      });
  return list;
}
function apply(snapshot, M) {
  const base = snapshot || M.fresh(today(), state.me.demo);
  if (!base.settings.name) base.settings.name = state.me.name;
  const merge = (list, items, make) => [
    ...list.filter((x) => !x.campusLink),
    ...items.map((x) => {
      const old = list.find((t) => t.id === x.id && t.campusLink);
      return { ...make(x.date), ...old, ...x, campusLink: true };
    }),
  ];
  base.school = merge(base.school, coursework(), M.school);
  base.tasks = merge(base.tasks, agenda(), M.task);
  return base;
}
function getSnapshot() {
  const x = first("dayflow");
  version = x.version;
  context = x.id;
  return x.snapshot ? JSON.parse(x.snapshot) : null;
}
window.campusPlanner = async (action, payload, M) => {
  if (!state.me || state.me.role !== "student" || !frame)
    throw Error("Open DayFlow through Chayya LMS.");
  if (action === "load") return apply(getSnapshot(), M);
  if (action === "save") {
    const snapshot = JSON.stringify(payload.state);
    if (snapshot.length > 1000000)
      throw Error(
        "DayFlow storage limit reached. Back up and reduce your notes.",
      );
    const result = await api("write", {
      kind: "dayflow",
      body: { snapshot },
      id: context,
      version,
    });
    context = result.id;
    version = (version || 0) + 1;
    await state.refresh();
    return;
  }
  if (action === "pick") {
    if (state.hosted)
      throw Error(
        "File attachments require the PC version. Use AI Studio for text extracts.",
      );
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = ".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt,.png,.jpeg,.jpg";
    const files = await new Promise((resolve) => {
      input.oncancel = () => resolve([]);
      input.onchange = () => resolve([...input.files]);
      input.click();
    });
    const out = [];
    for (const file of files)
      out.push({
        id: await upload(file, "DayFlow"),
        name: file.name,
        size: file.size,
      });
    if (out.length) await state.refresh();
    return out;
  }
  if (action === "openAttachment") {
    const x = rows("file").find((t) => t.id === payload.file);
    if (!x) throw Error("This file is no longer in your account.");
    const link = document.createElement("a");
    link.download = x.name;
    link.href = fileURL(x.id);
    link.click();
  }
  if (action === "testReminder")
    toast("DayFlow test reminder · in-app alerts only");
};
export function syncDayFlow() {
  if (!frame && state.page === "dayflow") {
    frame = document.createElement("iframe");
    frame.onload = () => {
      if (document.documentElement.classList.contains("still"))
        frame?.contentDocument?.documentElement.classList.add("limited");
    };
    frame.src = "/dayflow/index.html";
    frame.title = "DayFlow personal workspace";
    frame.id = "dayflow";
    frame.allowFullscreen = true;
    document.body.appendChild(frame);
  }
  if (!frame) return;
  if (context && first("dayflow").id && context !== first("dayflow").id) {
    frame.remove();
    frame = null;
    context = null;
    signature = null;
    return;
  }
  frame.hidden = state.page !== "dayflow";
  const next = JSON.stringify([coursework(), agenda()]);
  if (signature !== next && frame.contentWindow?.campusUpdate)
    frame.contentWindow.campusUpdate(apply);
  signature = next;
}
export function personalAgenda() {
  try {
    return (
      JSON.parse(first("dayflow").snapshot || "{}")
        .tasks?.filter((x) => !x.campusLink)
        .map((t) => ({
          date: t.date,
          time: t.start,
          title: t.title,
          type: "DayFlow",
        })) || []
    );
  } catch {
    return [];
  }
}
