import { dishes } from "../src/canteen-menu.js";

// Produce create-only Firestore writes. Retain custom dishes and availability
// changes made by staff. No client credentials or campus permissions are needed
// to construct the batch. Only an authenticated operator may submit it.
export function menuWrites(project, section, existing = []) {
  if (!/^[a-z0-9-]+$/.test(project) || !/^[-a-zA-Z0-9_]{1,64}$/.test(section))
    throw Error("Check the project and section.");
  const prefix = `projects/${project}/databases/(default)/documents/sections/${section}/menu/`;
  const saved = new Map(existing.map((d) => [d.name, d.fields]));
  const writes = [];
  for (const { id, title, price, category } of dishes) {
    const name = prefix + id,
      old = saved.get(name);
    if (old) {
      if (
        old.title?.stringValue !== title ||
        Number(old.price?.integerValue) !== price ||
        old.category?.stringValue !== category
      )
        throw Error("Check the existing menu entry " + id);
      continue;
    }
    writes.push({
      update: {
        name,
        fields: {
          author: { stringValue: "campus-menu" },
          name: { stringValue: "Campus canteen" },
          title: { stringValue: title },
          price: { integerValue: String(price) },
          category: { stringValue: category },
          available: { booleanValue: true },
        },
      },
      updateTransforms: [
        { fieldPath: "updated", setToServerValue: "REQUEST_TIME" },
      ],
      currentDocument: { exists: false },
    });
  }
  return writes;
}
