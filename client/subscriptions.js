import {
  collection,
  doc,
  getDocs,
  getDocFromServer,
  setDoc,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { esc } from "./ui.js";

const fields =
  '<label>Email<input name="email" type="email" required maxlength="254"></label><label>Full name<input name="name" required maxlength="100"></label>';
export async function enroll(db, user) {
  const snap = await getDocFromServer(doc(db, "approvals", user.email));
  const a = snap.data();
  if (!a?.enabled) return false;
  const school = (await getDocFromServer(doc(db, "schools", a.school))).data();
  if (school?.status !== "active" || school.expiresAt.toMillis() <= Date.now())
    throw Error(
      "Your school's subscription is inactive or has expired. Contact your school or the Chayya LMS owner.",
    );
  const { email, name, school: schoolId, section, role } = a;
  try {
    await setDoc(doc(db, "campusMembers", user.uid), {
      email,
      name,
      school: schoolId,
      section,
      role,
    });
  } catch (e) {
    // An existing membership is immutable here. The owner must handle transfers.
    if (e.code !== "permission-denied") throw e;
  }
  return true;
}

export async function requestAccess(db, user, shell, logout) {
  const old = (
    await getDocFromServer(doc(db, "schoolRequests", user.uid))
  ).data();
  shell(
    "<h1>School access</h1><p>Your account needs the Chayya LMS owner’s approval.</p>" +
      (old
        ? '<p class="notice">Request received for ' +
          esc(old.institution) +
          ". The owner will review it and arrange your subscription.</p>"
        : '<form id="requestSchool"><label>Your name<input name="name" required maxlength="100"></label><label>School or college<input name="institution" required maxlength="160"></label><label>Message<textarea name="message" maxlength="1000" placeholder="Your role and how the owner can contact you"></textarea></label><button class="primary wide">Request access</button></form>') +
      '<p role="status"></p><button id="checkSchool" class="soft wide">Check approval</button><button id="outSchool" class="link wide">Sign out</button>',
  );
  document.querySelector("#outSchool").onclick = async () => {
    await logout();
    location.replace("/");
  };
  document.querySelector("#checkSchool").onclick = () => location.reload();
  const form = document.querySelector("#requestSchool");
  if (form)
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector("button");
      btn.disabled = true;
      try {
        const f = new FormData(form);
        await setDoc(doc(db, "schoolRequests", user.uid), {
          email: user.email,
          name: f.get("name").trim(),
          institution: f.get("institution").trim(),
          message: f.get("message").trim(),
          updated: serverTimestamp(),
        });
        await requestAccess(db, user, shell, logout);
      } catch (e) {
        document.querySelector("[role=status]").textContent = e.message;
        btn.disabled = false;
      }
    };
}

export async function ownerPortal(db, user, logout) {
  const root = document.querySelector("#root");
  document.title = "Owner · Chayya LMS";
  root.innerHTML =
    '<main class="owner"><header><h2>Chayya LMS · Owner</h2><div class="actions"><a href="/student#home">My workspace</a><button id="ownerOut" class="soft">Sign out</button></div></header><article><p>You approve institutions and people here. Record payments you have received separately. Dates use India time.</p><p id="ownerStatus" role="status"></p>' +
    '<section class="panel"><h2>School subscriptions</h2><form id="schoolForm"><input type="hidden" name="id"><div class="fields"><label>School or college name<input name="name" required maxlength="160"></label><label>Plan name<input name="plan" required maxlength="80" value="Annual"></label><label>Access<select name="status"><option value="pending">Pending payment / approval</option><option value="active">Active — payment confirmed</option><option value="suspended">Suspended</option></select></label><label>Access through<input type="date" name="expiry" required></label><label>Payment reference or note<input name="paymentNote" maxlength="300" placeholder="Receipt number or renewal note"></label></div><button class="primary">Save subscription</button> <button type="reset" class="soft">New school</button></form><div id="schoolList"></div></section>' +
    '<section class="panel"><h2>Approve a person</h2><p>Approve only an email verified with the school. Use the same class section for classmates and their lecturer. Canteen staff see orders from their assigned section.</p><form id="personForm"><div class="fields">' +
    fields +
    '<label>School<select name="school" required></select></label><label>Class section<input name="section" required pattern="[A-Za-z0-9_-]{1,27}" maxlength="27" placeholder="CSE-1A"></label><label>Role<select name="role"><option value="student">Student</option><option value="lecturer">Lecturer</option><option value="canteen">Canteen staff</option></select></label></div><button class="primary">Approve email</button></form><div id="approvalList"></div></section>' +
    '<section class="panel"><h2>Access requests</h2><button id="ownerRefresh" class="soft">Refresh lists</button><div id="requestList"></div></section><section class="panel"><h2>Subscription history</h2><div id="historyList"></div></section></article></main>';
  let schools = [],
    approvals = [];
  const status = (t) =>
    (document.querySelector("#ownerStatus").textContent = t);
  const q = (id) => document.querySelector("#" + id);
  const list = async (name) =>
    (await getDocs(collection(db, name))).docs.map((s) => ({
      id: s.id,
      ...s.data(),
    }));
  const india = (t) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(t.toDate());
  async function refresh() {
    const [ss, aa, rr, hh] = await Promise.all(
      ["schools", "approvals", "schoolRequests", "licenceHistory"].map(list),
    );
    schools = ss;
    approvals = aa;
    q("schoolList").innerHTML =
      ss
        .map(
          (s) =>
            '<div class="item"><div class="grow"><strong>' +
            esc(s.name) +
            "</strong><small>" +
            esc(s.plan) +
            " · " +
            (s.status === "active" && s.expiresAt.toMillis() <= Date.now()
              ? "expired"
              : esc(s.status)) +
            " · through " +
            esc(india(s.expiresAt)) +
            '</small></div><button class="soft" data-edit-school="' +
            s.id +
            '">Edit / renew</button></div>',
        )
        .join("") ||
      "<p>No schools yet. Create the first subscription above.</p>";
    q("personForm").elements.school.innerHTML = ss
      .map((s) => '<option value="' + s.id + '">' + esc(s.name) + "</option>")
      .join("");
    q("approvalList").innerHTML = aa
      .map(
        (a) =>
          '<div class="item"><div class="grow"><strong>' +
          esc(a.email) +
          "</strong><small>" +
          esc(ss.find((s) => s.id === a.school)?.name || a.school) +
          " · " +
          esc(a.role) +
          " · " +
          esc(a.section.slice(a.school.length + 1)) +
          " · " +
          (a.enabled ? "approved" : "revoked") +
          '</small></div><button class="soft" data-revoke="' +
          esc(a.email) +
          '" ' +
          (!a.enabled ? "disabled" : "") +
          ">Revoke</button></div>",
      )
      .join("");
    q("requestList").innerHTML =
      rr
        .map(
          (r) =>
            '<div class="item"><div class="grow"><strong>' +
            esc(r.institution) +
            "</strong><small>" +
            esc(r.name) +
            " · " +
            esc(r.email) +
            "\n" +
            esc(r.message) +
            '</small></div><button class="soft" data-use-request="' +
            esc(r.id) +
            '">Use details</button></div>',
        )
        .join("") || "<p>No access requests.</p>";
    q("requestList").onclick = (e) => {
      const id = e.target.closest("[data-use-request]")?.dataset.useRequest;
      const r = rr.find((r) => r.id === id);
      if (!r) return;
      q("personForm").elements.email.value = r.email;
      q("personForm").elements.name.value = r.name;
      q("schoolForm").elements.name.value = r.institution;
      q("schoolForm").scrollIntoView({ block: "center" });
      status(
        "Check payment, save the school's subscription, then approve this person's email.",
      );
    };
    q("historyList").innerHTML =
      hh
        .sort((a, b) => b.updated.toMillis() - a.updated.toMillis())
        .slice(0, 50)
        .map(
          (h) =>
            '<div class="item"><span>' +
            esc(ss.find((s) => s.id === h.school)?.name || h.school) +
            " · " +
            esc(h.action) +
            "<small>" +
            esc(h.updated.toDate().toLocaleString("en-IN")) +
            "</small></span></div>",
        )
        .join("") || "<p>No subscription changes yet.</p>";
  }
  async function run(button, fn) {
    button.disabled = true;
    status("Saving…");
    try {
      await fn();
      await refresh();
      status("Saved and confirmed.");
    } catch (e) {
      status(e.message);
    } finally {
      button.disabled = false;
    }
  }
  q("schoolForm").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements;
    run(e.submitter, async () => {
      const id = f.id.value || crypto.randomUUID(),
        expiresAt = Timestamp.fromDate(
          new Date(f.expiry.value + "T23:59:59.999+05:30"),
        );
      if (f.status.value === "active" && expiresAt.toMillis() <= Date.now())
        throw Error("Choose a future renewal date.");
      const batch = writeBatch(db);
      batch.set(doc(db, "schools", id), {
        name: f.name.value.trim(),
        plan: f.plan.value.trim(),
        status: f.status.value,
        expiresAt,
        paymentNote: f.paymentNote.value.trim(),
        updated: serverTimestamp(),
      });
      batch.set(doc(collection(db, "licenceHistory")), {
        school: id,
        action:
          f.status.value +
          " · " +
          f.plan.value.trim() +
          " · through " +
          f.expiry.value,
        updated: serverTimestamp(),
      });
      await batch.commit();
      f.id.value = id;
    });
  };
  q("schoolList").onclick = (e) => {
    const s = schools.find(
      (s) =>
        s.id === e.target.closest("[data-edit-school]")?.dataset.editSchool,
    );
    if (!s) return;
    const f = q("schoolForm").elements;
    for (const k of ["id", "name", "plan", "status", "paymentNote"])
      f[k].value = s[k];
    f.expiry.value = india(s.expiresAt);
    q("schoolForm").scrollIntoView({ block: "center" });
  };
  q("personForm").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements;
    run(e.submitter, async () => {
      const email = f.email.value.trim().toLowerCase(),
        school = f.school.value,
        section = school + "_" + f.section.value;
      if (email === user.email)
        throw Error("Your founder account keeps its existing owner access.");
      const previous = approvals.find((a) => a.email === email);
      if (
        previous &&
        (previous.school !== school ||
          previous.section !== section ||
          previous.role !== f.role.value ||
          previous.name !== f.name.value.trim())
      )
        throw Error(
          "This email already belongs to a workspace. Revoke it and use a separate email for a different workspace.",
        );
      const sectionRef = doc(db, "sections", section),
        existing = await getDocFromServer(sectionRef);
      if (!existing.exists())
        await setDoc(sectionRef, {
          school,
          label: f.section.value,
          updated: serverTimestamp(),
        });
      await setDoc(doc(db, "approvals", email), {
        email,
        name: f.name.value.trim(),
        school,
        section,
        role: f.role.value,
        enabled: true,
        updated: serverTimestamp(),
      });
    });
  };
  q("approvalList").onclick = (e) => {
    const email = e.target.closest("[data-revoke]")?.dataset.revoke;
    const a = approvals.find((a) => a.email === email);
    if (!a) return;
    run(e.target, () =>
      setDoc(doc(db, "approvals", email), {
        ...(({ id, ...rest }) => rest)(a),
        enabled: false,
        updated: serverTimestamp(),
      }),
    );
  };
  q("ownerRefresh").onclick = (e) => run(e.target, async () => {});
  q("ownerOut").onclick = async () => {
    await logout();
    location.replace("/");
  };
  await refresh();
}
