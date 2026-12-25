import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { menuWrites } from "../tools/menu-board.mjs";
const projectId = "demo-campus-life";
assert.equal(process.env.GCLOUD_PROJECT, projectId);
const dep = createRequire(
  resolve(process.env.CAMPUS_MODULES || "node_modules", "..", "package.json"),
);
const { initializeApp, deleteApp } = dep("firebase/app");
const {
  connectAuthEmulator,
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
} = dep("firebase/auth");
const {
  connectFirestoreEmulator,
  getFirestore,
  doc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  serverTimestamp,
  onSnapshot,
  where,
  query,
  terminate,
  setLogLevel,
  Timestamp,
  Bytes,
  writeBatch,
} = dep("firebase/firestore");
setLogLevel("silent");
const apps = [],
  dbs = [];
async function seed(path, values) {
  const fields = Object.fromEntries(
    Object.entries(values).map(([k, stringValue]) => [
      k,
      typeof stringValue === "boolean"
        ? { booleanValue: stringValue }
        : { stringValue },
    ]),
  );
  const r = await fetch(
    "http://127.0.0.1:8080/v1/projects/demo-campus-life/databases/(default)/documents/" +
      path,
    {
      method: "PATCH",
      headers: {
        Authorization: "Bearer owner",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields }),
    },
  );
  assert.ok(r.ok);
}
const code = "practice-only";
const denied = (p) => assert.rejects(p, (e) => e.code === "permission-denied");
async function session(role, section = "A", prior = null, pending = false) {
  const app = initializeApp({ projectId, apiKey: "demo-only" }, randomUUID());
  apps.push(app);
  const auth = getAuth(app),
    db = getFirestore(app);
  dbs.push(db);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const email = prior?.email || randomUUID() + "@example.invalid",
    password = prior?.password || randomUUID();
  const ref = (path) => doc(db, path);
  if (!prior) {
    const { user } = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    await denied(getDocFromServer(ref("planners/" + user.uid)));
    await sendEmailVerification(user);
    const codes = await (
      await fetch(
        "http://127.0.0.1:9099/emulator/v1/projects/demo-campus-life/oobCodes",
      )
    ).json();
    const oobCode = codes.oobCodes.find((x) => x.email === email).oobCode;
    const verified = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-only",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oobCode }),
      },
    );
    assert.ok(verified.ok);
  }
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  const uid = user.uid,
    login = (await user.getIdTokenResult()).claims.auth_time;
  const pass = ref("passes/" + uid + "/sessions/" + login),
    self = ref("campusMembers/" + uid);
  if (!prior && !pending) {
    await denied(setDoc(self, { role, section, name: role, email }));
    await denied(setDoc(pass, { digest: code, login }));
    await seed("campusMembers/" + uid, { role, section, name: role, email });
  }
  if (!pending) {
    await denied(setDoc(pass, { digest: "incorrect", login }));
    await denied(setDoc(pass, { digest: code, login: login - 1 }));
    await setDoc(pass, { digest: code, login });
    assert.equal((await getDocFromServer(self)).data().role, role);
    await denied(getDocFromServer(ref("private/entry")));
    await denied(getDocFromServer(pass));
  }
  return {
    uid,
    ref,
    db,
    email,
    password,
    idToken: () => user.getIdToken(),
    planner: ref("planners/" + uid),
    room: (path) => ref("sections/" + section + "/" + path),
    by: () => ({ author: uid, name: role, updated: serverTimestamp() }),
  };
}
async function observe(ref, condition, fn) {
  let off, timer;
  const seen = new Promise((ok, no) => {
    timer = setTimeout(() => no(Error("Remote listener timeout")), 12000);
    off = onSnapshot(
      ref,
      (x) => {
        if (!x.metadata.fromCache && condition(x.data())) ok();
      },
      no,
    );
  });
  try {
    await Promise.all([seen, fn()]);
  } finally {
    off();
    clearTimeout(timer);
  }
}
try {
  await seed("private/access", { ownerOnly: false, ownerUid: "sample" });
  await seed("private/entry", { digest: code });
  const s = await session("student"),
    other = await session("student"),
    teacher = await session("lecturer"),
    staff = await session("canteen"),
    outsider = await session("student", "B");
  const twin = await session("student", "A", s);
  console.log(
    "PASS verified membership, public access, incorrect code, stale session, private settings and staff impersonation controls",
  );
  const write = (rev) => ({ payload: "[]", rev, updated: serverTimestamp() });
  await observe(
    twin.planner,
    (d) => d?.rev === 1,
    () => setDoc(s.planner, write(1)),
  );
  await denied(setDoc(s.planner, write(1)));
  await denied(setDoc(s.planner, { ...write(2), role: "admin" }));
  await denied(getDocFromServer(other.ref("planners/" + s.uid)));
  await denied(setDoc(other.ref("planners/" + s.uid), write(2)));
  await denied(getDocs(collection(s.db, "planners")));
  console.log(
    "PASS live planner sync across two clients, version and account isolation",
  );
  const task = {
    title: "Test",
    instructions: "Solve",
    time: "11:45",
    due: "2027-01-01",
    max: 10,
  };
  const assignment = "assignments/hw";
  await denied(setDoc(s.room(assignment), { ...task, ...s.by() }));
  await observe(
    s.room(assignment),
    (x) => x?.title === "Test",
    () => setDoc(teacher.room(assignment), { ...task, ...teacher.by() }),
  );
  await denied(getDocFromServer(outsider.ref("sections/A/" + assignment)));
  await denied(getDocFromServer(staff.room(assignment)));
  const material = "classPosts/reading";
  const resource = {
    kind: "material",
    title: "Graph notes",
    text: "Breadth-first search uses a queue.",
    topic: "Graphs",
    link: "https://example.com/reading",
  };
  await denied(setDoc(s.room(material), { ...resource, ...s.by() }));
  await denied(
    setDoc(teacher.room(material), {
      ...resource,
      link: "javascript:alert(1)",
      ...teacher.by(),
    }),
  );
  await observe(
    s.room(material),
    (x) => x?.topic === "Graphs",
    () => setDoc(teacher.room(material), { ...resource, ...teacher.by() }),
  );
  await denied(getDocFromServer(outsider.ref("sections/A/" + material)));
  await denied(getDocFromServer(staff.room(material)));
  await denied(
    updateDoc(s.room(assignment), {
      topic: "Graphs",
      updated: serverTimestamp(),
    }),
  );
  await observe(
    s.room(assignment),
    (x) => x?.topic === "Graphs",
    () =>
      updateDoc(teacher.room(assignment), {
        topic: "Graphs",
        link: resource.link,
        updated: serverTimestamp(),
      }),
  );
  await denied(
    updateDoc(teacher.room(assignment), { max: 1, updated: serverTimestamp() }),
  );
  const submission = "submissions/hw_" + s.uid;
  await setDoc(s.room(submission), {
    assignment: "hw",
    answer: "Solution",
    ...s.by(),
  });
  await denied(getDocFromServer(other.room(submission)));
  await denied(getDocs(collection(s.db, "sections/A/submissions")));
  assert.equal(
    (
      await getDocs(
        query(
          collection(s.db, "sections/A/submissions"),
          where("author", "==", s.uid),
        ),
      )
    ).size,
    1,
  );
  const grade = { score: 9, feedback: "Good", graded: serverTimestamp() };
  await denied(
    updateDoc(other.room(submission), {
      answer: "Mine now",
      updated: serverTimestamp(),
    }),
  );
  await observe(
    teacher.room(submission),
    (x) => x?.answer === "Revised solution",
    () =>
      updateDoc(s.room(submission), {
        answer: "Revised solution",
        updated: serverTimestamp(),
      }),
  );
  await denied(updateDoc(s.room(submission), grade));
  await denied(updateDoc(teacher.room(submission), { ...grade, score: 11 }));
  await observe(
    s.room(submission),
    (d) => d?.score === 9,
    () => updateDoc(teacher.room(submission), grade),
  );
  await denied(
    updateDoc(s.room(submission), {
      answer: "After grading",
      updated: serverTimestamp(),
    }),
  );
  const scheduled = "scheduled_12345678901234567890";
  const entry = "scheduled/" + scheduled;
  const content = entry + "/content/post";
  const scheduledFile = "files/scheduled/items/" + scheduled;
  const file = {
    name: "reading.txt",
    bytes: Bytes.fromUint8Array(Uint8Array.of(82, 86, 85)),
  };
  const rubric = [
    { title: "Accuracy", points: 6 },
    { title: "Reasoning", points: 4 },
  ];
  const schedule = (who, publishAt) => ({
    author: who.uid,
    updated: serverTimestamp(),
    publishAt,
  });
  const post = writeBatch(teacher.db);
  const releaseAt = Date.now() + 9000;
  post.set(
    teacher.room(entry),
    schedule(teacher, Timestamp.fromMillis(releaseAt)),
  );
  post.set(teacher.room(content), {
    ...task,
    ...teacher.by(),
    kind: "assignment",
    rubric,
    fileName: file.name,
  });
  post.set(teacher.room(scheduledFile), file);
  await post.commit();
  assert.equal(
    (await getDocFromServer(teacher.room(content))).data().rubric.length,
    2,
  );
  await denied(getDocFromServer(s.room(content)));
  await denied(getDocFromServer(s.room(scheduledFile)));
  await denied(getDocFromServer(staff.room(entry)));
  await denied(getDocFromServer(outsider.ref("sections/A/" + entry)));
  const scheduledAnswer = "submissions/" + scheduled + "_" + s.uid;
  await denied(
    setDoc(s.room(scheduledAnswer), {
      assignment: scheduled,
      answer: "Early",
      ...s.by(),
    }),
  );
  console.log(
    "PASS scheduled content and attachment are private before release",
  );
  await new Promise((done) =>
    setTimeout(done, Math.max(0, releaseAt - Date.now() + 1500)),
  );
  const freshRead = async (path) =>
    fetch(
      "http://127.0.0.1:8080/v1/projects/demo-campus-life/databases/(default)/documents/sections/A/" +
        path,
      { headers: { Authorization: "Bearer " + (await s.idToken()) } },
    );
  const fresh = await freshRead(content);
  assert.equal(fresh.status, 200, await fresh.clone().text());
  assert.equal((await fresh.json()).fields.title.stringValue, task.title);
  console.log(
    "PASS a fresh document request sees the scheduled content after release",
  );
  const attachmentResponse = await freshRead(scheduledFile);
  assert.equal(attachmentResponse.status, 200);
  assert.deepEqual(
    Buffer.from(
      (await attachmentResponse.json()).fields.bytes.bytesValue,
      "base64",
    ),
    Buffer.from("RVU"),
  );
  await denied(
    updateDoc(
      teacher.room(entry),
      schedule(teacher, Timestamp.fromMillis(Date.now() + 10000)),
    ),
  );
  await denied(
    updateDoc(teacher.room(content), {
      ...teacher.by(),
      max: 6,
      rubric: rubric.slice(0, 1),
    }),
  );
  const answerFile = "files/submissions/items/" + scheduled + "_" + s.uid;
  const submitFile = writeBatch(s.db);
  submitFile.set(s.room(scheduledAnswer), {
    assignment: scheduled,
    answer: "",
    fileName: file.name,
    ...s.by(),
  });
  submitFile.set(s.room(answerFile), file);
  await submitFile.commit();
  await denied(getDocFromServer(other.room(answerFile)));
  assert.equal(
    (await getDocFromServer(teacher.room(answerFile))).data().name,
    file.name,
  );
  await denied(
    setDoc(s.room(answerFile), {
      ...file,
      bytes: Bytes.fromUint8Array(Uint8Array.of(1)),
    }),
  );
  await denied(
    updateDoc(teacher.room(scheduledAnswer), {
      ...grade,
      score: 8,
      rubricScores: [7, 1],
    }),
  );
  await denied(
    updateDoc(teacher.room(scheduledAnswer), {
      ...grade,
      score: 8,
      rubricScores: [4, 3],
    }),
  );
  await updateDoc(teacher.room(scheduledAnswer), {
    ...grade,
    score: 8,
    rubricScores: [5, 3],
  });
  await denied(
    updateDoc(s.room(scheduledAnswer), { ...s.by(), answer: "Too late" }),
  );
  const tryFile = writeBatch(teacher.db);
  tryFile.update(teacher.room(material), {
    ...teacher.by(),
    fileName: file.name,
  });
  tryFile.set(teacher.room("files/classPosts/items/reading"), {
    ...file,
    bytes: Bytes.fromUint8Array(new Uint8Array(524289)),
  });
  await denied(tryFile.commit());
  const cancelId = "scheduled_abcdefghijklmnopqrst";
  const cancelEntry = "scheduled/" + cancelId;
  const cancelBody = cancelEntry + "/content/post";
  const cancelFile = "files/scheduled/items/" + cancelId;
  const draft = writeBatch(teacher.db);
  draft.set(
    teacher.room(cancelEntry),
    schedule(teacher, Timestamp.fromMillis(Date.now() + 90000)),
  );
  draft.set(teacher.room(cancelBody), {
    ...resource,
    ...teacher.by(),
    fileName: file.name,
  });
  draft.set(teacher.room(cancelFile), file);
  await draft.commit();
  const cancel = writeBatch(teacher.db);
  cancel.delete(teacher.room(cancelEntry));
  cancel.delete(teacher.room(cancelBody));
  cancel.delete(teacher.room(cancelFile));
  await cancel.commit();
  assert.equal(
    (await getDocFromServer(teacher.room(cancelEntry))).exists(),
    false,
  );
  assert.equal(
    (await getDocFromServer(teacher.room(cancelBody))).exists(),
    false,
  );
  console.log(
    "PASS timed release, cancel, scoped attachments, file-only hand-in, rubric totals and immutable published criteria",
  );
  await observe(
    teacher.room("messages/test"),
    (d) => d?.text === "Hello",
    () => setDoc(s.room("messages/test"), { text: "Hello", ...s.by() }),
  );
  console.log(
    "PASS class isolation, assignment, private submission, grading and real-time discussion",
  );
  await setDoc(staff.room("menu/item"), {
    title: "Idli",
    available: true,
    price: 30,
    ...staff.by(),
  });
  const batch = await fetch(
    "http://127.0.0.1:8080/v1/projects/demo-campus-life/databases/(default)/documents:commit",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer owner",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ writes: menuWrites(projectId, "A") }),
    },
  );
  assert.equal(batch.ok, true);
  assert.equal((await batch.json()).writeResults.length, 170);
  const dish = "board-savoury-1";
  const item = s.room("menu/" + dish);
  const printed = (await getDocFromServer(item)).data();
  assert.equal(printed.title, "Masala Dosa");
  assert.equal(printed.price, 74);
  await denied(
    updateDoc(item, { available: false, updated: serverTimestamp() }),
  );
  await denied(getDocFromServer(teacher.room("menu/" + dish)));
  const stock = (available) =>
    observe(
      item,
      (d) => d?.available === available,
      () =>
        updateDoc(staff.room("menu/" + dish), {
          available,
          updated: serverTimestamp(),
        }),
    );
  const order = {
    title: printed.title,
    quantity: 2,
    total: 148,
    dish,
    status: "Received",
    ...s.by(),
  };
  const o = "orders/first";
  await stock(false);
  await denied(setDoc(s.room(o), order));
  await stock(true);
  console.log("PASS 170 board entries, stock changes and sold-out protection");
  await denied(setDoc(s.room(o), { ...order, total: 1 }));
  await observe(
    staff.room(o),
    (x) => x?.total === 148 && x.title === "Masala Dosa" && x.quantity === 2,
    () => setDoc(s.room(o), order),
  );
  await denied(getDocFromServer(other.room(o)));
  await denied(
    updateDoc(s.room(o), { status: "Preparing", updated: serverTimestamp() }),
  );
  await denied(
    updateDoc(staff.room(o), { status: "Ready", updated: serverTimestamp() }),
  );
  const progress = (status, fields = {}) =>
    updateDoc(staff.room(o), { status, updated: serverTimestamp(), ...fields });
  for (const prepMinutes of [0, 1.2, 61, "5"])
    await denied(
      progress("Preparing", { prepStartedAt: serverTimestamp(), prepMinutes }),
    );
  await denied(progress("Preparing", { prepStartedAt: new Date(0) }));
  await denied(progress("Preparing", { readyAt: serverTimestamp() }));
  await observe(
    s.room(o),
    (x) =>
      x?.status === "Preparing" &&
      x.prepMinutes === 5 &&
      x.prepStartedAt.isEqual(x.updated),
    () =>
      progress("Preparing", {
        prepStartedAt: serverTimestamp(),
        prepMinutes: 5,
      }),
  );
  const start = (await getDocFromServer(s.room(o))).data().prepStartedAt;
  await denied(progress("Ready", { prepMinutes: 10 }));
  await denied(progress("Ready", { prepStartedAt: serverTimestamp() }));
  await denied(progress("Ready", { readyAt: new Date(0) }));
  await observe(
    s.room(o),
    (x) =>
      x?.status === "Ready" &&
      x.readyAt.isEqual(x.updated) &&
      x.prepStartedAt.isEqual(start),
    () =>
      progress("Ready", { prepStartedAt: start, readyAt: serverTimestamp() }),
  );
  const end = (await getDocFromServer(s.room(o))).data().readyAt;
  await denied(progress("Collected", { readyAt: serverTimestamp() }));
  await progress("Collected");
  const collected = (await getDocFromServer(s.room(o))).data();
  assert.ok(
    collected.prepStartedAt.isEqual(start) && collected.readyAt.isEqual(end),
  );
  assert.equal(collected.prepMinutes, 5);
  console.log(
    "PASS live student prep estimate, server timestamps and unchanged pickup duration",
  );
  const legacy = "orders/legacy";
  await setDoc(s.room(legacy), { ...order, ...s.by() });
  for (const status of ["Preparing", "Ready", "Collected"])
    await observe(
      s.room(legacy),
      (x) => x?.status === status,
      () =>
        updateDoc(staff.room(legacy), { status, updated: serverTimestamp() }),
    );
  console.log(
    "PASS order delivery, price validation and live status transitions",
  );
  const active = "orders/alreadyPreparing";
  await setDoc(s.room(active), { ...order, ...s.by() });
  await updateDoc(staff.room(active), {
    status: "Preparing",
    updated: serverTimestamp(),
  });
  const original = (await getDocFromServer(s.room(active))).data().updated;
  const finish = (prepStartedAt) =>
    updateDoc(staff.room(active), {
      status: "Ready",
      prepStartedAt,
      readyAt: serverTimestamp(),
      updated: serverTimestamp(),
    });
  await denied(finish(new Date(0)));
  await finish(original);
  assert.ok(
    (await getDocFromServer(s.room(active)))
      .data()
      .prepStartedAt.isEqual(original),
  );
  console.log(
    "PASS existing preparation keeps the original kitchen start time",
  );
  await seed("private/access", { ownerOnly: true, ownerUid: s.uid });
  assert.equal((await getDocFromServer(s.planner)).data().rev, 1);
  await denied(getDocFromServer(other.planner));
  await denied(getDocFromServer(teacher.room(assignment)));
  await denied(getDocFromServer(staff.room(o)));
  assert.equal(
    (await getDocFromServer(s.ref("private/access"))).data().ownerOnly,
    true,
  );
  await denied(setDoc(s.ref("private/access"), { ownerOnly: false }));
  console.log(
    "PASS owner-only lock blocks previously approved staff and students and prevents client overrides",
  );
  await seed("private/entry", { digest: "changed" });
  await denied(getDocFromServer(s.planner));
  console.log("PASS changed access code invalidates old grant");
  const paid = await session("student", "SCH_A_CLASS", null, true),
    foreign = await session("student", "SCH_B_CLASS", null, true),
    pending = await session("student", "SCH_A_CLASS", null, true);
  const future = Timestamp.fromMillis(Date.now() + 3600000);
  const schoolData = {
    name: "School A",
    plan: "Annual",
    status: "active",
    expiresAt: future,
    paymentNote: "manual test",
    updated: serverTimestamp(),
  };
  await denied(setDoc(paid.ref("schools/SCH_A"), schoolData));
  for (const school of ["SCH_A", "SCH_B"]) {
    await setDoc(s.ref("schools/" + school), { ...schoolData, name: school });
    await setDoc(s.ref("sections/" + school + "_CLASS"), {
      school,
      label: "CLASS",
      updated: serverTimestamp(),
    });
  }
  for (const [who, school] of [
    [paid, "SCH_A"],
    [foreign, "SCH_B"],
  ]) {
    const a = {
      email: who.email,
      name: "student",
      school,
      section: school + "_CLASS",
      role: "student",
      enabled: true,
      updated: serverTimestamp(),
    };
    await denied(setDoc(who.ref("approvals/" + who.email), a));
    await setDoc(s.ref("approvals/" + who.email), a);
    const { enabled, updated, ...m } = a;
    await denied(
      setDoc(who.ref("campusMembers/" + who.uid), { ...m, role: "lecturer" }),
    );
    await setDoc(who.ref("campusMembers/" + who.uid), m);
    await setDoc(who.planner, {
      payload: "[]",
      rev: 1,
      updated: serverTimestamp(),
    });
  }
  await setDoc(pending.ref("schoolRequests/" + pending.uid), {
    email: pending.email,
    name: "Applicant",
    institution: "Pending School",
    message: "request",
    updated: serverTimestamp(),
  });
  await denied(getDocs(collection(pending.db, "schoolRequests")));
  assert.ok((await getDocs(collection(s.db, "schoolRequests"))).size);
  await denied(getDocFromServer(paid.ref("planners/" + foreign.uid)));
  await denied(getDocFromServer(pending.planner));
  await setDoc(paid.room("messages/own"), {
    text: "School A only",
    ...paid.by(),
  });
  await denied(
    getDocFromServer(foreign.ref("sections/SCH_A_CLASS/messages/own")),
  );
  await denied(
    setDoc(foreign.ref("sections/SCH_A_CLASS/messages/foreign"), {
      text: "no",
      ...foreign.by(),
    }),
  );
  await denied(getDocFromServer(paid.ref("private/access")));
  await denied(
    updateDoc(paid.ref("schools/SCH_A"), {
      status: "active",
      expiresAt: Timestamp.fromMillis(Date.now() + 99999999),
    }),
  );
  await updateDoc(s.ref("schools/SCH_A"), {
    status: "suspended",
    updated: serverTimestamp(),
  });
  await denied(getDocFromServer(paid.planner));
  await updateDoc(s.ref("schools/SCH_A"), {
    status: "active",
    expiresAt: Timestamp.fromMillis(Date.now() - 10000),
    updated: serverTimestamp(),
  });
  await denied(getDocFromServer(paid.planner));
  await updateDoc(s.ref("schools/SCH_A"), {
    expiresAt: future,
    updated: serverTimestamp(),
  });
  assert.ok((await getDocFromServer(paid.planner)).exists());
  await updateDoc(s.ref("approvals/" + paid.email), {
    enabled: false,
    updated: serverTimestamp(),
  });
  await denied(getDocFromServer(paid.planner));
  await denied(setDoc(paid.ref("approvals/" + paid.email), { enabled: true }));
  console.log(
    "PASS manual subscription approval, two-school isolation, expiry, renewal, suspension and revocation",
  );
  for (const path of [
    "/",
    "/student",
    "/lecturer",
    "/canteen",
    "/app.js",
    "/privacy.html",
    "/.local/owner.env",
    "/server.mjs",
  ]) {
    const r = await fetch("http://127.0.0.1:5080" + path);
    assert.equal(
      r.status,
      ["/.local/owner.env", "/server.mjs"].includes(path) ? 404 : 200,
      path,
    );
    if (path === "/student") assert.match(await r.text(), /Chayya LMS/);
  }
  console.log("PASS hosting role pages and private path exclusions");
} finally {
  await Promise.all(dbs.map((d) => terminate(d)));
  await Promise.all(apps.map((a) => deleteApp(a)));
}
