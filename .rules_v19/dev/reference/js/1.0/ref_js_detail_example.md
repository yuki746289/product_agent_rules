# 詳細設計記入例：ファイルサイズ確認

[記述仕様](ref_js_detail_format.md) ／ [JavaScript詳細設計リファレンス](ref_js_design.md)

<a id="toc"></a>
## 目次

- [対象](#target)
- [定義](#definitions)
- [実装ピース](#pieces)
- [配置](#layout)
- [完成コード](#code)
- [参照基準](#baseline)

<a id="target"></a>
## 対象

|項目|内容|
|---|---|
|対応仕様 S001|ファイルサイズが上限以内か確認し、結果を返す。表示・登録・移動は行わない|
|出力先・範囲|sample.jsのF001関数定義。ファイル全体ではなく関数定義1件|
|参照基準|ref_js_design.md@draft-5と下表の各参照ID・版。同梱リファレンスの固定内容は「参照基準」を参照|

<a id="definitions"></a>
## 定義

### 用語

|ID|日本語名|英語名|意味・修飾|
|---|---|---|---|
|TERM001|ファイルサイズ|FileSize|ファイルのバイト数|
|TERM002|上限|Max|TERM001の後ろに付ける上限修飾|

### 引数

|ID|用語|完成名|型・単位|所属・許容範囲|命名|
|---|---|---|---|---|---|
|I001|TERM001|fileSize|number・byte|F001。有限の0以上の整数|[js_name_011@draft-1](ref_js_naming.md#js_name_011)、[js_name_013@draft-1](ref_js_naming.md#js_name_013)|
|I002|TERM001＋TERM002|fileSizeMax|number・byte|F001。有限の0以上の整数|[js_name_011@draft-1](ref_js_naming.md#js_name_011)、[js_name_013@draft-1](ref_js_naming.md#js_name_013)、[js_name_040@draft-1](ref_js_naming.md#js_name_040)|

### 関数と戻り値

|ID|内容|
|---|---|
|F001|S001の確認結果取得。対象TERM001。名称selectFileSizeState、説明「ファイルサイズ確認」。sample.jsのトップレベル関数変数。引数[I001,I002]、戻り値O001。命名[js_name_014@draft-1](ref_js_naming.md#js_name_014)と詳細設計リファレンスの確認結果取得を適用|
|O001|boolean。I001がI002以下ならtrue、超過ならfalse。単位なし。表示・保存・共有状態の変更なし|
|C001|左I001、演算子[js_op_greater_001](code/ref_js_code_expression.md#js_op_greater_001)、右I002。成立は上限超過、不成立は上限以内。F001はこの条件の否定を返す|
|L001|C001の否定をO001として返す。外部関数・DOM・通信・非同期処理への依存なし。引数の許容範囲は呼出し側の前提|

<a id="pieces"></a>
## 実装ピース

|使用箇所ID|参照ID・版|許可入力の割当て|
|---|---|---|
|P001|[js_comment_attach_001@draft-2](ref_js_comment.md#js_comment_attach_001)|leadingCommentPieceList=[P002]; codePiece=P003; inline=0件|
|P002|[js_comment_function_001@draft-1](ref_js_comment.md#js_comment_function_001)|functionDescriptionRef=F001|
|P003|[js_statement_declare_001@draft-2](code/ref_js_code_init.md#js_statement_declare_001)|declarationPiece=P004; endPiece=P017|
|P004|[js_declare_002@draft-2](code/ref_js_code_init.md#js_declare_002)|declarationItemPieceList=[P005]|
|P005|[js_declaration_item_001@draft-2](code/ref_js_code_init.md#js_declaration_item_001)|variableDefinitionRef=F001; 初期値あり; initializerPiece=P006|
|P006|[js_function_001@draft-3](code/ref_js_code_function.md#js_function_001)|parameterPieceList=P007; statementPieceList=[P010]|
|P007|[js_list_003@draft-2](code/ref_js_code_expression.md#js_list_003)|itemPieceList=[P008,P009]|
|P008|[js_parameter_001@draft-2](code/ref_js_code_function.md#js_parameter_001)|parameterDefinitionRef=I001|
|P009|[js_parameter_001@draft-2](code/ref_js_code_function.md#js_parameter_001)|parameterDefinitionRef=I002|
|P010|[js_return_001@draft-2](code/ref_js_code_function.md#js_return_001)|expressionPiece=P011|
|P011|[js_expr_not_002@draft-2](code/ref_js_code_expression.md#js_expr_not_002)|expressionPiece=P012|
|P012|[js_expr_group_001@draft-2](code/ref_js_code_expression.md#js_expr_group_001)|expressionPiece=P013|
|P013|[js_expr_binary_001@draft-2](code/ref_js_code_expression.md#js_expr_binary_001)|leftPiece=P014; operatorPiece=P015; rightPiece=P016|
|P014|[js_value_ref_001@draft-1](code/ref_js_code_init.md#js_value_ref_001)|definitionRef=I001|
|P015|[js_op_greater_001@draft-2](code/ref_js_code_expression.md#js_op_greater_001)|入力なし|
|P016|[js_value_ref_001@draft-1](code/ref_js_code_init.md#js_value_ref_001)|definitionRef=I002|
|P017|[js_end_001@draft-2](code/ref_js_code_file.md#js_end_001)|入力なし|

<a id="layout"></a>
## 配置

|出力先・所属|順番|使用箇所|
|---|---:|---|
|sample.js・トップレベル|1|P001。F001の説明・宣言全体|
|F001・本文|1|P010。L001の戻り値|

|グループ|目的・所属|使用箇所|
|---|---|---|
|G001|L001・F001の本文。1段階。returnのみの個別ケースを採用し、通常の処理コメント・段階見出しは追加しない|P010のみ|

|境界|規則・版|空行数|
|---|---|---:|
|P002の見出し末尾→P003の宣言|[js_blank_007@draft-1](ref_js_layout_blank_lines.md#js_blank_007)|0|
|P006の本文開始→P010|[js_blank_101@draft-1](ref_js_layout_blank_lines.md#js_blank_101)|0|
|P010→P006の本文終了|[js_blank_013@draft-1](ref_js_layout_blank_lines.md#js_blank_013)|0|

引数は定義側の複数行形式でP007を展開する。カンマは2行目以降。コメント内部と引数書式内の接続は採用ピースの固定書式を使う。整列IDによる追加整列は使わない。対象範囲外の前後境界は配置先の設計で定義する。

<a id="code"></a>
## 完成コード

### P001

```javascript
// @piece js_comment_attach_001@draft-2 children=js_comment_function_001@draft-1,js_statement_declare_001@draft-2,js_declare_002@draft-2,js_declaration_item_001@draft-2,js_function_001@draft-3,js_list_003@draft-2,js_parameter_001@draft-2,js_end_001@draft-2
/////////////////////////////////////////////////////////////////////
//
//  ファイルサイズ確認
//
/////////////////////////////////////////////////////////////////////
let selectFileSizeState = function(
    fileSize
  , fileSizeMax
){
  // @piece js_return_001@draft-2 children=js_expr_not_002@draft-2,js_expr_group_001@draft-2,js_expr_binary_001@draft-2,js_value_ref_001@draft-1,js_op_greater_001@draft-2
  return !(fileSize > fileSizeMax);
};
```

P010の完成コードはP001に含む。

<a id="baseline"></a>
## 参照基準

各IDの版は実装ピース・定義・配置の表、参照ファイルは次の一覧を使用する。同梱リファレンスのSHA-256が一致する版を参照基準とする。

|参照ファイル|SHA-256|
|---|---|
|[code/ref_js_code_expression.md](code/ref_js_code_expression.md)|cd002b78bc417601d643056946edb80f321afc2d415e54f42cfde03c7f5bf8a3|
|[code/ref_js_code_file.md](code/ref_js_code_file.md)|18ff43f49af95b8b2287fec52f626549d62a836755cd407fa17068036be74360|
|[code/ref_js_code_function.md](code/ref_js_code_function.md)|e2ce839f5d4187e5514d121da86b9991d6fe21e991de2865b8f6a0183c3c8eb8|
|[code/ref_js_code_init.md](code/ref_js_code_init.md)|70c878697a95dd9187759239fdb064a55c004e6e11b163648a86eda02f5dbb6f|
|[ref_js_comment.md](ref_js_comment.md)|c93c0c8bb1fff39cee13ae6fc851d53d583594829416f32efc13583708a48e89|
|[ref_js_design.md](ref_js_design.md)|120538a314bf32b8704d7e1aff710aac9420dedf9303e7441dfb0d04fc63e2db|
|[ref_js_layout_blank_lines.md](ref_js_layout_blank_lines.md)|cfae23419871ab11e89266c3dd2c77055c9d010377fc330959e2c9475c322586|
|[ref_js_naming.md](ref_js_naming.md)|5429aebb746822c73bcc7013b2c1bd86f224b1c16043106206fe9f5c874cc441|
