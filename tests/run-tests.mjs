#!/usr/bin/env node
// 自動テスト: ビルド再現性 / 生成物の構造検証 / check-traces の自己テスト
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { findTraces } from "./check-traces.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const fail = (msg) => { failures++; console.error(`FAIL: ${msg}`); };
const ok = (msg) => console.log(`ok: ${msg}`);

// 1. ビルド再現性: build 前後で skills/ が git 的に変化しないこと
execFileSync("node", [join(root, "scripts", "build.mjs")], { stdio: "pipe" });
const diff = execFileSync("git", ["-C", root, "status", "--porcelain", "--", "skills"], { encoding: "utf8" });
if (diff.trim() !== "") fail(`skills/ がビルドで変化しました（コミット漏れ）:\n${diff}`);
else ok("build reproducibility: skills/ はコミット済みの内容と一致");

// 2. 生成物の構造検証
const skillsDir = join(root, "skills");
const dirs = readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory());
if (dirs.length === 0) fail("skills/ が空です");
const core = readFileSync(join(root, "src", "core", "rewrite-core.md"), "utf8").trim();
for (const dir of dirs) {
  const path = join(skillsDir, dir, "SKILL.md");
  const text = readFileSync(path, "utf8");
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { fail(`${dir}: frontmatter がありません`); continue; }
  const name = fm[1].match(/^name:\s*(.+)$/m)?.[1]?.trim();
  if (name !== dir) fail(`${dir}: frontmatter.name (${name}) がディレクトリ名と不一致`);
  if (!/^description:\s*.+$/m.test(fm[1])) fail(`${dir}: description がありません`);
  if (!text.includes("## 1. AI対話痕跡の完全除去")) fail(`${dir}: コア原則が埋め込まれていません`);
  if (!text.includes("## ワークフロー")) fail(`${dir}: ワークフローがありません`);
  if (!/Before|変換前/.test(text)) fail(`${dir}: Before/After 実例がありません`);
  if (text.split("\n").length > 500) fail(`${dir}: SKILL.md が 500 行を超えています`);
  const refCore = readFileSync(join(skillsDir, dir, "references", "core.md"), "utf8").trim();
  if (refCore !== core) fail(`${dir}: references/core.md が src/core と同期していません`);
}
ok(`structure: ${dirs.length} skills を検証`);

// 3. check-traces の自己テスト
const versioned = readFileSync(join(root, "tests", "fixtures", "ai-log-versioned.txt"), "utf8");
if (findTraces(versioned).length === 0) fail("check-traces がバージョン入りフィクスチャを検出できていません");
else ok("check-traces: versioned フィクスチャを検出");
const clean = "サーバーの再起動は毎週月曜の午前3時に行われる。手順は cron で自動化済みだ。";
if (findTraces(clean).length !== 0) fail("check-traces がクリーンな文を誤検出しました");
else ok("check-traces: クリーンな文を通過");

if (failures > 0) { console.error(`\n${failures} 件失敗`); process.exit(1); }
console.log("\nOK: all tests passed");
