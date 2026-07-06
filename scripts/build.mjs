#!/usr/bin/env node
// src/ から skills/ を生成する。依存パッケージなし（Node 標準のみ）。
// スキル名の接頭語はこの PREFIX 定数だけで一元管理する。
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const PREFIX = "gitai";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "src");
const stylesDir = join(srcDir, "styles");
const skillsDir = join(root, "skills");

const core = readFileSync(join(srcDir, "core", "rewrite-core.md"), "utf8").trim();
const template = readFileSync(join(srcDir, "template.md"), "utf8");

function parseStyle(path) {
  const raw = readFileSync(path, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) throw new Error(`${path}: frontmatter がありません`);
  const fm = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  for (const key of ["name", "description"]) {
    if (!fm[key]) throw new Error(`${path}: frontmatter.${key} がありません`);
  }
  return { id: basename(path, ".md"), name: fm.name, description: fm.description, body: raw.slice(m[0].length).trim() };
}

const styleFiles = readdirSync(stylesDir).filter((f) => f.endsWith(".md")).sort();
if (styleFiles.length === 0) throw new Error("src/styles/ に文体定義がありません");

const expectedDirs = new Set();
for (const file of styleFiles) {
  const style = parseStyle(join(stylesDir, file));
  const skillName = `${PREFIX}-${style.id}`;
  expectedDirs.add(skillName);

  const skillMd = template
    .replaceAll("{{PREFIX}}", PREFIX)
    .replaceAll("{{STYLE_ID}}", style.id)
    .replaceAll("{{STYLE_NAME}}", style.name)
    .replaceAll("{{STYLE_DESCRIPTION}}", style.description)
    .replaceAll("{{CORE}}", core)
    .replaceAll("{{STYLE_BODY}}", style.body);

  const lineCount = skillMd.split("\n").length;
  if (lineCount > 500) throw new Error(`${skillName}: SKILL.md が ${lineCount} 行あります（上限 500 行）`);

  const dir = join(skillsDir, skillName);
  mkdirSync(join(dir, "references"), { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), `${skillMd.trim()}\n`);
  writeFileSync(join(dir, "references", "core.md"), `${core}\n`);
  console.log(`built: skills/${skillName}/SKILL.md (${lineCount} lines)`);
}

// styles に対応しない生成物ディレクトリを掃除する（rename 時の残骸防止）
if (existsSync(skillsDir)) {
  for (const entry of readdirSync(skillsDir)) {
    if (entry.startsWith(`${PREFIX}-`) && !expectedDirs.has(entry)) {
      rmSync(join(skillsDir, entry), { recursive: true });
      console.log(`pruned: skills/${entry}`);
    }
  }
}

console.log(`OK: ${styleFiles.length} skills built with prefix "${PREFIX}"`);
