import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { projection } from "../src/attendance.js";
import { gateway } from "../dist/server.mjs";
const deps = resolve(process.env.CAMPUS_MODULES || "node_modules");
const dep = createRequire(resolve(deps, "..", "package.json"));
test("attendance threshold and scenarios agree with direct calculation", () => {
  for (const target of [60, 75, 80, 85, 90, 100])
    for (let total = 1; total <= 50; total++)
      for (let present = 0; present <= total; present++) {
        const x = projection(present, total, target, 1, 2);
        const a = present + 2,
          n = total + 3;
        if (x.recover > 0) {
          if (target === 100) assert.equal(x.recover, Infinity);
          else {
            assert.ok(100 * (a + x.recover) >= target * (n + x.recover));
            assert.ok(100 * (a + x.recover - 1) < target * (n + x.recover - 1));
          }
        } else {
          assert.ok(100 * a >= target * (n + x.miss));
          assert.ok(100 * a < target * (n + x.miss + 1));
        }
      }
});
test("a generated QR is readable from pixels", () => {
  const qr = dep("qrcode-generator")(0, "M"),
    scan = dep("jsqr");
  const token = crypto.randomUUID().replaceAll("-", "");
  qr.addData(token);
  qr.make();
  const width = (qr.getModuleCount() + 8) * 6;
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 24; y < width - 24; y++)
    for (let x = 24; x < width - 24; x++)
      if (qr.isDark(Math.floor(y / 6) - 4, Math.floor(x / 6) - 4))
        pixels.fill(0, 4 * (y * width + x), 4 * (y * width + x) + 3);
  assert.equal(scan(pixels, width, width).data, token);
});
test("patched PDF.js extracts text on its original page", async () => {
  const { PDFDocument } = dep("pdf-lib");
  const file = await PDFDocument.create();
  file.addPage().drawText("First page");
  file.addPage().drawText("Recursion uses a base case.");
  const pdf = await import(
    pathToFileURL(resolve(deps, "pdfjs-dist/legacy/build/pdf.mjs"))
  );
  assert.equal(pdf.version, "6.2.108");
  const task = pdf.getDocument({
    data: await file.save(),
    isEvalSupported: false,
    useSystemFonts: true,
  });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(2);
    assert.equal(
      (await page.getTextContent()).items[0].str,
      "Recursion uses a base case.",
    );
  } finally {
    await task.destroy();
  }
});
test("model gateway fails closed, checks ownership before cache hits, and limits context", async () => {
  const owner = crypto.randomUUID(),
    u = { id: owner },
    input = { id: crypto.randomUUID(), question: "What is a stack?" };
  const d = {
    get: () => ({
      kind: "notebook",
      owner,
      version: 1,
      body: { pages: ["A stack uses LIFO.", "Unrelated private note."] },
    }),
  };
  assert.equal(gateway("disabled", ""), null);
  const g = gateway("ollama", "mock", async (url, config) => {
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    assert.ok(!config.body.includes("Unrelated private note"));
    return Response.json({ message: { content: "Test response" } });
  });
  await g.answer(d, u, input);
  await g.answer(d, u, input);
  assert.equal(g.metrics().hits, 1);
  await assert.rejects(
    g.answer(d, { id: "other" }, input),
    (e) => e.status === 403,
  );
  assert.equal(
    (await g.answer(d, u, { ...input, question: "parking rules" })).answer,
    null,
  );
  const bad = gateway("compatible", "mock", async () => {
    throw Error();
  });
  await assert.rejects(bad.answer(d, u, input), (e) => e.status === 503);
});
test("web bundle has no inherited Firebase configuration or staff codes", () => {
  const source = readFileSync("dist/web/app.js", "utf8");
  assert.doesNotMatch(
    source,
    /AIza[\w-]{35}|RVU-(FAC|CANTEEN)-\d+|firebaseapp\.com|firebasestorage\.app|BEGIN PRIVATE KEY/,
  );
});
