import test from "node:test";
import assert from "node:assert/strict";
import { database, makeServer } from "../dist/server.mjs";
import { retrieve } from "../src/retrieval.js";
import { randomUUID as uuid } from "node:crypto";
const d = database(":memory:"),
  server = makeServer(d);
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
test.after(() => {
  server.closeAllConnections();
  server.close();
  d.db.close();
});
function client() {
  let cookie = "",
    uid = "";
  return async (path, b, expected = 200, options = {}) => {
    const r = await fetch(base + "/api/" + path, {
      method: b ? "POST" : "GET",
      headers: {
        cookie,
        origin: base,
        "content-type": "application/json",
        "x-campus-user": uid,
      },
      body: b ? JSON.stringify(b) : undefined,
      ...options,
    });
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    if (path === "stream") return r;
    if (path.startsWith("file/") && expected === 200) {
      assert.equal(r.status, 200);
      return r.text();
    }
    const x = await r.json();
    assert.equal(r.status, expected, path + " " + x.error);
    if (x.me) uid = x.me.id;
    return x;
  };
}
const learner = client(),
  lecturer = client(),
  admin = client(),
  mentor = client(),
  stranger = client(),
  cook = client();
await learner("demo", {});
const student = (await learner("state")).me;
const { code: invite } = await learner("invite", {});
await stranger("demo", {});
await stranger("state");
for (const [session, role] of [
  [lecturer, "lecturer"],
  [mentor, "mentor"],
  [admin, "admin"],
  [cook, "canteen"],
]) {
  await session("demo", { role, invite });
  const s = await session("state");
  assert.equal(s.me.school, student.school);
  assert.equal(s.me.role, role);
}
const classroom = (await lecturer("state")).data.classroom[0];
const classId = classroom.id;
const file = await lecturer("upload", {
  name: "study.txt",
  file: "YWJj",
  tag: "test",
  photo: false,
});
test("published files use classroom enrolment and can be revoked", async () => {
  await learner("file/" + file.id, null, 404);
  await lecturer("flow/material", {
    title: "Lab",
    classId,
    pages: ["hello"],
    file: file.id,
  });
  assert.equal(await learner("file/" + file.id), "abc");
  await stranger("file/" + file.id, null, 404);
  await admin("file/" + file.id, null, 404);
  await lecturer("remove-file", file, 409);
  assert.equal((await learner("state")).data.classroom[0].students, undefined);
  await lecturer("flow/enrolment", { id: classId, version: 1, students: [] });
  await learner("file/" + file.id, null, 404);
  assert.equal((await learner("state")).data.material, undefined);
  await lecturer("flow/enrolment", {
    id: classId,
    version: 2,
    students: [student.id],
  });
});
async function listen(session) {
  const controller = new AbortController();
  const res = await session("stream", null, 200, { signal: controller.signal });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  const read = async () =>
    JSON.parse((await reader.read()).value.split("data: ")[1].split("\n")[0]);
  const initial = await read();
  return { initial, read, stop: () => controller.abort() };
}
test(
  "simultaneous sessions receive assignment publication with no page refresh",
  { timeout: 5000 },
  async (t) => {
    const live = await listen(learner);
    try {
      const start = performance.now();
      const task = {
        title: "Trees",
        instructions: "Explain trees",
        due: "2026-05-01",
        time: "15:00",
        max: 10,
        classId,
      };
      await lecturer("flow/assignment", task);
      const update = await live.read();
      assert.ok(update.rev > live.initial.rev);
      assert.equal((await learner("state")).data.assignment[0].title, "Trees");
      t.diagnostic(
        "Publish to student read in " +
          (performance.now() - start).toFixed(2) +
          " ms on loopback",
      );
      await learner("flow/assignment", task, 403);
      assert.equal((await admin("state")).data.assignment, undefined);
    } finally {
      live.stop();
    }
  },
);
test("draft privacy, duplicate suppression, returned work, resubmission, immutable originals and published grade", async () => {
  const assignment = (await learner("state")).data.assignment[0].id;
  const work = { assignment, attempt: 0, version: 0, content: "Original" };
  await stranger("flow/submit", work, 404);
  const originalDraft = await learner("flow/draft", work);
  assert.deepEqual(await learner("flow/draft", work), originalDraft);
  await learner("flow/draft", { ...work, content: "Conflicting edit" }, 409);
  assert.equal((await lecturer("state")).data.draft, undefined);
  const { id: submission } = await learner("flow/submit", {
    ...work,
    version: 1,
  });
  await learner("flow/submit", work, 409);
  const assessment = {
    submission,
    version: 0,
    score: 5,
    feedback: "Expand",
    annotation: "==Original==",
    status: "Draft",
  };
  await lecturer("flow/evaluate", { ...assessment, score: 11 }, 400);
  await lecturer("flow/evaluate", assessment);
  assert.equal((await learner("state")).data.evaluation, undefined);
  await lecturer("flow/evaluate", {
    ...assessment,
    version: 1,
    status: "Returned",
  });
  assert.equal((await learner("state")).data.evaluation[0].feedback, "Expand");
  const v = await learner("flow/submit", {
    ...work,
    attempt: 1,
    content: "Revision",
  });
  await lecturer("flow/evaluate", {
    ...assessment,
    submission: v.id,
    status: "Published",
    score: 9,
  });
  await lecturer(
    "flow/evaluate",
    { ...assessment, submission: v.id, version: 1 },
    409,
  );
  const { data } = await learner("state");
  assert.equal(data.evaluation[0].score, 9);
  assert.equal(data.submission[1].content, "Original");
  assert.equal(data.submission[0].content, "Revision");
  assert.equal((await mentor("state")).data.submission, undefined);
});
test("mentoring, administrative requests and private DayFlow state stay scoped", async () => {
  const m = (await mentor("state")).me;
  await learner("flow/message", { to: m.id, note: "Could we meet?" });
  assert.equal((await mentor("state")).data.message[0].note, "Could we meet?");
  assert.equal((await admin("state")).data.message, undefined);
  await learner(
    "flow/message",
    { to: (await cook("state")).me.id, note: "hello" },
    403,
  );
  await learner("write", {
    kind: "dayflow",
    body: {
      snapshot: JSON.stringify({
        version: 1,
        settings: {},
        tasks: [],
        routines: [],
        school: [],
        notes: [],
        reminders: [],
      }),
    },
  });
  for (const user of [admin, mentor, lecturer, cook])
    assert.equal((await user("state")).data.dayflow, undefined);
  const r = await learner("flow/request", { type: "Leave", note: "Test" });
  await admin("flow/resolve", {
    ...r,
    version: 1,
    body: { status: "Approved", note: "Test only" },
  });
  assert.equal((await learner("state")).data.request[0].status, "Approved");
  assert.equal((await lecturer("state")).data.request, undefined);
});
test("resources reject overlapping times", async () => {
  const r = await admin("flow/resource", { title: "Lab", room: "F-305" });
  const slot = {
    target: r.id,
    date: "2099-01-01",
    start: "09:00",
    end: "10:00",
  };
  await learner("flow/booking", slot);
  await lecturer("flow/booking", { ...slot, start: "09:30" }, 409);
  await lecturer("flow/booking", { ...slot, start: "10:00", end: "11:00" });
});
test(
  "the kitchen receives new orders and students receive status pushes",
  { timeout: 5000 },
  async () => {
    const watcher = await listen(cook),
      notifications = await listen(learner);
    try {
      const dish = (await learner("state")).data.item.find(
        (x) => x.name === "Masala Dosa",
      );
      const order = await learner("order", {
        key: uuid(),
        lines: [{ item: dish.id, quantity: 1, version: dish.version }],
        pickup: new Date(Date.now() + 60000).toISOString(),
      });
      assert.ok((await watcher.read()).rev > watcher.initial.rev);
      const placed = await notifications.read();
      assert.equal((await cook("state")).data.order[0].id, order.id);
      const start = { ...order, version: 1, status: "Preparing" };
      for (const prepMinutes of [0, 2.5, 61, "5"])
        await cook("status", { ...start, prepMinutes }, 400);
      await cook("status", { ...start, prepMinutes: 5 });
      assert.ok((await notifications.read()).rev > placed.rev);
      const preparing = (await learner("state")).data.order[0];
      assert.equal(preparing.status, "Preparing");
      assert.equal(preparing.prepMinutes, 5);
      assert.ok(preparing.Preparing >= preparing.placed);
      await cook("status", { ...order, version: 2, status: "Ready" });
      const ready = (await learner("state")).data.order[0];
      assert.equal(ready.Preparing, preparing.Preparing);
      assert.ok(ready.Ready >= ready.Preparing);
    } finally {
      watcher.stop();
      notifications.stop();
    }
  },
);
test("citation text must exist on the cited page, absent terms return nothing", () => {
  const pages = ["A queue uses FIFO.", "Recursion needs a base case."];
  const [hit] = retrieve(pages, "What does recursion need?");
  assert.equal(hit.page, 2);
  assert.ok(pages[hit.page - 1].includes(hit.text));
  assert.deepEqual(retrieve(pages, "university parking rules"), []);
});
test("quiz answer keys are private and timeouts preserve the last saved answers", async () => {
  const quiz = (await learner("state")).data.quiz[0];
  assert.equal(quiz.questions[0].answer, undefined);
  const { id } = await learner("flow/begin", { id: quiz.id });
  assert.equal((await learner("flow/begin", { id: quiz.id })).id, id);
  await learner("flow/answers", { id, version: 1, answers: [0, null] });
  assert.equal((await learner("state")).data.attempt[0].score, undefined);
  const old = d.get(student, id);
  d.put(student, "attempt", { ...old.body, end: Date.now() - 5000 }, old);
  await learner("flow/answers", { id, version: 3, answers: [0, 1] }, 409);
  const result = (await learner("state")).data.attempt[0];
  assert.equal(result.finished, result.end);
  assert.equal(result.score, 1);
  assert.equal((await lecturer("state")).data.attempt[0].score, 1);
});
test("LAN rejects public or unprotected addresses", () => {
  assert.throws(
    () => makeServer(d, { lan: { ip: "0.0.0.0" } }),
    /private IPv4/,
  );
  assert.throws(
    () => makeServer(d, { lan: { ip: "192.168.0.5" } }),
    /certificate/,
  );
});
test("only explicitly granted roles activate and suspending an account revokes its session", async () => {
  const staff = client(),
    user = client(),
    school = (await staff("universities"))[0].id;
  const create = (usn) => ({
    university: school,
    email: usn + "@example.invalid",
    name: usn,
    usn,
    password: uuid(),
  });
  const adminAccount = create("office"),
    participant = create("mentoring");
  await staff("signup", adminAccount);
  const office = (await staff("state")).me;
  d.run("UPDATE users SET role='admin' WHERE id=?", office.id);
  await user("signup", participant);
  const { me } = await user("state");
  await user("activate", { role: "admin" }, 403);
  await staff(
    "flow/permissions",
    { uid: me.id, extra: ["super"], suspended: false },
    403,
  );
  await staff("flow/permissions", {
    uid: me.id,
    extra: ["mentor"],
    suspended: false,
  });
  await user("state", null, 401);
  const { email, password } = participant;
  await user("login", { email, password });
  await user("activate", { role: "mentor" });
  assert.equal((await user("state")).me.role, "mentor");
  await staff("flow/permissions", { uid: me.id, extra: [], suspended: true });
  await user("state", null, 401);
  await user("login", { email, password }, 403);
});
