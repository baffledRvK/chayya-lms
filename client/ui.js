export const cloud = __CLOUD__ ? await import("./cloud.js") : null;
const offline = __DEVICE__ ? await import("./device.js") : null;
export const state = {
  device: !!offline,
  hosted: !!cloud,
  page: "home",
  data: {},
  me: null,
  cart: {},
  filter: "",
  busy: false,
};
export const fileURL = (id) =>
  offline ? offline.asset(id) : "/api/file/" + id;
export const $ = (q) => document.querySelector(q);
export const icon = (n, s = 19) =>
  '<svg class="icon" width="' +
  s +
  '" height="' +
  s +
  '" aria-hidden="true"><use href="/icons.svg#' +
  n +
  '"/></svg>';
export const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const rows = (k) => state.data[k] || [],
  first = (k) => rows(k)[0] || {},
  row = (k, id) => rows(k).find((x) => x.id === id);
export const localDate = (d = new Date()) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString();
export const today = () => localDate().slice(0, 10),
  dayName = (d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d];
export const date = (d) =>
  d
    ? new Date(d + "T12:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: d.slice(0, 4) === today().slice(0, 4) ? undefined : "numeric",
      })
    : "No date";
export const when = (d) => (d === today() ? "Today" : date(d));
export const clock = (t) =>
  t
    ? (+t.slice(0, 2) % 12 || 12) +
      t.slice(2) +
      " " +
      (+t.slice(0, 2) >= 12 ? "PM" : "AM")
    : "";
export const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
export const btn = (a, label, cl = "soft", title = "") =>
  '<button type="button" data-action="' +
  esc(a) +
  '" class="' +
  cl +
  '" ' +
  (title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : "") +
  ">" +
  label +
  "</button>";
export const go = (p, label, cl = "link") => btn("go:" + p, label, cl),
  plus = (k, label = "Add") =>
    btn("edit:" + k, icon("Plus", 17) + label, "primary");
export const empty = (s) => '<p class="empty">' + esc(s) + "</p>";
export const card = (title, body, action = "", cl = "") =>
  '<section class="panel ' +
  cl +
  '"><div class="heading"><h2>' +
  title +
  "</h2>" +
  action +
  "</div>" +
  body +
  "</section>";
export const badge = (s, c = "purple") =>
  '<span class="pill ' + c + '">' + esc(s) + "</span>";
export const item = (title, sub = "", actions = "", left = "") =>
  '<div class="item">' +
  left +
  '<div class="grow"><strong>' +
  esc(title) +
  "</strong><small>" +
  esc(sub) +
  '</small></div><div class="actions">' +
  actions +
  "</div></div>";
export const stat = (label, value, ico, colour = "purple", sub = "") =>
  '<div class="tile"><span class="square ' +
  colour +
  '">' +
  icon(ico, 22) +
  "</span><div><small>" +
  esc(label) +
  "</small><b>" +
  esc(value) +
  "</b>" +
  sub +
  "</div></div>";
export const edit = (k, x) =>
  btn(
    "edit:" + k + ":" + x.id,
    icon("Pencil", 15),
    "bare",
    "Edit " + (x.title || x.name || x.subject || k),
  ) + del(k, x);
export const del = (k, x) =>
  btn(
    "delete:" + k + ":" + x.id,
    icon("Trash2", 15),
    "bare",
    "Delete " + (x.title || x.name || x.subject || k),
  );
export const toggle = (k, x, field = "done") =>
  btn(
    "flip:" + k + ":" + x.id + ":" + field,
    icon(x[field] ? "CircleCheck" : "Circle", 20),
    "bare " + (x[field] ? "checked" : ""),
    x[field] ? "Undo" : "Complete",
  );
export const list = (k, render, msg = "Nothing here yet.") =>
  rows(k).map(render).join("") || empty(msg);
export const bar = (n, c = "") =>
  '<div class="bar ' +
  c +
  '"><i style="width:' +
  Math.max(0, Math.min(n, 100)) +
  '%"></i></div>';
let timer;
export function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4000);
}
export async function api(path, body) {
  if (offline) return offline.deviceRequest(path, body);
  if (cloud) return cloud.request(path, body);
  const res = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Campus-User": state.me?.id || "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json();
  if (!res.ok) throw Object.assign(new Error(j.error), { status: res.status });
  return j;
}
export const actions = {};
export function dialog(title, body, submit, ok = "Save") {
  const el = $("#dialog");
  el.innerHTML =
    '<div class="heading"><h2>' +
    esc(title) +
    "</h2>" +
    btn("close", icon("X"), "bare", "Close") +
    "</div><form>" +
    body +
    '<p role="alert"></p>' +
    (submit ? '<button class="primary wide">' + esc(ok) + "</button>" : "") +
    "</form>";
  el.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    if (!submit || form.dataset.busy) return;
    form.dataset.busy = "1";
    try {
      const result = await submit(Object.fromEntries(new FormData(form)), form);
      if (el.contains(form) && result !== false) el.close();
    } catch (err) {
      form.querySelector("[role=alert]").textContent = err.message;
    } finally {
      delete form.dataset.busy;
    }
  };
  if (!el.open) el.showModal();
  el.scrollTop = 0;
}
export const confirm = (title, msg, fn, ok = "Confirm") =>
  dialog(title, "<p>" + esc(msg) + "</p>", fn, ok);
export function field(
  name,
  label,
  type = "text",
  value = "",
  required = true,
  extra = "",
) {
  const a =
    ' name="' + esc(name) + '" ' + (required ? "required " : "") + extra;
  const html = Array.isArray(type)
    ? "<select" +
      a +
      ">" +
      type
        .map((opt) => {
          const [v, l] = Array.isArray(opt) ? opt : [opt, opt];
          return (
            '<option value="' +
            esc(v) +
            '" ' +
            (String(v) === String(value) ? "selected" : "") +
            ">" +
            esc(l) +
            "</option>"
          );
        })
        .join("") +
      "</select>"
    : type === "area"
      ? "<textarea " + a + ' maxlength="5000">' + esc(value) + "</textarea>"
      : '<input type="' +
        type +
        '" ' +
        a +
        " " +
        (type === "number" ? 'min="0" step="any" ' : "") +
        (type === "checkbox"
          ? value
            ? "checked"
            : ""
          : 'value="' + esc(value) + '"') +
        ">";
  return "<label>" + esc(label) + html + "</label>";
}
export const strip = ({ id, owner, updated, version, ...body }) => body;
export const write = (kind, body, old) =>
  mutate("write", { kind, body, id: old?.id, version: old?.version });
export const patch = (kind, x, delta) =>
  write(kind, { ...strip(x), ...delta }, x);
export async function mutate(path, body) {
  const result = await api(path, body);
  await state.refresh();
  return result;
}
export function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export async function upload(file, tag = "", photo = false) {
  if (file.size > 5242880 && !photo) throw Error("Choose a file up to 5 MB.");
  let blob = file;
  if (photo) {
    if (file.size > 15000000) throw Error("Choose a photo up to 15 MB.");
    const pic = await createImageBitmap(file);
    const canvas = document.createElement("canvas"),
      scale = Math.min(1, 880 / Math.max(pic.width, pic.height));
    canvas.width = pic.width * scale;
    canvas.height = pic.height * scale;
    canvas.getContext("2d").drawImage(pic, 0, 0, canvas.width, canvas.height);
    pic.close();
    blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.82));
  }
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
  return (
    await api("upload", {
      file: data,
      name: photo ? "dish.jpg" : file.name,
      photo,
      tag,
    })
  ).id;
}
actions.close = () =>
  state.closeEditor ? state.closeEditor() : $("#dialog").close();
actions.go = (p) => state.navigate(p);
actions.flip = (k, id, f) => {
  const x = row(k, id);
  return patch(k, x, { [f]: !x[f] });
};
actions.delete = (k, id) => {
  const x = row(k, id);
  confirm(
    "Remove this " + k + "?",
    "This removes the selected entry.",
    () => mutate("delete", { id, kind: k, version: x.version }),
    "Remove",
  );
};
