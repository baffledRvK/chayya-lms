import { wireMenu, releaseMenu } from "./menu.js";
import { classroom, discussion, counter } from "./live.js";
import { googleTools } from "./cloud-tools.js";
import { learn, calendar, leave, estimate } from "./learn.js";
import { services, allRoles } from "./services.js";
import { syncDayFlow } from "./dayflow.js";
import { studio } from "./studio.js";
import "./extra.js";
import {
  actions,
  cloud,
  state,
  $,
  esc,
  icon,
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
  patch,
  field,
  dialog,
  toast,
  localDate,
  today,
} from "./ui.js";
import { home, study, timetable, academics, desk } from "./academic.js";
import "./forms.js";
import { personal, tick as tickPersonal } from "./personal.js";
import { tickPreparation } from "./preparation.js";
import { food, admin, events } from "./campus.js";
import { learning } from "./learning.js";
const pages = {
  dayflow: ["DayFlow", "ListChecks"],
  learn: ["Classroom", "BookOpen"],
  calendar: ["Calendar", "CalendarDays"],
  studio: ["Notebook", "Sparkles"],
  leave: ["Leave planner", "ClipboardCheck"],
  mentor: ["Mentor desk", "Users"],
  connect: ["Connect", "Users"],
  requests: ["OneStop", "NotebookPen"],
  resources: ["Reservations", "Clock3"],
  placements: ["Placements", "GraduationCap"],
  examination: ["Exam schedule", "FilePenLine"],
  insights: ["Operations", "LayoutDashboard"],
  lab: ["Campus Lab", "FlaskConical"],
  storage: ["Storage", "Folder"],
  home: ["Dashboard", "LayoutDashboard"],
  timetable: ["Timetable", "CalendarDays"],
  attendance: ["Attendance", "ClipboardCheck"],
  study: ["Study hub", "BookOpen"],
  exams: ["Exams", "FilePenLine"],
  grades: ["Grades", "GraduationCap"],
  tutor: ["Study assistant", "Sparkles"],
  notes: ["Notes", "NotebookPen"],
  files: ["Files", "FolderOpen"],
  workspace: ["Google tools", "Grid2X2"],
  canteen: ["Canteen", "Utensils"],
  map: ["Campus map", "Map"],
  faculty: ["Faculty", "Users"],
  events: ["Events & clubs", "Ticket"],
  library: ["Library", "Library"],
  market: ["Marketplace", "ShoppingBag"],
  money: ["Money", "Wallet"],
  metro: ["Metro card", "TramFront"],
  life: ["Lifestyle", "HeartPulse"],
  alarms: ["Reminders", "AlarmClock"],
  profile: ["Profile", "UserRound"],
  lecturer: ["Lecturer desk", "Presentation"],
  kitchen: ["Order desk", "CookingPot"],
  admin: ["Administration", "Landmark"],
  super: ["Platform overview", "Globe"],
};
const groups = {
  student: {
    Overview: [
      "home",
      "dayflow",
      "learn",
      "calendar",
      "timetable",
      "attendance",
      "leave",
      "study",
      "exams",
      "grades",
    ],
    Resources: ["studio", "tutor", "lab", "notes", "files", "workspace"],
    Campus: [
      "canteen",
      "map",
      "faculty",
      "connect",
      "requests",
      "events",
      "library",
      "resources",
      "market",
      "placements",
    ],
    Personal: ["money", "metro", "life", "alarms", "storage"],
  },
  lecturer: {
    Teaching: [
      "lecturer",
      "learn",
      "calendar",
      "connect",
      "studio",
      "resources",
      "events",
      "notes",
      "files",
    ],
  },
  canteen: { Kitchen: ["kitchen"] },
  admin: {
    University: [
      "admin",
      "requests",
      "resources",
      "events",
      "library",
      "map",
      "insights",
    ],
  },
  super: { Platform: ["super"] },
};
Object.assign(groups, {
  mentor: { Mentoring: ["mentor", "connect", "calendar"] },
  management: { University: ["insights", "events"] },
  librarian: { Library: ["library", "resources"] },
  lab: { Laboratory: ["resources"] },
  placement: { Career: ["placements", "events"] },
  examiner: { Examinations: ["examination", "calendar"] },
  coordinator: { Community: ["events"] },
  alumni: { Community: ["events", "profile"] },
});
if (cloud) {
  groups.student.Campus = ["map", "canteen", "connect"];
  groups.lecturer = {
    Teaching: ["learn", "calendar", "connect", "studio", "notes", "workspace"],
  };
  groups.canteen = { Canteen: ["kitchen"] };
  groups.student.Resources = groups.student.Resources.filter(
    (p) => p !== "files",
  );
}
const roles = allRoles;
const examples = ["student", "lecturer", "mentor", "canteen", "admin", "super"];
const nav = () => Object.values(groups[state.me.role]).flat();
const notifications = () =>
  [
    "announcement",
    "order",
    "record",
    "assessment",
    "timetable",
    "appointment",
    "assignment",
    "submission",
    "material",
    "evaluation",
    "discussion",
    "message",
    "request",
    "application",
    "quiz",
    "attempt",
  ]
    .flatMap((k) => rows(k).map((x) => ({ ...x, kind: k })))
    .sort((a, b) => b.updated - a.updated);
function tick() {
  tickPersonal();
  if (state.page === "canteen" || state.page === "kitchen") tickPreparation();
}
function render() {
  const { me, page } = state;
  if (!me) return;
  releaseMenu();
  const user = first("profile"),
    name = user.name || me.name;
  document.body.classList.toggle("dark", !!user.dark);
  document.documentElement.style.setProperty("--accent", state.school.colour);
  const y = $("aside nav")?.scrollTop || 0;
  const menu = Object.entries(groups[me.role])
    .map(
      ([name, keys]) =>
        "<h4>" +
        name +
        "</h4>" +
        keys
          .map((k) =>
            go(
              k,
              icon(pages[k][1]) + pages[k][0],
              k === page ? "nav active" : "nav",
            ),
          )
          .join(""),
    )
    .join("");
  const view =
    {
      dayflow: () => "",
      learn: cloud ? classroom : learn,
      workspace: cloud ? googleTools : undefined,
      calendar,
      studio,
      leave,
      connect: cloud ? discussion : services,
      mentor: services,
      requests: services,
      resources: services,
      placements: services,
      insights: services,
      examination: services,
      lab: actions.labView,
      storage: actions.storageView,
      home,
      study,
      timetable,
      lecturer: desk,
      admin,
      super: admin,
      canteen: cloud ? counter : food,
      kitchen: cloud ? counter : food,
      events,
      market: events,
      library: events,
    }[page] ||
    (["attendance", "exams", "grades"].includes(page)
      ? academics
      : ["files", "tutor", "workspace", "map"].includes(page)
        ? learning
        : personal);
  const brand =
    '<div class="brand"><img src="/mark.svg" alt="">Chayya LMS</div>';
  const avatar =
    '<span class="avatar">' +
    esc(
      name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase(),
    ) +
    "</span>";
  $("#root").innerHTML =
    "<aside>" +
    brand +
    "<nav>" +
    menu +
    '</nav><div class="footer">' +
    go(
      "profile",
      avatar +
        '<div class="grow"><strong>' +
        esc(name) +
        "</strong><small>" +
        roles[me.role] +
        "</small></div>" +
        icon("ChevronRight", 16),
      "account",
    ) +
    "</div></aside>" +
    btn("dismiss", "", "veil", "Close menu") +
    "<main><header>" +
    btn("menu", icon("Menu", 23), "bare menu", "Open menu") +
    "<h2>" +
    pages[page][0] +
    '</h2><div class="actions">' +
    btn(
      "search",
      icon("Search", 18) + "<span>Search</span><kbd>Ctrl K</kbd>",
      "search",
      "Search tools",
    ) +
    (me.demo
      ? btn(
          "switch",
          icon("FlaskConical", 16) +
            (state.device ? "Offline demo" : "Demo") +
            icon("ChevronDown", 15),
          "soft",
          "Switch demo role",
        )
      : me.roles.length > 1
        ? btn("activeRole", esc(roles[me.role]))
        : badge(roles[me.role])) +
    btn(
      "notifications",
      icon("Bell", 21) +
        (notifications().some((x) => x.updated > (first("read").until || 0))
          ? "<i></i>"
          : ""),
      "bell",
      "Notifications",
    ) +
    go("profile", avatar, "bare userpic") +
    "</div></header><article>" +
    view(page) +
    "</article></main>";
  $("aside nav").scrollTop = y;
  if (!y && $(".active")) $(".active").scrollIntoView({ block: "nearest" });
  document.title = pages[page][0] + " · Chayya LMS";
  if (page === "learn" || page === "studio") cloud?.openClassPosts();
  if (page === "canteen" || page === "kitchen") {
    cloud?.openMenu();
    wireMenu();
  }
  syncDayFlow();
  if (page === "leave") estimate();
  tick();
}
function navigate(page, history = true) {
  if (!state.me) return;
  if (!nav().includes(page) && page !== "profile") page = nav()[0];
  if (state.closeEditor && $("#dialog").open) return state.closeEditor();
  $("#dialog").close();
  document.body.classList.remove("open");
  state.page = page;
  if (history && location.hash !== "#" + page)
    window.history.pushState(null, "", "#" + page);
  render();
  // Only animate deliberate navigation, never an incoming data refresh.
  $("main article")?.classList.add("enter");
  window.scrollTo(0, 0);
}
let req = 0;
async function refresh(initial = false) {
  const n = ++req;
  const result = await api("state");
  if (n !== req) return;
  if (state.me && state.me.id !== result.me.id) {
    location.reload();
    return;
  }
  Object.assign(state, result);
  if (initial) {
    const point = location.hash.match(/^#at=F([0-4])-(stairs|mid|east)$/i);
    if (point && state.me.role === "student") {
      navigate("map");
      await actions.setPosition(
        +point[1],
        { stairs: "Stairs", mid: "Centre", east: "East" }[
          point[2].toLowerCase()
        ],
      );
    } else navigate(location.hash.slice(1), false);
  } else render();
}
Object.assign(state, { refresh, render, navigate });
actions.menu = () => document.body.classList.toggle("open");
actions.dismiss = () => document.body.classList.remove("open");
actions.switch = () =>
  dialog(
    "Explore the demo",
    "<p>These roles share one fictional campus. Your local account stays separate.</p>" +
      Object.entries(roles)
        .filter(([k]) => examples.includes(k))
        .map(([k, r]) =>
          btn("demo:" + k, r + icon("ChevronRight", 16), "option"),
        )
        .join("") +
      btn("newDemo", "Reset to fresh demo", "link wide") +
      (state.device
        ? "<p>Offline practice on this device. Use fictional data only.</p>"
        : btn("pairDemo", "Use a second browser", "soft wide") +
          btn("sign", "Sign in or create an account", "primary wide")),
  );
actions.activeRole = () =>
  dialog(
    "Switch workspace",
    state.me.roles
      .map((r) => btn("activate:" + r, roles[r], "option"))
      .join(""),
  );
actions.activate = async (role) => {
  await api("activate", { role });
  location.hash = Object.values(groups[role])[0][0];
  location.reload();
};
actions.newDemo = () =>
  dialog(
    "Start a fresh fictional campus?",
    "<p>" +
      (state.device
        ? "This will replace all offline demo data saved on this device."
        : "You will leave the current sandbox. Other connected sessions keep their existing data.") +
      "</p>",
    async () => {
      await api("demo", { reset: true });
      location.hash = "home";
      location.reload();
    },
    "Start fresh",
  );
actions.pairDemo = async () => {
  const { code } = await api("invite", {});
  dialog(
    "Second browser",
    '<p>Open a private window or another browser on this computer. Use this link within 15 minutes and choose a role. Only fictional data is shared.</p><input readonly aria-label="Demo link" value="' +
      esc(location.origin + "/#join=" + code) +
      '">' +
      btn("copyLink", "Copy link"),
  );
};
actions.copyLink = async () => {
  await navigator.clipboard.writeText($("dialog input").value);
  toast("Copied");
};
actions.demo = async (role) => {
  await api("demo", { role });
  location.replace(location.pathname + "#" + Object.values(groups[role])[0][0]);
  location.reload();
};
actions.sign = async () => {
  await api("logout", {});
  location.replace(location.pathname + "#login");
  location.reload();
};
actions.search = () => {
  cloud?.openMenu();
  dialog(
    "Search Chayya LMS",
    '<input type="search" autofocus placeholder="Find a tool, class or task…" aria-label="Search"><div id="results"></div>',
  );
  const input = $("dialog input");
  input.oninput = () => {
    const opts = nav().map((p) => [p, pages[p][0]]);
    if (state.me.role === "student")
      for (const [k, p, f] of [
        ["task", "study", "title"],
        ["note", "notes", "title"],
        ["timetable", "timetable", "subject"],
        ["item", "canteen", "name"],
      ])
        for (const x of rows(k)) opts.push([p, x[f] || x.title || ""]);
    $("#results").innerHTML =
      opts
        .filter(([, l]) => l.toLowerCase().includes(input.value.toLowerCase()))
        .slice(0, 30)
        .map(([p, l]) => go(p, icon(pages[p][1]) + esc(l), "option"))
        .join("") || "No results";
  };
  input.oninput();
};
actions.notifications = async () => {
  const items = notifications().slice(0, 30);
  dialog(
    "Notifications",
    items
      .map((x) =>
        item(
          x.title ||
            x.topic ||
            x.subject ||
            x.type ||
            x.kind + " · " + x.id.slice(0, 6),
          [
            x.note || x.status || x.exam || x.kind,
            new Date(x.updated).toLocaleString("en-IN"),
          ].join(" · "),
        ),
      )
      .join("") || "Nothing new yet.",
  );
  if (items.length)
    await write("read", { until: items[0].updated }, first("read"));
};
async function login(action = "login", email = "", message = "") {
  const [{ mode, protectedLogin }, schools] = await Promise.all([
    api("auth-mode"),
    api("universities"),
  ]);
  const firebase = mode !== "local",
    signup = action === "signup",
    enrol = action === "enrol",
    reset = action === "reset-password";
  const heading = {
    signup: "Create student account",
    login: "Welcome back",
    enrol: "Finish your profile",
    "verify-email": "Resend verification",
    "reset-password": "Reset password",
  }[action];
  const label = {
    signup: firebase ? "Create account and email link" : "Create account",
    login: "Sign in",
    enrol: "Save student profile",
    "verify-email": "Send verification link",
    "reset-password": "Send reset link",
  }[action];
  const hint =
    mode === "firebase"
      ? "Firebase checks your email and password. Campus records stay on this computer. Use a unique password and sample records only."
      : mode === "emulator"
        ? "Firebase emulator. Use fictional details."
        : "Local development on this computer. Use test details and a unique password.";
  $("#root").innerHTML =
    '<div class="auth"><section class="panel"><div class="brand"><img src="/mark.svg" alt="">Chayya LMS</div><h1>' +
    heading +
    "</h1><p>" +
    hint +
    '</p><p role="status">' +
    esc(message) +
    "</p><form>" +
    (enrol || (signup && !firebase)
      ? field("name", "Name") +
        field("usn", "Roll number") +
        field(
          "university",
          "University",
          schools.map((x) => [x.id, x.name]),
        )
      : "") +
    field("email", "Email", "email", email) +
    (protectedLogin
      ? field(
          "access",
          "Campus access code",
          "password",
          "",
          true,
          'autocomplete="off"',
        )
      : "") +
    (reset
      ? ""
      : field(
          "password",
          "Password · at least 12 characters",
          "password",
          "",
          true,
          'minlength="12" autocomplete="' +
            (signup ? "new" : "current") +
            '-password"',
        )) +
    (signup
      ? field(
          "repeat",
          "Confirm password",
          "password",
          "",
          true,
          'autocomplete="new-password"',
        )
      : "") +
    '<p role="alert"></p><button class="primary wide">' +
    label +
    "</button></form>" +
    (action === "login"
      ? (mode === "firebase"
          ? ""
          : btn("auth:signup", "Create a student account", "link wide")) +
        (firebase
          ? btn("auth:reset-password", "Forgot password?", "link wide") +
            btn("auth:verify-email", "Resend verification link", "link wide")
          : "")
      : btn("auth:login", "Back to sign in", "link wide")) +
    '<p><a href="https://campus-life-independent.web.app/">Open the online campus</a></p>' +
    btn("demo:student", "Explore the demo", "soft wide") +
    "</section></div>";
  $(".auth form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      submit = form.querySelector("button"),
      values = Object.fromEntries(new FormData(form));
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      if (signup && values.password !== values.repeat)
        throw Error("Passwords do not match.");
      delete values.repeat;
      const result = await api(action, values);
      if (result.message) return login("login", values.email, result.message);
      if (result.enrol)
        return login(
          "enrol",
          values.email,
          "Email verified. Confirm your password and add sample university details.",
        );
      location.hash = "home";
      location.reload();
    } catch (err) {
      form.querySelector("[role=alert]").textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  };
}
actions.auth = (m) => login(m, $(".auth [name=email]")?.value || "");
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const [name, ...args] = el.dataset.action.split(":");
  el.disabled = true;
  try {
    await actions[name](...args);
  } catch (err) {
    toast(err.message);
  } finally {
    el.disabled = false;
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") actions.dismiss();
  if (state.me && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!$("#dialog").open) actions.search();
  }
});
window.addEventListener("popstate", () =>
  navigate(location.hash.slice(1), false),
);
async function boot() {
  const limited =
    navigator.connection?.saveData ||
    navigator.hardwareConcurrency <= 4 ||
    navigator.deviceMemory <= 4;
  document.documentElement.classList.toggle("still", !!limited);
  if (cloud) {
    if (!(await cloud.start())) return;
    await refresh(true);
    setInterval(tick, 1000);
    let pending = false;
    const syncCloud = async () => {
      if (
        !pending ||
        document.hidden ||
        $("#dialog").open ||
        document.activeElement.matches("input,select,textarea")
      )
        return;
      pending = false;
      try {
        await refresh();
      } catch (e) {
        pending = true;
        toast(e.message);
      }
    };
    cloud.listen(() => {
      pending = true;
      syncCloud();
    });
    document.addEventListener("visibilitychange", syncCloud);
    $("#dialog").addEventListener("close", syncCloud);
    setInterval(syncCloud, 3000);
    return;
  }
  const invite = location.hash.match(/^#join=([a-f0-9]{24})$/)?.[1];
  if (invite && !state.device) {
    actions.join = async (role) => {
      await api("demo", { invite, role });
      location.replace("/#" + Object.values(groups[role])[0][0]);
      location.reload();
    };
    $("#root").innerHTML =
      '<div class="auth"><section class="panel"><h1>Join the sandbox</h1><p>Choose a fictional role in this shared demo.</p>' +
      examples.map((k) => btn("join:" + k, roles[k], "option")).join("") +
      "</section></div>";
    return;
  }

  try {
    await refresh(true);
  } catch (e) {
    if (e.status !== 401) throw e;
    if (
      location.hash === "#login" ||
      sessionStorage.getItem("visited") ||
      (!state.device && (await api("auth-mode")).mode === "firebase")
    )
      return login();
    await api("demo", { role: "student" });
    await refresh(true);
  }
  sessionStorage.setItem("visited", "1");
  setInterval(tick, 1000);
  let live = false,
    pending = false;
  const connection = $("#connection");
  const showConnection = () => {
    if (state.device) return;
    connection.hidden = live;
    const time = new Date(state.lastSync || Date.now()).toLocaleTimeString(
      "en-IN",
    );
    if (!live)
      connection.textContent =
        "Live updates interrupted · last check " + time + " · reconnecting";
  };
  state.lastSync = Date.now();
  const sync = async (force = false) => {
    if (
      document.hidden ||
      $("#dialog").open ||
      document.activeElement.matches("input,select,textarea") ||
      !state.me
    )
      return;
    if (!force && live && !pending) return;
    try {
      const n = req,
        revision = await api("revision");
      state.lastSync = Date.now();
      showConnection();
      if (revision.rev === state.rev && revision.id === state.me.id) {
        pending = false;
        return;
      }
      const result = await api("state");
      if (state.me.id !== result.me.id) return location.reload();
      if (
        n !== req ||
        $("#dialog").open ||
        document.activeElement.matches("input,select,textarea") ||
        result.rev < state.rev
      )
        return;
      if (result.rev !== state.rev || result.me.role !== state.me.role) {
        const assignment = (result.data.assignment || []).find(
          (a) => !row("assignment", a.id),
        );
        const changed = (result.data.order || []).find(
          (o) => o.status === "Ready" && row("order", o.id)?.status !== "Ready",
        );
        pending = false;
        Object.assign(state, result);
        render();
        if (assignment && state.me.role === "student")
          toast("New assignment · " + assignment.title);
        if (changed && state.me.role === "student")
          toast("Your food is ready for pickup.");
      }
    } catch (e) {
      if (e.status === 401 || e.status === 403) location.reload();
    }
  };
  if (!state.device) {
    const events = new EventSource("/api/stream");
    events.onmessage = (e) => {
      live = true;
      state.lastSync = Date.now();
      showConnection();
      const rev = JSON.parse(e.data);
      if (rev.id !== state.me.id || rev.role !== state.me.role)
        return location.reload();
      pending = rev.rev !== state.rev;
      if (pending) sync(true);
    };
    events.addEventListener("expired", () => {
      events.close();
      location.reload();
    });
    events.onerror = () => {
      if (live) toast("Connection interrupted. Trying again…");
      live = false;
      showConnection();
    };
    setInterval(() => sync(), 8000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) sync(true);
    });
    $("#dialog").addEventListener("close", () => {
      if (pending) sync(true);
    });
  }
}
boot().catch((e) => {
  $("#root").textContent = "Chayya LMS could not open. " + e.message;
});
