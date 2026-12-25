// Private operator tool. Never use a downloaded or untrusted database.
import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, openSync, closeSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
function inspect(db) {
  if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
    throw Error("Database integrity check failed.");
  if (!db.prepare("SELECT name FROM auth_source").get()?.name)
    throw Error(
      "Use a Campus Life database that has been started at least once.",
    );
  if (db.prepare("PRAGMA foreign_key_check").get())
    throw Error("Unlinked records detected.");
}
export async function snapshot(from, to) {
  const source = resolve(from),
    destination = resolve(to);
  if (
    !destination.endsWith(".sqlite") ||
    ["", "-wal", "-shm", "-journal"].some((x) => existsSync(destination + x))
  )
    throw Error(
      "Choose a new .sqlite file. Existing databases are never replaced.",
    );
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    inspect(db);
    mkdirSync(dirname(destination), { recursive: true, mode: 0o700 });
    closeSync(openSync(destination, "wx", 0o600));
    await backup(db, destination);
  } finally {
    db.close();
  }
  const copy = new DatabaseSync(destination);
  try {
    copy.exec(
      "PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; BEGIN; DELETE FROM active_roles; DELETE FROM sessions; COMMIT; VACUUM;",
    );
    inspect(copy);
  } finally {
    copy.close();
  }
  return destination;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [action, file, target] = process.argv.slice(2);
  const restore = action === "restore";
  if (
    !["backup", "restore"].includes(action) ||
    (restore && (!file || !target))
  )
    throw Error("Use backup [new.sqlite] or restore source.sqlite new.sqlite");
  const saved = await snapshot(
    restore ? file : process.env.CAMPUS_DB || ".local/campus.sqlite",
    restore ? target : file || ".local/backups/" + Date.now() + ".sqlite",
  );
  console.log("Verified a private copy without login sessions at", saved);
}
