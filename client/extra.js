import {
  state,
  actions,
  $,
  rows,
  card,
  esc,
  item,
  field,
  btn,
  go,
  empty,
  toast,
  dialog,
  mutate,
} from "./ui.js";
let steps = [],
  step = 0;
actions.labView = () =>
  card(
    "Sorting lab",
    '<p>Bubble sort compares neighbouring numbers and swaps them when the left number is larger. Follow each comparison, then change the input and rerun.</p><label>Numbers, separated by commas<input id="numbers" value="9, 4, 7, 2, 6"></label><div class="actions">' +
      btn("sort", "Run", "primary") +
      btn("sortStep:-1", "Previous") +
      btn("sortStep:1", "Next") +
      '</div><div id="visual" aria-live="polite"></div>',
  ) +
  card(
    "Digital logic",
    field("gate", "Gate", ["AND", "OR", "XOR", "NAND", "NOR"]) +
      btn("truth", "Build truth table") +
      '<div id="truth"></div>',
  );
actions.sort = () => {
  const a = $("#numbers")
    .value.split(",")
    .map((t) => (t.trim() === "" ? NaN : Number(t)));
  if (
    a.length > 20 ||
    a.length < 2 ||
    a.some((n) => !Number.isInteger(n) || n < 0 || n > 100)
  )
    throw Error("Enter 2 to 20 whole numbers from 0 through 100.");
  steps = [];
  step = 0;
  for (let n = a.length; n > 1; n--)
    for (let i = 0; i < n - 1; i++) {
      const swap = a[i] > a[i + 1];
      steps.push({
        a: [...a],
        i,
        label: (swap ? "Swap " : "Keep ") + a[i] + " and " + a[i + 1],
      });
      if (swap) [a[i], a[i + 1]] = [a[i + 1], a[i]];
    }
  steps.push({ a, label: "Sorted", i: -2 });
  actions.sortStep(0);
};
actions.sortStep = (delta) => {
  if (!steps.length) return actions.sort();
  step = Math.max(0, Math.min(steps.length - 1, step + +delta));
  const { a, i, label } = steps[step];
  $("#visual").innerHTML =
    "<p>Step " +
    (step + 1) +
    " of " +
    steps.length +
    " · " +
    label +
    '</p><div class="sort">' +
    a
      .map(
        (x, n) =>
          '<div style="height:' +
          (22 + x) +
          "px;background:var(" +
          (i === n || i + 1 === n ? "--accent" : "--muted") +
          ')">' +
          x +
          "</div>",
      )
      .join("") +
    "</div>";
};
actions.truth = () => {
  const g = $("[name=gate]").value;
  $("#truth").innerHTML = [0, 1, 2, 3]
    .map((i) => {
      const a = i >> 1,
        b = i & 1;
      return item(
        a + " " + g + " " + b,
        "",
        "" +
          {
            AND: a & b,
            OR: a | b,
            XOR: a ^ b,
            NAND: 1 - (a & b),
            NOR: 1 - (a | b),
          }[g],
      );
    })
    .join("");
};
const bytes = (n) => n.toLocaleString("en-IN") + " bytes";
function savedMaps() {
  const floors = [];
  for (let i = 0; i < 5; i++) {
    const data = localStorage.getItem("floor:" + state.me.id + ":" + i);
    if (data)
      floors.push(
        item(
          "F Block · floor " + i,
          bytes(new Blob([data]).size),
          btn("savedFloor:" + i, "Read") + btn("removeFloor:" + i, "Remove"),
        ),
      );
  }
  return card(
    "Downloaded maps",
    floors.join("") ||
      empty(
        "No floors stored in the app. Copies saved to Downloads are managed by your device.",
      ),
    go("map", "Campus map"),
  );
}
function core() {
  const m = window.campusBytes;
  if (!m) return "";
  return card(
    "App files",
    item("Core", bytes(m.core)) +
      item("DayFlow", bytes(m.planner)) +
      item("PDF reader", bytes(m.pdf)) +
      "<p>Uncompressed build sizes. Your browser loads the PDF reader on demand. The size report itself and the system runtime are excluded.</p>",
  );
}
actions.storageView = () =>
  card(
    "Storage on this device",
    '<p>These figures cover the current browser origin. They exclude the desktop runtime, system files and remote databases.</p><div id="usage"></div>' +
      btn("measure", "Measure now", "primary"),
  ) +
  card(
    state.hosted ? "Private cloud planner" : "Saved files",
    state.hosted
      ? item(
          "Planner text",
          state.plannerSize.toLocaleString() + " of 750,000 bytes",
          go("profile", "Backup"),
        )
      : item(
          "Personal files",
          rows("file")
            .reduce((n, x) => n + x.size, 0)
            .toLocaleString() +
            " bytes · " +
            (state.device ? "offline practice" : "local server"),
          state.hosted ? go("studio", "AI Studio") : go("files", "Manage"),
        ),
  ) +
  core() +
  savedMaps();
actions.measure = async () => {
  const { usage, quota } = (await navigator.storage?.estimate?.()) || {};
  const el = $("#usage");
  if (el)
    el.innerHTML =
      usage === undefined
        ? "This browser does not report storage usage."
        : item("Browser-reported usage", usage.toLocaleString() + " bytes") +
          item(
            "Remaining origin allowance",
            Math.max(0, quota - usage).toLocaleString() + " bytes",
          );
};
