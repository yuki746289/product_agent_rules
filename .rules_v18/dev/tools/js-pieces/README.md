# JavaScriptピース変換器

## 対象

Node.js 24で実行する変換器1.1.0。実行時の依存はNode標準モジュールと同梱データだけ。登録したJavaScriptのピース・参照集合を入力にする。未登録の言語・形式を手書きコードで代替しない。元JS・旧MD・完成コード欄を生成入力に使わない。

## 実行

取り込み先プロジェクトのルートから実行する。.rules_v18をそのまま実行場所にせず、.rulesとして配置する。

```text
node .rules/dev/tools/js-pieces/js-pieces.cjs --help
node .rules/dev/tools/js-pieces/js-pieces.cjs check --root . --model <file.js.pieces.json>
node .rules/dev/tools/js-pieces/js-pieces.cjs generate --root . --model <file.js.pieces.json> --out-dir <新しい出力先>
node .rules/dev/tools/js-pieces/js-pieces.cjs update --root . --model <元file.js.pieces.json> --update <更新.json> --out-dir <新しい出力先>
node .rules/dev/tools/js-pieces/js-pieces.cjs case-report --root . --plan <案件計画.json> --out-dir <新しい出力先>
```

入力契約は[ピース形式](PIECE_FORMAT.md)と[一覧・確認表の形式](REPORT_FORMAT.md)。採用参照は[集合1.7](../../reference/js/1.7/reference_manifest.json)を基準とし、対応済みの旧集合1.0/1.2も保持する。すべての参照IDや任意の構文が変換対応済みという意味ではない。capabilities.jsonが対応する入力形と採用集合を固定する。

## 出力と判定

generate/updateは正本JSON、JS、参照MD、functions.json/.md、changes.json/.mdとresult.jsonを出力する。case-reportは関数/変更一覧、checks.md、final.md、case-report.jsonと実行記録を出力する。型・説明は推測せず、不足は未確認とする。確認対象の変更・影響範囲は案件計画で指定する。

成功0、変換/入力/保存失敗1、CLI引数不正2。case-reportは表の生成に成功しても未確認・失効・不合格があれば3。保存はプロジェクト内の新しい出力先に限り、WebContent・.git・既存出力を上書きしない。.pendingは失敗時に保全し、正式結果にはしない。製品への反映は承認範囲で別途行い、反映後のバイト一致と対象外保持を確認する。

## 同梱試験

```text
node .rules/dev/tools/js-pieces/test/portable.cjs --report <新しい試験結果.json>
```

試験はプロジェクト内.tmpへ独立した試験入力と生成物を作る。実製品を変更しない。temporaryWorkに一時領域を記録し、利用後の整理はファイル操作安全ルールに従う。実サーバー・外部認証・ブラウザの動作確認はこの試験に含まない。
