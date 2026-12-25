import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, makeServer } from "../dist/server.mjs";
const project = "demo-campus-life";
assert.equal(process.env.GCLOUD_PROJECT, project);
const endpoint =
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:";
const credentials = {
  email: randomUUID() + "@example.invalid",
  password: randomUUID(),
  returnSecureToken: true,
};
async function auth(action) {
  const response = await fetch(endpoint + action + "?key=local-only", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(credentials),
  });
  assert.equal(response.status, 200, action);
  return response.json();
}
const a = await auth("signUp"),
  b = await auth("signInWithPassword");
assert.equal(a.localId, b.localId);
console.log("PASS emulator signup and sign-in");
const db = database(":memory:");
const app = makeServer(db, { mode: "emulator" });
await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + app.address().port;
let cookie = "";
async function api(path, body, status = 200) {
  const res = await fetch(origin + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", origin, cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(res.status, status, path);
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  return res.json();
}
try {
  const creds = {
    email: randomUUID() + "@example.invalid",
    password: randomUUID(),
  };
  const profile = {
    ...creds,
    name: "Test Student",
    usn: "TEST01",
    university: (await api("universities"))[0].id,
  };
  assert.ok((await api("signup", creds)).message);
  assert.match((await api("enrol", profile)).message, /verify/i);
  await api("state", null, 401);
  const codes = async () =>
    (
      await (
        await fetch(
          "http://127.0.0.1:9099/emulator/v1/projects/" + project + "/oobCodes",
        )
      ).json()
    ).oobCodes.filter((x) => x.email === creds.email);
  const oobCode = (await codes())[0].oobCode;
  const verified = await fetch(endpoint + "update?key=demo-only", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ oobCode }),
  });
  assert.ok(verified.ok);
  assert.equal((await api("login", creds)).enrol, true);
  await api("enrol", { ...profile, role: "super" }, 400);
  await api("enrol", profile);
  const { me } = await api("state");
  assert.equal(me.role, "student");
  assert.equal(db.one("SELECT pw FROM users WHERE id=?", me.id).pw, null);
  await api("logout", {});
  await api("login", creds);
  assert.equal((await api("state")).me.id, me.id);
  await api("reset-password", { email: creds.email });
  assert.ok((await codes()).some((x) => x.requestType === "PASSWORD_RESET"));
  console.log(
    "PASS Campus Life signup, verification gate, enrolment, role, logout, repeat sign-in and password reset request",
  );
} finally {
  app.close();
  db.db.close();
}
for (const token of [null, b.idToken]) {
  const headers = token ? { Authorization: "Bearer " + token } : {};
  const doc =
    "http://127.0.0.1:8080/v1/projects/" +
    project +
    "/databases/(default)/documents/students/" +
    a.localId;
  const storage = "http://127.0.0.1:9199/v0/b/" + project + ".appspot.com/o";
  const tests = [
    [doc, {}],
    [doc, { method: "PATCH", body: '{"fields":{}}' }],
    [storage + "/test.txt", {}],
    [
      storage + "?name=test.txt&uploadType=media",
      { method: "POST", body: "sample" },
    ],
  ];
  for (const [url, config] of tests) {
    const r = await fetch(url, {
      ...config,
      headers: {
        ...headers,
        "Content-Type": url === doc ? "application/json" : "text/plain",
      },
    });
    assert.ok(
      [401, 403].includes(r.status),
      url + " " + r.status + " " + (await r.text()).slice(0, 140),
    );
    console.log(
      "PASS",
      token ? "signed in" : "anonymous",
      url === doc ? "Firestore" : "Storage",
      config.method || "GET",
      "denied",
    );
  }
}
