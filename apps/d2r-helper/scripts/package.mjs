// 빌드 산출물을 사이드로드용 zip으로 묶는 스크립트 (pnpm run package)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

const outDir = path.join(root, "out");
const zipName = `d2r-helper-v${pkg.version}.zip`;
const zipPath = path.join(outDir, zipName);

console.log("[package] pnpm run build");
execFileSync("npx", ["rollup", "-c"], { cwd: root, stdio: "inherit" });

if (!existsSync(path.join(root, "dist", "index.js"))) {
  console.error("[package] dist/index.js 없음 — 빌드 실패");
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
if (existsSync(zipPath)) rmSync(zipPath);

const entries = ["dist", "plugin.json", "package.json", "assets"];
console.log(`[package] zip -> out/${zipName}`);
execFileSync("zip", ["-r", path.join("out", zipName), ...entries], {
  cwd: root,
  stdio: "inherit",
});

console.log(`[package] 완료: out/${zipName}`);
