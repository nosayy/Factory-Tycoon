import { cp, mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const entries = [
  "index.html",
  "style.css",
  "main.js",
  "Core",
  "Data",
  "Render",
  "Assets",
  "Ui",
  "Coop",
  "lib",
  "public"
];

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function collectJavaScript(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      found.push(...await collectJavaScript(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      found.push(fullPath);
    }
  }
  return found;
}

async function verifyRelativeImports(files) {
  const importPattern = /(?:\bfrom\s*|\bimport\s*)["'](\.{1,2}\/[^"']+)["']/g;
  const missing = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(importPattern)) {
      const localSpecifier = match[1].split(/[?#]/, 1)[0];
      const target = path.resolve(path.dirname(file), localSpecifier);
      if (!target.startsWith(root + path.sep) || !await exists(target)) {
        missing.push(`${path.relative(root, file)} -> ${match[1]}`);
      }
    }
  }
  if (missing.length) {
    throw new Error("Missing or unsafe local module imports:\n" + missing.join("\n"));
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of entries) {
  const source = path.join(root, entry);
  if (!await exists(source)) {
    if (entry === "public") continue;
    throw new Error(`Required build input is missing: ${entry}`);
  }
  await cp(source, path.join(output, entry), { recursive: true, force: true });
}

const html = await readFile(path.join(output, "index.html"), "utf8");
if (!/<div id="main-menu"(?![^>]*\bhidden\b)/.test(html)) {
  throw new Error("Main menu must be visible in the HTML before JavaScript initialization.");
}
for (const requiredAsset of ["style.css", "lib/peerjs.min.js", "main.js"]) {
  if (!html.includes(requiredAsset) || !await exists(path.join(output, requiredAsset))) {
    throw new Error(`HTML entry point references a missing asset: ${requiredAsset}`);
  }
}

if (!await exists(path.join(output, "Assets", "building-atlas.svg"))) {
  throw new Error("Static build is missing the isometric building sprite atlas.");
}

const jsFiles = [
  path.join(output, "main.js"),
  ...await collectJavaScript(path.join(output, "Core")),
  ...await collectJavaScript(path.join(output, "Data")),
  ...await collectJavaScript(path.join(output, "Render")),
  ...await collectJavaScript(path.join(output, "Ui")),
  ...await collectJavaScript(path.join(output, "Coop"))
];
await verifyRelativeImports(jsFiles);

console.log(`Static game build ready: dist/ (${jsFiles.length} JavaScript modules checked)`);
