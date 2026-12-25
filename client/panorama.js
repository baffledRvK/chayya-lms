import {
  actions,
  state,
  $,
  rows,
  first,
  row,
  item,
  empty,
  card,
  btn,
  esc,
  mutate,
  field,
  dialog,
  upload,
  fileURL,
  toast,
  download,
} from "./ui.js";
const key = () => "floor:" + state.me.id + ":";
const size = (blob) => blob.size.toLocaleString("en-IN") + " bytes";
export function routeTo(floor, room) {
  const from = first("location");
  const stairs =
    from.floor != null && from.floor !== floor
      ? "Change to floor " + floor + " via the lift or stairs. "
      : "";
  const positions = { Stairs: 0, Centre: 5, East: 11 };
  const n = Number(room.slice(1)),
    index = n < 15 ? n - 4 : n - 14;
  if (!Number.isFinite(index))
    return stairs + "From the passage, head towards the stairs.";
  const origin = from.floor === floor ? from.spot : "Stairs";
  const steps = index - positions[origin];
  return (
    stairs +
    "From " +
    origin +
    ", " +
    (steps
      ? "move " +
        Math.abs(steps) +
        " room spacing" +
        (Math.abs(steps) === 1 ? "" : "s") +
        (steps > 0 ? " east. " : " west. ")
      : "stay here. ") +
    (n < 15 ? "North" : "South") +
    " side of the passage. Sample geometry only."
  );
}
async function storageEstimate() {
  try {
    const s = await navigator.storage.estimate();
    return (
      "Browser allowance remaining · " +
      (s.quota - s.usage).toLocaleString("en-IN") +
      " bytes"
    );
  } catch {
    return "Free space information unavailable.";
  }
}
actions.floorCopy = async (floor) => {
  const n = +floor;
  const data = Array.from(
    { length: 20 },
    (_, i) => String(n) + String(i + 5).padStart(2, "0"),
  );
  const text =
    "Chayya LMS · Fictional F Block floor " +
    n +
    " · v1\nFor practice only. No verified campus directions.\n\nFrom west to east\nNorth side · " +
    data.slice(0, 10).join(" — ") +
    "\nStairs / lift — Centre — East\nSouth side · " +
    data.slice(10).join(" — ");
  const blob = new Blob([text], { type: "text/plain" });
  dialog(
    "Save floor " + n + " offline",
    "<p>" +
      size(blob) +
      " · lightweight text map</p><p>" +
      (await storageEstimate()) +
      '</p><p class="pre">' +
      esc(text) +
      "</p>",
    () => {
      localStorage.setItem(key() + n, text);
      download("F-" + n + "-practice-map.txt", blob);
      state.render();
    },
    "Keep floor & download",
  );
};
actions.removeFloor = (n) => {
  localStorage.removeItem(key() + n);
  state.render();
};
actions.savedFloor = (n) =>
  dialog(
    "Offline floor " + n,
    '<p class="pre">' + esc(localStorage.getItem(key() + n)) + "</p>",
  );
export function tours() {
  const manager = state.me.role === "admin";
  const floors = [0, 1, 2, 3, 4].filter((n) => localStorage.getItem(key() + n));
  return (
    card(
      "360° walkthrough",
      "<p>Try the calibration grid or open a published 2∶1 panorama. Drag to look around. Campus imagery requires permission.</p>" +
        btn("look:grid", "Explore calibration grid") +
        rows("panorama")
          .map((x) =>
            item(
              x.title,
              x.building +
                " · floor " +
                x.floor +
                (x.published ? " · published" : " · draft"),
              btn("look:" + x.id, "Open") +
                (manager && x.owner === state.me.id
                  ? btn("manageView:" + x.id, "Edit")
                  : ""),
            ),
          )
          .join(""),
      manager ? btn("manageView", "Add panorama", "primary") : "",
    ) +
    (floors.length
      ? card(
          "Offline floors",
          floors
            .map((n) =>
              item(
                "Floor " + n,
                size(new Blob([localStorage.getItem(key() + n)])),
                btn("savedFloor:" + n, "Read") +
                  btn("removeFloor:" + n, "Remove"),
              ),
            )
            .join(""),
        )
      : "")
  );
}
actions.manageView = (id) => {
  const v = row("panorama", id);
  dialog(
    "Manage viewpoint",
    field("title", "Viewpoint", "text", v?.title) +
      field("building", "Building", "text", v?.building) +
      field("floor", "Floor", "number", v?.floor || 0) +
      (v
        ? ""
        : '<label>2∶1 equirectangular JPEG<input type="file" name="image" accept="image/jpeg" required></label>') +
      field(
        "published",
        "Publish to members · I have permission",
        "checkbox",
        v?.published,
        false,
      ) +
      "<h3>Connected views</h3>" +
      rows("panorama")
        .filter((x) => x.id !== id)
        .map(
          (x) =>
            '<label class="checkline"><input type="checkbox" name="links" value="' +
            x.id +
            '" ' +
            (v?.links.includes(x.id) ? "checked" : "") +
            ">" +
            esc(x.title) +
            "</label>",
        )
        .join(""),
    async (f, form) => {
      let file = v?.file;
      if (!v) {
        if (f.image.size > 5242880) throw Error("Choose a JPEG under 5 MB.");
        const image = await createImageBitmap(f.image);
        const valid =
          Math.abs(image.width / image.height - 2) < 0.04 &&
          image.width <= 8192;
        image.close();
        if (!valid) throw Error("Choose a 2∶1 image up to 8192 pixels wide.");
        file = await upload(f.image, "Panorama");
      }
      await mutate("flow/panorama", {
        id,
        version: v?.version,
        body: {
          title: f.title,
          building: f.building,
          floor: +f.floor,
          file,
          published: !!f.published,
          links: new FormData(form).getAll("links"),
        },
      });
    },
  );
};
function grid() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");
  for (let n = 0; n < 24; n++)
    for (let j = 0; j < 12; j++) {
      ctx.fillStyle =
        j < 6
          ? (n + j) % 2
            ? "#d6d0ff"
            : "#ebe7ff"
          : (n + j) % 2
            ? "#39577b"
            : "#284467";
      ctx.fillRect(n * 64, j * 64, 64, 64);
    }
  ctx.textAlign = "center";
  ctx.font = "bold 36px sans-serif";
  for (const [i, label] of ["WEST", "NORTH", "EAST", "SOUTH"].entries()) {
    ctx.fillStyle = "#332c66";
    ctx.fillText(label, 384 * i + 192, 345);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
      "CALIBRATION • " + ((i * 90 + 270) % 360) + "°",
      384 * i + 192,
      435,
    );
  }
  return canvas;
}
actions.look = async (id) => {
  const x = row("panorama", id);
  const image = x
    ? await createImageBitmap(await (await fetch(fileURL(x.file))).blob())
    : grid();
  const source = document.createElement("canvas"),
    w = (source.width = Math.min(3072, image.width)),
    h = (source.height = w / 2);
  const ctx = source.getContext("2d");
  ctx.drawImage(image, 0, 0, w, h);
  image.close?.();
  const pixels = ctx.getImageData(0, 0, w, h).data;
  dialog(
    x?.title || "Demo · 360° calibration",
    '<canvas id="sphere" aria-label="Panorama. Use the arrow keys or drag to turn." tabindex="0" width="540" height="300"></canvas><div class="actions">' +
      [
        ["left", "Left"],
        ["right", "Right"],
        ["up", "Up"],
        ["down", "Down"],
        ["in", "Zoom in"],
        ["out", "Zoom out"],
      ]
        .map(([k, l]) => btn("pan:" + k, l))
        .join("") +
      "</div>" +
      rows("panorama")
        .filter((y) => x?.links.includes(y.id))
        .map((y) => btn("look:" + y.id, esc(y.title)))
        .join(""),
  );
  const el = $("#sphere"),
    target = el.getContext("2d"),
    out = target.createImageData(el.width, el.height);
  let yaw = -Math.PI / 4,
    pitch = 0,
    zoom = 1,
    last,
    tick;
  function render() {
    tick = 0;
    const sin = Math.sin(pitch),
      cos = Math.cos(pitch),
      f = zoom * 245;
    for (let y = 0, i = 0; y < el.height; y++) {
      const dy = 150 - y,
        b = dy * cos + f * sin,
        c = f * cos - dy * sin;
      for (let x = 0; x < el.width; x++, i += 4) {
        const a = x - 270,
          u = ((Math.atan2(a, c) + yaw) / (2 * Math.PI) + 0.5) % 1,
          v = 0.5 - Math.atan2(b, Math.sqrt(a * a + c * c)) / Math.PI;
        const j =
          4 *
          (Math.min(h - 1, Math.floor(v * h)) * w +
            Math.floor(((u + 1) % 1) * w));
        out.data[i] = pixels[j];
        out.data[i + 1] = pixels[j + 1];
        out.data[i + 2] = pixels[j + 2];
        out.data[i + 3] = 255;
      }
    }
    target.putImageData(out, 0, 0);
  }
  function turn(x, y, z = 1) {
    yaw += x;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + y));
    zoom = Math.max(0.55, Math.min(3, zoom * z));
    tick ||= requestAnimationFrame(render);
  }
  actions.pan = (n) =>
    turn(
      ...{
        left: [-0.35, 0],
        right: [0.35, 0],
        up: [0, 0.25],
        down: [0, -0.25],
        in: [0, 0, 1.3],
        out: [0, 0, 1 / 1.3],
      }[n],
    );
  el.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      actions.pan(e.key.slice(5).toLowerCase());
    }
  };
  el.onpointerdown = (e) => {
    last = e;
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (last) {
      turn((last.clientX - e.clientX) / 170, (e.clientY - last.clientY) / 170);
      last = e;
    }
  };
  el.onlostpointercapture = () => (last = null);
  $("#dialog").addEventListener(
    "close",
    () => {
      delete actions.pan;
    },
    { once: true },
  );
  render();
};
