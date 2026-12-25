import { allowedFile } from "../src/flows.js";
// A self-contained practice campus for native previews. No live identities or network requests.
import initSqlJs from "sql.js";
import { createStore, view, change, revision } from "../src/domain.js";
import { seed } from "../src/seed.js";
const urls = new Map();
function sqliteFacade(db) {
  return {
    exec: (sql) => db.run(sql),
    prepare(sql) {
      function query(params, single) {
        const stmt = db.prepare(sql);
        try {
          stmt.bind(params);
          const out = [];
          while (stmt.step()) {
            out.push(stmt.getAsObject());
            if (single) break;
          }
          return single ? out[0] : out;
        } finally {
          stmt.free();
        }
      }
      return {
        all: (...params) => query(params, false),
        get: (...params) => query(params, true),
        run(...params) {
          db.run(sql, params);
          return { changes: db.getRowsModified() };
        },
      };
    },
  };
}
async function deviceCampus() {
  const SQL = await initSqlJs({ locateFile: () => "/sqlite.wasm" });
  const dbFile = await new Promise((ok, no) => {
    const r = indexedDB.open("campus-life-practice", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  function store(data) {
    return new Promise((ok, no) => {
      const tx = dbFile.transaction("files", data ? "readwrite" : "readonly");
      const files = tx.objectStore("files");
      const request = data ? files.put(data, "campus") : files.get("campus");
      tx.oncomplete = () => ok(request.result);
      tx.onabort = () =>
        no(
          Error(
            "Device storage is full. Your latest change could not be saved.",
          ),
        );
    });
  }
  let cache = await store(),
    uid = cache?.uid;
  let db = new SQL.Database(cache?.bytes);
  let d = createStore(sqliteFacade(db));
  if (!uid) uid = d.tx(() => seed(d));
  const persist = async () => {
    const next = { uid, bytes: db.export() };
    await store(next);
    cache = next;
  };
  if (!cache) await persist();
  let failed = false;
  return async (path, body) => {
    if (failed)
      throw Error("Storage failed. Reopen the app before continuing.");
    const me = d.one(
      "SELECT u.*,s.realm FROM users u JOIN schools s ON u.school=s.id WHERE u.id=?",
      uid,
    );
    if (path === "state") {
      const result = view(d, me);
      const files = [
        ...result.data.file.map((x) => x.id),
        ...Object.values(result.data)
          .flat()
          .map((x) => x.photo || x.file)
          .filter(Boolean),
      ];
      for (const [id, url] of urls)
        if (!files.includes(id)) {
          URL.revokeObjectURL(url);
          urls.delete(id);
        }
      for (const id of files)
        if (!urls.has(id)) {
          const file = d.one(
            "SELECT * FROM files WHERE id=? AND school=?",
            id,
            me.school,
          );
          if (allowedFile(d, me, file))
            urls.set(
              id,
              URL.createObjectURL(
                new Blob([file.bytes], {
                  type: file.photo ? "image/jpeg" : "application/octet-stream",
                }),
              ),
            );
        }
      return result;
    }
    if (path === "revision") return { ...revision(d, me), id: uid };
    let result = {};
    if (path === "demo" && body.reset) {
      // Discard the old fictional campus instead of growing the device snapshot on every reset.
      const fresh = new SQL.Database(),
        next = createStore(sqliteFacade(fresh));
      uid = next.tx(() => seed(next));
      db.close();
      d = next;
      db = fresh;
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    } else if (path === "demo") {
      const alt = d.one(
        "SELECT id FROM users WHERE school=? AND role=? ORDER BY rowid LIMIT 1",
        me.school,
        body.role,
      );
      if (!alt) throw Error("Demo role unavailable.");
      uid = alt.id;
    } else
      result = d.tx(() =>
        change(d, me, path, JSON.parse(JSON.stringify(body))),
      );
    try {
      await persist();
    } catch (e) {
      failed = true;
      throw e;
    }
    return result;
  };
}
const ready = deviceCampus();
let queue = Promise.resolve();
export function deviceRequest(path, body) {
  const next = queue.then(async () => (await ready)(path, body));
  queue = next.catch(() => {});
  return next;
}
export const asset = (id) => urls.get(id) || "";
