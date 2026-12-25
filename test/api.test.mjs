import test from "node:test";
import assert from "node:assert/strict";
import { database, makeServer } from "../dist/server.mjs";
import { randomUUID as id } from "node:crypto";
const d = database(":memory:"),
  server = makeServer(d);
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
test.after(() => {
  server.close();
  d.db.close();
});
function session() {
  let cookie = "",
    uid = "";
  return async (path, b, status = 200, extra = {}) => {
    const res = await fetch(base + "/api/" + path, {
      method: b ? "POST" : "GET",
      headers: {
        cookie,
        "content-type": "application/json",
        origin: base,
        "x-campus-user": uid,
        ...extra,
      },
      body: b ? JSON.stringify(b) : undefined,
    });
    const body = await res.json();
    assert.equal(res.status, status, path + " " + body.error);
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    if (body.me) uid = body.me.id;
    return body;
  };
}
const a = session(),
  b = session();
const role = async (r) => {
  await a("demo", { role: r });
  return a("state");
};
const signup = {
  name: "Test",
  email: "student@example.invalid",
  university: (await b("universities"))[0].id,
  usn: "TEST1",
  password: id(),
};
test("anonymous and cross-origin requests fail", async () => {
  await a("state", null, 401);
  await a("demo", {}, 403, { origin: "https://example.invalid" });
  await a("signup", { ...signup, role: "admin" }, 400);
});
test("signup issues student role, rejects access to staff and revokes logout", async () => {
  await b("signup", signup);
  assert.equal((await b("state")).me.role, "student");
  await b("role", { id: id(), role: "lecturer" }, 403);
  await b("write", { kind: "item", body: {} }, 403);
  await b("logout", {});
  await b("state", null, 401);
  const { email, password } = signup;
  await b("login", { email, password: id() }, 401);
  await b("login", { email, password });
  await b("state");
});
test("demo accounts cannot see real records, change roles in local accounts, or inject extra fields", async () => {
  const s = await role("student");
  assert.ok(s.me.demo);
  assert.equal(s.data.item.length, 170);
  await a(
    "write",
    { kind: "attendance", body: { subject: "CS", total: 3, attended: 4 } },
    400,
  );
  await a(
    "write",
    { kind: "note", body: { title: "Hello", role: "super" } },
    400,
  );
  await b("delete", { id: s.data.note[0].id, kind: "note", version: 1 }, 404);
  await a("role", { id: (await b("state")).me.id, role: "admin" }, 403);
  await a(
    "delete",
    { kind: "timetable", id: s.data.timetable[0].id, version: 1 },
    403,
  );
  await a(
    "write",
    {
      kind: "task",
      body: {
        title: "Lab",
        priority: "High",
        minutes: 40,
        due: "",
        done: false,
      },
    },
    403,
    { "x-campus-user": id() },
  );
});
test("backup rejects invalid nested data without losing the existing planner", async () => {
  const old = (await a("state")).data.note[0];
  await a(
    "restore",
    { confirm: true, records: [{ kind: "note", body: { title: [] } }] },
    400,
  );
  assert.equal((await a("state")).data.note[0].id, old.id);
  await a("restore", {
    confirm: true,
    records: [{ kind: "note", body: { title: "restored", note: "ok" } }],
  });
  assert.equal((await a("state")).data.note[0].title, "restored");
});
test("private documents, atomic attendance, validated marks and scoped timetable", async () => {
  const s = await role("lecturer");
  assert.equal(s.data.note, undefined);
  const student = s.members.find((x) => x.usn === "CS-101").id;
  const x = {
    subject: "Maths",
    date: "2026-04-04",
    exam: "",
    max: 1,
    rows: [{ student, value: true }],
  };
  await a(
    "academic",
    { ...x, rows: [...x.rows, { student: id(), value: true }] },
    403,
  );
  assert.equal((await a("state")).data.record, undefined);
  await a("academic", x);
  await a("academic", x);
  await a(
    "academic",
    { ...x, exam: "CIE 1", rows: [{ student, value: 4 }] },
    400,
  );
  await a("academic", {
    ...x,
    exam: "CIE 1",
    max: 5,
    rows: [{ student, value: 4 }],
  });
  assert.equal((await role("student")).data.record.length, 2);
  assert.equal((await b("state")).data.record, undefined);
});
test("server prices orders, rolls back stock, handles retries, enforces kitchen status and single use", async () => {
  const { data } = await a("state");
  const item = data.item.find((x) => x.name === "Masala Dosa");
  const line = { item: item.id, version: item.version, quantity: 1 };
  const x = {
    key: id(),
    lines: [line],
    pickup: new Date(Date.now() + 60000).toISOString(),
  };
  await a("order", { ...x, total: 1 }, 400);
  await a("order", { ...x, lines: [line, { ...line, item: id() }] }, 404);
  const order = await a("order", x);
  assert.equal((await a("order", x)).id, order.id);
  await a("order", { ...x, key: id() }, 409);
  const [o] = (await a("state")).data.order;
  assert.equal(o.total, 7400);
  const next = (status, version, token) => ({
    id: o.id,
    status,
    version,
    token,
  });
  await a("status", next("Preparing", 1), 403);
  const kitchen = await role("canteen");
  assert.equal(kitchen.data.order[0].token, undefined);
  assert.equal(kitchen.data.item.find((x) => x.id === item.id).stock, 19);
  await a("status", next("Ready", 1), 409);
  await a("status", next("Preparing", 1));
  await a("status", next("Ready", 2));
  await a("status", next("Collected", 3, "invalid"), 403);
  await a("status", next("Collected", 3, o.token));
  await a("status", next("Collected", 3, o.token), 409);
  assert.equal((await role("admin")).metrics[0].gross, 7400);
});
test("file ownership, event capacity and appointment response", async () => {
  const s = await role("student");
  const { id: file } = await a("upload", {
    photo: false,
    tag: "",
    name: "notes.txt",
    file: "YWJj",
  });
  await b("file/" + file, null, 404);
  await a("reserve", { id: s.data.event[0].id });
  await a("reserve", { id: s.data.event[0].id }, 409);
  const appt = await a("write", {
    kind: "appointment",
    body: {
      topic: "Careers",
      date: "2099-01-01",
      time: "09:30",
      lecturer: s.staff[0].id,
    },
  });
  await role("lecturer");
  await a("respond", { ...appt, version: 1, status: "Accepted" });
  assert.equal((await role("student")).data.appointment[0].status, "Accepted");
});
test("notifications accept timestamps and revisions update after changes", async () => {
  const before = await a("revision");
  const until = Date.now();
  await a("write", { kind: "read", body: { until } });
  const after = await a("state");
  assert.equal(after.data.read[0].until, until);
  assert.ok(after.rev > before.rev);
  assert.equal(after.rev, (await a("revision")).rev);
});
test("database identity modes cannot be mixed", () => {
  assert.throws(() => makeServer(d, { mode: "emulator" }), /separate database/);
  assert.throws(() => makeServer(d, { mode: "firebase" }), /CAMPUS_AUTH/);
});
test("rate limiting on login", async () => {
  for (let i = 0; i < 8; i++)
    await a("login", { email: "test@example.invalid", password: "x" }, 400);
  for (let i = 0; i < 8; i++)
    await a("login", { email: "rate@example.invalid", password: id() }, 401);
  await a("login", { email: "rate@example.invalid", password: id() }, 429);
});
