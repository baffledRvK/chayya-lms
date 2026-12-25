import {
  actions,
  state,
  first,
  row,
  field,
  dialog,
  write,
  today,
  dayName,
  upload,
  toast,
} from "./ui.js";
const single = ["profile", "metro", "goal", "budget", "location"];
const lecture = "subject day start end room?",
  exam = "subject name date time room? max";
const types = {
  profile: "name branch? sem contact? dark? breaks?",
  lesson: lecture + " course? teacher? color",
  timetable: lecture,
  assessment: exam,
  exam: exam + " score?",
  grade: "subject sem credits points",
  goal: "target remaining",
  attendance: "subject attended total",
  task: "title subject? due? priority minutes done?",
  note: "title tags? note",
  place: "name note",
  entry: "amount type category date note?",
  saving: "name target current date?",
  budget: "limit income",
  trip: "amount type date note?",
  metro: "name low expiry?",
  alarm: "name time repeat enabled?",
  routine: "name steps?",
  habit: "name",
  grocery: "name",
  mood: "date mood energy",
  contact: "name role dept? subject? email? phone? room? hours?",
  meeting: "name date time note?",
  appointment: "lecturer topic date time note?",
  event: "title date time room capacity price note?",
  club: "name note",
  listing: "title price contact note sold?",
  announcement: "title note",
  book: "title author copies",
  item: "name category price stock discount offer? date? meal opens closes sold?",
};
const labels = {
  sem: "Semester",
  points: "Grade",
  low: "Low balance alert (₹)",
  target: "Target",
  minutes: "Estimated minutes",
  max: "Maximum marks",
  score: "Marks earned",
  time: "Time",
  due: "Due date",
  room: "Room or venue",
  attended: "Classes attended",
  total: "Total classes held",
  remaining: "Credits remaining",
  price: "Price (₹)",
  amount: "Amount (₹)",
  limit: "Monthly budget (₹)",
  income: "Monthly income (₹)",
  stock: "Quantity available",
  offer: "Promotional banner",
  discount: "Discount (%)",
  opens: "Pickup from",
  closes: "Pickup until",
  sold: "Sold out",
  steps: "Checklist, one step per line",
  current: "Saved so far (₹)",
  breaks: "Screen break every 45 min",
  dark: "Dark theme",
  contact: "Contact details",
  note: "Details",
  dept: "Department",
};
const names = {
  goal: "CGPA goal",
  lesson: "Personal class",
  timetable: "Class",
  entry: "Transaction",
  saving: "Savings goal",
  item: "Menu item",
  trip: "Metro record",
  metro: "Travel card",
  meeting: "Meeting draft",
  exam: "Personal exam",
  assessment: "Exam schedule",
  profile: "My profile",
  mood: "Daily check-in",
};
const numbers =
  "credits points sem max score minutes total attended target remaining amount limit price stock discount low current income day mood energy capacity copies".split(
    " ",
  );
const checks = ["sold", "done", "enabled", "breaks", "dark"];
export function editor(kind, id) {
  const old = single.includes(kind) ? first(kind) : row(kind, id);
  const initial = {
    date: kind === "item" || kind === "saving" ? "" : today(),
    name: kind === "profile" ? state.me.name : "",
    day: new Date().getDay(),
    priority: "Medium",
    minutes: 45,
    sem: 1,
    credits: 3,
    max: 50,
    points: 8,
    enabled: true,
    discount: 0,
    stock: 10,
    price: 0,
    current: 0,
    mood: 3,
    energy: 3,
    opens: "08:00",
    closes: "18:00",
    color: "#7355df",
    start: "09:00",
    end: "10:00",
    time: "09:00",
    copies: 1,
    capacity: 30,
  };
  const options = {
    day: Array.from({ length: 7 }, (_, i) => [i, dayName(i)]),
    priority: ["Low", "Medium", "High"],
    repeat: ["Daily", "Weekdays", "Weekends"],
    role: ["Mentor", "Lecturer", "Staff"],
    meal: ["Any time", "Breakfast", "Lunch", "Evening"],
    category:
      kind === "item"
        ? null
        : [
            "Food",
            "Transport",
            "Books",
            "Housing",
            "Subscriptions",
            "Fun",
            "Other",
          ],
    type: kind === "trip" ? ["Top up", "Trip"] : ["Expense", "Income"],
    points: [
      [10, "O · 10"],
      [9, "A+ · 9"],
      [8, "A · 8"],
      [7, "B+ · 7"],
      [6, "B · 6"],
      [5, "C · 5"],
      [4, "P · 4"],
      [0, "F · 0"],
    ],
    lecturer: state.staff.map((x) => [x.id, x.name]),
    energy: [1, 2, 3, 4, 5],
    mood: [
      [1, "Very low"],
      [2, "Low"],
      [3, "Okay"],
      [4, "Good"],
      [5, "Great"],
    ],
  };
  const keys = types[kind].split(" ");
  let html = keys
    .map((key) => {
      const k = key.replace("?", ""),
        type =
          options[k] ||
          (["time", "start", "end", "opens", "closes"].includes(k)
            ? "time"
            : ["date", "expiry", "due"].includes(k)
              ? "date"
              : ["color", "email"].includes(k)
                ? k
                : checks.includes(k)
                  ? "checkbox"
                  : numbers.includes(k)
                    ? "number"
                    : ["note", "steps"].includes(k)
                      ? "area"
                      : "text");
      const val =
        k === "steps"
          ? (old?.steps || []).map((s) => s.name).join("\n")
          : (old?.[k] ?? initial[k] ?? "");
      return field(
        k,
        labels[k] || k[0].toUpperCase() + k.slice(1),
        type,
        val,
        !key.endsWith("?"),
        type === "text" ? 'maxlength="120"' : "",
      );
    })
    .join("");
  if (kind === "item")
    html +=
      '<label>Upload a photo<input type="file" name="photo" accept="image/*"></label><label>Use camera<input type="file" name="camera" accept="image/*" capture="environment"></label>';
  dialog(
    (old?.id ? "Edit " : "") +
      (names[kind] || kind[0].toUpperCase() + kind.slice(1)),
    '<div class="fields">' + html + "</div>",
    async (f) => {
      const body = {};
      for (const key of keys) {
        const k = key.replace("?", "");
        body[k] = checks.includes(k)
          ? !!f[k]
          : numbers.includes(k)
            ? f[k] === ""
              ? null
              : Number(f[k])
            : f[k];
      }
      if (kind === "task") body.source = old?.source || "";
      if (kind === "habit") body.days = old?.days || [];
      if (kind === "grocery") body.done = old?.done || false;
      if (kind === "routine")
        body.steps = f.steps
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((name) => ({
            name,
            done: old?.steps.some((s) => s.name === name && s.done) || false,
          }));
      if (kind === "item") {
        const file = f.camera.size ? f.camera : f.photo;
        body.photo = file.size
          ? await upload(file, "", true)
          : old?.photo || null;
      }
      await write(kind, body, old);
      toast("Saved");
    },
  );
}
actions.edit = editor;
