import {
  state,
  actions,
  $,
  rows,
  row,
  btn,
  badge,
  esc,
  dialog,
  field,
  item,
  api,
  mutate,
  toast,
} from "./ui.js";
export function quizzes(c) {
  const teacher = state.me.role === "lecturer";
  return (
    "<h3>Timed practice</h3>" +
    (teacher ? btn("quiz:" + c.id, "Publish quiz") : "") +
    rows("quiz")
      .filter((q) => q.classId === c.id)
      .map((q) => {
        const attempts = rows("attempt").filter((x) => x.quiz === q.id),
          mine = attempts[0];
        const detail = teacher
          ? ""
          : mine?.finished
            ? badge(mine.score + " / " + q.questions.length)
            : btn("attempt:" + q.id, mine ? "Resume" : "Start quiz");
        return (
          item(
            q.title,
            q.minutes + " min · " + q.questions.length + " questions",
            detail,
          ) +
          (teacher
            ? attempts
                .map((x) =>
                  item(
                    state.members.find((m) => m.id === x.owner)?.name ||
                      "Student",
                    x.finished ? "Submitted" : "In progress",
                    x.finished
                      ? badge(x.score + " / " + q.questions.length)
                      : "",
                  ),
                )
                .join("")
            : "")
        );
      })
      .join("")
  );
}
actions.quiz = (classId) =>
  dialog(
    "Publish timed practice",
    field("title", "Quiz title") +
      field("minutes", "Minutes", "number", 10) +
      "<p>One question per line. Separate the question, choices and correct choice number with a vertical bar. Use two to six choices.</p>" +
      field(
        "questions",
        "Questions",
        "area",
        "Which collection uses LIFO? | Stack | Queue | 1",
      ),
    async (f) => {
      const questions = f.questions
        .trim()
        .split("\n")
        .map((line) => {
          const parts = line.split("|").map((x) => x.trim()),
            prompt = parts.shift(),
            answer = Number(parts.pop()) - 1;
          return { prompt, options: parts, answer };
        });
      await mutate("flow/quiz", {
        title: f.title,
        minutes: +f.minutes,
        classId,
        questions,
      });
    },
    "Publish quiz",
  );
actions.attempt = async (quiz) => {
  const q = row("quiz", quiz);
  const { id } = await mutate("flow/begin", { id: quiz });
  const old = row("attempt", id);
  if (old.finished) return toast("This attempt has ended.");
  let version = old.version,
    chain = Promise.resolve();
  const answers = [...old.answers];
  function save(finish) {
    chain = chain
      .catch(() => {})
      .then(async () => {
        await api("flow/answers", {
          id,
          version,
          answers: [...answers],
          finish,
        });
        version++;
      });
    return chain;
  }
  dialog(
    q.title,
    '<p>Practice only. The timer keeps running if you close this window. The last saved choices count when time expires.</p><strong id="timeLeft"></strong><p role="status" id="quizState"></p>' +
      q.questions
        .map(
          (x, i) =>
            "<fieldset><legend>" +
            esc(x.prompt) +
            "</legend>" +
            x.options
              .map(
                (o, j) =>
                  '<label class="checkline"><input name="q' +
                  i +
                  '" type="radio" value="' +
                  j +
                  '" ' +
                  (answers[i] === j ? "checked" : "") +
                  ">" +
                  esc(o) +
                  "</label>",
              )
              .join("") +
            "</fieldset>",
        )
        .join(""),
    async () => {
      await save(true);
      await state.refresh();
      toast("Practice submitted.");
    },
    "Finish & grade",
  );
  const form = $("dialog form"),
    status = $("#quizState"),
    time = $("#timeLeft");
  form.onchange = async (e) => {
    answers[+e.target.name.slice(1)] = +e.target.value;
    status.textContent = "Saving…";
    try {
      await save(false);
      status.textContent = "Choice saved.";
    } catch {
      status.textContent =
        "Save failed. Reopen the quiz to check your answers.";
    }
  };
  const tick = () => {
    const left = Math.max(0, Math.ceil((old.end - Date.now()) / 1000));
    time.textContent =
      Math.floor(left / 60) +
      ":" +
      String(left % 60).padStart(2, "0") +
      " remaining";
    if (left === 0 && form.isConnected) {
      $("#dialog").close();
      toast("Time expired. Saved answers have been graded.");
    }
  };
  const t = setInterval(tick, 500);
  $("#dialog").addEventListener(
    "close",
    () => {
      clearInterval(t);
      chain
        .catch(() => {})
        .then(() => state.refresh())
        .catch(() => toast("Reconnect to check your work."));
    },
    { once: true },
  );
  tick();
};
