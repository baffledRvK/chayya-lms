import { z } from "zod";
import * as S from "./schema.js";
import { flow, canRead, roster } from "./flows.js";
import { dishes } from "./canteen-menu.js";
const uuid = () => crypto.randomUUID();
const key = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
function check(ok, status = 400, message = "Check your inputs and try again.") {
  if (!ok) throw Object.assign(new Error(message), { status });
}
const allowed = (ok) => check(ok, 403, "This account does not have access.");
const conflict = (ok, msg = "This has changed. Refresh and try again.") =>
  check(ok, 409, msg);
const json = JSON.stringify;
export { check, allowed, conflict };
export function createStore(db) {
  db.exec(`
 PRAGMA busy_timeout=4000;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS schools(id TEXT PRIMARY KEY,realm TEXT,body TEXT,created INT);
 CREATE TABLE IF NOT EXISTS menu_install(school TEXT PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,school TEXT REFERENCES schools,email TEXT UNIQUE,name TEXT,usn TEXT,role TEXT,salt TEXT,pw BLOB, UNIQUE(school,usn));
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT REFERENCES users,expires INT);
 CREATE TABLE IF NOT EXISTS identities(uid TEXT PRIMARY KEY,account TEXT UNIQUE REFERENCES users);
 CREATE TABLE IF NOT EXISTS auth_source(name TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS extra_roles(uid TEXT,role TEXT,PRIMARY KEY(uid,role));
 CREATE TABLE IF NOT EXISTS active_roles(token TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE,role TEXT);
 CREATE TABLE IF NOT EXISTS suspended(uid TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY,school TEXT REFERENCES schools,owner TEXT,kind TEXT,body TEXT,version INT,updated INT);
 CREATE INDEX IF NOT EXISTS by_school ON docs(school,kind,owner);
 CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,owner TEXT,school TEXT,tag TEXT,name TEXT,photo INT,bytes BLOB);
 CREATE TABLE IF NOT EXISTS audit(actor TEXT,school TEXT,action TEXT,target TEXT,at INT);
 CREATE TABLE IF NOT EXISTS requests(uid TEXT,request TEXT,doc TEXT,PRIMARY KEY(uid,request));`);
  const all = (q, ...args) => db.prepare(q).all(...args),
    one = (q, ...args) => db.prepare(q).get(...args),
    run = (q, ...args) => db.prepare(q).run(...args);
  function tx(f) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const out = f();
      db.exec("COMMIT");
      return out;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  // Install once per campus, including existing PC databases. Restarts must
  // preserve kitchen edits, deleted dishes, stock counts and custom menus.
  function installMenu(id) {
    const kitchen = { school: id, id };
    for (const dish of dishes) {
      put(kitchen, "item", {
        name: dish.title,
        category: dish.category,
        price: dish.price,
        stock: 20,
        discount: 0,
        offer: "",
        date: "",
        meal: "Any time",
        opens: "00:00",
        closes: "23:59",
        sold: false,
        photo: null,
      });
    }
    run("INSERT INTO menu_install(school) VALUES(?)", id);
  }
  function school(realm, body) {
    const id = uuid();
    run(
      "INSERT INTO schools VALUES(?,?,?,?)",
      id,
      realm,
      json(body),
      Date.now(),
    );
    installMenu(id);
    return id;
  }
  tx(() => {
    for (const { id } of all(
      "SELECT id FROM schools WHERE id NOT IN (SELECT school FROM menu_install)",
    ))
      installMenu(id);
    if (!one("SELECT 1 FROM schools WHERE realm='local'"))
      school("local", {
        name: "Chayya LMS • Local university",
        colour: "#6345db",
        plan: "Pilot",
        commission: 0,
      });
  });
  function account(school, email, name, usn, role, salt = null, pw = null) {
    const id = uuid();
    run(
      "INSERT INTO users VALUES(?,?,?,?,?,?,?,?)",
      id,
      school,
      email,
      name,
      usn,
      role,
      salt,
      pw,
    );
    return id;
  }
  const log = (u, action, target = "") =>
    run(
      "INSERT INTO audit VALUES(?,?,?,?,?)",
      u.id,
      u.school,
      action,
      target,
      Date.now(),
    );
  const unpack = (x) => x && { ...x, body: JSON.parse(x.body) };
  const list = (school, kind) =>
    all(
      "SELECT * FROM docs WHERE school=? AND kind=? ORDER BY updated DESC,rowid DESC",
      school,
      kind,
    ).map(unpack);
  function get(u, id, kind) {
    const row = unpack(
      one(
        "SELECT * FROM docs WHERE id=? AND school=?",
        S.id.parse(id),
        u.school,
      ),
    );
    check(row && (!kind || row.kind === kind), 404, "Record unavailable.");
    return row;
  }
  function put(u, kind, body, old = null) {
    const id = old?.id || uuid();
    if (old)
      run(
        "UPDATE docs SET body=?,updated=?,version=version+1 WHERE id=?",
        json(body),
        Date.now(),
        id,
      );
    else
      run(
        "INSERT INTO docs VALUES(?,?,?,?,?,1,?)",
        id,
        u.school,
        u.id,
        kind,
        json(body),
        Date.now(),
      );
    return id;
  }
  function grant(actor, target, role) {
    const other = one(
      "SELECT users.*,schools.realm FROM users JOIN schools ON schools.id=users.school WHERE users.id=?",
      target,
    );
    allowed(
      other &&
        other.realm === actor.realm &&
        actor.id !== other.id &&
        other.role !== "super" &&
        ((actor.role === "super" && role !== "super") ||
          (actor.role === "admin" &&
            actor.school === other.school &&
            other.role !== "admin" &&
            role !== "admin" &&
            role !== "super")),
    );
    allowed(actor.realm === "local");
    run("UPDATE users SET role=? WHERE id=?", S.roles.parse(role), other.id);
    run("DELETE FROM sessions WHERE uid=?", other.id);
    log(actor, "role." + role, other.id);
  }
  return {
    db,
    one,
    all,
    run,
    school,
    account,
    tx,
    log,
    get,
    list,
    put,
    grant,
    unpack,
  };
}
export function view(d, u) {
  const { one, all, unpack } = d;
  const school = JSON.parse(
    one("SELECT body FROM schools WHERE id=?", u.school).body,
  );
  const me = {
    id: u.id,
    role: u.role,
    name: u.name,
    usn: u.usn,
    email: u.email,
    school: u.school,
    demo: u.realm !== "local",
  };
  me.roles = [
    ...new Set([
      one("SELECT role FROM users WHERE id=?", u.id).role,
      ...all("SELECT role FROM extra_roles WHERE uid=?", u.id).map(
        (x) => x.role,
      ),
    ]),
  ];
  const context = roster(d, u);
  const data = {};
  for (const raw of all(
    "SELECT * FROM docs WHERE school=? ORDER BY updated DESC,rowid DESC",
    u.school,
  )) {
    const { id, kind, owner, body, updated, version } = unpack(raw);
    const own = owner === u.id;
    if (!canRead({ id, kind, owner, body }, u, context)) continue;
    if (Object.hasOwn(S.personal, kind) && !own) continue;
    if (
      ["item", "order"].includes(kind) &&
      !["student", "canteen"].includes(u.role)
    )
      continue;
    if (kind === "order") {
      if (!own && u.role !== "canteen") continue;
      if (!own) delete body.token;
    }
    if (
      kind === "appointment" &&
      !own &&
      !(["lecturer", "mentor"].includes(u.role) && body.lecturer === u.id)
    )
      continue;
    if (
      kind === "record" &&
      body.student !== u.id &&
      !(own && u.role === "lecturer")
    )
      continue;
    if (
      ["loan", "join", "ticket"].includes(kind) &&
      !own &&
      u.role !== "admin" &&
      !(kind === "loan" && u.role === "librarian")
    )
      continue;
    if (kind === "listing" && u.role !== "student" && u.role !== "admin")
      continue;
    (data[kind] ??= []).push({ ...body, id, owner, updated, version });
  }
  data.file = all(
    "SELECT id,name,tag,length(bytes) AS size FROM files WHERE owner=? AND photo=0",
    u.id,
  );
  const staff = all(
    "SELECT id,name,email,role FROM users WHERE school=? AND (role='lecturer' OR id IN (SELECT uid FROM extra_roles WHERE role='lecturer') OR id IN (SELECT owner FROM docs WHERE kind='mentee' AND json_extract(body,'$.student')=?))",
    u.school,
    u.id,
  );
  const admin = ["super", "admin"].includes(u.role);
  const schools = all(
    "SELECT id,body FROM schools WHERE realm=? AND (id=? OR ?='super')",
    u.realm,
    u.school,
    u.role,
  ).map((x) => ({ ...JSON.parse(x.body), id: x.id }));
  let members = [],
    audit = [],
    metrics = [];
  if (admin || ["lecturer", "librarian"].includes(u.role))
    members = all(
      "SELECT id,name,usn,role,school FROM users WHERE school=? AND (role='student' OR ?=1)",
      u.school,
      +admin,
    );
  if (u.role === "mentor")
    members = all(
      "SELECT id,name FROM users WHERE school=? AND role='student'",
      u.school,
    ).filter((m) => context.mentees.has(m.id));
  if (admin)
    for (const m of members) {
      m.extra = all("SELECT role FROM extra_roles WHERE uid=?", m.id).map(
        (x) => x.role,
      );
      m.suspended = !!one("SELECT 1 FROM suspended WHERE uid=?", m.id);
    }
  if (admin || u.role === "management") {
    if (admin)
      audit = all(
        "SELECT action,actor,at,target FROM audit WHERE school=? ORDER BY rowid DESC LIMIT 40",
        u.school,
      );
    metrics = schools.map((s) => {
      const orders = d
        .list(s.id, "order")
        .filter((x) => x.body.status === "Collected");
      return {
        school: s.id,
        users: one("SELECT count(*) AS n FROM users WHERE school=?", s.id).n,
        orders: orders.length,
        gross: orders.reduce((n, x) => n + x.body.total, 0),
        fees: orders.reduce((n, x) => n + x.body.fee, 0),
      };
    });
  }
  return {
    me,
    school,
    data,
    staff,
    members,
    audit,
    schools,
    metrics,
    ...revision(d, u),
  };
}
export function revision(d, u) {
  return d.one(
    "SELECT coalesce(max(rowid),0) rev FROM audit WHERE school=? OR (?='super' AND school IN (SELECT id FROM schools WHERE realm=?))",
    u.school,
    u.role,
    u.realm,
  );
}
export function change(d, u, path, b) {
  const { run, one, get, list, put, log } = d;
  const role = (...roles) => allowed(roles.includes(u.role));
  const current = (id, kind) => {
    const x = get(u, id, kind);
    conflict(x.version === b.version);
    return x;
  };
  const rows = (k) => list(u.school, k);
  if (path.startsWith("flow/")) return flow(d, u, path.slice(5), b);
  if (path === "write" || path === "delete") {
    const { kind } = b;
    const privateItem = Object.hasOwn(S.personal, kind);
    check(privateItem || Object.hasOwn(S.shared, kind));
    if (!privateItem) role(...S.access[kind]);
    let old = b.id ? current(b.id, kind) : null;
    if (old)
      allowed(
        old.owner === u.id ||
          (kind === "item" && u.role === "canteen") ||
          (u.role === "admin" &&
            ["book", "club", "event", "announcement"].includes(kind)),
      );
    if (path === "delete") {
      check(old);
      if (["event", "club", "book"].includes(kind))
        conflict(
          !["ticket", "join", "loan"].some((k) =>
            rows(k).some((x) => x.body.target === old.id),
          ),
          "There are active reservations.",
        );
      run("DELETE FROM docs WHERE id=?", old.id);
      log(u, "delete." + kind, old.id);
      return {};
    }
    const body = (privateItem ? S.personal : S.shared)[kind].parse(b.body);
    if (kind === "notebook") check(body.pages.join("").length <= 200000);
    if (!old && S.single.includes(kind))
      conflict(!rows(kind).some((x) => x.owner === u.id));
    if (kind === "item" && body.photo)
      allowed(
        one(
          "SELECT 1 FROM files WHERE school=? AND id=? AND photo=1",
          u.school,
          body.photo,
        ),
      );
    if (kind === "appointment") {
      check(
        !old &&
          one(
            "SELECT 1 FROM users WHERE id=? AND school=? AND (role='lecturer' OR id IN (SELECT uid FROM extra_roles WHERE role='lecturer') OR id IN (SELECT owner FROM docs WHERE kind='mentee' AND json_extract(body,'$.student')=?))",
            body.lecturer,
            u.school,
            u.id,
          ),
      );
      check(
        new Date(body.date + "T" + body.time) > new Date(),
        400,
        "Choose a future time.",
      );
      body.status = "Requested";
    }
    if (kind === "trip") {
      const net = rows(kind)
        .filter((x) => x.owner === u.id && x.id !== old?.id)
        .reduce(
          (n, x) => n + (x.body.type === "Trip" ? -1 : 1) * x.body.amount,
          0,
        );
      check(
        net + (body.type === "Trip" ? -1 : 1) * body.amount >= -1e-8,
        400,
        "Your travel balance is too low.",
      );
    }
    if (!old)
      check(
        one("SELECT count(*) n FROM docs WHERE owner=?", u.id).n < 3000,
        413,
        "Account record limit reached.",
      );
    const id = put(u, kind, body, old);
    log(u, (old ? "update." : "add.") + kind, id);
    return { id };
  }
  if (path === "academic") {
    role("lecturer");
    const x = S.academic.parse(b);
    check(new Set(x.rows.map((r) => r.student)).size === x.rows.length);
    for (const { student, value } of x.rows) {
      allowed(
        one(
          "SELECT id FROM users WHERE school=? AND role='student' AND id=?",
          u.school,
          student,
        ),
      );
      check(
        x.exam
          ? typeof value === "number" && value <= x.max
          : typeof value === "boolean",
      );
      const old = rows("record").find(
        ({ body: y }) =>
          y.student === student &&
          y.subject === x.subject &&
          y.date === x.date &&
          y.exam === x.exam,
      );
      if (old) allowed(old.owner === u.id);
      put(
        u,
        "record",
        {
          student,
          value,
          subject: x.subject,
          exam: x.exam,
          max: x.max,
          date: x.date,
        },
        old,
      );
    }
    log(u, x.exam ? "marks" : "attendance");
    return {};
  }
  if (path === "order") {
    role("student");
    const x = S.order.parse(b),
      prior = one(
        "SELECT doc FROM requests WHERE uid=? AND request=?",
        u.id,
        x.key,
      );
    if (prior) return { id: prior.doc };
    const pickup = new Date(x.pickup),
      now = Date.now();
    check(
      +pickup > now - 60000 && +pickup < now + 14 * 86400000,
      400,
      "Choose a pickup in the next 14 days.",
    );
    const local = new Date(
        +pickup - pickup.getTimezoneOffset() * 60000,
      ).toISOString(),
      date = local.slice(0, 10),
      time = local.slice(11, 16);
    check(new Set(x.lines.map((l) => l.item)).size === x.lines.length);
    let total = 0;
    const lines = x.lines.map((l) => {
      const rec = get(u, l.item, "item"),
        m = rec.body;
      conflict(
        rec.version === l.version && !m.sold && m.stock >= l.quantity,
        "Availability changed. Check the menu again.",
      );
      check(
        (!m.date || m.date === date) && m.opens <= time && time <= m.closes,
        400,
        "Choose a pickup during menu hours.",
      );
      const unit = Math.round(m.price * (100 - m.discount));
      total += unit * l.quantity;
      put(u, "item", { ...m, stock: m.stock - l.quantity }, rec);
      return { item: rec.id, name: m.name, quantity: l.quantity, unit };
    });
    const rate = JSON.parse(
      one("SELECT body FROM schools WHERE id=?", u.school).body,
    ).commission;
    const id = put(u, "order", {
      lines,
      total,
      fee: Math.round((total * rate) / 100),
      pickup: x.pickup,
      name: u.name,
      placed: now,
      status: "Received",
      token: key().slice(0, 32),
    });
    run("INSERT INTO requests VALUES(?,?,?)", u.id, x.key, id);
    log(u, "order.place", id);
    return { id };
  }
  if (path === "status") {
    role("canteen");
    const o = current(b.id, "order"),
      y = o.body;
    if (b.status === "Rejected") {
      conflict(y.status === "Received", "Only new orders can be rejected.");
      for (const line of y.lines) {
        const dish = rows("item").find((r) => r.id === line.item);
        if (dish)
          put(
            u,
            "item",
            { ...dish.body, stock: dish.body.stock + line.quantity },
            dish,
          );
      }
      delete y.token;
      put(u, "order", { ...y, status: "Rejected", Rejected: Date.now() }, o);
      log(u, "order.Rejected", o.id);
      return {};
    }
    conflict(
      { Received: "Preparing", Preparing: "Ready", Ready: "Collected" }[
        y.status
      ] === b.status && !!b.status,
      "Invalid order transition.",
    );
    if (b.status === "Collected") {
      allowed(typeof b.token === "string" && b.token === y.token);
      delete y.token;
    }
    if (b.prepMinutes !== undefined) {
      check(
        b.status === "Preparing" &&
          Number.isInteger(b.prepMinutes) &&
          b.prepMinutes >= 1 &&
          b.prepMinutes <= 60,
        400,
        "Choose a preparation estimate of 1 to 60 minutes when starting the order.",
      );
      y.prepMinutes = b.prepMinutes;
    }
    put(u, "order", { ...y, status: b.status, [b.status]: Date.now() }, o);
    log(u, "order." + b.status, o.id);
    return {};
  }
  if (path === "respond") {
    role("lecturer", "mentor");
    const a = current(b.id, "appointment");
    allowed(a.body.lecturer === u.id);
    check(
      a.body.status === "Requested" &&
        ["Accepted", "Declined"].includes(b.status),
    );
    if (b.status === "Accepted")
      conflict(
        !rows("appointment").some(
          ({ body: m }) =>
            m.lecturer === u.id &&
            m.status === "Accepted" &&
            m.date === a.body.date &&
            m.time === a.body.time,
        ),
        "That time is already booked.",
      );
    put(u, "appointment", { ...a.body, status: b.status }, a);
    log(u, "meeting." + b.status, a.id);
    return {};
  }
  if (path === "reserve") {
    role("student");
    const target = get(u, b.id);
    check(["event", "club", "book"].includes(target.kind));
    const type = { event: "ticket", club: "join", book: "loan" }[target.kind];
    const users = rows(type).filter((x) => x.body.target === target.id),
      own = users.find((x) => x.owner === u.id);
    if (b.cancel === true) {
      check(own);
      run("DELETE FROM docs WHERE id=?", own.id);
    } else {
      conflict(
        !own &&
          users.length <
            (target.body.capacity ?? target.body.copies ?? Infinity),
        "Already reserved or fully booked.",
      );
      put(u, type, { target: target.id, code: uuid().slice(0, 8) });
    }
    log(u, type + (b.cancel ? ".cancel" : ".reserve"), target.id);
    return {};
  }
  if (path === "role") {
    d.grant(u, b.id, b.role);
    run("DELETE FROM extra_roles WHERE uid=?", b.id);
    return {};
  }
  if (path === "school") {
    role("super");
    const body = S.school.parse(b.body);
    if (!b.id) {
      const id = d.school(u.realm, body);
      log(u, "school.add", id);
      return { id };
    }
    allowed(
      one(
        "SELECT 1 FROM schools WHERE id=? AND realm=?",
        S.id.parse(b.id),
        u.realm,
      ),
    );
    run("UPDATE schools SET body=? WHERE id=?", json(body), b.id);
    log(u, "school.edit", b.id);
    return {};
  }
  if (path === "clear-chat") {
    run("DELETE FROM docs WHERE owner=? AND kind='chat'", u.id);
    log(u, "chat.clear");
    return {};
  }
  if (path === "restore" || path === "clear") {
    check(b.confirm === true);
    if (path === "restore")
      check(JSON.stringify(b.records || []).length <= 3800000);
    const values = path === "clear" ? [] : S.restore.min(1).parse(b.records);
    const seen = new Set();
    for (const v of values) {
      v.body = S.personal[v.kind].parse(v.body);
      if (S.single.includes(v.kind)) {
        check(!seen.has(v.kind));
        seen.add(v.kind);
      }
    }
    for (const k of Object.keys(S.personal))
      run("DELETE FROM docs WHERE owner=? AND kind=?", u.id, k);
    for (const v of values) put(u, v.kind, v.body);
    log(u, path);
    return {};
  }
  if (path === "upload") {
    const x = z
      .strictObject({
        photo: z.boolean(),
        name: z
          .string()
          .trim()
          .min(1)
          .max(180)
          .regex(
            /^[^\\/:*?"<>|\x00-\x1f]+\.(pdf|pptx?|docx?|xlsx?|txt|png|jpe?g)$/i,
          ),
        tag: z.string().max(120),
        file: z.string().max(7500000),
      })
      .parse(b);
    if (x.photo) role("canteen");
    let bytes;
    try {
      bytes = Uint8Array.from(atob(x.file), (c) => c.charCodeAt(0));
    } catch {
      check(false);
    }
    check(
      bytes.length && bytes.length <= (x.photo ? 600000 : 5242880),
      413,
      "Files can be up to 5 MB. Photos can be up to 600 KB.",
    );
    if (x.photo)
      check(
        bytes[0] === 255 &&
          bytes[1] === 216 &&
          bytes[2] === 255 &&
          bytes.at(-2) === 255 &&
          bytes.at(-1) === 217,
      );
    check(
      one(
        "SELECT coalesce(sum(length(bytes)),0) n FROM files WHERE owner=?",
        u.id,
      ).n +
        bytes.length <=
        30000000,
      413,
      "30 MB file limit reached.",
    );
    const id = uuid();
    run(
      "INSERT INTO files VALUES(?,?,?,?,?,?,?)",
      id,
      u.id,
      u.school,
      x.tag,
      x.name,
      +x.photo,
      bytes,
    );
    log(u, "upload", id);
    return { id };
  }
  if (path === "remove-file") {
    const id = S.id.parse(b.id);
    conflict(
      !["material", "submission", "request", "draft", "panorama"].some((k) =>
        rows(k).some((x) => x.body.file === id),
      ),
      "This file is attached to an existing record.",
    );
    allowed(
      run("DELETE FROM files WHERE id=? AND owner=? AND photo=0", id, u.id)
        .changes,
    );
    log(u, "file.remove", id);
    return {};
  }
  check(false, 404);
}
