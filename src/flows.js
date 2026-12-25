import { z } from "zod";
import { id, date, time, roles, num, fmt } from "./schema.js";
const text = (n) => z.string().trim().min(1).max(n),
  title = text(120),
  note = text(5000),
  doc = text(60000);
const file = id.nullable().default(null),
  number = num.int();
const ensure = (value, status = 403, message = "Access denied.") => {
  if (!value) throw Object.assign(Error(message), { status });
};
const check = (ok, msg = "Check the details.") => ensure(ok, 400, msg);
const current = (value) =>
  ensure(value, 409, "This version has changed. Reload and try again.");
export function roster(d, u) {
  const classes = new Set(
    d
      .list(u.school, "classroom")
      .filter((x) =>
        u.role === "lecturer"
          ? x.owner === u.id
          : u.role === "student" && x.body.students.includes(u.id),
      )
      .map((x) => x.id),
  );
  const pairs = d.list(u.school, "mentee");
  return {
    classes,
    mentees: new Set(
      pairs.filter((x) => x.owner === u.id).map((x) => x.body.student),
    ),
    mentors: new Set(
      pairs.filter((x) => x.body.student === u.id).map((x) => x.owner),
    ),
  };
}
export function canRead(x, u, ctx) {
  const y = x.body,
    own = x.owner === u.id,
    teacher = u.role === "lecturer";
  switch (x.kind) {
    case "quiz":
      if (!ctx.classes.has(y.classId)) return false;
      if (!teacher)
        y.questions = y.questions.map(({ answer, ...question }) => question);
      return true;
    case "attempt":
      if (!ctx.classes.has(y.classId) || (!teacher && !own)) return false;
      if (!y.finished && Date.now() >= y.end) y.finished = y.end;
      if (!y.finished && !teacher) delete y.score;
      return true;
    case "classroom":
      if (!ctx.classes.has(x.id)) return false;
      if (!teacher) delete y.students;
      return true;
    case "material":
    case "assignment":
    case "discussion":
      return ctx.classes.has(y.classId);
    case "draft":
      return own && ctx.classes.has(y.classId);
    case "submission":
      return ctx.classes.has(y.classId) && (teacher || own);
    case "evaluation":
      return (
        ctx.classes.has(y.classId) &&
        (teacher || (y.student === u.id && y.status !== "Draft"))
      );
    case "message":
      return own || y.to === u.id;
    case "mentee":
      return (
        (u.role === "mentor" && own) || y.student === u.id || u.role === "admin"
      );
    case "request":
      return own || u.role === "admin";
    case "booking":
      return own || ["admin", "lab", "librarian"].includes(u.role);
    case "application":
      return own || u.role === "placement";
    case "panorama":
      return y.published || u.role === "admin";
    default:
      return true;
  }
}
export function allowedFile(d, u, file) {
  if (!file || file.school !== u.school) return false;
  if (file.owner === u.id || file.photo === 1) return true;
  const ctx = roster(d, u);
  return ["material", "submission", "request", "panorama"].some((kind) =>
    d
      .list(u.school, kind)
      .some((x) => x.body.file === file.id && canRead(x, u, ctx)),
  );
}
export function flow(d, u, path, b) {
  const is = (...list) => ensure(list.includes(u.role));
  const list = (kind) => d.list(u.school, kind);
  ensure(
    d.one("SELECT count(*) n FROM docs WHERE owner=?", u.id).n < 3000,
    413,
    "Account limit reached.",
  );
  const get = (key, kind) => d.get(u, key, kind);
  const ctx = roster(d, u);
  const member = (uid) => {
    const x = d.one(
      "SELECT id,role,name FROM users WHERE id=? AND school=?",
      id.parse(uid),
      u.school,
    );
    ensure(x);
    return x;
  };
  function put(kind, body, old) {
    const key = d.put(u, kind, body, old);
    d.log(u, path, key);
    return { id: key };
  }
  function checkFile(file) {
    if (file)
      ensure(
        d.one(
          "SELECT 1 FROM files WHERE id=? AND school=? AND owner=? AND photo=0",
          file,
          u.school,
          u.id,
        ),
      );
  }
  function writable(record) {
    current(record.version === b.version);
    return record;
  }
  if (path === "quiz") {
    is("lecturer");
    const question = fmt({
      prompt: note,
      options: z.array(title).min(2).max(6),
      answer: number,
    });
    const x = fmt({
      classId: id,
      title,
      minutes: number.min(1).max(180),
      questions: z.array(question).min(1).max(60),
    }).parse(b);
    ensure(ctx.classes.has(x.classId));
    check(
      x.questions.every(
        (q) =>
          q.answer < q.options.length &&
          new Set(q.options).size === q.options.length,
      ),
    );
    return put("quiz", x);
  }
  if (path === "begin") {
    is("student");
    const quiz = get(b.id, "quiz");
    ensure(ctx.classes.has(quiz.body.classId));
    const active = list("attempt").find(
      (r) => r.owner === u.id && r.body.quiz === quiz.id,
    );
    if (active) return { id: active.id };
    return put("attempt", {
      quiz: quiz.id,
      classId: quiz.body.classId,
      end: Date.now() + quiz.body.minutes * 60000,
      answers: quiz.body.questions.map(() => null),
      score: 0,
      finished: 0,
    });
  }
  if (path === "answers") {
    is("student");
    const old = writable(get(b.id, "attempt"));
    ensure(old.owner === u.id && ctx.classes.has(old.body.classId));
    current(!old.body.finished && Date.now() < old.body.end);
    const quiz = get(old.body.quiz, "quiz").body;
    const answers = z
      .array(number.nullable())
      .length(quiz.questions.length)
      .parse(b.answers);
    check(
      answers.every(
        (v, i) => v === null || v < quiz.questions[i].options.length,
      ),
    );
    const score = answers.filter(
      (v, i) => v === quiz.questions[i].answer,
    ).length;
    return put(
      "attempt",
      {
        ...old.body,
        answers,
        score,
        finished: b.finish === true ? Date.now() : 0,
      },
      old,
    );
  }
  if (path === "panorama") {
    is("admin");
    const x = fmt({
      title,
      building: title,
      floor: number.max(99),
      file: id,
      published: z.boolean(),
      links: z.array(id).max(10),
    }).parse(b.body);
    checkFile(x.file);
    const photo = d.one("SELECT bytes FROM files WHERE id=?", x.file);
    check(
      photo.bytes[0] === 255 && photo.bytes[1] === 216,
      "A JPEG image is required.",
    );
    for (const target of x.links) get(target, "panorama");
    const old = b.id ? writable(get(b.id, "panorama")) : null;
    if (old) ensure(old.owner === u.id);
    return put("panorama", x, old);
  }
  if (path === "permissions") {
    is("admin", "super");
    ensure(u.realm === "local");
    const x = fmt({
      uid: id,
      extra: z.array(roles).max(12),
      suspended: z.boolean(),
    }).parse(b);
    const dest = member(x.uid);
    ensure(
      dest.id !== u.id &&
        dest.role !== "super" &&
        (u.role === "super" || dest.role !== "admin"),
    );
    ensure(
      x.extra.every(
        (r) => !["super", "admin", "student"].includes(r) && r !== dest.role,
      ),
    );
    d.run("DELETE FROM extra_roles WHERE uid=?", dest.id);
    for (const r of new Set(x.extra))
      d.run("INSERT INTO extra_roles VALUES(?,?)", dest.id, r);
    d.run(
      x.suspended
        ? "INSERT OR IGNORE INTO suspended VALUES(?)"
        : "DELETE FROM suspended WHERE uid=?",
      dest.id,
    );
    d.run("DELETE FROM sessions WHERE uid=?", dest.id);
    d.log(
      u,
      "permissions." +
        (x.suspended ? "suspend" : "update") +
        "." +
        x.extra.join(","),
      dest.id,
    );
    return {};
  }
  if (path === "mentee") {
    is("admin");
    const { mentor, student } = fmt({ mentor: id, student: id }).parse(b);
    ensure(
      member(student).role === "student" &&
        (member(mentor).role === "mentor" ||
          d.one(
            "SELECT 1 FROM extra_roles WHERE uid=? AND role='mentor'",
            mentor,
          )),
    );
    d.run(
      "DELETE FROM docs WHERE school=? AND kind='mentee' AND json_extract(body,'$.student')=?",
      u.school,
      student,
    );
    const key = d.put({ ...u, id: mentor }, "mentee", { student });
    d.log(u, "mentor.assign", key);
    return { id: key };
  }
  if (path === "classroom") {
    is("lecturer");
    const x = fmt({
      title,
      section: title,
      students: z.array(id).min(1).max(400),
    }).parse(b);
    ensure(x.students.every((k) => member(k).role === "student"));
    return put("classroom", x);
  }
  if (path === "enrolment") {
    is("lecturer");
    const old = writable(get(b.id, "classroom"));
    ensure(old.owner === u.id);
    const students = z.array(id).max(400).parse(b.students);
    ensure(students.every((k) => member(k).role === "student"));
    return put("classroom", { ...old.body, students }, old);
  }
  if (["assignment", "material", "discussion"].includes(path)) {
    if (path !== "discussion") is("lecturer");
    const x = {
      assignment: fmt({
        classId: id,
        title,
        instructions: note,
        due: date,
        time,
        max: num.positive(),
        rubric: z.string().max(3000).default(""),
      }),
      material: fmt({
        classId: id,
        title,
        file,
        pages: z.array(z.string().max(30000)).max(50),
      }),
      discussion: fmt({ classId: id, note }),
    }[path].parse(b);
    ensure(ctx.classes.has(x.classId));
    if (path === "material") {
      checkFile(x.file);
      check(x.file || x.pages.join("").trim());
      check(x.pages.join("").length <= 200000);
    }
    if (path === "discussion") x.name = u.name;
    return put(path, x);
  }
  if (path === "draft" || path === "submit") {
    is("student");
    const x = fmt({
      assignment: id,
      content: doc,
      file,
      version: number,
      attempt: number,
    }).parse(b);
    const a = get(x.assignment, "assignment").body;
    ensure(ctx.classes.has(a.classId));
    const own = (k) =>
      list(k).filter(
        (t) => t.body.assignment === x.assignment && t.owner === u.id,
      );
    const old = own("draft")[0],
      history = own("submission");
    // An interrupted response can cause the same private draft to be retried.
    if (
      path === "draft" &&
      old &&
      x.attempt === history.length &&
      x.version + 1 === old.version &&
      old.body.content === x.content &&
      old.body.file === x.file
    )
      return { id: old.id };
    current(x.attempt === history.length && x.version === (old?.version || 0));
    if (history.length)
      ensure(
        list("evaluation").some(
          (t) =>
            t.body.submission === history[0].id && t.body.status === "Returned",
        ),
        409,
        "Await the lecturer’s review before resubmitting.",
      );
    checkFile(x.file);
    const body = {
      assignment: x.assignment,
      classId: a.classId,
      content: x.content,
      file: x.file,
    };
    if (path === "draft") return put("draft", body, old);
    if (old) d.run("DELETE FROM docs WHERE id=?", old.id);
    return put("submission", {
      ...body,
      attempt: history.length + 1,
      late: Date.now() > +new Date(a.due + "T" + a.time),
    });
  }
  if (path === "evaluate") {
    is("lecturer");
    const x = fmt({
      submission: id,
      version: number,
      score: num,
      feedback: note,
      annotation: z.string().max(60000),
      status: z.enum(["Draft", "Returned", "Published"]),
    }).parse(b);
    const s = get(x.submission, "submission");
    ensure(ctx.classes.has(s.body.classId));
    const a = get(s.body.assignment, "assignment");
    ensure(a.owner === u.id);
    check(x.score <= a.body.max, "Score exceeds the assignment maximum.");
    const old = list("evaluation").find((t) => t.body.submission === s.id);
    current(
      x.version === (old?.version || 0) &&
        (!old || old.body.status === "Draft"),
    );
    delete x.version;
    return put(
      "evaluation",
      { ...x, student: s.owner, assignment: a.id, classId: a.body.classId },
      old,
    );
  }
  if (path === "message") {
    const x = fmt({ to: id, note }).parse(b);
    const dest = member(x.to);
    ensure(x.to !== u.id);
    const permitted =
      ctx.mentors.has(dest.id) ||
      ctx.mentees.has(dest.id) ||
      list("classroom").some(
        (t) =>
          ctx.classes.has(t.id) &&
          (t.owner === dest.id || t.body.students.includes(dest.id)),
      );
    ensure(permitted);
    return put("message", { ...x, name: u.name });
  }
  if (path === "request") {
    is("student");
    const x = fmt({
      type: z.enum([
        "Bonafide certificate",
        "Leave",
        "ID replacement",
        "Grievance",
        "Revaluation",
        "Fee receipt",
        "Verification",
        "No dues",
        "Wi-Fi",
        "Maintenance",
        "Accessibility",
        "Canteen feedback",
      ]),
      note,
      file,
    }).parse(b);
    checkFile(x.file);
    return put("request", {
      ...x,
      status: "Submitted",
      name: u.name,
      history: [],
    });
  }
  if (path === "resolve") {
    is("admin");
    const old = writable(get(b.id, "request"));
    const x = fmt({
      status: z.enum(["In review", "Approved", "Rejected", "Resolved"]),
      note,
    }).parse(b.body);
    current(["Submitted", "In review"].includes(old.body.status));
    return put(
      "request",
      {
        ...old.body,
        status: x.status,
        history: [...old.body.history, { ...x, at: Date.now() }],
      },
      old,
    );
  }
  if (path === "resource") {
    is("admin", "lab", "librarian");
    return put("resource", fmt({ title, room: title }).parse(b));
  }
  if (path === "booking") {
    is("student", "lecturer");
    const x = fmt({ target: id, date, start: time, end: time }).parse(b);
    get(x.target, "resource");
    check(x.start < x.end && +new Date(x.date + "T" + x.start) > Date.now());
    ensure(
      !list("booking").some(
        (t) =>
          t.body.target === x.target &&
          t.body.date === x.date &&
          x.start < t.body.end &&
          x.end > t.body.start,
      ),
      409,
      "This time is already booked.",
    );
    return put("booking", { ...x, name: u.name });
  }
  if (path === "cancel-booking") {
    const old = writable(get(b.id, "booking"));
    ensure(old.owner === u.id);
    d.run("DELETE FROM docs WHERE id=?", old.id);
    d.log(u, path, old.id);
    return {};
  }
  if (path === "opportunity") {
    is("placement");
    return put(
      "opportunity",
      fmt({ title, eligibility: note, due: date }).parse(b),
    );
  }
  if (path === "apply") {
    is("student");
    const x = fmt({ target: id, note }).parse(b);
    const t = get(x.target, "opportunity");
    check(
      Date.now() < +new Date(t.body.due + "T23:59:59"),
      "Applications have closed.",
    );
    current(
      !list("application").some(
        (t) => t.body.target === x.target && t.owner === u.id,
      ),
    );
    return put("application", { ...x, name: u.name, status: "Applied" });
  }
  if (path === "application") {
    is("placement");
    const old = writable(get(b.id, "application"));
    return put(
      "application",
      {
        ...old.body,
        status: z.enum(["Interview", "Selected", "Closed"]).parse(b.status),
      },
      old,
    );
  }
  ensure(false, 404);
}
