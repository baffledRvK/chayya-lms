import { cpSync, readFileSync, writeFileSync } from "node:fs";
const out = "dist/web/dayflow/";
cpSync("DayFlow/ui", out, { recursive: true });
writeFileSync(
  out + "index.html",
  readFileSync(out + "index.html", "utf8").replace("app.js?v=1.1", "app.js"),
);
const app = readFileSync(out + "app.js", "utf8");
const patched = app
  .replace(
    "function request(action, payload = {}) {",
    `function request(action, payload = {}) {
    if (parent !== window && !['openLink','fullscreen'].includes(action)) return parent.campusPlanner(action, payload, M);
    if (parent === window && action === 'load') return Promise.reject(new Error('Open DayFlow from Chayya LMS.'));`,
  )
  .replace(
    "  request('load').then(stored => {",
    `  window.campusUpdate = apply => {
    if (!state) return;
    state = apply(state,M);
    if (!dialog.open) render();
  };
  request('load').then(stored => {`,
  )
  .replaceAll("Test alert sent to Windows.", "In-app reminder tested.")
  .replaceAll("Changes saved locally.", "Changes saved.");
if (
  !patched.includes("parent.campusPlanner") ||
  !patched.includes("window.campusUpdate")
)
  throw Error("DayFlow adapter needs updating.");
writeFileSync(out + "app.js", patched);
