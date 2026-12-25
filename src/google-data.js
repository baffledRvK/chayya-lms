export const scopes = {
  Classroom: [
    "classroom.courses.readonly",
    "classroom.coursework.me.readonly",
    "classroom.announcements.readonly",
  ],
  Gmail: ["gmail.metadata"],
  Calendar: ["calendar.events.readonly"],
};
const format = (d) =>
  d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
export function dueDate(x) {
  const d = x.dueDate,
    t = x.dueTime;
  if (!d) return "";
  if (!t)
    return [
      d.year,
      String(d.month).padStart(2, "0"),
      String(d.day).padStart(2, "0"),
    ].join("-");
  const local = new Date(
    Date.UTC(d.year, d.month - 1, d.day, t.hours || 0, t.minutes || 0),
  );
  return new Date(+local - local.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export async function readGoogle(service, token, request = fetch) {
  if (!Object.hasOwn(scopes, service)) throw Error("Unknown service");
  async function get(path) {
    const r = await request("https://" + path, {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok)
      throw Object.assign(
        Error(
          r.status === 401
            ? "Session expired. Connect again."
            : r.status === 403
              ? "Access unavailable. Google terms, service activation or university approval may be required."
              : "Google could not load the data. Please retry.",
        ),
        { status: r.status },
      );
    return r.json();
  }
  if (service === "Gmail") {
    const url = "gmail.googleapis.com/gmail/v1/users/me/messages";
    const messages =
      (await get(url + "?maxResults=8&labelIds=INBOX&fields=messages(id)"))
        .messages || [];
    return Promise.all(
      messages.map(async (m) => {
        const x = await get(
          url +
            "/" +
            encodeURIComponent(m.id) +
            "?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date&fields=payload(headers)",
        );
        const h = (n) =>
          x.payload?.headers?.find((y) => y.name.toLowerCase() === n)?.value ||
          "";
        return {
          title: h("subject") || "No subject",
          detail: h("from") + " · " + h("date"),
        };
      }),
    );
  }
  if (service === "Calendar") {
    const events = await get(
      "www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=12&fields=items(summary,start)&timeMin=" +
        encodeURIComponent(new Date().toISOString()),
    );
    return (events.items || []).map((x) => ({
      title: x.summary || "Calendar event",
      detail: x.start.dateTime
        ? format(new Date(x.start.dateTime))
        : x.start.date,
    }));
  }
  const base = "classroom.googleapis.com/v1/courses";
  const courses =
    (
      await get(
        base +
          "?courseStates=ACTIVE&studentId=me&pageSize=10&fields=courses(id,name)",
      )
    ).courses || [];
  const groups = await Promise.all(
    courses.map(async (c) => {
      const root = base + "/" + encodeURIComponent(c.id);
      const [work, sub, news] = await Promise.all([
        get(
          root +
            "/courseWork?pageSize=30&fields=courseWork(id,title,dueDate,dueTime,maxPoints)",
        ),
        get(
          root +
            "/courseWork/-/studentSubmissions?userId=me&pageSize=100&fields=studentSubmissions(courseWorkId,state,assignedGrade)",
        ),
        get(root + "/announcements?pageSize=3&fields=announcements(text)"),
      ]);
      return [
        { title: c.name, detail: "Active course" },
        ...(work.courseWork || []).map((x) => {
          const s = sub.studentSubmissions?.find(
              (y) => y.courseWorkId === x.id,
            ),
            done = ["TURNED_IN", "RETURNED"].includes(s?.state),
            due = dueDate(x);
          return {
            title: x.title,
            detail: [
              c.name,
              due || "No deadline",
              done ? "Submitted" : "Pending",
              s?.assignedGrade != null
                ? s.assignedGrade + " / " + (x.maxPoints ?? "—")
                : "",
            ]
              .filter(Boolean)
              .join(" · "),
            task: done
              ? null
              : {
                  title: x.title.slice(0, 120),
                  subject: c.name.slice(0, 120),
                  priority: "Medium",
                  minutes: 45,
                  done: false,
                  due,
                  source: "classroom-" + c.id + "-" + x.id,
                },
          };
        }),
        ...(news.announcements || []).map((n) => ({
          title: c.name + " announcement",
          detail: n.text?.slice(0, 500),
        })),
      ];
    }),
  );
  return groups.flat();
}
