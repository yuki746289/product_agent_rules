# JavaScriptピース変換サンプル

<a id="toc"></a>
## 目次

- [処理仕様](#specification)
- [ファイル](#files)
- [変換方法](#conversion)

<a id="specification"></a>
## 処理仕様

`selectPositiveAmountTotal(listAmount)`は、配列の先頭から順に金額を調べ、0より大きい金額だけを合計して返す。

- 引数：`listAmount`。有限の数値を要素とする配列。空配列を許可する。
- 戻り値：`number`。集計対象がない場合は0。加算結果が有限の数値に収まる入力を使用する。
- 作用：入力配列を変更しない。表示・通信は行わない。
- 処理段階：初期化 → 金額集計 → 結果返却。
- 構文：letによる関数・変数宣言、配列参照、カウンタfor、単文if、加算代入、return。

例：`[100, -50, 0, 300]`を渡すと`400`を返す。

<a id="files"></a>
## ファイル

- [selectPositiveAmountTotal.js.pieces.json](selectPositiveAmountTotal.js.pieces.json)：ファイル全体のピース正本。名前・値・コメントの意味・構文・配置・関数契約を定義する。
- [selectPositiveAmountTotal.js](selectPositiveAmountTotal.js)：正本と固定リファレンスから自動生成したJavaScript。ピースID注記を含む。
- [採用リファレンス1.7](../../reference/js/1.7/reference_manifest.json)：使用する定義のID・版・SHAを固定する。

サンプルJSは製品から読み込まない。変更する場合はピースJSONを更新して再生成し、生成JSを直接編集しない。

<a id="conversion"></a>
## 変換方法

Node.js 24を使用し、プロジェクトルートから実行する。`node`がPATHにない場合は実行ファイルのフルパスを指定する。

検証とメモリ上でのコード生成：

```text
node .rules/dev/tools/js-pieces/js-pieces.cjs check --root . --model .rules/dev/examples/pieces-js/selectPositiveAmountTotal.js.pieces.json
```

新しい出力先への一式生成：

```text
node .rules/dev/tools/js-pieces/js-pieces.cjs generate --root . --model .rules/dev/examples/pieces-js/selectPositiveAmountTotal.js.pieces.json --out-dir .tmp/pieces-js-example-01
```

出力先には未作成のディレクトリを指定する。生成先の`selectPositiveAmountTotal.js`を、本フォルダの同名JSとバイト単位で比較できる。既存出力先は上書きしない。


変換の詳細は[変換器の説明](../../tools/js-pieces/README.md)を参照する。
