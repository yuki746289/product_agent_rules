# Javaピース変換サンプル

## 目次

- [金額集計](#金額集計)
- [金額保持](#金額保持)
- [変換](#変換)

## 金額集計

[LibAmountSample.java.pieces.json](LibAmountSample.java.pieces.json)が正本、[LibAmountSample.java](LibAmountSample.java)が自動生成コード。int配列を先頭から走査し、0より大きい金額だけを加算して返す。空配列は0、入力配列は変更しない。nullは入力契約に含めず、合計がintの範囲に収まる金額を指定する。

例：`LibAmountSample.selectPositiveAmountTotal(new int[]{100, -50, 0, 300})`は400。変数宣言、for、配列参照、単文if、加算代入、戻り値、説明コメント・段階見出し・空行・ID注記を含む。

## 金額保持

[LibStoreSample.java.pieces.json](LibStoreSample.java.pieces.json)が正本、[LibStoreSample.java](LibStoreSample.java)が自動生成コード。constructorで自身のMapを初期化し、`registAmount(key, amount)`で登録・上書き、`selectAmount(key)`で取得する。未登録なら0を返す。作用は自身のMapの更新のみで、実DB・通信・ファイル出力は行わない。

型付きのフィールド、constructor、ジェネリクス、標準Mapのメンバー参照・呼出し、null判定、値設定、局所変数からのreturnを含む。

## 変換

Node.js 24とJDK 21以上を使用し、プロジェクトルートから実行する。構文レベルはJava 14。

```text
node .rules/dev/tools/java-pieces/java-pieces.cjs check --root . --model .rules/dev/examples/pieces-java/LibAmountSample.java.pieces.json
node .rules/dev/tools/java-pieces/java-pieces.cjs generate --root . --model .rules/dev/examples/pieces-java/LibAmountSample.java.pieces.json --documentation .rules/dev/examples/pieces-java/LibAmountSample.java.documentation.json --out-dir .tmp/java-piece-sample-01
```

出力先は未作成のフォルダを指定する。生成Javaを本フォルダの同名Javaとバイト単位で比較できる。JSONの名前・型・値・接続・配置を修正し、再生成する。生成Javaを直接編集しない。

[金額集計の設計契約](LibAmountSample.java.documentation.json)と[金額保持の設計契約](LibStoreSample.java.documentation.json)には、関数の説明・引数の意味・戻り値の意味・F/T対応を保持する。名前・型・引数順はピースJSONから取得する。--documentationで指定すると、関数一覧を生成結果へ同梱する。設計契約の有無でJavaコードは変わらない。ピースを更新した場合は契約の対象モデルSHAと意味の整合も確認する。

[参照集合](../../reference/java/1.0/reference_manifest.json)／[形式](../../reference/java/1.0/ref_java_format.md)／[変換器](../../tools/java-pieces/README.md)
