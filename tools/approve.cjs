// Local operator command. Requires an owner signed in with firebase-tools 16.
const { resolve } = require("node:path");
const { createHash } = require("node:crypto");
const lib = resolve(
  process.env.FIREBASE_TOOLS_PATH || "node_modules/firebase-tools",
);
const firebase = require(lib);
const { Client } = require(resolve(lib, "lib/apiv2"));
const project = "campus-life-independent";
const account = process.env.CAMPUS_OWNER;
const skipLog = { reqBody: true, resBody: true };
const root = "/projects/" + project;
async function main() {
  const [email, role, section, name] = process.argv.slice(2);
  if (
    !account ||
    !/^\S+@[^\s@]+\.\w+$/.test(email) ||
    email !== email.toLowerCase() ||
    !["student", "lecturer", "canteen"].includes(role) ||
    !/^[-a-zA-Z0-9_]{1,64}$/.test(section) ||
    !name?.trim() ||
    name.length > 100
  )
    throw Error(
      "Provide owner, lower-case email, role, section and display name.",
    );
  const apps = await firebase.apps.list("WEB", {
    project,
    account,
    nonInteractive: true,
  });
  if (
    !apps.some(
      (a) =>
        a.projectId === project &&
        a.appId === "1:185798851963:web:0a3d61019cab638c82d1de",
    )
  )
    throw Error("Project mismatch");
  const iam = await new Client({
    urlPrefix: "https://cloudresourcemanager.googleapis.com",
    apiVersion: "v1",
  }).post(root + ":getIamPolicy", {}, { skipLog });
  if (
    !iam.body.bindings.some(
      (b) => b.role === "roles/owner" && b.members.includes("user:" + account),
    )
  )
    throw Error("Owner required.");
  const client = new Client({
    urlPrefix: "https://identitytoolkit.googleapis.com",
    apiVersion: "v1",
  });
  const fs = new Client({
    urlPrefix: "https://firestore.googleapis.com",
    apiVersion: "v1",
  });
  const base = root + "/databases/(default)/documents/";
  const policy = await fs.get(base + "private/access", { skipLog });
  if (
    policy.body.fields?.ownerOnly?.booleanValue !== false &&
    email !== account
  )
    throw Error("Owner-only mode is active. No invitation created.");
  const lookup = async () =>
    (
      await client.post(
        root + "/accounts:lookup",
        { email: [email] },
        { skipLog },
      )
    ).body.users?.[0];
  let user = await lookup();
  if (!user) {
    await client.post(
      "/accounts:signUp",
      { targetProjectId: project, email, displayName: name },
      { skipLog },
    );
    user = await lookup();
  }
  if (
    !user ||
    user.email !== email ||
    user.disabled ||
    !/^[\w-]+$/.test(user.localId)
  )
    throw Error("Check the account in Firebase Authentication.");
  const makeFields = (obj) =>
    Object.fromEntries(
      Object.entries(obj).map(([k, stringValue]) => [k, { stringValue }]),
    );
  const member = { email, name, role, section };
  const memberPath = base + "campusMembers/" + user.localId;
  const record = await fs.get(memberPath, {
    skipLog,
    resolveOnHTTPError: true,
  });
  if (record.status === 404) {
    await fs.patch(
      memberPath,
      { fields: makeFields(member) },
      { skipLog, queryParams: { "currentDocument.exists": "false" } },
    );
  } else if (
    record.status !== 200 ||
    Object.keys(member).some(
      (k) => member[k] !== record.body.fields?.[k]?.stringValue,
    )
  )
    throw Error(
      "Existing membership differs. Review it in Firestore before proceeding.",
    );
  const pass = process.env.CAMPUS_ACCESS_CODE?.trim();
  if (pass) {
    const digest = createHash("sha256").update(pass).digest("hex");
    const path = base + "private/entry";
    const existing = await fs.get(path, { skipLog, resolveOnHTTPError: true });
    if (existing.status === 404)
      await fs.patch(
        path,
        { fields: makeFields({ digest }) },
        { skipLog, queryParams: { "currentDocument.exists": "false" } },
      );
    if (
      (await fs.get(path, { skipLog })).body.fields.digest.stringValue !==
      digest
    )
      throw Error("Different code already configured. Nothing overwritten.");
    console.log("Private code configuration verified.");
  }
  if (
    (await fs.get(memberPath, { skipLog })).body.fields.role.stringValue !==
    role
  )
    throw Error("Approval verification failed.");
  console.log(
    "Approved Firebase identity and roster verified for " +
      role +
      ". No email sent.",
  );
}
main().catch((e) => {
  console.error(e.message.split("\n")[0].slice(0, 260));
  process.exitCode = 1;
});
