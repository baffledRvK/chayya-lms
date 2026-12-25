import { dishes } from "../src/canteen-menu.js";
import {
  esc,
  icon,
  fileURL,
  money,
  empty,
  btn,
  badge,
  edit,
  date,
  state,
} from "./ui.js";

const key = (group, name) => JSON.stringify([group, name]);
const lookup = new Map(
  dishes.map((d, i) => [key(d.category, d.title), { ...d, index: i }]),
);
const byId = new Map([...lookup.values()].map((d) => [d.id, d]));

export function menuGroups(items) {
  const groups = new Map();
  for (const x of items) {
    const title = x.title || x.name;
    const printed = byId.get(x.id) || lookup.get(key(x.category, title));
    const section = printed?.category || x.category || "Kitchen specials";
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push({ x, title, printed });
  }
  const rank = (entry) => entry.printed?.index ?? Infinity;
  for (const rows of groups.values()) rows.sort((a, b) => rank(a) - rank(b));
  return [...groups].sort((a, b) => rank(a[1][0]) - rank(b[1][0]));
}

// The plated dishes aren't quite evenly spaced. Use the actual white gaps
// on each 1254px sheet so an adjacent dish never peeks into the thumbnail.
const guides = [
  [
    [10, 264, 504, 748, 989, 1254],
    [21, 268, 520, 765, 1012, 1254],
  ],
  [
    [0, 251, 501, 751, 1002, 1254],
    [14, 256, 508, 757, 989, 1254],
  ],
  [
    [0, 249, 501, 745, 1000, 1254],
    [30, 270, 514, 763, 1014, 1254],
  ],
  [
    [0, 257, 503, 749, 998, 1254],
    [31, 285, 528, 769, 1019, 1254],
  ],
  [
    [0, 249, 499, 747, 1002, 1254],
    [26, 279, 550, 792, 1034, 1254],
  ],
  [
    [0, 251, 497, 749, 998, 1254],
    [13, 264, 508, 764, 1016, 1254],
  ],
  [
    [0, 252, 501, 747, 997, 1254],
    [26, 270, 521, 774, 1015, 1254],
  ],
];
const pct = (ratio) => (100 * ratio).toFixed(3) + "%";
function plate(art) {
  const sheet = Math.floor(art / 25),
    col = art % 5,
    row = Math.floor(art / 5) % 5;
  const [xs, ys] = guides[sheet];
  const x = xs[col],
    y = art === 95 ? 1001 : ys[row];
  const width = xs[col + 1] - x,
    height = (art === 90 ? 1001 : ys[row + 1]) - y;
  const side = Math.max(width, height);
  const style = [
    "width:" + pct(width / side),
    "height:" + pct(height / side),
    "background-size:" + pct(1254 / width) + " " + pct(1254 / height),
    "background-position:" +
      pct(x / (1254 - width)) +
      " " +
      pct(y / (1254 - height)),
  ].join(";");
  return `<span aria-hidden="true" class="dish-picture"><span data-plate="${sheet}" style="${style}"></span></span>`;
}

function artwork({ x, printed, title }) {
  if (x.photo)
    return `<img loading="lazy" class="dish-picture" src="${esc(fileURL(x.photo))}" alt="">`;
  if (!printed) {
    const kind = /pizza/i.test(title)
      ? "Pizza"
      : /coffee|tea/i.test(title)
        ? "Coffee"
        : /burger|roll|sandwich/i.test(title)
          ? "Sandwich"
          : "Soup";
    return `<span class="dish-picture custom-dish">${icon(kind, 34)}</span>`;
  }
  return plate(printed.art);
}

function menuRow(entry, staff, local) {
  const { x, title } = entry;
  const price = local
    ? Math.round(x.price * (100 - x.discount)) / 100
    : x.price;
  const available = local ? !x.sold && x.stock > 0 : x.available;
  const qty = state.cart[x.id] || 0;
  const details = local
    ? [
        x.offer,
        x.discount ? x.discount + "% off" : "",
        x.date ? date(x.date) : "",
        x.meal !== "Any time" ? x.meal : "",
        x.opens === "00:00" && x.closes === "23:59"
          ? ""
          : x.opens + " – " + x.closes,
        available ? x.stock + " left" : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  let control = badge("Sold out", "rose");
  if (staff) {
    control = local
      ? edit("item", x) +
        btn(
          "flip:item:" + x.id + ":sold",
          x.sold ? "Restock" : "Sold out",
          "soft",
        )
      : btn(
          "stockLive:" + x.id,
          x.available ? "Mark sold out" : "Restock",
          "soft",
        );
  } else if (available) {
    control = local
      ? btn(
          "cart:" + x.id + ":1",
          icon("Plus", 14) + (qty ? "Add (" + qty + ")" : "Add"),
          "soft dish-add",
          "Add " + title,
        )
      : btn(
          "orderLive:" + x.id,
          icon("Plus", 14) + "Order",
          "soft dish-add",
          "Order " + title,
        );
  }
  return `<div class="dish-row${available ? "" : " unavailable"}">
    ${artwork(entry)}
    <div class="dish-info"><strong>${esc(title)}</strong>
      ${details ? `<small>${esc(details)}</small>` : ""}
      <div class="dish-buy"><b>${money(price)}</b><span class="actions">${control}</span></div>
    </div></div>`;
}

const fold = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
let section = "",
  query = "";
export function menuBoard(items, staff, local = false, add = "") {
  const groups = menuGroups(items);
  if (groups.length && !groups.some(([name]) => name === section)) section = "";
  const sections = [
    ["", items.length],
    ...groups.map(([name, entries]) => [name, entries.length]),
  ];
  const options = sections
    .map(
      ([name, n], i) =>
        `<option value="${i}" ${name === section ? "selected" : ""}>${esc(name || "All sections")} (${n})</option>`,
    )
    .join("");
  const categories = sections
    .map(
      ([name, n], i) =>
        `<button type="button" data-section="${i}" aria-pressed="${name === section}"><span>${esc(name || "All dishes")}</span><b>${n}</b></button>`,
    )
    .join("");
  const contents = groups
    .map(
      ([name, entries], i) =>
        `<section class="dish-group" data-group="${i + 1}">
       <div class="dish-heading"><h3>${esc(name)}</h3><span>${entries.length}</span></div>
       <div class="dish-grid">${entries.map((entry) => menuRow(entry, staff, local)).join("")}</div>
     </section>`,
    )
    .join("");
  return `<div class="menu-board">
    <div class="board-head"><div><h2>${staff ? "Manage menu" : "Canteen menu"}</h2>
    <small class="dish-total" role="status">${items.length} dishes · ${groups.length} sections</small></div>
    <div class="dish-search">${icon("Search", 18)}<input aria-label="Search dishes or sections" type="search" placeholder="Search dishes or sections" value="${esc(query)}"></div>
    ${add}<select aria-label="Choose a menu section" class="dish-select">${options}</select></div>
    ${
      contents
        ? `<div class="board-body"><div class="dish-categories" role="group" aria-label="Menu sections">${categories}</div>
    <div class="dish-results">${contents}<div class="dish-empty panel" hidden>No matching dishes. <button type="button" data-section="0" class="link">Show all dishes</button></div></div></div>`
        : empty("No dishes available.")
    }</div>`;
}

// Load a shared sheet only when a matching illustration approaches the screen.
let pictures;
export function releaseMenu() {
  pictures?.disconnect();
  pictures = null;
}
function loadPlate(node) {
  node.style.backgroundImage = "url(/plates-" + node.dataset.plate + ".jpg)";
}
// Filter in place so typing doesn't rebuild the order list, timers or search field.
export function wireMenu() {
  const board = document.querySelector(".menu-board");
  if (!board) return;
  const input = board.querySelector("input"),
    select = board.querySelector("select");
  const buttons = [...board.querySelectorAll(".dish-categories button")];
  const groups = [...board.querySelectorAll(".dish-group")].map((el) => {
    const name = el.querySelector("h3").textContent;
    const rows = [...el.querySelectorAll(".dish-row")].map((row) => ({
      row,
      text: fold(name + " " + row.querySelector("strong").textContent),
    }));
    return { el, name, rows };
  });
  if (!groups.length) return;
  function filter() {
    const words = fold(query).split(" ");
    let count = 0,
      visible = 0;
    for (const { name, el, rows } of groups) {
      let found = 0;
      for (const { row, text } of rows) {
        row.hidden =
          !!(section && name !== section) ||
          !words.every((word) => text.includes(word));
        if (!row.hidden) found++;
      }
      el.hidden = !found;
      el.querySelector(".dish-heading span").textContent = found;
      count += found;
      if (found) visible++;
    }
    board.querySelector(".dish-total").textContent =
      count +
      " dish" +
      (count === 1 ? "" : "es") +
      " · " +
      visible +
      " section" +
      (visible === 1 ? "" : "s");
    board.querySelector(".dish-empty").hidden = count > 0;
    buttons.forEach((b, i) =>
      b.setAttribute("aria-pressed", i === select.selectedIndex),
    );
  }
  const choose = (i) => {
    section = groups[i - 1]?.name || "";
    query = input.value = "";
    select.selectedIndex = i;
    filter();
    board.scrollIntoView({ block: "start" });
  };
  board.onclick = (e) => {
    const b = e.target.closest("button[data-section]");
    if (b) choose(Number(b.dataset.section));
  };
  select.onchange = () => choose(select.selectedIndex);
  input.oninput = () => {
    query = input.value;
    section = "";
    select.selectedIndex = 0;
    filter();
    if (board.getBoundingClientRect().top < 0)
      board.scrollIntoView({ block: "start" });
  };
  if (section || query) filter();
  const plates = board.querySelectorAll("[data-plate]");
  if ("IntersectionObserver" in window) {
    pictures = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            loadPlate(entry.target);
            observer.unobserve(entry.target);
          }
      },
      { rootMargin: navigator.connection?.saveData ? "0px" : "220px" },
    );
    plates.forEach((el) => pictures.observe(el));
  } else plates.forEach(loadPlate);
  const active = buttons[select.selectedIndex];
  if (active)
    active.parentElement.scrollTop = Math.max(0, active.offsetTop - 160);
}
