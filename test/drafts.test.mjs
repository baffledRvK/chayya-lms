import assert from "node:assert/strict";
import test from "node:test";
import { draftBuffer } from "../src/drafts.js";

test("draft reconnect replays the interrupted edit and then sends only the latest text", async () => {
  const writes = [];
  const q = draftBuffer(
    "",
    0,
    async (text, v) => {
      writes.push([text, v]);
      if (writes.length === 1) throw TypeError("Disconnected");
    },
    () => {},
  );
  q.set("A");
  await assert.rejects(q.flush(), /Disconnected/);
  assert.ok(q.dirty() && q.canRetry());
  q.set("B");
  q.set("C");
  assert.equal(await q.flush(), 2);
  assert.deepEqual(writes, [
    ["A", 0],
    ["A", 0],
    ["C", 1],
  ]);
  assert.equal(q.dirty(), false);
});
test("autosave orders rapid edits and never silently retries a conflicting or invalid change", async () => {
  const writes = [];
  const q = draftBuffer(
    "Old",
    3,
    async (text, v) => {
      writes.push([text, v]);
      if (text === "New") q.set("Later");
      if (v === 4) throw Object.assign(Error("Conflict"), { status: 409 });
    },
    () => {},
  );
  q.set("New");
  const pending = q.flush();
  assert.equal(q.flush(), pending);
  await assert.rejects(pending, /Conflict/);
  assert.deepEqual(writes, [
    ["New", 3],
    ["Later", 4],
  ]);
  assert.ok(q.dirty() && !q.canRetry());
  q.set(" ");
  await assert.rejects(q.flush(), /Add text/);
  assert.equal(writes.length, 2);
});
