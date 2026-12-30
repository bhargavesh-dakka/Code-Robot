// Copies the Pyodide runtime (CPython compiled to WebAssembly) from node_modules into public/sandbox/pyodide,
// so the Python sandbox is served from our own origin (no CDN, works offline once cached).
// Runs before `next dev` and `next build`; the copied files are git-ignored.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = path.join(root, "node_modules", "pyodide");
const to = path.join(root, "public", "sandbox", "pyodide");
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

if (!existsSync(from)) {
  console.error("pyodide is not installed; run `npm install` in frontend/ first.");
  process.exit(1);
}
mkdirSync(to, { recursive: true });
for (const file of files) copyFileSync(path.join(from, file), path.join(to, file));
console.log(`Copied ${files.length} Pyodide files to public/sandbox/pyodide`);
