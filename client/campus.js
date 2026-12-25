import { menuBoard } from "./menu.js";
import qr from "qrcode-generator";
import jsQR from "jsqr";
import {
  estimatePicker,
  orderStatus,
  selectedEstimate,
} from "./preparation.js";
import {
  state,
  $,
  actions,
  esc,
  icon,
  btn,
  card,
  badge,
  empty,
  edit,
  plus,
  rows,
  row,
  first,
  list,
  item,
  field,
  dialog,
  confirm,
  mutate,
  patch,
  toast,
  localDate,
  when,
  clock,
  date,
  money,
  sum,
} from "./ui.js";
const cash = (n) => money(n / 100);
const pickup = () => localDate(new Date(Date.now() + 15 * 60000)).slice(0, 16);
let slot = "",
  requestId;
const available = (x) => !x.sold && x.stock > 0;
const cost = (x) => Math.round(x.price * (100 - x.discount));
const basket = () =>
  Object.entries(state.cart)
    .map(([id, q]) => ({ x: row("item", id), q }))
    .filter((l) => l.x);
const orderTime = (x) =>
  new Date(x.pickup).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const description = (x) =>
  x.lines.map((l) => l.name + " × " + l.quantity).join(", ");
function ticket(o, staff) {
  const next = {
    Received: "Preparing",
    Preparing: "Ready",
    Ready: "Collected",
  }[o.status];
  const button = staff
    ? next
      ? btn(
          "status:" + o.id + ":" + next,
          next === "Collected"
            ? "Verify pickup"
            : next === "Ready"
              ? "Mark ready"
              : "Start preparing",
          "primary",
        ) +
        (o.status === "Received"
          ? btn("status:" + o.id + ":Rejected", "Reject", "link")
          : "")
      : ""
    : btn("receipt:" + o.id, o.status === "Ready" ? "Pickup QR" : "Receipt");
  return item(
    "#" +
      o.id.slice(0, 6) +
      " · " +
      cash(o.total) +
      (staff ? " · " + o.name : ""),
    description(o) + " · " + orderTime(o),
    orderStatus(o) +
      (staff && o.status === "Received"
        ? estimatePicker(o.id, o.id.slice(0, 6))
        : "") +
      button,
  );
}
export function food(page) {
  const staff = page === "kitchen",
    items = rows("item"),
    orders = rows("order"),
    cart = basket();
  const menu = menuBoard(
    items,
    staff,
    true,
    staff ? plus("item", "New item") : "",
  );
  const picked = orders.filter((x) => x.status === "Collected");
  if (staff)
    return (
      card(
        "Kitchen activity",
        item(
          "Collected orders · " + picked.length,
          "Total orders " + orders.length + " · simulated sales only",
          badge(cash(sum(picked, (x) => x.total)), "green"),
        ) + orders.map((o) => ticket(o, true)).join(""),
        btn("refresh", "Refresh"),
      ) + menu
    );
  return (
    '<p class="notice">Practice orders only. No payments or real kitchen requests.</p><div class="ordering">' +
    "<div>" +
    card(
      "Your basket",
      (cart
        .map(({ x, q }) =>
          item(
            x.name,
            cash(cost(x) * q),
            btn("cart:" + x.id + ":-1", "−") +
              q +
              btn("cart:" + x.id + ":1", "+"),
          ),
        )
        .join("") || empty("Choose something from the menu.")) +
        (cart.length
          ? field(
              "pickup",
              "Pickup date & time",
              "datetime-local",
              slot || pickup(),
              true,
              'id="pickup"',
            ) +
            btn(
              "checkout",
              "Place order · " + cash(sum(cart, (l) => cost(l.x) * l.q)),
              "primary wide",
            )
          : ""),
    ) +
    card(
      "My orders",
      orders.map((o) => ticket(o, false)).join("") ||
        empty("Your receipts will appear here."),
      btn("refresh", icon("RefreshCw"), "bare", "Refresh orders"),
    ) +
    "</div>" +
    menu +
    "</div>"
  );
}
document.addEventListener("change", (e) => {
  if (e.target.id === "pickup") {
    slot = e.target.value;
    requestId = null;
  }
});
actions.refresh = () => state.refresh();
actions.cart = (id, delta) => {
  const q = (state.cart[id] || 0) + Number(delta);
  if (+delta > 0 && q > Math.min(30, row("item", id).stock))
    return toast("No more available.");
  if (q > 0) state.cart[id] = q;
  else delete state.cart[id];
  requestId = null;
  state.render();
};
actions.checkout = async () => {
  const value = $("#pickup").value;
  if (!value) throw Error("Choose a pickup time.");
  const lines = basket().map(({ x, q }) => ({
    item: x.id,
    quantity: q,
    version: x.version,
  }));
  const { id } = await mutate("order", {
    key: (requestId ??= crypto.randomUUID()),
    pickup: new Date(value).toISOString(),
    lines,
  });
  state.cart = {};
  requestId = null;
  slot = "";
  state.render();
  actions.receipt(id);
};
actions.receipt = (id) => {
  const o = row("order", id),
    q = qr(0, "M");
  if (o.token) {
    q.addData(o.token);
    q.make();
  }
  dialog(
    "Receipt #" + id.slice(0, 6),
    "<p>" +
      esc(orderTime(o)) +
      " · " +
      o.status +
      "</p>" +
      o.lines
        .map((x) => item(x.name, "× " + x.quantity, cash(x.quantity * x.unit)))
        .join("") +
      item("Total", "Simulated order · no charge", cash(o.total)) +
      (o.status === "Ready"
        ? '<div class="qr">' +
          q.createSvgTag(5, 20) +
          "<p>Show once at pickup</p><code>" +
          o.token +
          "</code></div>"
        : "") +
      btn("print", "Print receipt"),
  );
};
actions.print = () => window.print();
actions.status = (id, status) => {
  const x = row("order", id),
    send = (token) =>
      mutate("status", {
        id,
        version: x.version,
        status,
        token,
        ...(status === "Preparing" ? selectedEstimate(id) : {}),
      });
  if (status !== "Collected") return send();
  dialog(
    "Verify pickup",
    '<p>Scan the customer’s QR photo or enter their one-time code.</p><label>Scan QR photo<input type="file" name="photo" accept="image/*" capture="environment"></label>' +
      field("code", "Pickup code", "text", "", false),
    async (f) => {
      let token = f.code.trim();
      if (f.photo.size) {
        const img = await createImageBitmap(f.photo),
          el = document.createElement("canvas"),
          scale = Math.min(1, 1400 / Math.max(img.width, img.height));
        el.width = img.width * scale;
        el.height = img.height * scale;
        const ctx = el.getContext("2d");
        ctx.drawImage(img, 0, 0, el.width, el.height);
        img.close();
        token = jsQR(
          ctx.getImageData(0, 0, el.width, el.height).data,
          el.width,
          el.height,
        )?.data;
      }
      if (!token)
        throw Error(
          "Code not detected. Try a clearer photo or enter it manually.",
        );
      await send(token);
    },
    "Confirm collection",
  );
};

export function admin(page) {
  const owner = page === "super";
  return (
    card(
      owner ? "Universities" : "University activity",
      state.schools
        .map((s) => {
          const m = state.metrics.find((x) => x.school === s.id);
          return item(
            s.name + " · " + s.plan,
            m.users +
              " accounts · " +
              m.orders +
              " collected · " +
              cash(m.gross) +
              " gross · " +
              cash(m.fees) +
              " simulated commission (" +
              s.commission +
              "%)",
            owner ? btn("school:" + s.id, "Manage") : "",
          );
        })
        .join("") +
        empty("Plans, tickets and revenue are simulations. No money moves."),
      owner ? btn("school", "Add university", "primary") : "",
    ) +
    card(
      "Campus members",
      (!owner ? btn("pairMentor", "Assign mentor") : "") +
        state.members
          .map((m) =>
            item(
              m.name,
              m.usn,
              badge(m.role) +
                (!state.me.demo &&
                m.id !== state.me.id &&
                m.role !== "super" &&
                (owner || m.role !== "admin")
                  ? btn("role:" + m.id, "Change role") +
                    btn(
                      "permissions:" + m.id,
                      m.suspended ? "Suspended" : "Access",
                    )
                  : ""),
            ),
          )
          .join("") +
        (state.me.demo ? empty("Role grants are disabled for the demo.") : ""),
    ) +
    card(
      "Activity log",
      state.audit
        .map((x) =>
          item(
            x.action,
            "Account " +
              x.actor.slice(0, 8) +
              " · " +
              new Date(x.at).toLocaleString("en-IN"),
          ),
        )
        .join("") || empty("No changes recorded."),
    )
  );
}
actions.school = (id) => {
  const s = state.schools.find((x) => x.id === id);
  dialog(
    "University settings",
    field("name", "Name", "text", s?.name) +
      field("colour", "Brand colour", "color", s?.colour || "#6648dc") +
      field(
        "plan",
        "Simulated plan",
        ["Pilot", "Campus", "Institution"],
        s?.plan,
      ) +
      field(
        "commission",
        "Practice commission (%)",
        "number",
        s?.commission ?? 0,
      ),
    (f) => mutate("school", { id, body: { ...f, commission: +f.commission } }),
  );
};
actions.role = (id) => {
  const m = state.members.find((x) => x.id === id);
  dialog(
    "Change access for " + m.name,
    field(
      "role",
      "Campus access",
      state.me.role === "super"
        ? ["student", "lecturer", "canteen", "admin"]
        : ["student", "lecturer", "canteen"],
      m.role,
    ) + "<p>This signs the member out.</p>",
    (f) => mutate("role", { id, role: f.role }),
    "Apply access",
  );
};
export function events(page) {
  const canManage = ["admin", "coordinator", "librarian"].includes(
      state.me.role,
    ),
    student = state.me.role === "student";
  const controls = (k, x) =>
    state.me.role === "admin" || x.owner === state.me.id ? edit(k, x) : "";
  const reserve = (k, x, label) => {
    if (!student) return "";
    const own = rows(k).find((y) => y.target === x.id);
    return (
      (own && k === "ticket" ? badge("Ticket " + own.code) : "") +
      btn(
        "reserve:" + x.id + ":" + (own ? "cancel" : "add"),
        own ? { ticket: "Cancel", join: "Leave", loan: "Return" }[k] : label,
      )
    );
  };
  if (page === "library")
    return (
      card(
        "Book catalogue",
        list("book", (x) =>
          item(
            x.title,
            x.author + " · " + x.copies + " copies",
            reserve("loan", x, "Borrow") + controls("book", x),
          ),
        ),
        canManage ? plus("book", "Add book") : "",
      ) +
      (canManage
        ? card(
            "Active loans",
            list("loan", (x) =>
              item(
                row("book", x.target)?.title,
                state.members.find((m) => m.id === x.owner)?.name,
              ),
            ),
          )
        : "")
    );
  if (page === "market")
    return (
      card(
        "Student listings",
        list(
          "listing",
          (x) =>
            item(
              x.title + " · " + money(x.price),
              x.note + " · " + x.contact,
              (x.sold ? badge("Sold", "rose") : "") + controls("listing", x),
            ),
          "No listings. Share a book or supplies with your campus.",
        ),
        plus("listing", "New listing"),
      ) +
      empty(
        "Your listing and contact details are visible to students in this campus. Payments are disabled.",
      )
    );
  return (
    card(
      "Announcements",
      list("announcement", (x) =>
        item(x.title, x.note, controls("announcement", x)),
      ),
      ["lecturer", "admin", "coordinator", "placement"].includes(state.me.role)
        ? plus("announcement", "Post")
        : "",
    ) +
    card(
      "Campus events",
      list("event", (x) =>
        item(
          x.title + " · " + (x.price ? money(x.price) + " simulated" : "Free"),
          date(x.date) +
            " · " +
            clock(x.time) +
            " · " +
            x.room +
            " · " +
            x.note,
          reserve("ticket", x, "Reserve ticket") + controls("event", x),
        ),
      ),
      canManage ? plus("event", "New event") : "",
    ) +
    card(
      "Clubs",
      list("club", (x) =>
        item(x.name, x.note, reserve("join", x, "Join") + controls("club", x)),
      ),
      canManage ? plus("club", "Add club") : "",
    )
  );
}
actions.reserve = (id, mode) =>
  mutate("reserve", { id, cancel: mode === "cancel" });
