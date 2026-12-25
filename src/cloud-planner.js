import { personal, single, restore, id } from "./schema.js";
const stale =
  "Another tab changed this entry. Reopen it to use the latest version.";
function body(kind, input) {
  if (!Object.hasOwn(personal, kind)) throw Error("Unknown planner entry.");
  const result = personal[kind].safeParse(input);
  if (!result.success)
    throw Error(
      "Check the fields for " + kind + ". " + result.error.issues[0].message,
    );
  return result.data;
}
export function unpack(doc) {
  if (doc === undefined) return { rev: 0, records: [] };
  const records = JSON.parse(doc.payload);
  if (
    !Array.isArray(records) ||
    records.length > 3000 ||
    !Number.isSafeInteger(doc.rev) ||
    doc.rev < 1
  )
    throw Error("Invalid planner format.");
  const ids = new Set(),
    singles = new Set();
  const parsed = records.map((x) => {
    if (
      !id.safeParse(x.id).success ||
      ids.has(x.id) ||
      singles.has(x.kind) ||
      !Number.isSafeInteger(x.version) ||
      x.version < 1 ||
      !Number.isSafeInteger(x.updated)
    )
      throw Error("Invalid planner record.");
    ids.add(x.id);
    if (single.includes(x.kind)) singles.add(x.kind);
    return {
      kind: x.kind,
      body: body(x.kind, x.body),
      id: x.id,
      version: x.version,
      updated: x.updated,
    };
  });
  return { rev: doc.rev, records: parsed };
}
export function group(plan, owner) {
  const grouped = {};
  for (const { kind, body, id, version, updated } of plan.records)
    (grouped[kind] ??= []).push({ ...body, id, version, updated, owner });
  return grouped;
}
export function applyChange(plan, path, op, expected) {
  let records = plan.records.slice(),
    changed;
  const make = (kind, input, old) => ({
    kind,
    body: body(kind, input),
    id: old?.id || crypto.randomUUID(),
    version: (old?.version || 0) + 1,
    updated: Date.now(),
  });
  if (path === "restore" || path === "clear") {
    if (expected !== plan.rev || op.confirm !== true) throw Error(stale);
    records =
      path === "clear"
        ? []
        : restore
            .parse(op.records)
            .map((x) => make(x.kind, x.body))
            .reverse();
  } else if (path === "clear-chat") {
    if (expected !== plan.rev) throw Error(stale);
    records = records.filter((x) => x.kind !== "chat");
  } else if (path === "write" || path === "delete") {
    let old;
    if (op.id || path === "delete") {
      const index = records.findIndex(
        (x) => x.id === op.id && x.kind === op.kind,
      );
      if (index === -1 || op.version !== records[index].version)
        throw Error(stale);
      old = records.splice(index, 1)[0];
    } else if (
      single.includes(op.kind) &&
      records.some((x) => x.kind === op.kind)
    )
      throw Error(stale);
    if (path === "write") {
      changed = make(op.kind, op.body, old);
      if (
        op.kind === "task" &&
        changed.body.source?.startsWith("classroom-") &&
        records.some(
          (x) => x.kind === "task" && x.body.source === changed.body.source,
        )
      )
        throw Error("This assignment is already in your tasks.");
      records.unshift(changed);
    }
  } else throw Error("This action needs the PC workspace.");
  const balance = records
    .filter((x) => x.kind === "trip")
    .reduce(
      (n, { body: b }) =>
        n + (b.type === "Trip" ? -1 : 1) * Math.round(b.amount * 100),
      0,
    );
  if (balance < 0) throw Error("The trip exceeds your travel balance.");
  const payload = JSON.stringify(records);
  if (
    new TextEncoder().encode(payload).length > 750000 ||
    records.length > 3000
  )
    throw Error(
      "Planner full. Back up your planner and reduce text or remove entries.",
    );
  const doc = { payload, rev: plan.rev + 1 };
  return {
    doc,
    plan: unpack(doc),
    result: changed ? { id: changed.id, version: changed.version } : {},
  };
}
