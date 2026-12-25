import { resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import {
  mkdirSync,
  copyFileSync,
  cpSync,
  statSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
const deps = resolve(process.env.CAMPUS_MODULES || "node_modules");
const { build } = await import(
  pathToFileURL(resolve(deps, "esbuild/lib/main.js"))
);
const common = {
  bundle: true,
  nodePaths: [deps],
  logLevel: "info",
  legalComments: "eof",
};
mkdirSync("dist/web", { recursive: true });
const icons = createRequire(import.meta.url)(resolve(deps, "lucide"));
const names =
  "LayoutDashboard CalendarDays ClipboardCheck BookOpen FilePenLine GraduationCap Sparkles NotebookPen FolderOpen Grid2X2 Utensils Map Users Ticket Library ShoppingBag Wallet TramFront HeartPulse AlarmClock UserRound Presentation CookingPot Landmark Globe ChevronRight Menu Search FlaskConical ChevronDown Bell X Plus Pencil Trash2 Circle CircleCheck UserCheck ListChecks Clock3 ListTodo MapPin ArrowUpRight Timer Folder RefreshCw Pizza Coffee Sandwich Soup".split(
    " ",
  );
const symbols = names.map(
  (name) =>
    '<symbol id="' +
    name +
    '" viewBox="0 0 24 24">' +
    icons[name]
      .map(
        ([tag, attrs]) =>
          "<" +
          tag +
          " " +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</symbol>",
);
writeFileSync(
  "dist/web/icons.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">' + symbols.join("") + "</svg>",
);
await build({
  ...common,
  entryPoints: ["src/server.js"],
  platform: "node",
  target: "node24",
  format: "esm",
  outfile: "dist/server.mjs",
});
cpSync("web", "dist/web", { recursive: true });
await import("./build-dayflow.mjs");
const client = {
  ...common,
  entryPoints: ["client/main.js"],
  format: "esm",
  external: ["/pdf.min.mjs"],
  minify: true,
};
await build({
  ...client,
  define: { __DEVICE__: "false", __CLOUD__: "false" },
  outfile: "dist/web/app.js",
});
for (const f of ["pdf.min.mjs", "pdf.worker.min.mjs"])
  copyFileSync(resolve(deps, "pdfjs-dist/build", f), "dist/web/" + f);
copyFileSync(
  resolve(
    deps,
    "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  ),
  "dist/web/font.woff2",
);
mkdirSync("dist/licences", { recursive: true });
for (const lib of [
  "@fontsource-variable/plus-jakarta-sans",
  "zod",
  "jsqr",
  "qrcode-generator",
  "pdfjs-dist",
  "lucide",
]) {
  const path = resolve(deps, lib);
  for (const file of readdirSync(path).filter((x) =>
    /^license|^notice/i.test(x),
  ))
    copyFileSync(
      resolve(path, file),
      "dist/licences/" + lib.replace("/", "-") + "-" + file,
    );
}
function footprint(dir) {
  const report = { core: 0, planner: 0, pdf: 0 };
  for (const relative of readdirSync(dir, { recursive: true })) {
    if (relative === "footprint.js") continue;
    const file = statSync(resolve(dir, relative));
    if (file.isFile())
      report[
        relative.startsWith("dayflow")
          ? "planner"
          : relative.startsWith("pdf.")
            ? "pdf"
            : "core"
      ] += file.size;
  }
  writeFileSync(
    resolve(dir, "footprint.js"),
    "window.campusBytes=" + JSON.stringify(report) + ";",
  );
}
footprint("dist/web");
if (process.argv.includes("--mobile")) {
  const base = resolve(process.env.CAMPUS_MOBILE || "mobile");
  const packages = resolve(base, "node_modules");
  const dest = resolve(base, "www");
  cpSync("dist/web", dest, { recursive: true });
  copyFileSync(
    resolve(packages, "sql.js/dist/sql-wasm-browser.wasm"),
    resolve(dest, "sqlite.wasm"),
  );
  await build({
    ...client,
    define: { __DEVICE__: "true", __CLOUD__: "false" },
    nodePaths: [deps, packages],
    outfile: resolve(dest, "app.js"),
  });
  footprint(dest);
  for (const lib of [
    "sql.js",
    "@capacitor/core",
    "@capacitor/android",
    "@capacitor/ios",
  ]) {
    const path = resolve(packages, lib);
    for (const f of readdirSync(path).filter((x) =>
      /^license|^notice/i.test(x),
    ))
      copyFileSync(
        resolve(path, f),
        "dist/licences/" + lib.replace("/", "-") + "-" + f,
      );
  }
}
// Firebase Hosting serves only this static directory. No operator files, secrets or Node sources.
const hosted = "dist/hosted";
mkdirSync(hosted, { recursive: true });
for (const relative of readdirSync("dist/web")) {
  if (relative !== "app.js")
    cpSync("dist/web/" + relative, hosted + "/" + relative, {
      recursive: true,
    });
}
await build({
  ...client,
  define: { __DEVICE__: "false", __CLOUD__: "true" },
  outfile: hosted + "/app.js",
});
// Hosting serves index.html before applying rewrites. Keep the authenticated
// app shell separate so the public homepage loads as plain HTML at the root.
copyFileSync("web/index.html",hosted+"/app.html");
copyFileSync("web/welcome.html",hosted+"/index.html");
footprint(hosted);
