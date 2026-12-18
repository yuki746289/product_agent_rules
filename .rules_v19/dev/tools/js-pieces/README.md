# JavaScriptピース変換器

## 対象

Node.js 24で実行する変換器1.3.0。旧参照版はNode標準モジュールと同梱データを使用する。参照集合1.17以降の先頭関数一覧生成・照合にはTypeScript解析器が必要。通常のNodeモジュールとして解決するか、環境変数JS_PIECES_TYPESCRIPTにtypescript.jsの絶対パスを指定する。Cursor同梱版の検出も行う。明示したパスが存在しない場合は失敗し、別版へ黙って切り替えない。解析器の版・SHAを変換結果へ記録する。登録したJavaScriptのピース・参照集合を入力にする。未登録の言語・形式を手書きコードで代替しない。元JS・旧MD・完成コード欄を生成入力に使わない。

## 実行

取り込み先プロジェクトのルートから実行する。.rules_v19をそのまま実行場所にせず、.rulesとして配置する。

```text
node .rules/dev/tools/js-pieces/js-pieces.cjs --help
node .rules/dev/tools/js-pieces/js-pieces.cjs check --root . --model <file.js.pieces.json>
node .rules/dev/tools/js-pieces/js-pieces.cjs generate --root . --model <file.js.pieces.json> --out-dir <新しい出力先>
node .rules/dev/tools/js-pieces/js-pieces.cjs update --root . --model <元file.js.pieces.json> --update <更新.json> --out-dir <新しい出力先>
node .rules/dev/tools/js-pieces/js-pieces.cjs case-report --root . --plan <案件計画.json> --out-dir <新しい出力先>
```

入力契約は[ピース形式](PIECE_FORMAT.md)と[一覧・確認表の形式](REPORT_FORMAT.md)。通常の新規作製は[集合1.18](../../reference/js/1.18/reference_manifest.json)を基準とし、既存の旧参照集合も保持する。すべての参照IDや任意の構文が変換対応済みという意味ではない。capabilities.jsonが対応する入力形と採用集合を固定する。

## 出力と判定

generate/updateは正本JSON、JS、参照MD、functions.json/.md、changes.json/.mdとresult.jsonを出力する。case-reportは関数/変更一覧、checks.md、final.md、case-report.jsonと実行記録を出力する。型・説明は推測せず、不足は未確認とする。確認対象の変更・影響範囲は案件計画で指定する。

成功0、変換/入力/保存失敗1、CLI引数不正2。case-reportは表の生成に成功しても未確認・失効・不合格があれば3。保存はプロジェクト内の新しい出力先に限り、WebContent・.git・既存出力を上書きしない。.pendingは失敗時に保全し、正式結果にはしない。製品への反映は承認範囲で別途行い、反映後のバイト一致と対象外保持を確認する。

## 同梱試験

```text
node .rules/dev/tools/js-pieces/test/portable.cjs --report <新しい試験結果.json>
```

試験はプロジェクト内.tmpへ独立した試験入力と生成物を作る。実製品を変更しない。temporaryWorkに一時領域を記録し、利用後の整理はファイル操作安全ルールに従う。実サーバー・外部認証・ブラウザの動作確認はこの試験に含まない。

## 先頭関数一覧

[関数一覧構成](../../reference/js/1.18/ref_js_comment_function_index.md)を採用した正本から、ファイル直下の名前付き関数の一覧を自動生成する。内部・無名関数は一覧へ掲載しないが、実コードとの構造照合には含める。説明・分類は設計で定義し、不足・重複・名前・引数・所属・掲載範囲の不一致は保存前に失敗とする。旧1.17の出力は保持し、既存モデルを自動移行しない。

同梱のportable.cjsは製品コードや案件資料を使用しない独立入力で、旧形式の互換、最新の一覧生成・改変拒否・解析器依存・保存前の失敗を確認する。正常な生成・確認表の試験と、実サーバー・実認証の合格は区別する。

## 元コード由来の正本を再作製する場合

[適用ルール](../../custom/rules_dev_js_pieces.md#source-model)に従う。対象は参照1.25〜1.27で、WebContent/ 配下を出力先とする行コメント先頭枠・書式付きの製品モデル。画面かクラスかは正本のルートで判定する。Node.js 24と正本に記録されたSHAに一致するTypeScript解析器を使う。

```sh
node .rules/dev/tools/js-pieces/js-pieces.cjs check --root . --model spec/example.js.pieces.json
node .rules/dev/tools/js-pieces/js-pieces.cjs rebuild --root . --model spec/example.js.pieces.json --out-dir results/example
node .rules/dev/tools/js-pieces/test/portable.cjs
node .rules/dev/tools/js-pieces/test/source.cjs
```

例のパスは実際の正本と未作成の出力先に合わせる。`check` と `generate` は確定した正本を検証する。`rebuild` は入力の複製で先頭枠、本文に基づく一覧、空行と注釈位置を再作製し、検査後に新しいフォルダへ書き出す。製品への適用前に出力と変更対象を確認する。元のJSだけを入力とする初回のモデル作成、サイト固有の文言や分岐の修復、未登録の用途判断は同梱範囲外。

参照1.21〜1.27の一部の一覧が外部の分類見出し資料を指す。資料が存在しない場合に限り、同一SHAの同梱定義1.16へリンクを解決する。資料が存在してSHAが異なる場合は処理を止める。参照一覧の保存済みバイトは更新しない。
