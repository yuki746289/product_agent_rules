# JavaScript 追加構文リファレンス

<a id="toc"></a>
## 目次

- [値を送出するthrow文](#js_throw_001)
- [型を含む厳密非等価](#js_op_strict_not_equal_001)
- [用途を限定した既定引数](#js_parameter_default_001)
- [asyncメソッド](#js_method_async_001)

<a id="js_throw_001"></a>
## js_throw_001 値を送出するthrow文

- 版：draft-1。
- expressionPieceは式Eを1件。throwと式を改行で分断しない。送出値と呼出し側の失敗契約を定義する。

```text
throw <expressionPiece>;
```

<a id="js_op_strict_not_equal_001"></a>
## js_op_strict_not_equal_001 型を含む厳密非等価

- 版：draft-1。
- 許可入力なし。js_expr_binary_001の演算子として使用する。型変換を行う!=と区別する。

```text
!==
```

<a id="js_parameter_default_001"></a>
## js_parameter_default_001 用途を限定した既定引数

- 版：draft-1。
- ClassLibUtility.addRowのattrTrに空文字列を設定する確定済みケースに限る。parameterDefinitionRefは当該引数、defaultValuePieceは空文字列リテラル。その他の既定引数・rest・分割代入は許可しない。

```text
<parameterDefinitionRef> = <defaultValuePiece>
```

<a id="js_method_async_001"></a>
## js_method_async_001 asyncメソッド

- 版：draft-1。
- methodDefinitionRefは自作メソッド定義、parameterPieceListは通常引数の列、statementPieceListは文Sの列。返却Promise、呼出し側の待機、例外を定義する。使用時は対象・目的・完了と失敗の契約を報告する。

```text
async <methodDefinitionRef>(<parameterPieceList>){
<statementPieceList>
}
```
