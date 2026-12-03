# JavaScript 式・演算・リストリファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [値と基本参照](#values)
- [メンバー参照・呼出し](#access-calls)
- [Object・配列](#collections)
- [演算・条件式](#operators)
- [リスト書式](#lists)
- [js_expr_positive_001 単項正号](#js_expr_positive_001)
- [js_expr_decrement_001 後置デクリメント](#js_expr_decrement_001)
- [js_op_instanceof_001 インスタンス判定](#js_op_instanceof_001)

<a id="contract"></a>

## 共通条件

版：draft-3。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](../../1.0/code/ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

内部の横方向の整列は[内部整列リファレンス](../../1.0/ref_js_layout_alignment.md)の登録IDから選ぶ。選択した境界に限って基本書式へ空白を補い、固定記号・評価順・子ピースの改行位置は変えない。列番号や空白数を自由入力しない。

<a id="values"></a>

## 値と基本参照

- [js_expr_identifier_001 識別子の参照](#js_expr_identifier_001)
- [js_expr_private_001 private名](#js_expr_private_001)
- [js_expr_this_001 this](#js_expr_this_001)
- [js_expr_string_single_001 一重引用符の文字列](#js_expr_string_single_001)
- [js_expr_regex_001 正規表現](#js_expr_regex_001)

<a id="js_expr_identifier_001"></a>

### js_expr_identifier_001 識別子の参照

- 版：draft-2。

- 許可入力：設計で定義した変数・引数・関数・プロパティ名の参照。
- 固定部分：単一識別子。予約語や記号を混入しない。

```text
<definitionRef>
```

外部APIの定義は依存一覧から選択する。ASTで識別子を見つけただけでは参照解決済みとしない。

サンプル：

```javascript
e
```

[目次へ戻る](#toc)

<a id="js_expr_private_001"></a>

### js_expr_private_001 private名

- 版：draft-2。

- 許可入力：同じクラスに所属するprivate定義。
- 固定部分：#と識別子。

```text
<privateDefinitionRef>
```

実際のアクセスはjs_expr_member_001と組み合わせる。

構成要素の例。単独の実行文にはせず、定義した親へ接続する。

```text
#pathDir
```

[目次へ戻る](#toc)

<a id="js_expr_this_001"></a>

### js_expr_this_001 this

- 版：draft-2。

- 許可入力：なし。
- 固定部分：this。通常関数とアローで指す対象が異なるため、所属と束縛を設計する。

```text
this
```

サンプル：

```javascript
this
```

[目次へ戻る](#toc)

<a id="js_expr_string_single_001"></a>

### js_expr_string_single_001 一重引用符の文字列

- 版：draft-2。

- 許可入力：設計の文字列データ。
- 固定部分：一重引用符と必要なエスケープ。

```text
'<stringDataRef>'
```

二重引用符は既存js_value_literal_001。文字列の中にHTMLやURLがあってもJSコードとして評価しない。

サンプル：

```javascript
''
```

[目次へ戻る](#toc)

<a id="js_expr_regex_001"></a>

### js_expr_regex_001 正規表現

- 版：draft-2。

- 許可入力：設計済み正規表現データ、確認済みフラグ集合。
- 固定部分：リテラルの/とフラグ。

```text
/<patternDataRef>/<flagSet>
```

フラグは、なし・gから選ぶ。式やコメントを挿入する文字列を入力しない。正規表現自体の仕様は設計データとする。

サンプル：

```javascript
/S/
```

[目次へ戻る](#toc)

<a id="access-calls"></a>

## メンバー参照・呼出し

- [js_expr_member_001 ドットによるメンバー参照](#js_expr_member_001)
- [js_expr_element_001 添字による要素参照](#js_expr_element_001)
- [js_expr_call_002 式を受け手にした呼出し](#js_expr_call_002)
- [js_expr_new_001 インスタンス生成](#js_expr_new_001)
- [js_expr_group_001 括弧付きの式](#js_expr_group_001)

<a id="js_expr_member_001"></a>

### js_expr_member_001 ドットによるメンバー参照

- 版：draft-2。

- 許可入力：式Eの受け手、識別子またはprivate名の定義。
- 固定部分：.とアクセス順。

```text
<receiverPiece>.<memberDefinitionRef>
```

受け手の式を再帰分解することで、呼出し後の参照・DOM連鎖・this.thisTemp.#fieldを表す。optional chainingは含まない。

サンプル：

```javascript
$.ajax
```

[目次へ戻る](#toc)

<a id="js_expr_element_001"></a>

### js_expr_element_001 添字による要素参照

- 版：draft-2。

- 許可入力：式Eの受け手と添字。
- 固定部分：[]と評価順。

```text
<receiverPiece>[<indexPiece>]
```

文字列キー、数値添字、変数添字を子ピースで区別する。

サンプル：

```javascript
aryFileName[0]
```

[目次へ戻る](#toc)

<a id="js_expr_call_002"></a>

### js_expr_call_002 式を受け手にした呼出し

- 版：draft-2。

- 許可入力：呼出可能な式E、順序付きの式Eの引数列（0件可）。
- 固定部分：()と引数順。

```text
<calleePiece>(<argumentPieceList>)
```

既存js_call_001の単純呼出しが優先。DOMメソッド連鎖・Function.prototype.call・bind・thenも基本的にはこの合成。引数の行分割はjs_list_001〜003。

サンプル：

```javascript
init()
```

[目次へ戻る](#toc)

<a id="js_expr_new_001"></a>

### js_expr_new_001 インスタンス生成

- 版：draft-2。

- 許可入力：設計で選択したコンストラクタ参照、式Eの引数列。
- 固定部分：new、()、引数順。

```text
new <constructorPiece>(<argumentPieceList>)
```

Promise、Date、FileReader、RegExp、Setも生成構文は共通。利用契約が必要な部分だけ用途ピースを重ねる。

サンプル：

```javascript
new Set()
```

[目次へ戻る](#toc)

<a id="js_expr_group_001"></a>

### js_expr_group_001 括弧付きの式

- 版：draft-2。

- 許可入力：式Eの子ピース1件。
- 固定部分：()。

```text
(<expressionPiece>)
```

演算の結合と評価順を保持する。括弧の追加・削除を自由な整形として扱わない。

サンプル：

```javascript
(maxVal - minVal)
```

[目次へ戻る](#toc)

<a id="collections"></a>

## Object・配列

- [js_expr_object_001 Object生成](#js_expr_object_001)
- [js_expr_property_001 Objectのキーと値](#js_expr_property_001)
- [js_expr_array_001 配列生成](#js_expr_array_001)

<a id="js_expr_object_001"></a>

### js_expr_object_001 Object生成

- 版：draft-2。

- 許可入力：js_expr_property_001の順序付き列（0件可）。
- 固定部分：{}。

```text
{<propertyPieceList>}
```

行内・行末カンマの複数行・行頭カンマの複数行はjs_list_001〜003を選択する。キー・値・:を同じグループ内で整列する。

サンプル：

```javascript
{}
```

[目次へ戻る](#toc)

<a id="js_expr_property_001"></a>

### js_expr_property_001 Objectのキーと値

- 版：draft-2。

- 許可入力：定義済みキーまたは文字列データ、式Eの値。
- 固定部分：:とキー順。

```text
<keyDefinitionOrStringRef> : <valuePiece>
```

省略記法・computed key・spreadは本形の対象外。

構成要素の例。単独の実行文にはせず、定義した親へ接続する。

```text
min : 1
```

[目次へ戻る](#toc)

<a id="js_expr_array_001"></a>

### js_expr_array_001 配列生成

- 版：draft-2。

- 許可入力：式Eの順序付き列（0件可）。
- 固定部分：[]と要素順。

```text
[<elementPieceList>]
```

リスト形式はjs_list_001〜003。穴あき配列・spreadは本ピースの対象外。

サンプル：

```javascript
[]
```

[目次へ戻る](#toc)

<a id="operators"></a>

## 演算・条件式

- [js_expr_binary_001 二項演算](#js_expr_binary_001)
- [js_op_remainder_001 剰余](#js_op_remainder_001)
- [js_op_greater_equal_001 以上の比較](#js_op_greater_equal_001)
- [js_op_less_equal_001 以下の比較](#js_op_less_equal_001)
- [js_op_shift_left_001 左シフト](#js_op_shift_left_001)
- [js_op_shift_right_001 符号付き右シフト](#js_op_shift_right_001)
- [js_op_bit_and_001 ビットAND](#js_op_bit_and_001)
- [js_op_bit_or_001 ビットOR](#js_op_bit_or_001)
- [js_expr_delete_001 Objectプロパティの削除](#js_expr_delete_001)
- [js_op_add_001 加算・文字列連結](#js_op_add_001)
- [js_op_subtract_001 減算](#js_op_subtract_001)
- [js_op_multiply_001 乗算](#js_op_multiply_001)
- [js_op_divide_001 除算](#js_op_divide_001)
- [js_op_equal_001 等価比較](#js_op_equal_001)
- [js_op_strict_equal_001 厳密等価比較](#js_op_strict_equal_001)
- [js_op_not_equal_001 非等価比較](#js_op_not_equal_001)
- [js_op_less_001 小なり比較](#js_op_less_001)
- [js_op_greater_001 大なり比較](#js_op_greater_001)
- [js_op_and_001 論理AND](#js_op_and_001)
- [js_op_or_001 論理OR](#js_op_or_001)
- [js_expr_not_002 式の否定](#js_expr_not_002)
- [js_expr_negative_001 単項マイナス](#js_expr_negative_001)
- [js_expr_typeof_001 型判定](#js_expr_typeof_001)
- [js_expr_conditional_001 三項演算子](#js_expr_conditional_001)
- [js_expr_increment_001 後置インクリメント](#js_expr_increment_001)

<a id="js_expr_binary_001"></a>

### js_expr_binary_001 二項演算

- 版：draft-3。
- 許可入力：式Eの左右辺と、下記で固定定義した演算子ID1件。
- 固定部分：各演算子の記号と評価順。

```text
<leftPiece> <operatorPiece> <rightPiece>
```

operatorPieceは後述のjs_op_*だけ。記号を自由入力しない。&&・||の短絡評価、+の文字列連結、==の型変換を維持する。行内の基本形。次行先頭の文字列連結はjs_expr_binary_002、複数行ANDの標準はjs_condition_and_001を選ぶ。

サンプル：

```javascript
i + 1
```

[目次へ戻る](#toc)

<a id="js_expr_binary_002"></a>

### js_expr_binary_002 次行先頭の文字列連結

- 版：draft-2。

- 許可入力：文字列連結として設計した式Eの左右辺、親の配置への参照。
- 固定部分：左辺の後で改行し、次行の先頭にjs_op_add_001の+、1空白以上、右辺の順で置く。

```text
<leftPiece>
+ <rightPiece>
```

継続行の+は、親が宣言・代入ならその代入演算子の開始へ揃え、右辺の値開始も親の代入右辺開始へ合わせる。その他は親の式開始へ揃える。開始列を自由入力しない。右辺は登録済みの子ピースで構成し、評価順と+による変換を保持する。子の内部空白は内部整列のjs_align_expression_001を選択する。&&の改行にはjs_condition_and_001を使用し、本ピースの+を差し替えない。

```text
url += "?urlCallback=" + urlCallback
    +  "&urlResult="   + urlResult;
```

上の例は親の加算代入と合成した配置。url等の名称と文字列は設計定義から選ぶ。

[目次へ戻る](#toc)

<a id="js_op_add_001"></a>

### js_op_add_001 加算・文字列連結

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
+
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
+
```

[目次へ戻る](#toc)

<a id="js_op_subtract_001"></a>

### js_op_subtract_001 減算

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
-
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
-
```

[目次へ戻る](#toc)

<a id="js_op_multiply_001"></a>

### js_op_multiply_001 乗算

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
*
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
*
```

[目次へ戻る](#toc)

<a id="js_op_divide_001"></a>

### js_op_divide_001 除算

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
/
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
/
```

[目次へ戻る](#toc)

<a id="js_op_equal_001"></a>

### js_op_equal_001 等価比較

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
==
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
==
```

[目次へ戻る](#toc)

<a id="js_op_strict_equal_001"></a>

### js_op_strict_equal_001 厳密等価比較

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
===
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
===
```

[目次へ戻る](#toc)

<a id="js_op_not_equal_001"></a>

### js_op_not_equal_001 非等価比較

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
!=
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
!=
```

[目次へ戻る](#toc)

<a id="js_op_less_001"></a>

### js_op_less_001 小なり比較

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
<
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
<
```

[目次へ戻る](#toc)

<a id="js_op_greater_001"></a>

### js_op_greater_001 大なり比較

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
>
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
>
```

[目次へ戻る](#toc)

<a id="js_op_and_001"></a>

### js_op_and_001 論理AND

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
&&
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
&&
```

[目次へ戻る](#toc)

<a id="js_op_or_001"></a>

### js_op_or_001 論理OR

- 版：draft-2。

- 許可入力：なし。
- 固定部分：演算子の記号。

```text
||
```

js_expr_binary_001から選ぶ固定終端。

固定記号。式ピースの子として接続する。

```text
||
```

[目次へ戻る](#toc)

<a id="js_expr_not_002"></a>

### js_expr_not_002 式の否定

- 版：draft-2。

- 許可入力：式Eの子ピース。
- 固定部分：!。

```text
!<expressionPiece>
```

boolean参照だけなら既存js_condition_not_001。呼出し結果やオブジェクトの真偽変換は型・意味を設計で確定する。

サンプル：

```javascript
!format
```

[目次へ戻る](#toc)

<a id="js_expr_negative_001"></a>

### js_expr_negative_001 単項マイナス

- 版：draft-2。

- 許可入力：式Eの数値または数値変換を確認した子ピース。
- 固定部分：-と前置順。

```text
-<expressionPiece>
```

サンプル：

```javascript
-2
```

[目次へ戻る](#toc)


<a id="js_expr_positive_001"></a>

### js_expr_positive_001 単項正号

- 版：draft-1。

- 許可入力：数値、またはNumberへの変換・作用・例外を設計した式Eを1件。BigIntは対象外。
- 固定部分：単項+、子の評価と数値化の順。

```text
+<expressionPiece>
```

二項加算と区別する。子の優先順位が低い場合、または子の先頭+と結合して++になる場合は、js_expr_group_001を子として指定する。実装時に括弧を選び直さない。数値を絶対値へ変換する処理ではない。

[目次へ戻る](#toc)

<a id="js_expr_typeof_001"></a>

### js_expr_typeof_001 型判定

- 版：draft-2。

- 許可入力：式Eの子ピース。
- 固定部分：typeofと1空白。

```text
typeof <expressionPiece>
```

サンプル：

```javascript
typeof slug
```

[目次へ戻る](#toc)

<a id="js_expr_conditional_001"></a>

### js_expr_conditional_001 三項演算子

- 版：draft-2。

- 許可入力：式Eの条件、真側、偽側。
- 固定部分：?、:、条件→選択側の評価順。

```text
<conditionPiece> ? <truePiece> : <falsePiece>
```

サンプル：

```javascript
blLoginContinue ? "checked" : "notChecked"
```

[目次へ戻る](#toc)

<a id="js_expr_increment_001"></a>

### js_expr_increment_001 後置インクリメント

- 版：draft-2。

- 許可入力：書換可能な参照ピース。
- 固定部分：++の後置。

```text
<targetPiece>++
```

戻り値の更新前・更新後の違いを保持する。

サンプル：

```javascript
i++
```

[目次へ戻る](#toc)


<a id="js_op_remainder_001"></a>

### js_op_remainder_001 剰余

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
%
```

剰余の型・符号・ゼロ除算を設計値の契約へ対応付ける。割り算や非負の剰余へ置き換えない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_op_greater_equal_001"></a>

### js_op_greater_equal_001 以上の比較

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
>=
```

左右の大小と境界を含む条件を定義する。>へ置き換えない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_op_less_equal_001"></a>

### js_op_less_equal_001 以下の比較

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
<=
```

左右の大小と境界を含む条件を定義する。<へ置き換えない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_op_shift_left_001"></a>

### js_op_shift_left_001 左シフト

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
<<
```

対象はNumberの32bit演算。左辺の整数化、シフト数の扱い、ビット幅を契約に含め、BigIntと混在させない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_op_shift_right_001"></a>

### js_op_shift_right_001 符号付き右シフト

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
>>
```

対象はNumberの32bit演算。符号を保持する右シフト。>>>や除算へ置き換えない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_op_bit_and_001"></a>

### js_op_bit_and_001 ビットAND

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
&
```

対象はNumberの32bit演算。マスクの幅と意味を定義する。論理ANDの&&へ置き換えない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_op_bit_or_001"></a>

### js_op_bit_or_001 ビットOR

- 版：draft-1。
- 許可入力：なし。式の左右辺はjs_expr_binary_001の子として指定する。
- 固定部分：演算子の記号と既定の評価順。

```text
|
```

対象はNumberの32bit演算。合成するビットの意味を定義する。論理ORの||へ置き換えない。 子の優先順位と括弧は[接続規則](../../1.0/ref_js_design.md#composition)で固定する。左右の式の順序を変更しない。

固定記号の例は上記テンプレートと同じ。単独の文ではなく、二項演算の演算子スロットへ接続する。

[目次へ戻る](#toc)


<a id="js_expr_decrement_001"></a>

### js_expr_decrement_001 後置デクリメント

- 版：draft-1。

- 許可入力：再代入可能な変数、または書換可能なプロパティの参照ピース1件。
- 固定部分：--の後置。

```text
<targetPiece>--
```

参照先を1減らし、式の評価値は更新前の値とする。前置--、減算代入、更新後の値の返却へ置換しない。constへ束縛された変数や呼出し結果を更新先にしない。

[目次へ戻る](#toc)

<a id="js_expr_delete_001"></a>

### js_expr_delete_001 Objectプロパティの削除

- 版：draft-1。
- 許可入力：通常Objectの定義済みプロパティ参照。js_expr_member_001またはjs_expr_element_001の使用箇所ID。
- 固定部分：delete、1空白、削除先。

```text
delete <propertyReferencePiece>
```

削除する受け手・キーと条件を契約で固定する。delete自体は式Eであり、実行文では式文ピースと文末を親として組み合わせる。変数宣言・private名・クラス定義を削除対象にしない。値をundefinedにする代入とは区別し、キーの有無の変更を設計する。

サンプル：

```javascript
delete mapRequest.offset;
```

上のセミコロンは親の式文の終端。削除式の内部には含めない。

[目次へ戻る](#toc)

<a id="lists"></a>

## リスト書式

- [js_list_001 行内リスト](#js_list_001)
- [js_list_002 行末カンマの複数行リスト](#js_list_002)
- [js_list_003 行頭カンマの複数行リスト](#js_list_003)
- [js_list_tail_001 リスト末尾カンマ](#js_list_tail_001)

<a id="js_list_001"></a>

### js_list_001 行内リスト

- 版：draft-2。

- 許可入力：親が許可した型の子ピース列。件数と順序は設計で固定。
- 固定部分：,と区切り1空白。

```text
<itemPiece_1>, <itemPiece_2>
```

0件・1件では不要なカンマを出さない。コード文字列を項目にしない。

サンプル：

```text
first, second
```

[目次へ戻る](#toc)

<a id="js_list_002"></a>

### js_list_002 行末カンマの複数行リスト

- 版：draft-2。

- 許可入力：親が許可した子ピース列。
- 固定部分：各行末のカンマ。

```text
<itemPiece_1>,
<itemPiece_2>
```

同じ行に置く項目のグループも設計で確定。最後のカンマの有無はjs_list_tail_001の有無で明示する。

サンプル：

```text
first,
second
```

[目次へ戻る](#toc)

<a id="js_list_003"></a>

### js_list_003 行頭カンマの複数行リスト

- 版：draft-2。

- 許可入力：親が許可した子ピース列。
- 固定部分：2行目以降の行頭カンマと項目開始の縦揃え。

```text
  <itemPiece_1>
, <itemPiece_2>
```

Objectの:、コメント位置は実幅から整列。引数、配列、Objectの各親が項目型を制限する。

サンプル：

```text
  first
, second
```

[目次へ戻る](#toc)

<a id="js_list_tail_001"></a>

### js_list_tail_001 リスト末尾カンマ

- 版：draft-2。

- 許可入力：なし。
- 固定部分：カンマ1文字。

```text
,
```

Object・配列の許可位置だけ。任意の文に追加しない。

サンプル：

```text
,
```

[目次へ戻る](#toc)

<a id="js_op_instanceof_001"></a>
## js_op_instanceof_001 インスタンス判定

- 版：draft-1。
- 固定部分：`instanceof`。
- 許可入力：なし。

```text
instanceof
```

js_expr_binary_001のoperatorPieceとして使用する。左辺は判定対象の値、右辺は設計で確定したコンストラクタへの参照とする。比較式全体を文字列で入力しない。否定する場合は、二項式をjs_expr_group_001で囲み、js_expr_not_002へ接続する。

```javascript
!(image instanceof HTMLImageElement)
```

右辺の参照・実行環境を契約で定義する。別のwindow由来のオブジェクトなどでは判定結果が異なるため、要素名・typeof等の別判定へ置換しない。
