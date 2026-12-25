const words = (s) =>
  [...new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])].filter(
    (t) =>
      t.length > 1 &&
      !/^(what|why|how|would|could|can|does|do|the|an|is|are|was|this|that|of|from|in|on|to|by|and|about|please|explain|tell|me|with|which)$/.test(
        t,
      ),
  );
export function retrieve(pages, question) {
  const terms = words(question);
  if (!terms.length) return [];
  const chunks = pages.flatMap((page, i) =>
    page
      .split(/(?<=[.?!])\s+|\n+/u)
      .flatMap((s) => s.trim().match(/.{1,600}/gu) || [])
      .map((text) => ({ page: i + 1, text, tokens: new Set(words(text)) })),
  );
  const weights = terms.map((t) =>
    Math.log(
      1 + chunks.length / (1 + chunks.filter((c) => c.tokens.has(t)).length),
    ),
  );
  return chunks
    .map(({ page, text, tokens }) => ({
      page,
      text,
      score: terms.reduce((v, t, i) => v + (tokens.has(t) ? weights[i] : 0), 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

export function summarizePassages(sources) {
  const bySource = sources.map((source) => {
    const step = Math.max(1, Math.ceil(source.pages.length / 24));
    return source.pages.flatMap((page, index) => {
      if (index % step) return [];
      return page
        .slice(0, 6000)
        .split(/(?<=[.?!])\s+|\n+/u)
        .map((s) => s.trim())
        .filter((s) => s.length >= 25)
        .slice(0, 6)
        .map((sentence) => {
          const text = sentence.slice(0, 360);
          return {
            kind: source.k,
            id: source.id,
            title: source.title,
            page: index + 1,
            text,
            terms: words(text),
          };
        });
    });
  });
  const passages = bySource.flat();
  const support = new Map();
  for (const p of passages)
    for (const word of p.terms) support.set(word, (support.get(word) || 0) + 1);
  const chosen = new Set();
  const ranked = bySource.map((entries) =>
    entries
      .map((p) => ({
        ...p,
        score:
          p.terms.reduce(
            (n, word) => n + Math.log(1 + (support.get(word) || 0)),
            0,
          ) /
            Math.sqrt(Math.max(1, p.terms.length)) +
          1 / p.page,
      }))
      .sort((a, b) => b.score - a.score),
  );
  const results = [];
  for (let pass = 0; pass < 3; pass++) {
    for (const group of ranked) {
      const next = group.find((p) => !chosen.has(p.text.toLowerCase()));
      if (!next) continue;
      chosen.add(next.text.toLowerCase());
      results.push(next);
      if (results.length === 10) return results;
    }
  }
  return results;
}

export async function writeDeviceSummary(
  passages,
  model = globalThis.Summarizer,
) {
  const options = {
    type: "key-points",
    format: "plain-text",
    length: "medium",
  };
  if (!model || (await model.availability(options)) !== "available")
    return null;
  const summarizer = await model.create(options);
  try {
    return (
      await summarizer.summarize(passages.map((p) => p.text).join("\n"))
    ).trim();
  } finally {
    summarizer.destroy();
  }
}
