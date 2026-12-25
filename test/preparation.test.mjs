import test from "node:test";
import assert from "node:assert/strict";

// Load the UI helpers in PC mode without initializing a network connection.
globalThis.__CLOUD__ = globalThis.__DEVICE__ = false;
const { elapsed, orderStatus, tickPreparation, remaining } =
  await import("../client/preparation.js");
const { state } = await import("../client/ui.js");
const { counter } = await import("../client/live.js");

test("preparation uses the recorded start, including after a reload or a sleeping tab", () => {
  assert.equal(elapsed(5000, 3000), "00:00");
  assert.equal(elapsed(5000, 64999), "00:59");
  assert.equal(elapsed(5000, 65000), "01:00");
  assert.equal(elapsed(5000, 3606000), "60:01");
  const order = { status: "Preparing", Preparing: 5000 };
  const html = orderStatus(order, 126000);
  assert.match(html, /role="timer"/);
  assert.match(html, /02:01/);
  assert.doesNotMatch(html, /left|longer/);
  assert.match(
    orderStatus({ ...order, prepMinutes: 5 }, 126000),
    /About 3 min left/,
  );
  assert.match(remaining(5000, 5, 290000), /Less than a minute/);
  assert.match(remaining(5000, 5, 305000), /longer/);
});

test("one UI tick advances each order independently and an expired estimate never marks food ready", (t) => {
  const hint = { dataset: { minutes: "1" } };
  const timers = [5000, 16000].map((n, i) => ({
    dataset: { prepStart: String(n) },
    parentElement: { nextElementSibling: i ? null : hint },
  }));
  globalThis.document = { querySelectorAll: () => timers };
  t.after(() => {
    delete globalThis.document;
  });
  tickPreparation(64000);
  assert.deepEqual(
    timers.map((x) => x.textContent),
    ["00:59", "00:48"],
  );
  assert.match(hint.textContent, /Less than a minute/);
  tickPreparation(87000);
  assert.deepEqual(
    timers.map((x) => x.textContent),
    ["01:22", "01:11"],
  );
  assert.match(hint.textContent, /longer/);
  assert.doesNotMatch(
    orderStatus(
      { status: "Preparing", Preparing: 5000, prepMinutes: 1 },
      87000,
    ),
    /Ready/,
  );
});

test("only active orders tick and a finished duration excludes time waiting for pickup", () => {
  for (const status of [
    "Received",
    "Rejected",
    "Ready",
    "Collected",
    "Preparing",
  ])
    assert.doesNotMatch(
      orderStatus({ status }),
      /data-prep-start|NaN|Prepared in/,
    );
  for (const status of ["Ready", "Collected"]) {
    const order = { status, Preparing: 10000, Ready: 135000, prepMinutes: 3 };
    assert.match(orderStatus(order, 2000000), /Prepared in 02:05/);
    assert.doesNotMatch(orderStatus(order, 2000000), /data-prep-start|left/);
  }
});

test("the student sees their timer and only the kitchen can choose the estimate", (t) => {
  const order = {
    id: "abc123",
    title: "Dosa",
    name: "Asha",
    total: 50,
    quantity: 1,
    updated: Date.now(),
    status: "Received",
  };
  globalThis.document = { getElementById: () => null };
  t.after(() => {
    delete globalThis.document;
  });
  state.data = { order: [order] };
  state.me = { role: "canteen" };
  assert.match(counter(), /Estimated preparation time/);
  state.me.role = "student";
  assert.doesNotMatch(
    counter(),
    /Estimated preparation time|Start preparing|data-prep-start/,
  );
  Object.assign(order, {
    status: "Preparing",
    Preparing: Date.now() - 20000,
    prepMinutes: 5,
  });
  assert.match(counter(), /data-prep-start/);
  assert.match(counter(), /About 5 min left/);
  assert.doesNotMatch(counter(), /Mark Ready/);
});
