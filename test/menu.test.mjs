import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { database, makeServer } from "../dist/server.mjs";
import { board, dishes } from "../src/canteen-menu.js";
import { menuWrites } from "../tools/menu-board.mjs";

globalThis.__CLOUD__ = globalThis.__DEVICE__ = false;
const { menuBoard, menuGroups } = await import("../client/menu.js");

test("board preserves printed group order, prices and repeated titles", () => {
  const groups = menuGroups([...dishes].reverse());
  assert.deepEqual(
    groups.map(([name]) => name),
    board.map(([, name]) => name),
  );
  assert.deepEqual(
    groups.map(([, entries]) => entries.length),
    [9, 12, 15, 8, 8, 15, 4, 9, 8, 5, 8, 8, 6, 4, 6, 3, 6, 5, 7, 12, 12],
  );
  assert.deepEqual(
    groups.map(([, entries]) => entries.reduce((n, { x }) => n + x.price, 0)),
    [
      573, 1138, 1065, 782, 860, 1684, 449, 1039, 841, 472, 321, 250, 676, 341,
      656, 475, 569, 283, 628, 1148, 686,
    ],
  );
  assert.deepEqual(
    groups.flatMap(([, entries]) => entries.map(({ x }) => x)),
    dishes,
  );
  assert.equal(new Set(dishes.map((x) => x.id)).size, 170);
  const prices = (name) =>
    dishes.filter((x) => x.title === name).map((x) => x.price);
  assert.deepEqual(prices("Paneer Roll"), [89, 84]);
  assert.deepEqual(prices("Cheese Dosa"), [97, 99]);
  assert.deepEqual(prices("Cheese Corn Paratha With French Fries"), [124]);
});

test("each dish has a distinct illustration in both builds", () => {
  const art = dishes.map((x) => x.art);
  assert.equal(new Set(art).size, 170);
  assert.ok(art.every((n) => Number.isInteger(n) && n >= 0 && n < 175));
  for (let i = 0; i < 7; i++) {
    const read = (dir) =>
      readFileSync(
        new URL("../" + dir + "/plates-" + i + ".jpg", import.meta.url),
      );
    const source = read("web");
    assert.equal(source.readUInt16BE(0), 0xffd8);
    for (const dir of ["dist/web", "dist/hosted"])
      assert.ok(read(dir).equals(source));
  }
  const rows = dishes.map((d) => ({ ...d, available: true }));
  const student = menuBoard(rows, false);
  assert.equal(student.match(/class="dish-picture"/g).length, 170);
  assert.equal(student.match(/data-action="orderLive:/g).length, 170);
  assert.match(student, /170 dishes · 21 sections/);
  assert.doesNotMatch(student, /stockLive:/);
  rows[0].available = false;
  assert.doesNotMatch(menuBoard(rows, false), /orderLive:board-south-1"/);
  const kitchen = menuBoard(rows, true);
  assert.match(kitchen, /Restock/);
  assert.equal(kitchen.match(/data-action="stockLive:/g).length, 170);
  assert.doesNotMatch(kitchen, /orderLive:/);
});

test("the cloud import keeps stock changes and refuses to overwrite conflicts", () => {
  const writes = (saved) => menuWrites("demo-campus-life", "A", saved);
  const batch = writes();
  assert.equal(batch.length, 170);
  assert.ok(batch.every((w) => w.currentDocument.exists === false));
  const docs = batch.map((w) => w.update);
  docs[0].fields.available.booleanValue = false;
  assert.equal(writes(docs).length, 0);
  assert.equal(writes(docs.slice(1)).length, 1);
  docs[0].fields.price.integerValue = "70";
  assert.throws(() => writes(docs), /existing menu/);
  assert.throws(() => menuWrites("demo-campus-life", "../B"));
});

test("PC installs once, keeps staff edits and cleans up expired demo menus separately", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "campus-menu-"));
  const path = join(dir, "menu.sqlite");
  let d = database(path);
  t.after(() => {
    d.db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const local = d.one("SELECT id FROM schools WHERE realm='local'").id;
  const rows = () =>
    d.all("SELECT id,body FROM docs WHERE school=? AND kind='item'", local);
  const menu = rows();
  assert.equal(menu.length, 170);
  const first = JSON.parse(menu[0].body);
  first.stock = 7;
  d.run("UPDATE docs SET body=? WHERE id=?", JSON.stringify(first), menu[0].id);
  d.run("DELETE FROM docs WHERE id=?", menu[1].id);
  d.run("INSERT INTO schools VALUES ('demo','old','{}',0)");
  d.db.close();
  d = database(path);
  assert.equal(rows().length, 169);
  assert.equal(
    JSON.parse(rows().find((x) => x.id === menu[0].id).body).stock,
    7,
  );
  assert.equal(
    d.one("SELECT count(*) AS n FROM docs WHERE school='demo' AND kind='item'")
      .n,
    170,
  );
  makeServer(d).close();
  assert.equal(
    d.one("SELECT count(*) AS n FROM menu_install WHERE school='demo'").n,
    0,
  );
  assert.equal(rows().length, 169);
});
