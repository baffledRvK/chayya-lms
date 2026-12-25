// Firebase handles authentication. Membership and roles belong to the Campus Life server.
// The client cannot supply a Firebase UID or choose a provider endpoint.
const liveProject = "campus-life-independent";
const liveNumber = "185798851963";
function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function identity(mode, webKey) {
  if (mode === "local") return null;
  const emulator = mode === "emulator";
  if (
    !emulator &&
    (mode !== "firebase" || !/^AIza[\w-]{35}$/.test(webKey || ""))
  )
    throw Error("Check CAMPUS_AUTH and the Firebase Web key.");
  const project = emulator ? "demo-campus-life" : liveProject;
  const root = emulator
    ? "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/"
    : "https://identitytoolkit.googleapis.com/v1/";
  let checked = 0;
  async function request(path, body) {
    let res, data;
    try {
      res = await fetch(
        root +
          path +
          "?key=" +
          encodeURIComponent(emulator ? "demo-only" : webKey),
        {
          redirect: "error",
          signal: AbortSignal.timeout(20000),
          method: body ? "POST" : "GET",
          headers: { "Content-Type": "application/json" },
          body: body && JSON.stringify(body),
        },
      );
      data = await res.json();
    } catch {
      fail(503, "Sign-in service unavailable. Please reconnect and try again.");
    }
    if (!res.ok) {
      const error = data.error?.message;
      if (error === "TOO_MANY_ATTEMPTS_TRY_LATER" || res.status === 429)
        fail(429, "Please wait before trying again.");
      if (error === "EMAIL_EXISTS")
        fail(
          409,
          "Could not create this account. Try signing in or resetting the password.",
        );
      if (error === "EMAIL_NOT_FOUND" && body?.requestType === "PASSWORD_RESET")
        return {};
      if (res.status === 400)
        fail(401, "Check your email and password and try again.");
      fail(503, "Sign-in service unavailable.");
    }
    return data;
  }
  async function verifyProject() {
    if (emulator || checked > Date.now() - 3600000) return;
    const info = await request("projects");
    if (
      String(info.projectId) !== liveNumber ||
      !info.authorizedDomains?.includes(project + ".firebaseapp.com")
    )
      fail(503, "Firebase project mismatch. Sign-in stopped.");
    checked = Date.now();
  }
  return {
    project,
    verifyProject,
    async authenticate(action, { email, password }) {
      await verifyProject();
      if (action === "reset-password") {
        await request("accounts:sendOobCode", {
          email,
          requestType: "PASSWORD_RESET",
        });
        return {
          message:
            "If this account exists, check your email for the reset link.",
        };
      }
      const result = await request(
        "accounts:" + (action === "signup" ? "signUp" : "signInWithPassword"),
        { email, password, returnSecureToken: true },
      );
      const { idToken, localId } = result;
      if (!idToken || !localId)
        fail(401, "Firebase sign-in could not be verified.");
      const account = (await request("accounts:lookup", { idToken }))
        .users?.[0];
      if (
        !account ||
        account.localId !== localId ||
        account.email?.toLowerCase() !== email ||
        account.disabled
      )
        fail(401, "Account verification failed.");
      if (!account.emailVerified) {
        if (action === "signup" || action === "verify-email") {
          await request("accounts:sendOobCode", {
            requestType: "VERIFY_EMAIL",
            idToken,
          });
          return {
            message:
              "Open the verification link in your email, then sign in to finish setting up your profile.",
          };
        }
        return {
          message:
            "Please verify your email first. You can resend the verification link below.",
        };
      }
      return { uid: account.localId };
    },
  };
}
