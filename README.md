# gitai-rewriters

文章を「〜風」の文体に書き換えるAIエージェント用スキル集。**AIとの会話ログを丸ごと投げると、対話の痕跡が一切ない独立した読み物として出力される**のが最大の特徴です。

## 特徴

- **20種の文体**: なんJ民風、ギャル風、新聞記事風、絵本風、漫才風など
- **AI痕跡の完全除去**: 「ご質問の件」「いかがでしたか」等の対話痕跡、「バージョン2」「最終版」等のイテレーション文言を自動で除去し、最初からそう書かれた記事のように再構成します
- **要約しない**: 元の情報をすべてトレースします。数値・固有名詞・コードは原文のまま
- **マルチエージェント対応**: Claude Code / Codex / Cursor ほか、SKILL.md対応エージェントで動作

## インストール

```bash
# 全部入り
npx skills add phyten/gitai-rewriters --all

# 選んで入れる
npx skills add phyten/gitai-rewriters --skill gitai-nanj --skill gitai-shinbun

# Claude Code のみに入れる
npx skills add phyten/gitai-rewriters -a claude-code
```

## 使い方

エージェントに文章（またはAIとの会話ログ全文）を渡して、文体を指定するだけ:

> この会話ログをなんJ風の記事にして
> このメモを新聞記事風にまとめて
> ChatGPTとのやり取りを貼るので、絵本風にして

## 収録スキル

| スキル | 文体 | | スキル | 文体 |
|---|---|---|---|---|
| gitai-nanj | なんJ民風 | | gitai-wikipedia | Wikipedia風 |
| gitai-ojisan | おじさん構文 | | gitai-ronbun | 学術論文風 |
| gitai-gal | ギャル風 | | gitai-kyokasho | 教科書風 |
| gitai-ishikitakai | 意識高い系風 | | gitai-jikokeihatsu | 自己啓発書風 |
| gitai-yurublog | ゆるふわブログ風 | | gitai-ranobe | ラノベ風 |
| gitai-shinbun | 新聞記事風 | | gitai-ehon | 絵本・童話風 |
| gitai-shukanshi | 週刊誌風 | | gitai-kaidan | 怪談風 |
| gitai-press | プレスリリース風 | | gitai-bungo | 文豪風 |
| gitai-keigo | 慇懃ビジネス敬語風 | | gitai-manzai | 漫才風 |
| gitai-jikkyo | 実況中継風 | | gitai-poem | ポエム風 |

## 共通コア原則

全スキルには `src/core/rewrite-core.md` の共通原則が埋め込まれています。

1. **AI対話痕跡の完全除去** — 対話参照・AI定型句・User/Assistant構造を消し、独立記事化する
2. **バージョン痕跡の無条件除去** — 「v2」「確定版」「最終版」等を削除し、複数バージョンは最新のみ採用する
3. **忠実トレース** — 要約禁止。実質情報をすべて拾う
4. **コード聖域** — コード・表・数式・URLは一字も改変しない
5. **AI口調の漂白** — 過剰な箇条書きや定型接続を文体固有の語りに解体する
6. **独立記事化** — 初見の読者が単体で読める完結した読み物にする

## 開発

文体ルールは `src/styles/`、共通原則は `src/core/rewrite-core.md` にあります。編集後は:

```bash
npm run build   # src/ から skills/ を再生成
npm test        # ビルド再現性・構造・痕跡NGワードの機械チェック
```

リライト出力の痕跡チェックは単体でも使えます:

```bash
node tests/check-traces.mjs 出力ファイル.md
```

`skills/` は生成物ですがコミット対象です（npx skills がリポジトリ内のSKILL.mdを直接探索するため）。スキル名の接頭語は `scripts/build.mjs` の `PREFIX` 定数1箇所で一括変更できます。

## ライセンス

MIT
