// Copies the pdf.js worker from the installed pdfjs-dist into public/ so it is
// served as a static, fully-local asset (no CDN, no bundler asset-URL quirks).
// Runs automatically before `dev` and `build` so it stays in sync with the
// installed pdfjs-dist version.
import { cpSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pdfjsPkg = require.resolve("pdfjs-dist/package.json");
const pdfjsDir = dirname(pdfjsPkg);

const src = join(pdfjsDir, "build", "pdf.worker.min.mjs");
const destDir = join(process.cwd(), "public");
const dest = join(destDir, "pdf.worker.min.mjs");

mkdirSync(destDir, { recursive: true });
cpSync(src, dest);
console.log(`[copy-pdf-worker] ${src} -> ${dest}`);
