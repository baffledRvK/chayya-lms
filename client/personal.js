import {
  state,
  $,
  actions,
  api,
  esc,
  btn,
  plus,
  go,
  icon,
  item,
  card,
  empty,
  edit,
  del,
  toggle,
  rows,
  row,
  first,
  list,
  bar,
  badge,
  field,
  dialog,
  confirm,
  write,
  mutate,
  patch,
  strip,
  download,
  toast,
  today,
  when,
  clock,
  date,
  money,
  sum,
  localDate,
} from "./ui.js";
const total = (k, kind) =>
  sum(
    rows(k).filter((x) => x.type === kind),
    (x) => x.amount,
  );
const checked = (done, a) =>
  btn(
    a,
    icon(done ? "CircleCheck" : "Circle"),
    "bare " + (done ? "checked" : ""),
    done ? "Uncheck" : "Check",
  );
const panel = (title, k, render, label) =>
  card(title, list(k, render), plus(k, label));
const filter = (title, body) =>
  card(
    title,
    '<input type="search" aria-label="Filter" placeholder="Filter by keyword…" id="filter">' +
      body,
  );
document.addEventListener("input", (e) => {
  if (e.target.id === "filter")
    e.target
      .closest("section")
      .querySelectorAll(".item")
      .forEach(
        (el) =>
          (el.hidden = !el.textContent
            .toLowerCase()
            .includes(e.target.value.toLowerCase())),
      );
});
export function personal(page) {
  if (page === "profile")
    return (
      card(
        esc(first("profile").name || state.me.name),
        "<p>" +
          esc(state.school.name) +
          " · " +
          esc(state.me.usn) +
          " · " +
          esc(state.me.role) +
          "</p><p>" +
          esc(first("profile").branch) +
          " " +
          (first("profile").sem ? " · Semester " + first("profile").sem : "") +
          '</p><div class="actions">' +
          (state.me.demo ? btn("switch", "Change demo role") : "") +
          (state.device
            ? ""
            : btn(
                "sign",
                state.me.demo ? "Sign in or create account" : "Log out",
                "primary",
              )) +
          "</div>",
        plus("profile", "Edit profile"),
      ) +
      card(
        "Personal backup",
        '<p>Includes your personal planner, saved study material and chat text. Files, account access, purchases and faculty records stay separate. Keep this file private.</p><div class="actions">' +
          btn("backup", "Download backup") +
          btn("restore", "Restore") +
          btn("clear", "Clear planner", "danger") +
          "</div>",
      )
    );
  if (page === "money") {
    const expenses = rows("entry").filter(
        (x) => x.date.startsWith(today().slice(0, 7)) && x.type === "Expense",
      ),
      spent = sum(expenses, (x) => x.amount),
      b = first("budget");
    return (
      card(
        "This month",
        "<h1>" +
          money(spent) +
          " spent</h1>" +
          bar((spent / (b.limit || 1)) * 100, spent > b.limit ? "low" : "") +
          "<p>Remaining " +
          money((b.limit || 0) - spent) +
          " · Planned income " +
          money(b.income || 0) +
          " · Recorded income " +
          money(
            sum(
              rows("entry").filter(
                (x) =>
                  x.date.startsWith(today().slice(0, 7)) && x.type === "Income",
              ),
              (x) => x.amount,
            ),
          ) +
          "</p>" +
          Object.entries(Object.groupBy(expenses, (x) => x.category))
            .map(
              ([cat, l]) =>
                item(cat, "", money(sum(l, (x) => x.amount))) +
                bar((sum(l, (x) => x.amount) / spent) * 100),
            )
            .join(""),
        plus("budget", "Set budget"),
      ) +
      panel(
        "Transactions",
        "entry",
        (x) =>
          item(
            x.category + " · " + x.note,
            date(x.date) + " · " + x.type,
            money(x.amount) + edit("entry", x),
          ),
        "Log transaction",
      ) +
      panel(
        "Savings goals",
        "saving",
        (x) =>
          item(
            x.name,
            money(x.current) + " of " + money(x.target) + " · " + date(x.date),
            btn("adjust:" + x.id, "Adjust") + edit("saving", x),
          ) + bar((x.current / x.target) * 100),
        "New goal",
      )
    );
  }
  if (page === "metro") {
    const balance = total("trip", "Top up") - total("trip", "Trip"),
      m = first("metro");
    return (
      card(
        esc(m.name || "Travel card"),
        "<h1>" +
          money(balance) +
          "</h1><p>Personal tracker only. No funds are transferred.</p>" +
          (balance <= (m.low ?? 50) ? badge("Low balance", "rose") : "") +
          (m.expiry ? " Expires " + date(m.expiry) : ""),
        plus("metro", "Settings"),
      ) +
      panel(
        "Travel history",
        "trip",
        (x) =>
          item(x.type + " · " + money(x.amount), date(x.date) + " · " + x.note),
        "Add trip or top-up",
      )
    );
  }
  if (page === "alarms")
    return (
      card(
        "Reminders",
        "Keep Chayya LMS open for alerts. Manage screen breaks in Profile.",
      ) +
      panel("Alarms", "alarm", (x) =>
        item(
          clock(x.time) + " · " + x.name,
          x.repeat,
          edit("alarm", x),
          toggle("alarm", x, "enabled"),
        ),
      ) +
      panel(
        "Routines",
        "routine",
        (x) =>
          item(x.name, "", edit("routine", x)) +
          x.steps
            .map((s, i) =>
              item(s.name, "", "", checked(s.done, "step:" + x.id + ":" + i)),
            )
            .join("") +
          btn("step:" + x.id + ":reset", "Reset", "link"),
      )
    );
  if (page === "life")
    return (
      panel("Habits today", "habit", (x) =>
        item(
          x.name,
          x.days.length + " days",
          edit("habit", x),
          checked(x.days.includes(today()), "habit:" + x.id),
        ),
      ) +
      card(
        "Mood & energy",
        list("mood", (x) =>
          item(
            date(x.date),
            "Mood " + x.mood + "/5 · Energy " + x.energy + "/5",
            edit("mood", x),
          ),
        ),
        btn("checkin", "Check in", "primary"),
      ) +
      panel("Groceries", "grocery", (x) =>
        item(
          x.name,
          x.done ? "Bought" : "",
          del("grocery", x),
          toggle("grocery", x),
        ),
      )
    );
  if (page === "faculty") {
    const mentor = rows("contact").find((x) => x.role === "Mentor");
    return (
      card(
        "Book a faculty appointment",
        list(
          "appointment",
          (x) =>
            item(
              x.topic,
              date(x.date) +
                " " +
                clock(x.time) +
                " · " +
                (state.staff.find((m) => m.id === x.lecturer)?.name || ""),
              badge(x.status) + del("appointment", x),
            ),
          "Requests are sent to the lecturer desk on this campus.",
        ),
        state.staff.length ? plus("appointment", "Request meeting") : "",
      ) +
      card(
        "Registered faculty",
        state.staff
          .map((x) => item(x.name, state.me.demo ? "Sample lecturer" : x.email))
          .join("") || empty("No registered faculty."),
      ) +
      panel("Mentor email drafts", "meeting", (x) =>
        item(
          x.name,
          date(x.date) + " · " + x.time,
          (mentor?.email
            ? '<a href="mailto:' +
              esc(mentor.email) +
              "?subject=" +
              encodeURIComponent(x.name) +
              "&body=" +
              encodeURIComponent(x.date + " " + x.time + " " + x.note) +
              '">Email mentor</a>'
            : "") + edit("meeting", x),
        ),
      ) +
      filter(
        "My contacts",
        plus("contact", "New contact") +
          list("contact", (x) =>
            item(
              x.name + " · " + x.role,
              [x.dept, x.subject, x.room, x.hours].filter(Boolean).join(" · "),
              (x.email
                ? '<a href="mailto:' + esc(x.email) + '">Email</a>'
                : "") +
                (x.phone
                  ? '<a href="tel:' +
                    x.phone.replace(/[^+0-9]/g, "") +
                    '">Call</a>'
                  : "") +
                edit("contact", x),
            ),
          ),
      )
    );
  }
  return (
    filter(
      "My notes",
      plus("note", "New note") +
        list("note", (x) =>
          item(
            x.title + " · " + x.tags,
            x.note,
            btn("cards:" + x.id, "Study") + edit("note", x),
          ),
        ),
    ) +
    panel("Places & campus information", "place", (x) =>
      item(x.name, x.note, edit("place", x)),
    ) +
    go("profile", "Backup & restore")
  );
}
actions.checkin = () =>
  actions.edit("mood", rows("mood").find((x) => x.date === today())?.id);
actions.habit = (id) => {
  const x = row("habit", id);
  return patch("habit", x, {
    days: x.days.includes(today())
      ? x.days.filter((d) => d !== today())
      : [...x.days, today()],
  });
};
actions.step = (id, i) => {
  const x = row("routine", id);
  return patch("routine", x, {
    steps: x.steps.map((s, n) => ({
      ...s,
      done: i === "reset" ? false : n === +i ? !s.done : s.done,
    })),
  });
};
actions.adjust = (id) => {
  const x = row("saving", id);
  dialog(
    x.name,
    field("direction", "Action", ["Deposit", "Withdraw"]) +
      field("amount", "Amount", "number"),
    (f) =>
      patch("saving", x, {
        current:
          x.current + (f.direction === "Deposit" ? 1 : -1) * Number(f.amount),
      }),
  );
};
const privateKinds =
  "dayflow notebook profile task lesson attendance exam grade goal focus budget entry saving metro trip alarm routine habit grocery mood note place contact meeting location chat deck read".split(
    " ",
  );
actions.backup = () =>
  download(
    "campus-" + today() + ".json",
    new Blob(
      [
        JSON.stringify({
          format: 1,
          records: privateKinds
            .flatMap((kind) =>
              rows(kind).map((x) => ({ kind, body: strip(x) })),
            )
            .reverse(),
        }),
      ],
      { type: "application/json" },
    ),
  );
actions.restore = () =>
  dialog(
    "Replace your planner?",
    '<p>Download your existing backup first. The selected Chayya LMS v1 backup replaces personal entries.</p><input required type="file" name="backup" accept=".json">',
    async (f) => {
      if (f.backup.size > 4000000) throw Error("Backup too large.");
      const x = JSON.parse(await f.backup.text());
      if (x.format !== 1)
        throw Error("Select a backup from this version of Chayya LMS.");
      await mutate("restore", {
        records: x.records,
        confirm: true,
        ...(state.hosted ? { expected: state.rev } : {}),
      });
      location.reload();
    },
    "Replace planner",
  );
actions.clear = () =>
  confirm(
    "Clear personal entries?",
    "This permanently removes all planner entries including DayFlow, notebooks and preferences. Download a backup first.",
    async () => {
      await mutate("clear", {
        confirm: true,
        ...(state.hosted ? { expected: state.rev } : {}),
      });
      location.reload();
    },
    "Clear planner",
  );
let left = 1500,
  end = 0,
  rest = false,
  last = "",
  breakDue = Date.now() + 2700000;
actions.timer = (cmd) => {
  if (cmd === "reset") {
    left = 1500;
    end = 0;
    rest = false;
  } else if (end) {
    left = Math.max(1, Math.ceil((end - Date.now()) / 1000));
    end = 0;
  } else end = Date.now() + left * 1000;
  tick();
};
export function tick() {
  const now = Date.now(),
    minute = localDate().slice(0, 16),
    day = new Date().getDay();
  if (minute !== last) {
    last = minute;
    const due = rows("alarm").filter(
      (x) =>
        x.enabled &&
        x.time === minute.slice(11) &&
        (x.repeat === "Daily" ||
          (x.repeat === "Weekends") === (day === 0 || day === 6)),
    );
    if (due.length) toast("Reminder · " + due.map((x) => x.name).join(", "));
  }
  if (first("profile").breaks && now >= breakDue) {
    toast("Time for a screen break.");
    breakDue = now + 2700000;
  }
  if (end && end <= now) {
    end = 0;
    rest = !rest;
    left = rest ? 300 : 1500;
    if (rest)
      write("focus", { date: today(), minutes: 25 }).catch((e) =>
        toast(e.message),
      );
    toast(
      rest ? "Focus complete. Take a five minute break." : "Ready to focus?",
    );
  }
  const t = $("#timer");
  if (!t) return;
  const seconds = end ? Math.ceil((end - now) / 1000) : left;
  t.innerHTML =
    "<small>" +
    (rest ? "Break" : "Focus") +
    "</small><h1>" +
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0") +
    "</h1>" +
    btn("timer:toggle", end ? "Pause" : "Start", "primary") +
    btn("timer:reset", "Reset", "bare");
}
