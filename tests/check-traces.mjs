#!/usr/bin/env node
// リライト出力に AI 対話・バージョンの痕跡が残っていないか機械チェックする。
// 使い方: node tests/check-traces.mjs <file...>   （引数なしなら stdin を検査）
// SKILL.md 自体はルール記述として NG ワードを含むため、このチェックの対象にしない。
import { readFileSync } from "node:fs";

export const NG_PATTERNS = [
  "バージョン",
  "Ver.",
  /\bv\d+\b/i,
  "第2版",
  "改訂版",
  "修正版",
  "確定版",
  "最終版",
  /\bfinal\b/i,
  "修正しました",
  "ご質問",
  "いかがでしたか",
  "お役に立て",
  "先ほどの回答",
  "Assistant",
  "User:",
];

export function findTraces(text) {
  const hits = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    for (const pattern of NG_PATTERNS) {
      const matched = pattern instanceof RegExp ? pattern.test(line) : line.includes(pattern);
      if (matched) hits.push({ line: i + 1, pattern: String(pattern), text: line.trim().slice(0, 80) });
    }
  });
  return hits;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop());
if (isMain) {
  const files = process.argv.slice(2);
  const sources = files.length > 0
    ? files.map((f) => [f, readFileSync(f, "utf8")])
    : [["(stdin)", readFileSync(0, "utf8")]];

  let failed = false;
  for (const [label, text] of sources) {
    const hits = findTraces(text);
    if (hits.length > 0) {
      failed = true;
      console.error(`NG: ${label} に痕跡が ${hits.length} 件あります`);
      for (const h of hits) console.error(`  L${h.line} [${h.pattern}] ${h.text}`);
    } else {
      console.log(`OK: ${label}`);
    }
  }
  process.exit(failed ? 1 : 0);
}
