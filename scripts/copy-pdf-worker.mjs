import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const buildDir = path.join(root, "node_modules", "pdfjs-dist", "build");
const targetDir = path.join(root, "public", "pdf");
const targetFile = path.join(targetDir, "pdf.worker.min.mjs");

if (!existsSync(buildDir)) {
  console.error("[copy-pdf-worker] 未找到 pdfjs-dist 构建目录，请先执行 npm install");
  process.exit(1);
}

let sourceFile = path.join(buildDir, "pdf.worker.min.mjs");
if (!existsSync(sourceFile)) {
  const candidates = readdirSync(buildDir).filter(
    (name) => name.startsWith("pdf.worker") && name.endsWith(".mjs"),
  );
  if (candidates.length === 0) {
    console.error("[copy-pdf-worker] pdfjs-dist/build 下未找到 pdf.worker*.mjs");
    process.exit(1);
  }
  const preferred = candidates.find((name) => name.includes("min")) ?? candidates[0];
  sourceFile = path.join(buildDir, preferred);
}

mkdirSync(targetDir, { recursive: true });
copyFileSync(sourceFile, targetFile);
console.log(`[copy-pdf-worker] 已复制 ${path.basename(sourceFile)} -> public/pdf/pdf.worker.min.mjs`);
