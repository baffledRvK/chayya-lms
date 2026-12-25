import {
  state,
  cloud,
  actions,
  card,
  item,
  esc,
  btn,
  write,
  rows,
  empty,
  toast,
} from "./ui.js";
import { readGoogle, scopes } from "../src/google-data.js";
const destinations = {
  Gmail: "https://mail.google.com/",
  Calendar: "https://calendar.google.com/",
  Classroom: "https://classroom.google.com/",
};
const enabled = new Set();
const details = {
  Classroom:
    "Up to 10 active courses, 30 assignments and three announcements per course, plus your submission status. Choose Copy to tasks to save an assignment in your private planner.",
  Gmail:
    "Subject, sender and date of up to eight inbox messages. Message bodies stay in Gmail.",
  Calendar: "Titles and start times of your next 12 primary calendar events.",
};
let service = "Classroom",
  session,
  items = [],
  status = "",
  index = 0;
export function googleTools() {
  return card(
    "Google tools",
    '<div class="tabs">' +
      Object.keys(scopes)
        .map((k) =>
          btn("pickGoogle:" + k, k, k === service ? "primary" : "bare"),
        )
        .join("") +
      "</div><p>" +
      (!enabled.has(service)
        ? "In-app sync is paused while Google service approval is pending. You can still open " +
          service +
          ' directly.</p><a class="link" rel="noopener" target="_blank" href="' +
          destinations[service] +
          '">Open ' +
          service +
          " ↗</a>"
        : details[service] +
          "</p><p>Use your approved Google account. Each tool asks for read access separately. Data stays in this tab until you close it or disconnect, except tasks you choose to copy.</p>" +
          (session
            ? item(
                session.email,
                service,
                btn("refreshGoogle", "Refresh") +
                  btn("dropGoogle", "Disconnect"),
              )
            : btn("connectGoogle", "Connect " + service, "primary")) +
          '<p role="status">' +
          esc(status) +
          "</p>" +
          items
            .map((x, i) =>
              item(
                x.title,
                x.detail,
                x.task && !rows("task").some((t) => t.source === x.task.source)
                  ? btn("saveGoogle:" + i, "Copy to tasks")
                  : "",
              ),
            )
            .join("") +
          '<p><small>Some university accounts require administrator approval. Manage grants in <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener">Google Account settings</a>.</small></p>'),
  );
}
actions.pickGoogle = (k) => {
  service = k;
  actions.dropGoogle();
};
actions.dropGoogle = () => {
  index++;
  session = null;
  items = [];
  status = "";
  state.render();
};
async function load(connect) {
  if (!enabled.has(service)) return;
  const n = ++index;
  items = [];
  status = "Connecting…";
  state.render();
  try {
    const next = connect ? await cloud.connect(service) : session;
    if (n !== index) return;
    session = next;
    const result = await readGoogle(service, next.token);
    if (n !== index) return;
    items = result;
    status = items.length ? "" : "No entries to show.";
  } catch (e) {
    if (n !== index) return;
    status = e.message;
    session = null;
  }
  if (state.page === "workspace") state.render();
}
actions.connectGoogle = () => load(true);
actions.refreshGoogle = () => load(false);
actions.saveGoogle = async (i) => {
  await write("task", items[i].task);
  toast("Copied to Study hub");
};
