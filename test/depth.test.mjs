import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dishes } from "../src/canteen-menu.js";

globalThis.__CLOUD__ = globalThis.__DEVICE__ = false;
const { menuBoard, wireMenu, releaseMenu } = await import("../client/menu.js");
const read = (file) => readFileSync(new URL("../" + file, import.meta.url));

test("the campus illustration is self-contained and available on PC and Hosting", () => {
  const source = read("web/quad.svg");
  assert.ok(gzipSync(source).length < 2500);
  assert.doesNotMatch(source.toString(), /<script|<image|<animate|href="(?!#)/);
  for (const dir of ["dist/hosted/", "dist/web/"]) {
    assert.ok(source.equals(read(dir + "quad.svg")));
    assert.match(read(dir + "app.js").toString(), /\/quad\.svg/);
    assert.ok(read("web/style.css").equals(read(dir + "style.css")));
    assert.ok(
      read("DayFlow/ui/style.css").equals(read(dir + "dayflow/style.css")),
    );
  }
});

test("depth effects respect reduced motion and preserve the planner opt-out", () => {
  const css = read("web/style.css").toString();
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(
    css,
    /prefers-reduced-motion: no-preference\) and \(hover: hover\) and \(pointer: fine\) and \(min-width: 801px/,
  );
  assert.match(css, /html\.still \*/);
  assert.doesNotMatch(css, /will-change:|animation:[^;]*infinite/);
  assert.match(read("DayFlow/ui/style.css").toString(), /:root\.limited/);
});

test("menu pictures defer until nearby, disconnect on navigation and have a legacy fallback", (t) => {
  const html = menuBoard(
    dishes.map((d) => ({ ...d, available: true })),
    false,
  );
  assert.equal(html.match(/data-plate=/g).length, 170);
  assert.doesNotMatch(html, /background-image:url/);
  const plates = ["1", "4"].map((plate) => ({ dataset: { plate }, style: {} }));
  let observer;
  class Observer {
    constructor(callback) {
      observer = this;
      this.trigger = callback;
      this.pending = new Set();
    }
    observe(el) {
      this.pending.add(el);
    }
    unobserve(el) {
      this.pending.delete(el);
    }
    disconnect() {
      this.pending.clear();
    }
  }
  const group = {
    querySelector: () => ({ textContent: "Snacks" }),
    querySelectorAll: () => [],
  };
  const board = {
    querySelector: () => ({}),
    querySelectorAll: (key) =>
      key === "[data-plate]" ? plates : key === ".dish-group" ? [group] : [],
  };
  globalThis.document = { querySelector: () => board };
  globalThis.window = globalThis;
  globalThis.IntersectionObserver = Observer;
  t.after(() => {
    releaseMenu();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IntersectionObserver;
  });
  wireMenu();
  assert.equal(observer.pending.size, 2);
  observer.trigger(
    plates.map((target, i) => ({ target, isIntersecting: i === 1 })),
    observer,
  );
  assert.equal(plates[0].style.backgroundImage, undefined);
  assert.equal(plates[1].style.backgroundImage, "url(/plates-4.jpg)");
  assert.equal(observer.pending.size, 1);
  releaseMenu();
  assert.equal(observer.pending.size, 0);
  delete globalThis.IntersectionObserver;
  wireMenu();
  assert.equal(plates[0].style.backgroundImage, "url(/plates-1.jpg)");
});
