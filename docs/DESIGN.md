# 文体リライター・スキル集 設計書

AIエージェント（Claude Code / Codex 等）にインストールして使える「〜風リライター」スキル集リポジトリの設計書。この文書をClaude Codeに渡し、フェーズ順に構築させることを想定する。

---

## 1. コンセプト

**「AIとのやり取りログを丸ごと投げると、指定した文体の"独立した読み物"が出てくる」**

- 入力: ChatGPT/Claude等との会話ログ、技術メモ、下書き、なんでも
- 出力: 指定文体のMarkdown記事。**AI対話由来であることが一切わからない**形
- 要約ではなく全内容トレース。情報を落とさない
- 「バージョン2」「確定版」「最終版」等のイテレーション痕跡は**前提として無条件除去**（オプションではない）

この「痕跡除去＋忠実トレース」の共通原則（＝根幹）を1つのコアモジュールに集約し、20種の文体スキルすべてがそれを継承する。

## 2. リポジトリ名の案

| 案 | スキル名の例 | 寸評 |
|---|---|---|
| **gitai-rewriters（擬態）** ★推奨 | `gitai-nanj`, `gitai-gal` | 「AI由来を悟らせず人間の文体に擬態する」という本質にドンピシャ。短く衝突しにくい |
| narikiri-rewriters（なりきり） | `narikiri-nanj` | 直感的で親しみやすい。やや長い |
| buntai-rewriters（文体） | `buntai-nanj` | 説明的で無難。検索性は良いが面白みは薄い |
| shichihenge（七変化） | `shichihenge-nanj` | ネーミングとして楽しいが20種あるので数が合わない |
| restyle-skills | `restyle-nanj` | 英語圏にも通じる。skills.sh での発見性は最良 |

本書では以降 `gitai-rewriters` / `gitai-<style>` 表記で統一する。別名採用時は一括置換でよい（ビルドスクリプトの `PREFIX` 定数1箇所の変更で全スキル名が切り替わる設計にする）。

## 3. リポジトリ設計

```
gitai-rewriters/
├── README.md                  # 利用者向け（ドラフト同梱: README.draft.md）
├── package.json               # name/description/license のみ。npm公開は不要
├── skills/                    # ★ npx skills add が探索する場所（生成物。コミットする）
│   ├── gitai-nanj/
│   │   ├── SKILL.md           # frontmatter + コア原則 + 文体ルール（ビルド生成）
│   │   └── references/
│   │       └── core.md        # 根幹モジュールのコピー（ビルド時同期）
│   ├── gitai-gal/
│   │   └── ...
│   └── ...（全20スタイル）
├── src/                       # ★ 唯一の編集対象（単一ソース）
│   ├── core/
│   │   └── rewrite-core.md    # 根幹: 痕跡除去・忠実性の共通原則
│   ├── styles/
│   │   ├── nanj.md            # 文体定義（frontmatter: name/description + 文体ルール本文）
│   │   ├── gal.md
│   │   └── ...（20ファイル）
│   └── template.md            # SKILL.md 合成テンプレート
├── scripts/
│   └── build.mjs              # src → skills/ を生成（Node標準のみ、依存ゼロ）
└── tests/
    ├── fixtures/
    │   ├── ai-log-basic.txt       # 素朴なQ&Aログ
    │   ├── ai-log-versioned.txt   # 「v2」「最終版」等を含むログ
    │   └── tech-with-code.txt     # コードブロック入り技術文
    └── check-traces.mjs           # 痕跡NGワードの機械チェック
```

### 設計判断のポイント

- **skills/ は生成物だがコミットする**: npx skills add はリポジトリ内のSKILL.mdを探索してインストールするため、生成済みの状態でpushしておく必要がある。ビルド忘れ防止にCI（GitHub Actions）で `build → git diff --exit-code` を回すとよい
- **単一ソース原則**: 根幹ルールは `src/core/rewrite-core.md` の1ファイルのみ。20スキルへの反映はビルドで行う。コア原則を直したら `npm run build` で全スキルが更新される
- **SKILL.md への埋め込み方式**: コア原則はSKILL.md本文に**直接埋め込む**（references参照ではなく）。理由: エージェントがreferencesを読み飛ばすリスクを排除するため。references/core.md は人間の閲覧用として併置
- **1スキル=1文体**: 「styleを引数で切り替える単一スキル」案は却下。descriptionによる自動トリガー（「ギャル風にして」→ gitai-gal が発火）が効かなくなるため

### SKILL.md 合成規則（template.md）

```
---
name: gitai-<style>            # styles/<style>.md の frontmatter から
description: <文体固有のトリガー説明> + 共通の後置文
---
# <文体名>リライター
{{CORE}}                        ← src/core/rewrite-core.md の全文
{{STYLE}}                       ← src/styles/<style>.md の本文（文体ルール・実例）
{{WORKFLOW}}                    ← 共通ワークフロー（テンプレート内固定）
```

description には全スキル共通で「AIとの会話ログを渡された場合は対話の痕跡を消して独立記事化する」旨を含める（トリガー精度向上のため）。

## 4. 根幹（rewrite-core.md）

全スキルの心臓部。同梱の `core/rewrite-core.md` が完成版ドラフト。要点:

1. **AIログ・ロンダリング**: 対話参照（「ご質問の件」「先ほどの回答」）、AI定型句（「いかがでしたか」）、役割の痕跡をすべて除去し、独立記事として再構成する
2. **バージョン痕跡の無条件除去**: 「v2」「バージョン3」「確定版」「最終版」「改訂版」「(修正済み)」等を削除。ログ内に複数バージョンが存在する場合は**最新版の内容のみ**を採用し、旧版や修正経緯には触れない
3. **忠実トレース**: 要約禁止。ログ内の実質的な情報はすべて拾う。数値・固有名詞・結論を歪めない
4. **FAQ退避**: どうしても問答形式でしか表現できない内容は「よくある質問」セクションに一般化して逃がす（「ユーザーが聞いた」ではなく「よくある疑問」として書く）
5. **コード聖域**: コードブロック・表・数式・URLは原文のまま
6. **AI口調の漂白**: 過剰な箇条書き、「〜することが重要です」の連発、「結論として」等の型を文体変換の過程で解体する

## 5. 収録スタイル（20種）

詳細仕様は同梱の `skills-catalog.md` を参照。一覧:

| # | id | 文体 | 系統 |
|---|---|---|---|
| 1 | nanj | なんJ民風 | ネット |
| 2 | ojisan | おじさん構文 | ネット |
| 3 | gal | ギャル風 | ネット |
| 4 | ishikitakai | 意識高い系風 | ネット |
| 5 | yurublog | ゆるふわブログ風 | ネット |
| 6 | shinbun | 新聞記事風 | 報道・実務 |
| 7 | shukanshi | 週刊誌風 | 報道・実務 |
| 8 | press | プレスリリース風 | 報道・実務 |
| 9 | keigo | 慇懃ビジネス敬語風 | 報道・実務 |
| 10 | wikipedia | Wikipedia風 | 知識 |
| 11 | ronbun | 学術論文風 | 知識 |
| 12 | kyokasho | 教科書風 | 知識 |
| 13 | jikokeihatsu | 自己啓発書風 | 知識 |
| 14 | ranobe | ラノベ風 | 物語 |
| 15 | ehon | 絵本・童話風 | 物語 |
| 16 | kaidan | 怪談風 | 物語 |
| 17 | bungo | 文豪（明治文語）風 | 物語 |
| 18 | manzai | 漫才風 | 演芸 |
| 19 | jikkyo | 実況中継風 | 演芸 |
| 20 | poem | ポエム風 | 演芸 |

既存の `nanj-rewriter`（最適化済み）をリファレンス実装として `skills/gitai-nanj/` に移植する。同梱の `skills/gitai-nanj/SKILL.md` はコア原則統合済みの完成イメージ。

## 6. 構築フェーズ（Claude Codeへの指示順）

**Phase 0 — 雛形**: ディレクトリ構造、package.json、build.mjs（src/styles/*.md を走査し template.md と core を合成して skills/ へ出力。PREFIX定数で接頭語を一元管理）

**Phase 1 — 根幹確定**: 同梱 `core/rewrite-core.md` を `src/core/` に配置。痕跡NGワードリストを `tests/check-traces.mjs` に落とす

**Phase 2 — リファレンス1本**: nanj を移植して build を通し、`npx skills add ./ --list` でローカル検出を確認。Claude Codeセッションで fixtures を食わせて出力品質を確認

**Phase 3 — 横展開**: skills-catalog.md の仕様から残り19の `src/styles/*.md` を生成。各スタイルに Before/After 実例を最低1つ入れる（実例の質がスキルの質を決める）

**Phase 4 — 検証**: fixtures × 全スタイルで出力し、(a) check-traces.mjs の機械チェック（NGワード不検出）、(b) 情報欠落の目視確認、(c) description のトリガー確認（「〜風にして」で正しいスキルが選ばれるか）

**Phase 5 — 公開**: README整備 → GitHub公開 → `npx skills add <owner>/gitai-rewriters` で本番導線を確認

## 7. インストール（利用者導線）

```bash
# 全部入り
npx skills add <owner>/gitai-rewriters --all

# 選んで入れる
npx skills add <owner>/gitai-rewriters --skill gitai-nanj --skill gitai-gal

# Claude Code だけに入れる
npx skills add <owner>/gitai-rewriters -a claude-code
```

インストール後は「この会話ログをなんJ風の記事にして」等で自動発火する。

## 8. 将来拡張（スコープ外メモ）

- 英語文体パック（tabloid / academic / Reddit風）
- `gitai-mix`: 複数文体のA/B出し比べスキル
- skills.sh ディレクトリへの掲載申請
