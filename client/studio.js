import {
  state,
  actions,
  $,
  card,
  esc,
  rows,
  row,
  item,
  dialog,
  field,
  btn,
  go,
  write,
  del,
  empty,
  toast,
  download,
  api,
} from "./ui.js";
import { review, extractPages } from "./learning.js";
import {
  retrieve,
  summarizePassages,
  writeDeviceSummary,
} from "../src/retrieval.js";
let selected,
  query = "",
  results = [],
  mode = "",
  generated = "",
  writing = false,
  included = new Set();
const materialPages = new Map();
const sourceKey = (k, id) => k + ":" + id;
function classPages(x) {
  const loaded = materialPages.get(x.id);
  return loaded?.updated === x.updated ? loaded.pages : [x.text];
}
function availableSources() {
  return ["notebook", "material", "classPost"].flatMap((k) =>
    rows(k)
      .filter(
        (x) =>
          k !== "classPost" || (x.kind === "material" && !x.scheduledPending),
      )
      .map((x) => ({
        ...x,
        k,
        pages: k === "classPost" ? classPages(x) : x.pages,
      })),
  );
}
actions.source = (kind, id) => {
  if (state.page !== "studio" || !included.size) {
    included = new Set([sourceKey(kind, id)]);
    results = [];
    query = "";
    mode = "";
  }
  selected = [kind, id];
  state.navigate("studio");
};
actions.notebook = () =>
  dialog(
    "Private notebook",
    field("title", "Subject or title") +
      field("text", "Notes or transcript", "area", "", false) +
      '<label>PDF or text file<input type="file" name="file" accept=".pdf,.txt"></label>',
    async (f) => {
      if (f.file.size > 5242880) throw Error("Choose a file up to 5 MB.");
      const pages = f.file.size ? await extractPages(f.file) : [];
      if (f.text.trim()) pages.push(f.text.trim());
      if (!pages.some((x) => x.trim()))
        throw Error("Add readable text. Image scans need OCR.");
      const { id } = await write("notebook", { title: f.title, pages });
      if (included.size < 8) included.add(sourceKey("notebook", id));
      actions.source("notebook", id);
    },
    "Add source",
  );
function current() {
  if (!selected) return;
  const [kind, id] = selected;
  const x = row(kind, id);
  return x && kind === "classPost" ? { ...x, pages: classPages(x) } : x;
}
actions.loadReading = async () => {
  const source = current();
  if (selected?.[0] !== "classPost" || !source?.fileName) return;
  const file = await api("live/attachment", {
    bucket: source.publishAt != null ? "scheduled" : "classPosts",
    id: source.id,
  });
  const pages = await extractPages(new File([file.bytes], file.name));
  if (!pages.some((p) => p.trim()))
    throw Error("This attachment has no readable text.");
  if (
    current()?.id !== source.id ||
    current().updated !== source.updated ||
    state.page !== "studio"
  )
    return;
  materialPages.set(source.id, {
    updated: source.updated,
    pages: [...pages, source.text],
  });
  results = [];
  mode = "";
  state.render();
};
function studySources() {
  return availableSources().filter((s) => included.has(sourceKey(s.k, s.id)));
}
actions.includeSource = (k, id) => {
  const key = sourceKey(k, id);
  if (included.has(key)) included.delete(key);
  else {
    if (included.size >= 8)
      return toast("Choose up to eight sources per search.");
    included.add(key);
  }
  results = [];
  mode = "";
  state.render();
};
function evidencePages() {
  return studySources().flatMap((s) =>
    s.pages.map((text, i) => ({
      kind: s.k,
      id: s.id,
      title: s.title,
      page: i + 1,
      text,
    })),
  );
}
actions.retrieve = () => {
  query = $("#query").value.trim();
  if (!query) return;
  const pages = evidencePages();
  if (!pages.length) return toast("Include at least one source first.");
  results = retrieve(
    pages.map((p) => p.text),
    query,
  ).map((r) => ({ ...pages[r.page - 1], text: r.text }));
  mode = "search";
  state.render();
};
actions.studyExtracts = () => {
  const sources = studySources();
  if (!sources.length) return toast("Include at least one source first.");
  query = $("#query").value;
  results = sources
    .flatMap((s) => {
      const readable = s.pages
        .map((text, index) => ({ text, index }))
        .filter((p) => p.text.trim());
      const picks =
        readable.length < 3 ? readable : [readable[0], readable.at(-1)];
      return picks.map((p) => ({
        kind: s.k,
        id: s.id,
        title: s.title,
        page: p.index + 1,
        text: p.text
          .trim()
          .split(/(?<=[.?!])\s+|\n+/u)
          .slice(0, 2)
          .join(" ")
          .slice(0, 240),
      }));
    })
    .slice(0, 16);
  mode = "guide";
  state.render();
};
actions.summarizeNotebook = () => {
  const sources = studySources();
  if (!sources.length) return toast("Include at least one source first.");
  query = $("#query").value;
  results = summarizePassages(sources);
  generated = "";
  mode = "summary";
  state.render();
};
actions.writeNotebookSummary = async () => {
  if (mode !== "summary" || !results.length || writing) return;
  const evidence = results;
  writing = true;
  try {
    const answer = await writeDeviceSummary(evidence);
    if (evidence !== results || mode !== "summary" || state.page !== "studio")
      return;
    if (answer === null)
      return toast(
        "This browser has no ready on-device model. The cited key points are available.",
      );
    if (!answer) return toast("The on-device model returned an empty summary.");
    generated = answer;
    state.render();
  } finally {
    writing = false;
  }
};
function evidenceText() {
  return (
    (mode === "summary" && generated
      ? "On-device AI summary\n" + generated + "\n\nSources reviewed\n"
      : "") +
    results
      .map((r) => r.title + " · Page " + r.page + "\n" + r.text)
      .join("\n\n")
  );
}
actions.saveExtracts = () => {
  dialog(
    "Save to Notes",
    field(
      "title",
      "Note title",
      "text",
      mode === "guide"
        ? "Study extracts"
        : mode === "summary"
          ? "Notebook summary"
          : ("Sources for " + query).slice(0, 120),
    ),
    async (f) => {
      await write("note", {
        title: f.title,
        tags: "notebook",
        note: evidenceText().slice(0, 5000),
      });
      toast("Saved to Notes.");
    },
    "Save note",
  );
};
actions.citation = (kind, id, page) => {
  const source = availableSources().find((s) => s.k === kind && s.id === id);
  const text = source?.pages[Number(page) - 1];
  if (text == null) return toast("This source is no longer available.");
  dialog(
    source.title + " · page " + page,
    '<p class="pre">' + esc(text) + "</p>",
  );
};
actions.makeCards = () => {
  const x = current();
  review(x.title, x.pages.join(" "));
};
actions.explain = async () => {
  const question = $("#query").value.trim();
  if (!question) return toast("Enter a question first.");
  const source = current();
  toast("Asking the configured local model…");
  const result = await api("explain", { id: source.id, question });
  if (current()?.id !== source.id || state.page !== "studio") return;
  dialog(
    "Model explanation · check against sources",
    '<p class="pre">' +
      esc(result.answer || "No matching passages.") +
      "</p>" +
      result.evidence.map((x) => item("Page " + x.page, x.text)).join(""),
  );
};
actions.openPage = (i) => {
  const x = current();
  dialog(
    x.title + " · page " + (+i + 1),
    '<p class="pre">' + esc(x.pages[i]) + "</p>",
  );
};
actions.readSlides = () => {
  const x = current();
  let n = 0;
  function show() {
    const section = x.pages[n].slice(0, 1200);
    dialog(
      x.title + " · " + (n + 1) + " / " + x.pages.length,
      '<p class="pre">' +
        esc(section) +
        "</p>" +
        btn("speak", "Read aloud") +
        btn("silence", "Stop") +
        field("speed", "Speed", [0.75, 1, 1.25, 1.5], 1),
      n < x.pages.length - 1
        ? () => {
            actions.silence();
            n++;
            show();
          }
        : null,
      "Next page",
    );
    actions.speak = () => {
      if (!window.speechSynthesis)
        throw Error("Speech synthesis is unavailable on this device.");
      const voice = speechSynthesis
        .getVoices()
        .find((v) => v.localService && v.lang.startsWith("en"));
      if (!voice) throw Error("No local English voice is available.");
      const msg = new SpeechSynthesisUtterance(section);
      msg.voice = voice;
      msg.rate = +$("dialog select").value;
      speechSynthesis.cancel();
      speechSynthesis.speak(msg);
    };
    $("#dialog").addEventListener("close", actions.silence, { once: true });
  }
  show();
};
actions.silence = () => window.speechSynthesis?.cancel();
actions.exportHighlights = () =>
  download(
    "study-extracts.txt",
    new Blob([evidenceText()], { type: "text/plain" }),
  );
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "query") actions.retrieve();
});
export function studio() {
  const sources = availableSources();
  const valid = new Set(sources.map((s) => sourceKey(s.k, s.id)));
  included = new Set([...included].filter((k) => valid.has(k)));
  if (!current() && sources.length) {
    selected = [sources[0].k, sources[0].id];
    if (!included.size) included.add(sourceKey(...selected));
    results = [];
    query = "";
    mode = "";
  }
  const x = current();
  return (
    '<div class="split"><div>' +
    card(
      "Sources",
      sources
        .map((s) =>
          item(
            s.title,
            s.k === "notebook" ? "Private" : "Class material",
            btn(
              "source:" + s.k + ":" + s.id,
              "Open",
              x?.id === s.id ? "primary" : "soft",
            ) +
              btn(
                "includeSource:" + s.k + ":" + s.id,
                included.has(sourceKey(s.k, s.id)) ? "Included ✓" : "Include",
              ) +
              (s.k === "notebook" ? del(s.k, s) : ""),
          ),
        )
        .join("") ||
        empty(
          "Add your own PDF or text. Enrolled class materials appear here automatically.",
        ),
      btn("notebook", "Add source", "primary"),
    ) +
    go("tutor", "Open flashcards & quizzes") +
    "</div><div>" +
    (x
      ? card(
          "Chayya Notebook",
          "<p>" +
            included.size +
            (included.size === 1
              ? " source included. "
              : " sources included. ") +
            (state.model
              ? "Choose Explain to send this question and up to four excerpts to " +
                esc(state.model) +
                " on the local server."
              : "Answers are excerpts from your sources.") +
            ' Page numbers refer to the extracted text.</p><div class="actions"><input id="query" type="search" maxlength="300" aria-label="Question for included sources" placeholder="Search your included sources" value="' +
            esc(query) +
            '">' +
            btn("retrieve", "Find answers", "primary") +
            btn("studyExtracts", "Study extracts") +
            btn("summarizeNotebook", "Summarize sources") +
            (state.model ? btn("explain", "Explain") : "") +
            "</div>" +
            (mode
              ? "<h3>" +
                (mode === "guide"
                  ? "Study extracts"
                  : mode === "summary"
                    ? "Cited key points"
                    : "Cited passages") +
                "</h3>" +
                (mode === "summary" && results.length && globalThis.Summarizer
                  ? btn("writeNotebookSummary", "Write with on-device AI")
                  : "") +
                (mode === "summary" && generated
                  ? '<h4>On-device AI summary</h4><p class="pre">' +
                    esc(generated) +
                    "</p><h4>Passages reviewed by the model</h4>"
                  : "") +
                (results
                  .map((r) =>
                    item(
                      r.text,
                      r.title,
                      btn(
                        "citation:" + r.kind + ":" + r.id + ":" + r.page,
                        "Page " + r.page,
                      ),
                    ),
                  )
                  .join("") ||
                  empty(
                    "No supporting passage found. Try a term from the document.",
                  ))
              : "") +
            '<div class="tabs">' +
            (results.length
              ? btn("exportHighlights", "Export extracts") +
                btn("saveExtracts", "Save to Notes")
              : "") +
            btn("makeCards", "Make flashcards") +
            btn("readSlides", "Narrated reading") +
            "</div><h3>" +
            esc(x.title) +
            " · Source text</h3>" +
            (selected?.[0] === "classPost" &&
            /\.(pdf|txt)$/i.test(x.fileName || "") &&
            materialPages.get(x.id)?.updated !== x.updated
              ? btn(
                  "loadReading",
                  "Read attached " +
                    (/\.pdf$/i.test(x.fileName) ? "PDF" : "text"),
                )
              : "") +
            x.pages
              .map((p, i) =>
                item(
                  "Page " + (i + 1),
                  p.slice(0, 140),
                  btn("openPage:" + i, "Read"),
                ),
              )
              .join(""),
        )
      : empty("Choose a notebook to begin.")) +
    "</div></div>"
  );
}
