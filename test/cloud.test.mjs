import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { database, makeServer } from "../dist/server.mjs";
import { readGoogle, dueDate } from "../src/google-data.js";
import { practiceEmail, signInFields } from "../client/portal.js";
test("Practice links select the correct local identity and never show the Google popup", () => {
  for (const role of ["student", "lecturer", "canteen"])
    assert.equal(practiceEmail(role), role + "@example.invalid");
  assert.equal(practiceEmail(""), "student@example.invalid");
  const local = signInFields(true);
  assert.match(local, /name="email" readonly/);
  assert.match(local, /Practice password/);
  assert.match(local, /id="campusPass"/);
  assert.doesNotMatch(local, /googleLogin|id="reset"|OnlyForTesting123/);
  assert.match(signInFields(false), /id="googleLogin"/);
  assert.doesNotMatch(signInFields(false), /Practice password/);
});
const deps = resolve(process.env.CAMPUS_MODULES || "node_modules");
let planner;
try {
  const { build } = createRequire(import.meta.url)(resolve(deps, "esbuild"));
  const bundle = await build({
    entryPoints: ["src/cloud-planner.js"],
    nodePaths: [deps],
    bundle: true,
    format: "esm",
    write: false,
  });
  planner = await import(
    "data:text/javascript;base64," +
      Buffer.from(bundle.outputFiles[0].contents).toString("base64")
  );
} catch (e) {
  if (e.code !== "MODULE_NOT_FOUND") throw e;
}
test(
  "Planner saves, restores and isolates changes with record versions",
  { skip: !planner },
  () => {
    const { unpack, group, applyChange } = planner;
    const base = unpack();
    const task = {
      kind: "task",
      body: {
        title: "Revise",
        minutes: 15,
        due: "",
        priority: "Medium",
        done: false,
      },
    };
    const a = applyChange(base, "write", task);
    const once = group(a.plan, "test").task[0];
    assert.equal(once.owner, "test");
    const edit = {
      ...task,
      id: once.id,
      version: 1,
      body: { ...task.body, done: true },
    };
    const b = applyChange(a.plan, "write", edit);
    assert.equal(unpack(b.doc).records[0].body.done, true);
    assert.throws(() => applyChange(b.plan, "write", edit), /Another tab/);
    assert.throws(() => applyChange(b.plan, "clear", { confirm: true }, 1));
    const restored = applyChange(
      b.plan,
      "restore",
      { records: [task], confirm: true },
      2,
    );
    assert.notEqual(restored.result.id, once.id);
    assert.equal(
      applyChange(restored.plan, "clear", { confirm: true }, 3).plan.records
        .length,
      0,
    );
    assert.throws(() =>
      applyChange(base, "write", { kind: "admin", body: {} }),
    );
    assert.throws(() =>
      applyChange(base, "write", {
        kind: "trip",
        body: { date: "2026-01-02", type: "Trip", amount: 80 },
      }),
    );
    assert.throws(
      () =>
        applyChange(base, "write", {
          kind: "notebook",
          body: { title: "Big", pages: Array(30).fill("x".repeat(28000)) },
        }),
      /full/,
    );
  },
);
test("Google read requests are limited to specific Google APIs and minimal fields", async () => {
  let calls = [];
  const mock = async (url, options) => {
    const u = new URL(url);
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, "Bearer mock");
    assert.ok(
      [
        "classroom.googleapis.com",
        "gmail.googleapis.com",
        "www.googleapis.com",
      ].includes(u.hostname),
    );
    assert.ok(!url.includes("mock"));
    calls.push(u);
    return {
      ok: true,
      json: async () => ({
        messages: [{ id: "A" }],
        payload: { headers: [{ name: "From", value: "College" }] },
        courses: [{ id: "1", name: "DS" }],
        courseWork: [{ id: "1", title: "Revise" }],
        studentSubmissions: [],
        announcements: [],
        items: [{ summary: "Seminar", start: { date: "2026-11-28" } }],
      }),
    };
  };
  assert.equal(
    (await readGoogle("Gmail", "mock", mock))[0].detail,
    "College · ",
  );
  assert.equal(calls[1].searchParams.get("format"), "metadata");
  assert.equal(
    (await readGoogle("Calendar", "mock", mock))[0].title,
    "Seminar",
  );
  assert.equal(
    (await readGoogle("Classroom", "mock", mock))[1].task.source,
    "classroom-1-1",
  );
  assert.equal(
    dueDate({ dueDate: { year: 2027, month: 2, day: 4 } }),
    "2027-02-04",
  );
  await assert.rejects(readGoogle("unknown", "mock", mock));
  await assert.rejects(
    readGoogle("Gmail", "mock", async () => ({ ok: false, status: 401 })),
    /expired/,
  );
});
test("Protected PC accounts reject missing or incorrect access codes", async () => {
  const d = database(":memory:"),
    app = makeServer(d, { accessCode: "synthetic" });
  try {
    await new Promise((r) => app.listen(0, "127.0.0.1", r));
    const origin = "http://127.0.0.1:" + app.address().port;
    const schools = await (await fetch(origin + "/api/universities")).json();
    const body = {
      name: "Test",
      email: "fictional@example.invalid",
      password: crypto.randomUUID(),
      university: schools[0].id,
      usn: "TEST",
    };
    const signup = (access) =>
      fetch(origin + "/api/signup", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({ ...body, access }),
      });
    assert.equal((await signup()).status, 403);
    assert.equal((await signup("incorrect")).status, 403);
    assert.equal((await signup("synthetic")).status, 200);
  } finally {
    app.close();
    d.db.close();
  }
});
test("Hosted build contains no old project IDs, private configuration or reusable staff codes", () => {
  const source = readFileSync("dist/hosted/app.js", "utf8");
  assert.ok(
    !/river-inquiry-|campus-life-fcb89|RVU-FAC-|RVU-CANTEEN-|CAMPUS_ACCESS_CODE|AIza[\w-]{35}/.test(
      source,
    ),
  );
});
