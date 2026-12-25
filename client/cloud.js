import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  inMemoryPersistence,
  connectAuthEmulator,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  initializeFirestore,
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
  onSnapshot,
  query,
  collection,
  where,
  orderBy,
  limit,
  setDoc,
  updateDoc,
  addDoc,
  writeBatch,
  Timestamp,
  Bytes,
} from "firebase/firestore";
import { applyChange, group, unpack } from "../src/cloud-planner.js";
import { scopes } from "../src/google-data.js";
import { practiceEmail, signInFields } from "./portal.js";
const project = "campus-life-independent",
  local = location.hostname === "127.0.0.1" && location.port === "5080";
const roles = {
  student: "Student",
  lecturer: "Lecturer",
  canteen: "Canteen staff",
};
const route = location.pathname.split("/")[1],
  portal = Object.hasOwn(roles, route) ? route : "";
let auth,
  google,
  db,
  planner,
  plan,
  member,
  uid,
  me,
  signingOut = false,
  stops = [],
  sectionData = {};
const $ = (q) => document.querySelector(q);
function err(e) {
  return (
    {
      "auth/admin-restricted-operation":
        "This email needs an invitation from your campus operator.",
      "auth/invalid-credential": "Check your email and password.",
      "auth/email-already-in-use": "Use Sign in or reset your password.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/popup-blocked": "Allow pop-ups and try again.",
      "auth/popup-closed-by-user": "Google sign-in was closed.",
      "auth/weak-password": "Choose a stronger password.",
      "auth/too-many-requests": "Please wait before trying again.",
      "auth/network-request-failed": "Check your connection and try again.",
      "auth/unauthorized-domain":
        "This website needs Firebase sign-in approval.",
      "auth/user-disabled": "Contact the campus operator.",
      "permission-denied":
        "This account cannot access that data. Check your verified role.",
      unavailable: "Check your internet connection and try again.",
    }[e.code] ||
    (e.code ? "Could not complete the request. " + String(e.code) : e.message)
  );
}
const portals = () =>
  Object.entries(roles)
    .map(
      ([k, v]) =>
        '<a class="portal-link ' +
        (portal === k ? "selected" : "") +
        '" href="/' +
        k +
        (!local && ["#signup", "#setup"].includes(location.hash)
          ? location.hash
          : "") +
        '">' +
        v +
        "</a>",
    )
    .join("");
function shell(body) {
  $("#root").innerHTML =
    '<div class="auth cloudLogin"><section class="panel"><div class="brand"><img src="/mark.svg" alt="">Chayya LMS</div>' +
    body +
    "</section></div>";
}
function login(message = "", email = "") {
  const signup = !local && ["#signup", "#setup"].includes(location.hash);
  const setup = !local && location.hash === "#setup";
  const desc = {
    student: "Plan classes, track attendance and review assignments.",
    lecturer: "Post assignments and give feedback to your section.",
    canteen: "Manage your menu and update live pickup orders.",
  };
  shell(
    "<h1>" +
      (local
        ? roles[portal || "student"] + " practice"
        : portal
          ? roles[portal] + " sign in"
          : "Welcome to Chayya LMS") +
      "</h1><p>" +
      (desc[portal] ||
        "Choose your workspace or sign in to open your dashboard.") +
      '</p><nav aria-label="Choose a portal">' +
      portals() +
      "</nav>" +
      signInFields(local),
  );
  if (!local) {
    const entry = document.querySelector("#campusPass");
    entry.required = false;
    entry.closest("label").firstChild.textContent =
      "Founder campus code (approved schools can leave this empty)";
    const create = document.createElement("button");
    create.type = "button";
    create.className = "link wide";
    create.textContent = "Create account to request school access";
    document.querySelector(".auth .panel").append(create);
    const ownerLink = document.createElement("a");
    ownerLink.href = "/#owner";
    ownerLink.textContent = "Owner portal";
    ownerLink.className = "link wide";
    document.querySelector(".auth .panel").append(ownerLink);
  }
  const form = $(".auth form"),
    status = $(".auth [role=status]");
  if (signup) {
    $("#campusPass").closest("label").hidden = true;
    $(".auth h1").textContent = setup
      ? "Bring Chayya to your school"
      : "Create your Chayya account";
    $(".auth h1 + p").textContent = setup
      ? "Create an account or continue with Google, then send your school or college details to the owner."
      : "Get started with Chayya LMS. Your school and account need owner approval before workspace access.";
    form.elements.password.autocomplete = "new-password";
    form.elements.password.minLength = 6;
    form.querySelector("button").textContent = "Create account";
    $("#reset").hidden = true;
    const alternate = $(".auth .panel > button:last-of-type");
    alternate.textContent = "Already have an account? Log in";
    alternate.onclick = () => {
      history.replaceState(null, "", location.pathname + "#login");
      login();
    };
  } else if (!local) {
    const alternate = $(".auth .panel > button:last-of-type");
    alternate.textContent = "New to Chayya? Create an account";
    alternate.onclick = () => {
      history.replaceState(null, "", location.pathname + "#signup");
      login();
    };
  }
  status.textContent = message;
  form.elements.email.value = local ? practiceEmail(portal) : email;
  const run = async (fn) => {
    if (form.dataset.busy) return;
    form.dataset.busy = "1";
    status.textContent = "Please wait…";
    try {
      await fn();
    } catch (e) {
      await signOut(auth).catch(() => {});
      status.textContent =
        local &&
        [
          "auth/invalid-credential",
          "auth/wrong-password",
          "auth/user-not-found",
        ].includes(e.code)
          ? "Check the practice password. Use the test account shown above."
          : err(e);
    } finally {
      delete form.dataset.busy;
    }
  };
  const address = () =>
    local ? practiceEmail(portal) : form.elements.email.value.trim();
  if ($("#reset"))
    $("#reset").onclick = () =>
      run(async () => {
        if (!form.elements.email.reportValidity()) {
          status.textContent = "Enter your email first.";
          return;
        }
        await sendPasswordResetEmail(auth, address());
        status.textContent = "If your account exists, look for a reset email.";
      });
  function requireCode() {
    if (!$("#campusPass").value.trim())
      throw Error("Enter your campus access code first.");
  }
  async function finish(user) {
    if (!user.emailVerified) {
      try {
        await sendEmailVerification(user);
      } finally {
        await signOut(auth);
      }
      if (!local) history.replaceState(null, "", location.pathname + "#login");
      return login(
        "Check your inbox, verify your email and then sign in.",
        user.email,
      );
    }
    if (!local) {
      if (location.hash === "#owner") {
        await getDocFromServer(doc(db, "private", "access"));
        location.reload();
        return;
      }
      const { enroll, requestAccess } = await import("./subscriptions.js");
      if (await enroll(db, user)) {
        location.reload();
        return;
      }
      // Only the founder's original workspace still uses the shared code.
      let policy;
      try {
        policy = (await getDocFromServer(doc(db, "private", "access"))).data();
      } catch {}
      if (policy?.ownerUid !== user.uid) {
        await requestAccess(db, user, shell, logout);
        return;
      }
    }
    requireCode();
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode($("#campusPass").value.trim()),
    );
    const digest = Array.from(new Uint8Array(bytes), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    const loginTime = (await user.getIdTokenResult()).claims.auth_time;
    try {
      await setDoc(doc(db, "passes", user.uid, "sessions", String(loginTime)), {
        digest,
        login: loginTime,
      });
    } catch (e) {
      if (e.code === "permission-denied")
        throw Error(
          local
            ? "Check the campus code and the role selected above."
            : "Check your access code and make sure this email has an approved campus role.",
        );
      throw e;
    }
    location.reload();
  }
  if (!local)
    $("#googleLogin").onclick = () =>
      run(async () => {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await finish((await signInWithPopup(auth, provider)).user);
      });
  form.onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await (
        signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword
      )(auth, address(), form.elements.password.value);
      await finish(user);
    });
  };
}
async function logout() {
  signingOut = true;
  stops.splice(0).forEach((f) => f());
  await Promise.all([signOut(auth), signOut(google)]);
}
function stopScreen(message) {
  shell(
    '<h1>Workspace unavailable</h1><p id="why"></p><button id="retryCloud" class="primary wide">Try again</button><button id="exitCloud" class="link wide">Sign out</button>',
  );
  $("#why").textContent = message;
  $("#retryCloud").onclick = () => location.reload();
  $("#exitCloud").onclick = async () => {
    await logout();
    location.replace("/");
  };
}
export async function start() {
  const cfg = local
    ? {
        projectId: "demo-campus-life",
        authDomain: "demo-campus-life.firebaseapp.com",
        apiKey: "demo-only",
        appId: "1:123:web:local",
      }
    : await (
        await fetch("/__/firebase/init.json", { cache: "no-store" })
      ).json();
  if (
    !local &&
    (cfg.projectId !== project ||
      cfg.appId !== "1:185798851963:web:0a3d61019cab638c82d1de" ||
      cfg.authDomain !== project + ".firebaseapp.com")
  )
    throw Error("Hosting configuration does not match Chayya LMS.");
  const app = initializeApp(cfg);
  auth = initializeAuth(app, {
    persistence: browserSessionPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  google = initializeAuth(initializeApp(cfg, "academics"), {
    persistence: inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  db = initializeFirestore(
    app,
    local
      ? {
          experimentalForceLongPolling: true,
          experimentalLongPollingOptions: { timeoutSeconds: 5 },
        }
      : {},
  );
  if (local) {
    for (const a of [auth, google])
      connectAuthEmulator(a, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  await auth.authStateReady();
  const u = auth.currentUser;
  if (
    !u?.emailVerified ||
    (local && portal && u.email !== practiceEmail(portal))
  ) {
    if (u) await signOut(auth);
    login();
    return false;
  }
  uid = u.uid;
  if (!local && location.hash === "#owner") {
    try {
      await getDocFromServer(doc(db, "private", "access"));
      const { ownerPortal } = await import("./subscriptions.js");
      await ownerPortal(db, u, logout);
    } catch (e) {
      stopScreen("Only the Chayya LMS owner can open this portal. " + err(e));
    }
    return false;
  }
  planner = doc(db, "planners", uid);
  try {
    if (!local) {
      const { enroll } = await import("./subscriptions.js");
      await enroll(db, u);
    }
    const roster = (
      await getDocFromServer(doc(db, "campusMembers", uid))
    ).data();
    if (
      !roster ||
      !Object.hasOwn(roles, roster.role) ||
      !/^[-a-zA-Z0-9_]{1,64}$/.test(roster.section) ||
      !roster.name?.trim()
    )
      throw Error("Ask your operator to check your section assignment.");
    member = roster || null;
    const role = member?.role || "student";
    if (portal && portal !== role) {
      await signOut(auth);
      login(
        "Your account has " +
          roles[role] +
          " access. Choose the matching portal or ask your campus operator.",
        u.email,
      );
      return false;
    }
    me = {
      name: member?.name || u.displayName || u.email.split("@")[0],
      email: u.email,
      id: uid,
      usn: member?.section || "Personal",
      demo: false,
      role,
      roles: [role],
    };
    plan = unpack((await getDocFromServer(planner)).data());
    return true;
  } catch (e) {
    if (!local && e.code === "permission-denied") {
      const { requestAccess } = await import("./subscriptions.js");
      await requestAccess(db, u, shell, logout);
      return false;
    }
    if (local && e.code === "permission-denied") {
      await signOut(auth);
      login(
        "Your practice session has ended. Sign in again with the test account below.",
      );
      return false;
    }
    stopScreen(err(e));
    return false;
  }
}
export async function connect(service) {
  if (local || !Object.hasOwn(scopes, service))
    throw Error("Use the published website for Google tools.");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: "select_account",
    include_granted_scopes: "false",
  });
  for (const scope of scopes[service])
    provider.addScope("https://www.googleapis.com/auth/" + scope);
  try {
    const result = await signInWithPopup(google, provider);
    const token = GoogleAuthProvider.credentialFromResult(result)?.accessToken;
    if (!token) throw Error("No access granted. Please reconnect.");
    return { token, email: result.user.email };
  } catch (e) {
    throw Error(err(e));
  } finally {
    await signOut(google);
  }
}
const names = {
  messages: "message",
  assignments: "assignment",
  classPosts: "classPost",
  submissions: "submission",
  menu: "item",
  orders: "order",
};
const room = (k) => collection(db, "sections", member.section, k);
const scheduleBody = (id) => doc(room("scheduled"), id, "content", "post");
const fileRef = (bucket, id) => doc(room("files"), bucket, "items", id);
function firestoreFields(fields) {
  function value(v) {
    if ("timestampValue" in v)
      return Timestamp.fromDate(new Date(v.timestampValue));
    if ("bytesValue" in v) return Bytes.fromBase64String(v.bytesValue);
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(value);
    if ("mapValue" in v) return firestoreFields(v.mapValue.fields || {});
    if ("integerValue" in v) return Number(v.integerValue);
    return v.stringValue;
  }
  return Object.fromEntries(
    Object.entries(fields).map(([key, v]) => [key, value(v)]),
  );
}
// A fresh document read evaluates the release time even when a watch opened
// before release has not received any new database changes.
async function readReleased(ref) {
  const origin = local
    ? "http://127.0.0.1:8080"
    : "https://firestore.googleapis.com";
  const projectId = local ? "demo-campus-life" : project;
  const path = ref.path.split("/").map(encodeURIComponent).join("/");
  const res = await fetch(
    origin +
      "/v1/projects/" +
      projectId +
      "/databases/(default)/documents/" +
      path,
    {
      headers: {
        Authorization: "Bearer " + (await auth.currentUser.getIdToken()),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(16000),
    },
  );
  if (res.status === 404) return;
  if (!res.ok)
    throw Error(
      res.status === 403
        ? "This material is not available yet."
        : "Could not read scheduled material.",
    );
  return firestoreFields((await res.json()).fields || {});
}
let scheduledRows = [];
function view() {
  const data = { ...group(plan, uid), ...sectionData };
  if (member) {
    for (const [kind, post] of [
      ["assignment", true],
      ["classPost", false],
    ]) {
      const scheduled = scheduledRows.filter(
        (x) => (x.kind === "assignment") === post,
      );
      if (scheduled.length) data[kind] = [...scheduled, ...(data[kind] || [])];
    }
    data.classroom = [{ id: member.section, title: member.section }];
    data.evaluation = (data.submission || [])
      .filter(
        (x) =>
          x.score != null &&
          data.assignment?.some((a) => a.id === x.assignment),
      )
      .map((x) => ({
        ...x,
        submission: x.id,
        status: "Published",
        updated: x.graded.toMillis(),
      }));
  }
  return {
    me,
    data,
    rev: plan.rev,
    school: { name: "Chayya LMS", colour: "#6245da" },
    members: [],
    staff: [],
    schools: [],
    metrics: [],
    audit: [],
    section: member?.section,
    plannerSize: new TextEncoder().encode(JSON.stringify(plan.records)).length,
  };
}
let subscribeMenu, subscribeClassPosts, subscribeScheduled;
export function openMenu() {
  if (!subscribeMenu) return;
  const subscribe = subscribeMenu;
  subscribeMenu = undefined;
  subscribe();
}
export function openClassPosts() {
  if (subscribeScheduled) {
    const subscribe = subscribeScheduled;
    subscribeScheduled = undefined;
    subscribe();
  }
  if (!subscribeClassPosts) return;
  const subscribe = subscribeClassPosts;
  subscribeClassPosts = undefined;
  subscribe();
}
function listenScheduled(change, fail) {
  const entries = new Map();
  let wake;
  function fetchEntry(id, entry) {
    const version = entry.version;
    entry.fetching = true;
    readReleased(scheduleBody(id)).then(
      (body) => {
        if (entries.get(id) !== entry) return;
        entry.fetching = false;
        entry.seen = version;
        entry.body = body;
        refresh();
      },
      () => {
        if (entries.get(id) !== entry) return;
        entry.retry = setTimeout(() => {
          entry.fetching = false;
          if (entries.get(id) === entry) refresh();
        }, 30000);
      },
    );
  }
  function refresh() {
    clearTimeout(wake);
    let wait = Infinity;
    const now = Date.now();
    for (const [id, entry] of entries) {
      const next = entry.publishAt + 1000 - now;
      if (next > 0) wait = Math.min(wait, next);
      if (me.role === "student") {
        if (next <= 0 && !entry.fetching && entry.seen !== entry.version)
          fetchEntry(id, entry);
        continue;
      }
      if (entry.stop) continue;
      entry.stop = onSnapshot(
        scheduleBody(id),
        { includeMetadataChanges: true },
        (snap) => {
          if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
          entry.body = snap.data();
          refresh();
        },
        fail,
      );
    }
    if (Number.isFinite(wait))
      wake = setTimeout(refresh, Math.min(wait, 2147483647));
    scheduledRows = [...entries].flatMap(([id, entry]) => {
      const d = entry.body;
      return d
        ? [
            {
              ...d,
              id,
              owner: d.author,
              classId: member.section,
              updated: d.updated.toMillis(),
              publishAt: entry.publishAt,
              scheduledPending: me.role === "lecturer" && entry.publishAt > now,
            },
          ]
        : [];
    });
    change();
  }
  const stop = onSnapshot(
    room("scheduled"),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const ids = new Set(snap.docs.map((record) => record.id));
      for (const [id, entry] of entries)
        if (!ids.has(id)) {
          entry.stop?.();
          clearTimeout(entry.retry);
          entries.delete(id);
        }
      for (const record of snap.docs) {
        const entry = entries.get(record.id) || {};
        const d = record.data();
        entry.publishAt = d.publishAt.toMillis();
        entry.version = d.updated.valueOf();
        entries.set(record.id, entry);
      }
      refresh();
    },
    fail,
  );
  stops.push(() => {
    stop();
    clearTimeout(wake);
    for (const entry of entries.values()) {
      entry.stop?.();
      clearTimeout(entry.retry);
    }
    entries.clear();
  });
}
export function listen(change) {
  const fail = (e) => {
    if (signingOut) return;
    stops.splice(0).forEach((f) => f());
    $("#dayflow")?.remove();
    $("#dialog").close();
    stopScreen(err(e));
  };
  if (member?.school) {
    const revoked = () =>
      fail(
        Error(
          "Your school subscription or approval is no longer active. Contact the Chayya LMS owner.",
        ),
      );
    stops.push(
      onSnapshot(
        doc(db, "schools", member.school),
        (s) => {
          const d = s.data();
          if (
            !d ||
            d.status !== "active" ||
            d.expiresAt.toMillis() <= Date.now()
          )
            revoked();
          else {
            clearTimeout(listen.expiry);
            listen.expiry = setTimeout(
              () => location.reload(),
              Math.min(2147483647, d.expiresAt.toMillis() - Date.now() + 500),
            );
          }
        },
        fail,
      ),
    );
    stops.push(
      onSnapshot(
        doc(db, "approvals", member.email),
        (s) => {
          if (!s.data()?.enabled) revoked();
        },
        fail,
      ),
    );
  }
  stops.push(
    onAuthStateChanged(auth, (u) => {
      if (!signingOut && u?.uid !== uid) location.reload();
    }),
  );
  stops.push(
    onSnapshot(
      doc(db, "campusMembers", uid),
      (s) => {
        if (s.metadata.fromCache) return;
        const m = s.data();
        if (
          m?.role !== member?.role ||
          m?.section !== member?.section ||
          m?.name !== member?.name
        )
          location.reload();
      },
      fail,
    ),
  );
  stops.push(
    onSnapshot(
      planner,
      { includeMetadataChanges: true },
      (snap) => {
        const banner = $("#connection");
        banner.hidden = !snap.metadata.fromCache;
        banner.textContent =
          "Reconnecting… Wait for confirmation before closing this tab.";
        if (snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
        try {
          const next = unpack(snap.data());
          if (next.rev !== plan.rev) {
            plan = next;
            change();
          }
        } catch (e) {
          fail(e);
        }
      },
      fail,
    ),
  );
  if (!member) return;
  if (me.role !== "canteen")
    subscribeScheduled = () => listenScheduled(change, fail);
  for (const [key, kind] of Object.entries(names)) {
    const counter = ["menu", "orders"].includes(key);
    if (
      (me.role === "lecturer" && counter) ||
      (me.role === "canteen" && !counter)
    )
      continue;
    let target = room(key);
    if (me.role === "student" && ["submissions", "orders"].includes(key))
      target = query(target, where("author", "==", uid));
    else if (key === "messages")
      target = query(target, orderBy("updated", "desc"), limit(50));
    const subscribe = () =>
      stops.push(
        onSnapshot(
          target,
          { includeMetadataChanges: true },
          (snap) => {
            if (snap.metadata.hasPendingWrites) return;
            sectionData[kind] = snap.docs
              .map((s) => {
                const d = s.data();
                if (kind === "item") d.name = d.title;
                if (kind === "order") {
                  // Older orders stored only the last transition. Keep the full
                  // Firestore timestamp so the kitchen can carry it into Ready.
                  if (d.status === "Preparing") d.prepStartedAt ??= d.updated;
                  if (d.status === "Ready") d.readyAt ??= d.updated;
                  d.Preparing = d.prepStartedAt?.toMillis();
                  d.Ready = d.readyAt?.toMillis();
                }
                return {
                  ...d,
                  id: s.id,
                  owner: d.author,
                  classId: member.section,
                  updated: d.updated.toMillis(),
                };
              })
              .sort((a, b) => b.updated - a.updated);
            change();
          },
          fail,
        ),
      );
    if (kind === "classPost") {
      subscribeClassPosts = subscribe;
      if (
        ["#learn", "#studio"].includes(location.hash) ||
        me.role === "lecturer"
      )
        openClassPosts();
    } else if (kind === "item" && me.role === "student") {
      subscribeMenu = subscribe;
      if (location.hash === "#canteen") openMenu();
    } else subscribe();
  }
}
function withFile(batch, bucket, id, fields, attachment, remove) {
  if (attachment) {
    batch.set(fileRef(bucket, id), {
      name: attachment.name,
      bytes: Bytes.fromUint8Array(attachment.bytes),
    });
    fields.fileName = attachment.name;
  } else if (remove) {
    batch.delete(fileRef(bucket, id));
    fields.fileName = "";
  }
  return fields;
}
async function saveClassroom(bucket, b, author) {
  const { id, releaseAt, attachment, remove, ...fields } = b;
  const batch = writeBatch(db);
  const scheduled = !!releaseAt || id?.startsWith("scheduled_");
  if (scheduled) {
    const key = id || "scheduled_" + doc(room("scheduled")).id;
    if (!id || releaseAt != null)
      batch.set(doc(room("scheduled"), key), {
        author: uid,
        updated: author.updated,
        publishAt:
          releaseAt === 0 ? author.updated : Timestamp.fromMillis(releaseAt),
      });
    else batch.update(doc(room("scheduled"), key), { updated: author.updated });
    if (bucket === "assignments") fields.kind = "assignment";
    const data = withFile(
      batch,
      "scheduled",
      key,
      { ...fields, ...author },
      attachment,
      remove,
    );
    if (id) batch.update(scheduleBody(key), data);
    else batch.set(scheduleBody(key), data);
  } else {
    const ref = id ? doc(room(bucket), id) : doc(room(bucket));
    const data = withFile(
      batch,
      bucket,
      ref.id,
      { ...fields, ...author },
      attachment,
      remove,
    );
    if (id) batch.update(ref, data);
    else batch.set(ref, data);
  }
  await batch.commit();
}
async function saveAnswer(b, author, revise) {
  const { attachment, remove, ...fields } = b;
  const ref = doc(room("submissions"), b.assignment + "_" + uid);
  const batch = writeBatch(db);
  const data = withFile(
    batch,
    "submissions",
    ref.id,
    { ...fields, ...author },
    attachment,
    remove,
  );
  if (revise) batch.update(ref, data);
  else batch.set(ref, data);
  await batch.commit();
}
async function shared(path, b) {
  if (!member) throw Error("An approved campus section is required.");
  const author = { author: uid, name: me.name, updated: serverTimestamp() };
  switch (path) {
    case "post":
    case "editAssignment":
      return saveClassroom("assignments", b, author);
    case "classPost":
      return saveClassroom("classPosts", b, author);
    case "cancelSchedule": {
      const batch = writeBatch(db);
      if (b.fileName) batch.delete(fileRef("scheduled", b.id));
      batch.delete(scheduleBody(b.id));
      batch.delete(doc(room("scheduled"), b.id));
      return batch.commit();
    }
    case "attachment": {
      const ref = fileRef(b.bucket, b.id);
      const file =
        b.bucket === "scheduled"
          ? await readReleased(ref)
          : (await getDocFromServer(ref)).data();
      if (!file) throw Error("This attachment is no longer available.");
      return { name: file.name, bytes: file.bytes.toUint8Array() };
    }
    case "speak":
      return addDoc(room("messages"), { text: b.text, ...author });
    case "submit":
      return saveAnswer(b, author, false);
    case "revise":
      return saveAnswer(b, author, true);
    case "grade":
      return runTransaction(db, async (transaction) => {
        const ref = doc(room("submissions"), b.id);
        const submission = (await transaction.get(ref)).data();
        if (
          !submission ||
          submission.updated.toMillis() !== b.updated ||
          submission.answer !== b.answer
        )
          throw Error(
            "The student changed this submission. Reopen it to review the latest version.",
          );
        transaction.update(ref, {
          score: b.score,
          feedback: b.feedback,
          rubricScores: b.rubricScores,
          graded: serverTimestamp(),
        });
      });
    case "dish":
      return addDoc(room("menu"), { ...b, available: true, ...author });
    case "stock":
      return updateDoc(doc(room("menu"), b.id), {
        available: b.available,
        updated: serverTimestamp(),
      });
    case "order":
      return addDoc(room("orders"), { ...b, ...author, status: "Received" });
    case "advance": {
      const change = { status: b.status, updated: serverTimestamp() };
      if (b.status === "Preparing") {
        change.prepStartedAt = serverTimestamp();
        if (b.prepMinutes != null) change.prepMinutes = b.prepMinutes;
      } else if (b.status === "Ready") {
        const current = sectionData.order.find((o) => o.id === b.id);
        if (current?.prepStartedAt)
          change.prepStartedAt = current.prepStartedAt;
        change.readyAt = serverTimestamp();
      }
      return updateDoc(doc(room("orders"), b.id), change);
    }
    default:
      throw Error("Unsupported campus action.");
  }
}
export async function request(path, b) {
  if (path === "logout") return logout();
  if (!me || auth.currentUser?.uid !== uid) throw Error("Sign in again.");
  if (path === "state") return view();
  if (!navigator.onLine) throw Error("Reconnect before saving.");
  if (path.startsWith("live/")) {
    try {
      return (await shared(path.slice(5), b)) ?? {};
    } catch (e) {
      throw Error(err(e));
    }
  }
  const expected = b.expected ?? plan.rev;
  try {
    const saved = await runTransaction(db, async (tx) => {
      const before = unpack((await tx.get(planner)).data());
      const after = applyChange(before, path, b, expected);
      tx.set(planner, { ...after.doc, updated: serverTimestamp() });
      return after;
    });
    if (saved.plan.rev > plan.rev) plan = saved.plan;
    return saved.result;
  } catch (e) {
    throw Error(err(e));
  }
}
