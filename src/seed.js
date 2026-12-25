const randomUUID = () => crypto.randomUUID();
export function seed(d) {
  const realm = randomUUID(),
    school = d.school(realm, {
      name: "Demo University",
      plan: "Pilot",
      commission: 4,
      colour: "#6648dc",
    });
  const person = (name, usn, role) => ({
    school,
    id: d.account(school, realm + usn + "@example.invalid", name, usn, role),
  });
  const student = person("Rohan", "CS-101", "student"),
    lecturer = person("Dr. Meera Rao", "FAC-1", "lecturer"),
    admin = person("Campus office", "UNI-1", "admin");
  person("Kitchen team", "FOOD-1", "canteen");
  person("Platform owner", "CL-1", "super");
  const mentor = person("Prof. Maya Sen", "FAC-2", "mentor");
  d.put(mentor, "mentee", { student: student.id });
  const classId = d.put(lecturer, "classroom", {
    title: "Data Structures",
    section: "CS · A",
    students: [student.id],
  });
  d.put(lecturer, "quiz", {
    classId,
    title: "Stack basics · practice",
    minutes: 5,
    questions: [
      {
        prompt: "Which item does pop remove from a stack?",
        options: ["Top", "Bottom", "A random item"],
        answer: 0,
      },
      {
        prompt: "Which structure normally supports breadth-first search?",
        options: ["Stack", "Queue"],
        answer: 1,
      },
    ],
  });
  d.put(lecturer, "material", {
    classId,
    title: "Stacks and queues",
    file: null,
    pages: [
      "A stack follows the last in, first out rule. Push adds an element to the top. Pop removes the top element.",
      "A queue uses first in, first out ordering. Breadth-first search uses a queue.",
    ],
  });
  person("Asha Nair", "CS-102", "student");
  const now = new Date(),
    day = now.getDay();
  const date = (n) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() + n);
    return new Date(+dt - dt.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  };
  d.put(lecturer, "assignment", {
    classId,
    title: "Stack trace · practice",
    instructions:
      "Push 4 and 9 onto an empty stack. Explain which number pop returns and why.",
    rubric: "One mark for the result and one for the explanation.",
    due: date(2),
    time: "18:00",
    max: 2,
  });
  const add = (k, v) => d.put(student, k, v);
  add("profile", {
    name: "Rohan",
    branch: "Computer Science",
    sem: 3,
    contact: "",
    dark: false,
    breaks: false,
  });
  const courses = [
    "Data Structures",
    "Engineering Mathematics",
    "Web Technology",
    "Digital Electronics",
  ];
  courses.forEach((subject, i) => {
    const [start, end, room] = [
      ["09:00", "10:00", "F-305"],
      ["10:15", "11:15", "F-407"],
      ["13:00", "14:30", "Web Tech Lab"],
      ["15:00", "16:00", "F-214"],
    ][i];
    d.put(lecturer, "timetable", { day, start, end, room, subject });
    add("attendance", {
      subject,
      attended: [23, 18, 20, 22][i],
      total: [25, 24, 22, 24][i],
    });
    add("grade", {
      subject,
      sem: 2,
      credits: [4, 3, 2, 1][i],
      points: [9, 8, 9, 8][i],
    });
  });
  d.put(lecturer, "assessment", {
    name: "CIE 2",
    date: date(4),
    time: "11:00",
    room: "F-407",
    subject: courses[1],
    max: 50,
  });
  [
    "Finish lab record",
    "Submit wireframes",
    "Solve problem set 4",
    "Revise binary trees",
  ].forEach((title, i) =>
    add("task", {
      title,
      subject: courses[3 - i],
      priority: ["Low", "Medium", "High", "High"][i],
      due: date([4, 2, 1, 0][i]),
      done: false,
      minutes: 45,
      source: "",
    }),
  );
  [25, 50, 25, 75, 50, 25, 50].forEach((minutes, i) =>
    add("focus", { date: date(i - 6), minutes }),
  );
  add("budget", { income: 12000, limit: 8000 });
  add("entry", {
    type: "Expense",
    amount: 85,
    category: "Food",
    date: date(0),
    note: "Lunch",
  });
  add("trip", {
    type: "Top up",
    amount: 240,
    date: date(0),
    note: "Sample balance",
  });
  add("routine", {
    name: "Before class",
    steps: [
      { name: "Pack charger", done: false },
      { name: "Review notes", done: false },
    ],
  });
  add("habit", { name: "Read for 20 minutes", days: [] });
  add("note", {
    title: "Revision cards",
    tags: "DSA",
    note: "A stack follows last in, first out. A queue follows first in, first out. Binary search needs sorted input.",
  });
  add("contact", {
    name: "Dr. Meera Rao",
    role: "Mentor",
    email: "mentor@example.invalid",
    dept: "Computer Science",
    room: "F-315",
    hours: "Mon & Wed, 2–4 pm",
    subject: "Web Technology",
    phone: "",
  });
  d.put(admin, "event", {
    title: "Design club meetup",
    date: date(2),
    time: "16:00",
    room: "Student centre",
    capacity: 30,
    price: 0,
    note: "Bring a sketchbook and a project idea.",
  });
  d.put(admin, "announcement", {
    title: "Library hours extended",
    note: "The reading room stays open until 9 pm this week.",
  });
  d.put(admin, "club", {
    name: "Robotics Club",
    note: "Build sessions on Friday afternoons.",
  });
  d.put(admin, "book", {
    title: "The Design of Everyday Things",
    author: "Don Norman",
    copies: 2,
  });
  return student.id;
}
