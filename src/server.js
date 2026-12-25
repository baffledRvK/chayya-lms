import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  randomUUID as uuid,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { createServer } from "node:http";
import { createServer as createHttps } from "node:https";
import { isIPv4 } from "node:net";
import { z } from "zod";
import * as S from "./schema.js";
import { seed } from "./seed.js";
import { allowedFile } from "./flows.js";
export { gateway } from "./gateway.js";
import { gateway } from "./gateway.js";
import { identity } from "./firebase.js";
const key = () => randomBytes(32).toString("hex");
const digest = (v) => createHash("sha256").update(v).digest("hex");
const hash = (pw, salt) =>
  promisify(scrypt)(pw, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
import {
  createStore,
  check,
  allowed,
  conflict,
  view,
  change,
  revision,
} from "./domain.js";
const json = JSON.stringify;
const publicDir = fileURLToPath(new URL("./web/", import.meta.url));
export function database(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  return createStore(new DatabaseSync(path));
}
function purge(d) {
  const t = Date.now();
  d.run("DELETE FROM sessions WHERE expires<?", t);
  for (const { realm, id } of d.all(
    "SELECT * FROM schools WHERE realm!='local' AND created<?",
    t - 86400000,
  )) {
    d.tx(() => {
      d.run(
        "DELETE FROM active_roles WHERE token IN (SELECT token FROM sessions WHERE uid IN (SELECT id FROM users WHERE school=?))",
        id,
      );
      for (const table of ["sessions", "requests", "extra_roles", "suspended"])
        d.run(
          "DELETE FROM " +
            table +
            " WHERE uid IN (SELECT id FROM users WHERE school=?)",
          id,
        );
      for (const table of ["files", "docs", "audit", "users"])
        d.run("DELETE FROM " + table + " WHERE school=?", id);
      d.run("DELETE FROM schools WHERE id=?", id);
    });
  }
}
export function makeServer(
  d,
  { mode = "local", webKey, lan, accessCode, ownerEmail } = {},
) {
  const { one, run, tx, log } = d;
  const provider = identity(mode, webKey);
  const ai = gateway(
    process.env.CAMPUS_AI_PROVIDER,
    process.env.CAMPUS_AI_MODEL,
  );
  const source = provider?.project || "local";
  tx(() => {
    const previous = one("SELECT name FROM auth_source");
    if (
      previous
        ? previous.name !== source
        : provider && one("SELECT 1 FROM users WHERE pw IS NOT NULL")
    )
      throw Error("Use a separate database file for this sign-in mode.");
    run("INSERT OR IGNORE INTO auth_source VALUES(?)", source);
  });
  purge(d);
  const limits = new Map(),
    invites = new Map(),
    streams = new Set();
  const broadcast = () => {
    for (const update of streams) update();
  };
  function limit(k, n) {
    const t = Date.now();
    if (limits.size > 512)
      for (const [name, v] of limits) if (v.end < t) limits.delete(name);
    let entry = limits.get(k);
    if (!entry || entry.end < t) {
      entry = { end: t + 60000, count: 0 };
      limits.set(k, entry);
    }
    check(++entry.count <= n, 429, "Too many requests. Please wait a minute.");
  }
  if (lan) {
    const host = lan.ip;
    if (
      !isIPv4(host) ||
      !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
      !lan.cert ||
      !lan.key
    )
      throw Error(
        "LAN mode requires a private IPv4 address and TLS certificate pair.",
      );
  }
  if ((mode === "firebase" || lan) && !accessCode)
    throw Error("Set CAMPUS_ACCESS_CODE before enabling network accounts.");
  const serve = lan
    ? (fn) =>
        createHttps(
          {
            key: readFileSync(lan.key),
            cert: readFileSync(lan.cert),
            minVersion: "TLSv1.2",
          },
          fn,
        )
    : createServer;
  const server = serve(async (req, res) => {
    const send = (out, status = 200, type = "application/json") => {
      res.writeHead(status, { "Content-Type": type });
      res.end(type === "application/json" ? json(out) : out);
    };
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    try {
      const host = (lan?.ip || "127.0.0.1") + ":" + server.address().port;
      const origin = (lan ? "https://" : "http://") + host;
      allowed(
        req.headers.host === host &&
          (!req.headers.origin || req.headers.origin === origin),
      );
      const path = req.url.split("?")[0];
      const post = req.method === "POST";
      check(post || req.method === "GET", 405);
      if (!path.startsWith("/api/")) {
        if (path === "/dayflow/index.html")
          res.setHeader(
            "Content-Security-Policy",
            "default-src 'self'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'",
          );
        const file = path === "/" ? "index.html" : path.slice(1);
        check(
          !post &&
            /^(?:dayflow\/)?[\w.-]+\.(js|css|html|woff2|mjs|svg|jpg|webmanifest)$/.test(
              file,
            ) &&
            existsSync(resolve(publicDir, file)),
          404,
        );
        return send(
          readFileSync(resolve(publicDir, file)),
          200,
          {
            ".js": "text/javascript",
            ".mjs": "text/javascript",
            ".css": "text/css",
            ".html": "text/html; charset=utf-8",
            ".woff2": "font/woff2",
            ".svg": "image/svg+xml",
            ".jpg": "image/jpeg",
            ".webmanifest": "application/manifest+json",
          }[extname(file)],
        );
      }
      const action = path.slice(5);
      let b = {};
      if (post) {
        allowed(
          req.headers.origin === origin &&
            req.headers["content-type"] === "application/json",
        );
        const chunks = [];
        let size = 0;
        for await (const buf of req) {
          size += buf.length;
          check(size <= (action === "upload" ? 7600000 : 4000000), 413);
          chunks.push(buf);
        }
        try {
          b = JSON.parse(Buffer.concat(chunks).toString());
          check(b && typeof b === "object" && !Array.isArray(b));
        } catch {
          check(false);
        }
      }
      const prev = digest(
        req.headers.cookie?.match(
          /(?:^|; *)campus=([a-f0-9]{64})(?:;|$)/,
        )?.[1] || "",
      );
      const user = () =>
        one(
          "SELECT users.id,users.name,users.email,users.usn,coalesce(active_roles.role,users.role) role,users.school,schools.realm FROM sessions JOIN users ON users.id=sessions.uid JOIN schools ON schools.id=users.school LEFT JOIN active_roles ON active_roles.token=sessions.token WHERE sessions.token=? AND expires>? AND users.id NOT IN (SELECT uid FROM suspended)",
          prev,
          Date.now(),
        );
      function login(uid) {
        allowed(!one("SELECT 1 FROM suspended WHERE uid=?", uid));
        const t = key();
        run("DELETE FROM sessions WHERE token=?", prev);
        run(
          "INSERT INTO sessions VALUES(?,?,?)",
          digest(t),
          uid,
          Date.now() + 8 * 3600000,
        );
        res.setHeader(
          "Set-Cookie",
          "campus=" +
            t +
            "; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800" +
            (lan ? "; Secure" : ""),
        );
        return { ok: true };
      }
      if (
        post &&
        accessCode &&
        ["signup", "login", "verify-email", "reset-password", "enrol"].includes(
          action,
        )
      ) {
        limit("campus-entry", 25);
        allowed(typeof b.access === "string" && b.access.trim() === accessCode);
        delete b.access;
        allowed(
          mode !== "firebase" ||
            (action !== "signup" &&
              ownerEmail &&
              b.email?.toLowerCase() === ownerEmail),
        );
      }
      if (!post && action === "auth-mode")
        return send({
          mode,
          project: source,
          ...(accessCode ? { protectedLogin: true } : {}),
        });
      if (!post && action === "universities")
        return send(
          d
            .all("SELECT id,body FROM schools WHERE realm='local'")
            .map((x) => ({ id: x.id, name: JSON.parse(x.body).name })),
        );
      if (post && action === "demo") {
        limit("demo", 12);
        purge(d);
        const u = user();
        if (b.reset === true) {
          allowed(u && u.realm !== "local");
          return send(tx(() => login(seed(d))));
        }
        if (b.invite || (u && u.realm !== "local")) {
          const ticket = invites.get(b.invite);
          if (b.invite) allowed(ticket && ticket.expires > Date.now());
          const alt = one(
            "SELECT users.id FROM users JOIN schools ON users.school=schools.id WHERE school=? AND role=? AND realm!='local' ORDER BY users.rowid LIMIT 1",
            b.invite ? ticket.school : u.school,
            S.roles.parse(b.role),
          );
          check(alt);
          return send(login(alt.id));
        }
        check(!b.role || b.role === "student");
        return send(tx(() => login(seed(d))));
      }
      if (
        provider &&
        post &&
        ["signup", "login", "verify-email", "reset-password", "enrol"].includes(
          action,
        )
      ) {
        limit("auth", 25);
        const x = (
          action === "enrol"
            ? S.signup
            : action === "reset-password"
              ? S.credentials.pick({ email: true })
              : S.credentials
        ).parse(b);
        limit("email:" + digest(x.email), 8);
        if (
          action === "signup" ||
          action === "verify-email" ||
          action === "reset-password"
        )
          limit("mail:" + digest(x.email), 2);
        const result = await provider.authenticate(action, x);
        if (result.message) return send(result);
        return send(
          tx(() => {
            const existing = one(
              "SELECT users.* FROM identities JOIN users ON account=users.id WHERE uid=?",
              result.uid,
            );
            if (existing) {
              allowed(existing.email === x.email);
              log(existing, "firebase.login");
              return login(existing.id);
            }
            if (action !== "enrol") return { enrol: true };
            allowed(
              one(
                "SELECT 1 FROM schools WHERE realm='local' AND id=?",
                x.university,
              ),
            );
            conflict(
              !one(
                "SELECT 1 FROM users WHERE email=? OR (school=? AND usn=?)",
                x.email,
                x.university,
                x.usn,
              ),
              "Email or roll number already registered here.",
            );
            const id = d.account(
              x.university,
              x.email,
              x.name,
              x.usn,
              "student",
            );
            run("INSERT INTO identities VALUES(?,?)", result.uid, id);
            log({ id, school: x.university }, "firebase.enrol");
            return login(id);
          }),
        );
      }
      if (!provider && post && ["signup", "login"].includes(action)) {
        limit("auth", 25);
        const x = (action === "signup" ? S.signup : S.credentials).parse(b);
        limit("email:" + digest(x.email), 8);
        const found = one(
          "SELECT users.* FROM users JOIN schools ON users.school=schools.id WHERE email=? AND realm='local'",
          x.email,
        );
        const salt = found?.salt || key(),
          pw = await hash(x.password, salt);
        if (action === "signup") {
          allowed(
            one(
              "SELECT 1 FROM schools WHERE realm='local' AND id=?",
              x.university,
            ),
          );
          conflict(
            !found &&
              !one(
                "SELECT 1 FROM users WHERE email=? OR (school=? AND usn=?)",
                x.email,
                x.university,
                x.usn,
              ),
            "Email or roll number already in use.",
          );
          const id = d.account(
            x.university,
            x.email,
            x.name,
            x.usn,
            "student",
            salt,
            pw,
          );
          log({ id, school: x.university }, "signup");
          return send(login(id));
        }
        check(
          found && timingSafeEqual(pw, found.pw),
          401,
          "Email or password is incorrect.",
        );
        log(found, "login");
        return send(login(found.id));
      }
      const u = user();
      check(u, 401, "Please sign in.");
      if (!post && action === "stream") {
        check(streams.size < 80, 429);
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-store",
          "X-Accel-Buffering": "no",
        });
        let last = "";
        const update = () => {
          if (res.destroyed || res.writableEnded) return;
          const active = user();
          if (!active || active.id !== u.id || active.role !== u.role)
            return res.end("event: expired\ndata: {}\n\n");
          const value = json({ ...revision(d, u), id: u.id, role: u.role });
          if (last !== value) {
            res.write("data: " + value + "\n\n");
            last = value;
          }
        };
        const timer = setInterval(() => {
          update();
          if (!res.writableEnded) res.write(": heartbeat\n\n");
        }, 20000);
        streams.add(update);
        res.on("close", () => {
          streams.delete(update);
          clearInterval(timer);
        });
        update();
        return;
      }
      if (post && action === "logout") {
        run("DELETE FROM sessions WHERE token=?", prev);
        res.setHeader(
          "Set-Cookie",
          "campus=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" +
            (lan ? "; Secure" : ""),
        );
        return send({ ok: true });
      }
      allowed(
        req.headers["x-campus-user"] === u.id ||
          (!post && (action === "state" || action.startsWith("file/"))),
      );
      limit("user:" + u.id, 240);
      if (post && action === "invite") {
        allowed(u.realm !== "local");
        for (const [k, v] of invites)
          if (v.expires < Date.now()) invites.delete(k);
        const code = key().slice(0, 24);
        invites.set(code, { school: u.school, expires: Date.now() + 900000 });
        return send({ code });
      }
      if (post && action === "activate") {
        const role = S.roles.parse(b.role);
        allowed(
          one(
            "SELECT 1 FROM users WHERE id=? AND role=? UNION SELECT 1 FROM extra_roles WHERE uid=? AND role=?",
            u.id,
            role,
            u.id,
            role,
          ),
        );
        run("INSERT OR REPLACE INTO active_roles VALUES(?,?)", prev, role);
        log(u, "activate." + role);
        broadcast();
        return send({ ok: true });
      }
      if (!post && action === "state")
        return send({
          ...view(d, u),
          model: ai?.model,
          aiMetrics: u.role === "super" ? ai?.metrics() : undefined,
        });
      if (action === "explain" && post) {
        allowed(ai && ["student", "lecturer"].includes(u.role));
        limit("ai:" + u.id, 5);
        const response = await ai.answer(d, u, b);
        allowed(user()?.id === u.id);
        return send(response);
      }
      if (!post && action === "revision")
        return send({ ...revision(d, u), id: u.id });
      if (!post && action.startsWith("file/")) {
        const row = one(
          "SELECT * FROM files WHERE id=? AND school=?",
          S.id.parse(action.slice(5)),
          u.school,
        );
        check(allowedFile(d, u, row), 404);
        if (!row.photo)
          res.setHeader(
            "Content-Disposition",
            "attachment; filename*=UTF-8''" + encodeURIComponent(row.name),
          );
        return send(
          row.bytes,
          200,
          row.photo ? "image/jpeg" : "application/octet-stream",
        );
      }
      check(post, 404);
      const result = tx(() => change(d, u, action, b));
      broadcast();
      return send(result);
    } catch (e) {
      if (e instanceof z.ZodError)
        return send(
          {
            error: (
              e.issues[0].path.join(" ") +
              " " +
              e.issues[0].message
            ).trim(),
          },
          400,
        );
      if (!e.status) console.error(e.name, e.code || "Unexpected server error");
      send(
        { error: e.status ? e.message : "Could not process that request." },
        e.status || 500,
      );
    }
  });
  return server;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const d = database(process.env.CAMPUS_DB || ".local/campus.sqlite");
  if (process.argv[2] === "grant") {
    const [email, role] = process.argv.slice(3);
    const u = d.one(
      "SELECT users.* FROM users JOIN schools ON users.school=schools.id WHERE email=? AND realm='local'",
      z.email().parse(email),
    );
    check(u, 404, "Create the local account first.");
    d.tx(() => {
      d.run("UPDATE users SET role=? WHERE id=?", S.roles.parse(role), u.id);
      d.run("DELETE FROM sessions WHERE uid=?", u.id);
      d.run("DELETE FROM extra_roles WHERE uid=?", u.id);
      d.log(u, "operator." + role);
    });
    console.log("Local role assigned. Sign in again.");
  } else {
    const port = Number(process.env.CAMPUS_PORT || 4321);
    const mode = process.env.CAMPUS_AUTH || "local";
    const lan = process.env.CAMPUS_LAN_IP
      ? {
          ip: process.env.CAMPUS_LAN_IP,
          cert: process.env.CAMPUS_TLS_CERT,
          key: process.env.CAMPUS_TLS_KEY,
        }
      : undefined;
    const ip = lan?.ip || "127.0.0.1";
    let accessCode = process.env.CAMPUS_ACCESS_CODE;
    if (!accessCode && mode === "local" && !lan) {
      accessCode = randomBytes(6).toString("hex");
      console.log(
        "Practice account access code for this PC session only",
        accessCode,
      );
    }
    if (mode === "firebase" && !process.env.CAMPUS_OWNER)
      throw Error("Set CAMPUS_OWNER for the private pilot.");
    makeServer(d, {
      mode,
      webKey: process.env.CAMPUS_FIREBASE_WEB_KEY,
      accessCode,
      ownerEmail: process.env.CAMPUS_OWNER,
      lan,
    }).listen(port, ip, () =>
      console.log(
        "Chayya LMS • " +
          (lan ? "https://" : "http://") +
          ip +
          ":" +
          port +
          " • " +
          mode,
      ),
    );
  }
}
