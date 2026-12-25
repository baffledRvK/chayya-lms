import { routeTo, tours } from "./panorama.js";
import {
  fileURL,
  actions,
  state,
  $,
  icon,
  btn,
  go,
  card,
  dialog,
  field,
  empty,
  edit,
  del,
  rows,
  row,
  first,
  list,
  item,
  esc,
  api,
  write,
  mutate,
  upload,
  toast,
  date,
  localDate,
  confirm,
} from "./ui.js";
import { plan } from "./academic.js";
const knowledge = [
  [
    /recurs/i,
    "Recursion solves a problem through smaller copies of itself. Start with a base case, then reduce the input with each call.",
  ],
  [
    /stack/i,
    "A stack is last in, first out. Push adds a value and pop removes the most recent one.",
  ],
  [
    /queue/i,
    "A queue is first in, first out. Think of people waiting at the counter.",
  ],
  [
    /linked list/i,
    "Each node stores a value and a reference to the next node. Searching can take O(n).",
  ],
  [
    /array/i,
    "An array stores indexed elements. You can read an element directly by its index.",
  ],
  [
    /binary search/i,
    "For a sorted array, compare the target to the middle value. Discard half of the remaining range each time. This takes O(log n).",
  ],
  [
    /sort/i,
    "Merge sort splits a list in half, sorts the halves and merges them in O(n log n) time.",
  ],
  [
    /complexity|big o/i,
    "Big O describes an upper bound on growth. A single loop over n items takes O(n) time.",
  ],
  [
    /tree/i,
    "A binary search tree keeps smaller values on the left and larger values on the right.",
  ],
  [
    /graph|bfs|dfs/i,
    "Breadth-first search uses a queue to explore by distance. Depth-first search follows one branch before backtracking.",
  ],
  [
    /hash table/i,
    "A hash table maps a key to an index and resolves collisions when multiple keys share a slot.",
  ],
  [
    /sql|joins?/i,
    "An INNER JOIN returns matched rows. A LEFT JOIN also keeps unmatched rows from the left table.",
  ],
  [
    /normalization/i,
    "Database normalization reduces duplicated information by keeping each fact in the appropriate table.",
  ],
  [
    /oop/i,
    "Object-oriented programming combines data and behavior. Its core concepts include encapsulation, inheritance, polymorphism and abstraction.",
  ],
  [
    /dom|javascript|html|css/i,
    "HTML describes the page structure, CSS its appearance and JavaScript its behavior. The DOM represents its elements as a tree.",
  ],
  [
    /pointer/i,
    "A pointer holds a memory address. In C, &x takes an address and *p reads the value there.",
  ],
  [
    /matri|determinant/i,
    "For a 2 × 2 matrix with rows (a,b) and (c,d), the determinant is ad − bc.",
  ],
  [
    /integral|calculus|derivative/i,
    "The derivative of xⁿ is n·xⁿ⁻¹. For example the derivative of x³ is 3x².",
  ],
  [
    /probability/i,
    "For equally likely outcomes, divide the number of favorable outcomes by the total number of outcomes.",
  ],
  [
    /joke/i,
    "Why did the student bring a ladder to class? To study higher mathematics.",
  ],
  [
    /tip|motivat|stress|focus/i,
    "Choose one small task and set a 25-minute timer. Then close your notes and explain the main idea in your own words.",
  ],
  [
    /^(hi|hello|hey|how are you)/i,
    "Hello! I can plan your day, explain engineering concepts and work through arithmetic.",
  ],
];
function calculate(source) {
  const s = source.replace(/\s/g, "").replace(/[×x]/g, "*").replace(/÷/g, "/");
  let i = 0;
  const precedence = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };
  function parse(min) {
    let a;
    if (s[i] === "(") {
      i++;
      a = parse(1);
      if (s[i++] !== ")") throw Error();
    } else if (s[i] === "-") {
      i++;
      a = -parse(3);
    } else {
      const num = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/)?.[0];
      if (!num) throw Error();
      i += num.length;
      a = Number(num);
    }
    while (precedence[s[i]] >= min) {
      const op = s[i++],
        b = parse(precedence[op] + (op === "^" ? 0 : 1));
      a =
        op === "+"
          ? a + b
          : op === "-"
            ? a - b
            : op === "*"
              ? a * b
              : op === "/"
                ? a / b
                : op === "%"
                  ? a % b
                  : a ** b;
    }
    return a;
  }
  const n = parse(1);
  if (i !== s.length || !Number.isFinite(n)) throw Error();
  return String(+n.toFixed(8));
}
function answer(q) {
  const math = q.match(/[\d(.-][\d\s().+*/x×÷^%\-]*[\d)]/);
  if (math && /[+*/x×÷^%\-]/.test(math[0]))
    try {
      return math[0] + " = " + calculate(math[0]);
    } catch {}
  return (
    plan(q) ||
    knowledge.find(([r]) => r.test(q))?.[1] ||
    "I don’t have that topic in the local study guide. Try a study plan, a question on recursion, or use your notes to create flashcards."
  );
}
actions.ask = async (q) => {
  const question = (q || $("#question").value).trim();
  if (!question) return;
  await write("chat", { question, reply: answer(question).slice(0, 5000) });
  $("#question").focus();
};
actions.wiki = () => {
  const q = $("#question").value.trim();
  if (q)
    window.open(
      "https://en.wikipedia.org/wiki/Special:Search?search=" +
        encodeURIComponent(q),
      "_blank",
      "noopener,noreferrer",
    );
  else toast("Enter a topic first.");
};
actions.clearChat = () =>
  confirm(
    "Clear conversation?",
    "This removes all saved questions and replies.",
    () => mutate("clear-chat", {}),
  );
actions.upload = () =>
  dialog(
    "Add files",
    field("tag", "Subject", "text", "", false) +
      '<input type="file" name="files" required multiple accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.xls,.xlsx,.png,.jpg,.jpeg">',
    async (f, form) => {
      for (const file of form.elements.files.files) await upload(file, f.tag);
      await state.refresh();
    },
    "Save files",
  );
actions.rmfile = (id) =>
  confirm("Remove file?", "This removes your saved copy.", () =>
    mutate("remove-file", { id }),
  );
export function review(title, text) {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.length > 15 && s.length < 550);
  const cards = [];
  for (const sentence of sentences) {
    const words = sentence.match(/[a-zA-Z]{3,}/g) || [];
    const subject = sentence.match(
      /^(?:an? |the )?([A-Za-z]{3,}(?: [A-Za-z]{3,})?) (?=follows|needs|uses|means|describes|refers|is|are|can|has|stores|requires|helps|works)\b/i,
    );
    const keyword =
      subject?.[1] ||
      words
        .filter(
          (w) =>
            !/^(the|and|with|follows|needs|should|from|their|these|first|there|that|which|when|before|after|this|using|about)$/i.test(
              w,
            ),
        )
        .sort((a, b) => b.length - a.length)[0];
    if (
      keyword &&
      sentence.length < 118 &&
      !cards.some((x) => x.answer === keyword)
    )
      cards.push({
        question: sentence.replace(keyword, "_____"),
        answer: keyword,
      });
    if (cards.length === 12) break;
  }
  dialog(
    "Study · " + title,
    "<p>Extracted highlights</p><p>" +
      esc(
        sentences.slice(0, 4).join(" ") ||
          text.slice(0, 600) ||
          "No readable text. Scanned pages need OCR.",
      ) +
      "</p>" +
      (cards.length
        ? "<h3>" +
          cards.length +
          " practice cards</h3>" +
          cards.map((c) => item(c.question, c.answer)).join("")
        : empty("Short sentences with distinct keywords work best.")),
    cards.length
      ? () => write("deck", { title: title.slice(0, 120), cards })
      : null,
    "Save cards & quiz",
  );
}
actions.cards = (id) => {
  const x = row("note", id);
  review(x.title, x.note);
};
actions.analyse = async (id) => {
  const x = row("file", id),
    res = await fetch(fileURL(id));
  if (!res.ok) throw Error("File unavailable.");
  review(x.name, (await extractPages(await res.blob(), x.name)).join(" "));
};
export async function extractPages(file, name = file.name) {
  if (/\.txt$/i.test(name)) return [(await file.text()).slice(0, 30000)];
  toast("Reading text on this device…");
  const pdf = await import("/pdf.min.mjs");
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const task = pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  });
  const doc = await task.promise;
  let remaining = 40000;
  const pages = [];
  try {
    for (let i = 1; i <= Math.min(doc.numPages, 20) && remaining > 0; i++) {
      const page = await doc.getPage(i);
      const text = (await page.getTextContent()).items
        .map((t) => t.str)
        .join(" ")
        .slice(0, Math.min(remaining, 30000));
      pages.push(text);
      remaining -= text.length;
    }
  } finally {
    await task.destroy();
  }
  return pages;
}
actions.play = (id, quiz) => {
  const deck = row("deck", id);
  let i = 0,
    score = 0;
  function next() {
    const c = deck.cards[i];
    if (!c)
      return dialog(
        "Finished",
        quiz ? "Score " + score + " / " + i : "Reviewed " + i + " cards.",
      );
    dialog(
      "Card " + (i + 1) + " of " + deck.cards.length,
      "<h3>" +
        esc(c.question) +
        "</h3>" +
        (quiz
          ? field("answer", "Your answer")
          : "<details><summary>Reveal answer</summary><p>" +
            esc(c.answer) +
            "</p></details>"),
      (f) => {
        if (quiz) {
          const good = f.answer.trim().toLowerCase() === c.answer.toLowerCase();
          if (good) score++;
          return dialog(
            good ? "Correct" : "Try this one again later",
            esc(c.answer),
            () => {
              i++;
              next();
            },
            "Next",
          );
        }
        i++;
        next();
      },
      quiz ? "Check answer" : "Next",
    );
  }
  next();
};

let floor = 3,
  hit = "",
  google = "Classroom";
actions.floor = (f) => {
  floor = +f;
  hit = "";
  state.render();
};
actions.setPosition = (n, spot) => {
  floor = n;
  return write("location", { floor, spot }, first("location"));
};
actions.locate = () =>
  dialog(
    "Set my position",
    field("floor", "Floor", [0, 1, 2, 3, 4], floor) +
      field("spot", "Nearest landmark", ["Stairs", "Centre", "East"]),
    async (f) => {
      floor = +f.floor;
      await write("location", { floor, spot: f.spot }, first("location"));
    },
  );
actions.find = () => {
  const q = $("#room").value.trim().toLowerCase().replace(/^f-?/, "");
  if (q === "canteen")
    return toast("Canteen directions need a verified campus map.");
  if (/^[0-4](0[5-9]|1[0-9]|2[0-4])$/.test(q)) {
    floor = +q[0];
    hit = q;
  } else {
    hit =
      q &&
      ["PC Lab", "Web Tech Lab", "BEEE Lab", "EC Lab"].find((x) =>
        x.toLowerCase().includes(q),
      );
    if (!hit) return toast("Try room 407 or Web Tech Lab.");
  }
  state.render();
};
actions.google = (t) => {
  google = t;
  state.render();
};
actions.importTask = async () => {
  if (rows("task").some((t) => t.source === "sample-lab"))
    return toast("Already imported.");
  await write("task", {
    title: "Sample lab submission",
    subject: "Web Technology",
    priority: "Medium",
    due: localDate(new Date(Date.now() + 86400000)).slice(0, 10),
    minutes: 45,
    source: "sample-lab",
    done: false,
  });
  toast("Added to Study hub");
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "question")
    $("#askBtn button").click();
  if (e.key === "Enter" && e.target.id === "room") actions.find();
});
export function learning(p) {
  if (p === "workspace")
    return card(
      "Academic integrations",
      '<p class="notice">Local sample only. <a href="https://campus-life-independent.web.app/#workspace">Open the online Google tools</a> with an approved account.</p><div class="tabs">' +
        ["Classroom", "Gmail", "Calendar"]
          .map((t) => btn("google:" + t, t, t === google ? "primary" : "bare"))
          .join("") +
        "</div>" +
        (google === "Classroom"
          ? item(
              "Sample lab submission",
              "Web Technology · tomorrow",
              btn("importTask", "Copy to tasks"),
            ) + item("Sample announcement", "Lab moved to F-315")
          : google === "Gmail"
            ? item(
                "Sample inbox · Project deadline",
                "Course office · Submit by Friday",
              )
            : item("Sample meeting · Design review", "Tomorrow at 2 pm")),
    );
  if (p === "files")
    return (
      card(
        "My files",
        "<p>Saved in your " +
          (state.device
            ? "offline practice app"
            : "account on this local server") +
          '. Up to 5 MB each. Text extraction uses the first 20 PDF pages, up to 40,000 characters.</p><input id="filter" placeholder="Search by filename or subject" aria-label="Search files">' +
          list("file", (x) =>
            item(
              x.name,
              x.tag + " · " + Math.ceil(x.size / 1024) + " KB",
              (/\.(pdf|txt)$/i.test(x.name)
                ? btn("analyse:" + x.id, "Study")
                : "") +
                '<a href="' +
                fileURL(x.id) +
                '" download>Download</a>' +
                btn("rmfile:" + x.id, "Delete", "bare"),
            ),
          ),
        btn("upload", "Add files", "primary"),
      ) + decks()
    );
  if (p === "map") {
    if (state.me.role === "admin") return tours();
    const pos = first("location"),
      rooms = Array.from(
        { length: 20 },
        (_, i) => floor + String(i + 5).padStart(2, "0"),
      );
    return (
      card(
        "F Block · sample layout",
        '<p>Use this example to explore room directions. Confirm the actual layout on campus.</p><div class="actions"><input id="room" placeholder="407 or PC Lab" aria-label="Room number">' +
          btn("find", "Find", "primary") +
          '</div><div class="tabs">' +
          [0, 1, 2, 3, 4]
            .map((f) =>
              btn("floor:" + f, "Floor " + f, f === floor ? "primary" : "bare"),
            )
            .join("") +
          '</div><div class="rooms">' +
          [
            ...rooms.slice(0, 10),
            "Stairs",
            "Centre",
            "East",
            ...rooms.slice(10),
            "PC Lab",
            "Web Tech Lab",
            "BEEE Lab",
            "EC Lab",
          ]
            .map(
              (r, i) =>
                '<span class="' +
                (i >= 10 && i <= 12 ? "corridor " : "") +
                (r === hit ? "hit" : "") +
                '">' +
                r +
                (r === pos.spot && pos.floor === floor ? " • You" : "") +
                "</span>",
            )
            .join("") +
          "</div>" +
          (hit
            ? "<p>Floor " +
              floor +
              " · " +
              hit +
              " · " +
              esc(routeTo(floor, hit)) +
              "</p>"
            : ""),
        btn("locate", "Set position") + btn("floorCopy:" + floor, "Save floor"),
      ) + tours()
    );
  }
  return (
    card(
      "Study guide",
      '<p>Local answers from your planner and a built-in topic list. Live AI is off.</p><div class="tabs">' +
        [
          "Plan my day",
          "Attendance",
          "CGPA",
          "Exams",
          "My classes",
          "Recursion",
        ]
          .map((s) => btn("ask:" + s, s))
          .join("") +
        '</div><div class="actions"><input maxlength="120" id="question" placeholder="Try 24 × 7 or explain SQL joins" aria-label="Question"><span id="askBtn">' +
        btn("ask", "Ask", "primary") +
        "</span>" +
        btn("wiki", "Search Wikipedia ↗", "link") +
        "</div>" +
        list(
          "chat",
          (x) => item(x.question, x.reply),
          "Your questions will appear here.",
        ),
      rows("chat").length ? btn("clearChat", "Clear chat", "link") : "",
    ) + decks()
  );
}
function decks() {
  return card(
    "Flashcards & quizzes",
    list(
      "deck",
      (x) =>
        item(
          x.title,
          x.cards.length + " cards",
          btn("play:" + x.id, "Review") +
            btn("play:" + x.id + ":quiz", "Quiz") +
            del("deck", x),
        ),
      "Open Notes or Files and select Study to create cards.",
    ),
    go("notes", "My notes"),
  );
}
