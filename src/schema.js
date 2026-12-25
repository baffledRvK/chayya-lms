import { z } from "zod";
export const id = z.uuid();
const line = z.string().trim().min(1).max(120),
  short = z.string().trim().max(120).default(""),
  note = z.string().trim().max(5000).default("");
export const date = z.iso.date(),
  time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  num = z.number().nonnegative().max(10000000),
  count = num.int(),
  money = num.multipleOf(0.01);
const day = count.max(6),
  sem = count.min(1).max(12),
  email = z.email().max(190).toLowerCase(),
  pass = z.string().min(12).max(128);
export const credentials = z.strictObject({ email, password: pass });
export const signup = credentials.extend({
  name: line,
  usn: line,
  university: id,
});
export const fmt = z.strictObject,
  roles = z.enum([
    "student",
    "lecturer",
    "mentor",
    "canteen",
    "admin",
    "management",
    "librarian",
    "lab",
    "placement",
    "examiner",
    "coordinator",
    "alumni",
    "super",
  ]);
const period = { day, start: time, end: time, subject: line, room: short };
const lecture = fmt(period).refine((x) => x.end > x.start, {
  message: "End time must follow start time",
});
const exam = fmt({
  subject: line,
  name: line,
  date,
  time,
  room: short,
  max: num.positive(),
});
const tag = z.enum([
  "Food",
  "Transport",
  "Books",
  "Housing",
  "Subscriptions",
  "Fun",
  "Other",
]);
const toggle = fmt({ name: line, done: z.boolean() });
export const personal = {
  dayflow: fmt({
    snapshot: z
      .string()
      .max(1000000)
      .refine((s) => {
        try {
          const x = JSON.parse(s);
          return (
            x.version === 1 &&
            x.settings &&
            ["tasks", "notes", "school", "routines", "reminders"].every((k) =>
              Array.isArray(x[k]),
            )
          );
        } catch {
          return false;
        }
      }),
  }),
  notebook: fmt({
    title: line,
    pages: z.array(z.string().max(30000)).min(1).max(50),
  }),
  profile: fmt({
    name: line,
    branch: short,
    sem,
    contact: short,
    dark: z.boolean(),
    breaks: z.boolean(),
  }),
  task: fmt({
    title: line,
    subject: short,
    due: date.or(z.literal("")),
    priority: z.enum(["Low", "Medium", "High"]),
    minutes: count.max(1440),
    done: z.boolean(),
    source: short,
  }),
  lesson: fmt({
    ...period,
    course: short,
    teacher: short,
    color: z.string().regex(/^#[a-f0-9]{6}$/i),
  }).refine((x) => x.end > x.start),
  attendance: fmt({
    subject: line,
    attended: count,
    total: count.positive(),
  }).refine((x) => x.attended <= x.total),
  exam: exam
    .extend({ score: num.nullable() })
    .refine((x) => x.score === null || x.score <= x.max),
  grade: fmt({
    subject: line,
    sem,
    credits: num.positive().max(100),
    points: num.max(10),
  }),
  goal: fmt({ target: num.max(10), remaining: num.max(1000) }),
  focus: fmt({ date, minutes: count.positive().max(240) }),
  budget: fmt({ income: money, limit: money }),
  entry: fmt({
    category: tag,
    type: z.enum(["Expense", "Income"]),
    amount: money.positive(),
    date,
    note,
  }),
  saving: fmt({
    name: line,
    target: money.positive(),
    current: money,
    date: date.or(z.literal("")),
  }),
  metro: fmt({ name: line, low: money, expiry: date.or(z.literal("")) }),
  trip: fmt({
    type: z.enum(["Top up", "Trip"]),
    amount: money.positive(),
    date,
    note,
  }),
  alarm: fmt({
    name: line,
    time,
    repeat: z.enum(["Daily", "Weekdays", "Weekends"]),
    enabled: z.boolean(),
  }),
  routine: fmt({ name: line, steps: z.array(toggle).max(80) }),
  habit: fmt({ name: line, days: z.array(date).max(5000) }),
  grocery: toggle,
  mood: fmt({ date, mood: count.min(1).max(5), energy: count.min(1).max(5) }),
  note: fmt({ title: line, tags: short, note }),
  place: fmt({ name: line, note }),
  contact: fmt({
    name: line,
    role: z.enum(["Mentor", "Lecturer", "Staff"]),
    dept: short,
    subject: short,
    email: email.or(z.literal("")),
    phone: short,
    room: short,
    hours: short,
  }),
  meeting: fmt({ name: line, date, time, note }),
  location: fmt({
    floor: count.max(4),
    spot: z.enum(["Stairs", "Centre", "East"]),
  }),
  chat: fmt({ question: line, reply: note }),
  deck: fmt({
    title: line,
    cards: z
      .array(fmt({ question: line, answer: note }))
      .min(1)
      .max(40),
  }),
  read: fmt({
    until: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  }),
};
export const single = [
  "profile",
  "goal",
  "budget",
  "metro",
  "location",
  "read",
  "dayflow",
];
export const shared = {
  timetable: lecture,
  assessment: exam,
  item: fmt({
    name: line,
    category: line,
    price: money.positive(),
    stock: count.max(9999),
    discount: count.max(100),
    offer: short,
    date: date.or(z.literal("")),
    meal: z.enum(["Any time", "Breakfast", "Lunch", "Evening"]),
    opens: time,
    closes: time,
    sold: z.boolean(),
    photo: id.nullable(),
  }).refine((x) => x.opens < x.closes),
  event: fmt({
    title: line,
    date,
    time,
    room: line,
    note,
    capacity: count.positive(),
    price: money,
  }),
  club: fmt({ name: line, note }),
  book: fmt({ title: line, author: line, copies: count.positive() }),
  announcement: fmt({ title: line, note }),
  listing: fmt({
    title: line,
    note,
    price: money,
    contact: line,
    sold: z.boolean(),
  }),
  appointment: fmt({ lecturer: id, date, time, topic: line, note }),
};
export const access = {
  timetable: ["lecturer"],
  assessment: ["lecturer", "examiner"],
  item: ["canteen"],
  event: ["admin", "coordinator"],
  club: ["admin", "coordinator"],
  book: ["admin", "librarian"],
  announcement: ["admin", "lecturer", "placement", "coordinator"],
  listing: ["student"],
  appointment: ["student"],
};
export const academic = fmt({
  subject: line,
  date,
  exam: short,
  max: num.positive(),
  rows: z
    .array(fmt({ student: id, value: z.union([z.boolean(), num]) }))
    .min(1)
    .max(500),
});
export const order = fmt({
  key: id,
  pickup: z.iso.datetime(),
  lines: z
    .array(fmt({ item: id, quantity: count.min(1).max(30), version: count }))
    .min(1)
    .max(30),
});
export const school = fmt({
  name: line,
  colour: z.string().regex(/^#[0-9a-f]{6}$/i),
  plan: z.enum(["Pilot", "Campus", "Institution"]),
  commission: count.max(30),
});
export const restore = z
  .array(fmt({ kind: z.enum(Object.keys(personal)), body: z.unknown() }))
  .max(3000);
