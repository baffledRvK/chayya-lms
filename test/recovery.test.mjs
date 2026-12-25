import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { database, makeServer } from "../dist/server.mjs";
import { snapshot } from "../tools/snapshot.mjs";

test("online backup and isolated recovery preserve files and records but invalidate sessions", async (t) => {
  const dir = mkdtempSync(resolve(tmpdir(), "campus-recovery-"));
  const file = resolve(dir, "active.sqlite"),
    copy = resolve(dir, "snapshot.sqlite"),
    restored = resolve(dir, "restored.sqlite");
  const d = database(file);
  let r;
  t.after(() => {
    d.db.close();
    r?.db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  makeServer(d);
  const school = d.one("SELECT id FROM schools").id;
  const id = d.account(
    school,
    "fictional@example.invalid",
    "Tester",
    "TEST",
    "student",
  );
  const key = d.put({ id, school }, "note", {
    title: "Semester",
    note: "Preserve this text",
    tags: "",
  });
  d.run(
    "INSERT INTO files VALUES(?,?,?,?,?,?,?)",
    crypto.randomUUID(),
    id,
    school,
    "tag",
    "note.txt",
    0,
    Buffer.from("Sample"),
  );
  d.run(
    "INSERT INTO sessions VALUES(?,?,?)",
    "test-session",
    id,
    Date.now() + 80000,
  );
  d.run("INSERT INTO active_roles VALUES(?,?)", "test-session", "student");
  await snapshot(file, copy);
  assert.ok(statSync(copy).size > 0);
  assert.ok(d.one("SELECT 1 FROM sessions"));
  await assert.rejects(snapshot(file, copy), /never replaced/);
  await snapshot(copy, restored);
  r = database(restored);
  makeServer(r);
  assert.equal(r.get({ school }, key).body.note, "Preserve this text");
  assert.equal(
    Buffer.from(r.one("SELECT bytes FROM files").bytes).toString(),
    "Sample",
  );
  assert.equal(r.one("SELECT * FROM sessions"), undefined);
  assert.equal(r.one("SELECT * FROM active_roles"), undefined);
  assert.throws(() => makeServer(r, { mode: "emulator" }), /separate database/);
});
