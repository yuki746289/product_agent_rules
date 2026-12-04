# Javaピース変換

## 目次

- [入力と環境](#入力と環境)
- [実行](#実行)
- [更新](#更新)
- [確認と出力](#確認と出力)
- [工程資料の生成](#工程資料の生成)
- [開発用補助](#開発用補助)

## 入力と環境

ファイル全体のjava-pieces 1.0 JSONと、固定した[参照集合](../../reference/java/1.0/reference_manifest.json)からJavaと参照MDを生成する。Node.js 24、JavaCompilerを含むJDK 21以上を使用する。この参照集合・変換器はrelease 14をサポートする。採用前に対象プロジェクトのJavaレベル・API・依存との適合を設計で確認する。異なるレベルを自動適用しない。

実行時依存はNode標準モジュール、同梱のschema・capabilities・JavaAudit.java、および同梱JS変換器の`../js-pieces/lib/io.cjs`・`../js-pieces/lib/documentation.cjs`。通常の変換ではJavaAuditのJDK標準構文木APIを使用し、アノテーション処理・型解決・製品コード実行を行わない。型・依存・連携は別のコンパイル／実試験へ対応させる。

## 実行

プロジェクトルートから実行する。NodeやjavaがPATHにない場合は実行ファイルのフルパス、Javaは`--java`で指定する。

```text
node .rules/dev/tools/java-pieces/java-pieces.cjs --help
node .rules/dev/tools/java-pieces/java-pieces.cjs check --root . --model .rules/dev/examples/pieces-java/LibAmountSample.java.pieces.json
node .rules/dev/tools/java-pieces/java-pieces.cjs generate --root . --model .rules/dev/examples/pieces-java/LibAmountSample.java.pieces.json --out-dir .tmp/java-piece-example-01
node .rules/dev/tools/java-pieces/java-pieces.cjs update --root . --model <元.java.pieces.json> --update <更新.json> --out-dir <未作成の出力先>
```

checkはメモリ上で検証・生成・JDK構文解析を行い、ファイルを保存しない。generate/updateは新しい出力先にJSON・Java・参照MD・result.jsonを一式保存する。製品src・WebContent・.git・参照正本への出力と、既存出力の上書きを拒否する。終了コードは成功0、検証・変換・保存の失敗1、引数不備2。

## 更新

形式java-pieces-update、formatVersionは1.0。base.path・base.sha256・operations・expectedResultSha256を必須とする。

|操作|契約|
|---|---|
|add-definition / add-piece|valueと任意のbeforeId。未存在IDだけを追加|
|replace-definition / replace-piece|id・beforeSha256・value。IDを維持|
|remove-definition / remove-piece|id・beforeSha256|
|replace-section|section・beforeSha256・value。structure/target/references/root/comments/alignmentだけを許可|

要素のSHAはUTF-8のJSON.stringify(要素)から、新版の期待SHAはJSON.stringify(モデル,null,2)＋LFから求める。キーをソートしない。変更前不一致・重複操作・期待SHA不一致で失敗し、元入力を変更しない。更新後も全体の参照・型・接続・構文を検証する。

## 確認と出力

未登録ID・版違い・未知slot・不正な型・任意コード・重複キー・循環・未接続・空行境界不一致・コメントの未出力を拒否する。同じ入力から同じJavaバイト列を生成する。生成Javaと参照MDは直接編集しない。

WebSocketの薄いイベント委譲はjava_websocket_delegate_001とwebsocket-delegates整列を使用する。通常定義の引数改行は種類別定型を優先し、それ以外は0～1引数を単行、2引数以上を複数行に固定する。引数ごとの説明を付けた呼出しは複数行を必須とする。[選択条件](../../reference/java/1.0/ref_java_design.md#引数の配置)を参照する。

result.jsonは入力・採用参照・変換器・出力のSHAと構文結果を保持する。出力先.pendingへ書いてから正式な出力先へrenameし、失敗時のpendingは自動削除・上書きしない。生成成功は実Servlet・DB・外部APIの合格ではない。

## 工程資料の生成

変換器1.1.0は関数一覧・変更一覧をgenerate／updateへ同梱する。型・名前・引数順・所属はピースから取得し、説明・戻り値の意味・F/T対応を指定する場合は--documentationで対象モデルSHA付きの設計契約JSONを渡す。契約なしの関数は未確認として残す。設計契約は実装コードの別正本にしない。

case-reportは案件計画と有効な生成・確認結果から、確認表と最終集約表を作る。全入力・変換器・出力・条件が一致する生成結果だけを再利用し、不一致時に勝手に再実行しない。

```text
node .rules/dev/tools/java-pieces/java-pieces.cjs case-report --root . --plan <案件計画.json> --out-dir <新しい出力先>
node .rules/dev/tools/java-pieces/test-report.cjs --report <プロジェクト内の結果.json>
```

入力・判定・終了コードは[一覧・確認表の形式](REPORT_FORMAT.md)を参照する。専用試験の受入結果は独立fixtureであり、実製品の設計・動作確認の合格を表さない。

## 開発用補助

JavaAudit.javaは構文・独立コンパイル用、sample-models.cjsは独立試験用モデルの補助。製品から読み込まない。製品調査・案件HTML生成・参照初回作成用のプロジェクト固有補助は同梱しない。

```text
node .rules/dev/tools/java-pieces/test.cjs --report <プロジェクト内の結果.json>
```

試験は`.tmp/java-piece-tests-*`へ独立モデル・生成Java等を作成する。専用のcompile-runモードでJava 14の型チェック・コンパイルと独立Harnessの実行を行い、classファイルはメモリだけに保持する。製品コードを変更せず、拒否条件・更新・保全も確認する。モデル・形式・選択条件の判断を試験結果から自動確定しない。
