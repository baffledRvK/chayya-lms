import test from "node:test";
import assert from "node:assert/strict";
import {
  attachmentLimit,
  readAttachment,
  readRubric,
  releaseTime,
} from "../src/classroom.js";
import { summarizePassages, writeDeviceSummary } from "../src/retrieval.js";

test("classroom forms validate attachment sizes, rubric totals, and release times", async () => {
  const reading = await readAttachment(new File(["graphs"], "notes.txt"));
  assert.deepEqual(reading.bytes, new TextEncoder().encode("graphs"));
  await assert.rejects(
    readAttachment(
      new File([new Uint8Array(attachmentLimit + 1)], "notes.txt"),
    ),
    /512 KB/,
  );
  await assert.rejects(
    readAttachment(new File(["invalid"], "notes.html")),
    /PDF/,
  );
  const rubric = {
    criterion0: "Correctness",
    points0: "8",
    criterion2: "Clarity",
    points2: "2",
  };
  assert.deepEqual(readRubric(rubric, 10), [
    { title: "Correctness", points: 8 },
    { title: "Clarity", points: 2 },
  ]);
  assert.throws(() => readRubric(rubric, 11), /add up/);
  assert.throws(
    () => readRubric({ criterion0: "Correctness", points0: "1.5" }, 1.5),
    /whole-number/,
  );
  const now = Date.parse("2027-01-01T00:00:00Z");
  assert.equal(releaseTime("2027-01-01T00:02:00Z", now), now + 120000);
  assert.throws(() => releaseTime("2027-01-01T00:00:00Z", now), /one minute/);
});

test("Notebook opens only a ready device model and releases it after writing", async () => {
  const passages = [{ text: "A queue stores pending vertices." }];
  assert.equal(
    await writeDeviceSummary(passages, {
      availability: async () => "downloadable",
      create: () => assert.fail("The app must not initiate a model download"),
    }),
    null,
  );
  let destroyed = false;
  let settings;
  const ready = {
    async availability(options) {
      settings = options;
      return "available";
    },
    async create(options) {
      assert.equal(options, settings);
      return {
        async summarize(text) {
          assert.equal(text, passages[0].text);
          return "  The queue tracks vertices to visit. ";
        },
        destroy() {
          destroyed = true;
        },
      };
    },
  };
  assert.equal(
    await writeDeviceSummary(passages, ready),
    "The queue tracks vertices to visit.",
  );
  assert.equal(destroyed, true);
});

test("Notebook summaries represent each source and preserve citation pages", () => {
  const duplicate =
    "Breadth-first search visits vertices by distance from the start.";
  const sources = [
    {
      k: "classPost",
      id: "graph",
      title: "Graphs",
      pages: [
        duplicate,
        "Depth-first search can detect cycles in directed graphs.",
      ],
    },
    {
      k: "notebook",
      id: "math",
      title: "Math",
      pages: [
        "",
        "An invariant remains true when a loop advances to the next iteration.",
        duplicate,
      ],
    },
  ];
  const results = summarizePassages(sources);
  assert.deepEqual(
    new Set(results.map((x) => x.id)),
    new Set(["graph", "math"]),
  );
  assert.equal(results.filter((x) => x.text === duplicate).length, 1);
  for (const r of results)
    assert.ok(
      sources.find((s) => s.id === r.id).pages[r.page - 1].includes(r.text),
    );
});
