# Java expressionリファレンス

## 目次

- [java_name_001](#java_name_001)
- [java_this_001](#java_this_001)
- [java_super_001](#java_super_001)
- [java_literal_string_001](#java_literal_string_001)
- [java_literal_integer_001](#java_literal_integer_001)
- [java_literal_long_001](#java_literal_long_001)
- [java_literal_decimal_001](#java_literal_decimal_001)
- [java_literal_boolean_001](#java_literal_boolean_001)
- [java_literal_character_001](#java_literal_character_001)
- [java_null_001](#java_null_001)
- [java_member_001](#java_member_001)
- [java_call_001](#java_call_001)
- [java_new_001](#java_new_001)
- [java_array_access_001](#java_array_access_001)
- [java_array_new_001](#java_array_new_001)
- [java_array_initializer_001](#java_array_initializer_001)
- [java_group_001](#java_group_001)
- [java_cast_001](#java_cast_001)
- [java_class_literal_001](#java_class_literal_001)
- [java_binary_001](#java_binary_001)
- [java_instanceof_001](#java_instanceof_001)
- [java_unary_001](#java_unary_001)
- [java_assign_001](#java_assign_001)
- [java_conditional_001](#java_conditional_001)
- [java_lambda_parameter_001](#java_lambda_parameter_001)
- [java_lambda_001](#java_lambda_001)

<a id="java_name_001"></a>
## java_name_001

版：1.0。用途：値・依存の識別子参照。

```text
<name>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|

<a id="java_this_001"></a>
## java_this_001

版：1.0。用途：自身のインスタンス。

```text
this
```

許可入力なし。

<a id="java_super_001"></a>
## java_super_001

版：1.0。用途：基底クラスへの参照。

```text
super
```

許可入力なし。

<a id="java_literal_string_001"></a>
## java_literal_string_001

版：1.0。用途：stringリテラル。コード文字列として入力しない。

```text
<value>
```

|許可入力|型・選択|
|---|---|
|value|def:string|

<a id="java_literal_integer_001"></a>
## java_literal_integer_001

版：1.0。用途：integerリテラル。コード文字列として入力しない。

```text
<value>
```

|許可入力|型・選択|
|---|---|
|value|def:integer|

<a id="java_literal_long_001"></a>
## java_literal_long_001

版：1.0。用途：longリテラル。コード文字列として入力しない。

```text
<value>L
```

|許可入力|型・選択|
|---|---|
|value|def:long|

<a id="java_literal_decimal_001"></a>
## java_literal_decimal_001

版：1.0。用途：decimalリテラル。コード文字列として入力しない。

```text
<value>
```

|許可入力|型・選択|
|---|---|
|value|def:decimal|

<a id="java_literal_boolean_001"></a>
## java_literal_boolean_001

版：1.0。用途：booleanリテラル。コード文字列として入力しない。

```text
<value>
```

|許可入力|型・選択|
|---|---|
|value|def:boolean|

<a id="java_literal_character_001"></a>
## java_literal_character_001

版：1.0。用途：characterリテラル。コード文字列として入力しない。

```text
<value>
```

|許可入力|型・選択|
|---|---|
|value|def:character|

<a id="java_null_001"></a>
## java_null_001

版：1.0。用途：nullリテラル。

```text
null
```

許可入力なし。

<a id="java_member_001"></a>
## java_member_001

版：1.0。用途：メンバー参照。呼出しとは分離する。

```text
<receiver>.<name>
```

|許可入力|型・選択|
|---|---|
|receiver|node:expression|
|name|def:identifier|

<a id="java_call_001"></a>
## java_call_001

版：1.0。用途：通常呼出し。引数順と改行形式を固定する。

```text
<callee>(<arguments>)
```

|許可入力|型・選択|
|---|---|
|callee|node:expression|
|arguments|list:expression|
|layout|choice:inline／multiline|

<a id="java_new_001"></a>
## java_new_001

版：1.0。用途：通常生成・匿名クラス。

```text
new <type>(<arguments>)<anonymousBody>
```

|許可入力|型・選択|
|---|---|
|type|node:type|
|arguments|list:expression|
|layout|choice:inline／multiline|
|anonymousBody|node:block?|

<a id="java_array_access_001"></a>
## java_array_access_001

版：1.0。用途：配列要素参照。

```text
<array>[<index>]
```

|許可入力|型・選択|
|---|---|
|array|node:expression|
|index|node:expression|

<a id="java_array_new_001"></a>
## java_array_new_001

版：1.0。用途：次元式を持つ配列生成。

```text
new <type><dimensions>
```

|許可入力|型・選択|
|---|---|
|type|node:type|
|dimensions|list:expression|

<a id="java_array_initializer_001"></a>
## java_array_initializer_001

版：1.0。用途：型付き配列生成・アノテーション内の配列初期化。

```text
<type>{<values>}
```

|許可入力|型・選択|
|---|---|
|type|node:type?|
|values|list:expression|

<a id="java_group_001"></a>
## java_group_001

版：1.0。用途：明示的な括弧。

```text
(<value>)
```

|許可入力|型・選択|
|---|---|
|value|node:expression|

<a id="java_cast_001"></a>
## java_cast_001

版：1.0。用途：型キャスト。

```text
(<type>)<value>
```

|許可入力|型・選択|
|---|---|
|type|node:type|
|value|node:expression|

<a id="java_class_literal_001"></a>
## java_class_literal_001

版：1.0。用途：Classオブジェクト参照。

```text
<type>.class
```

|許可入力|型・選択|
|---|---|
|type|node:type|

<a id="java_binary_001"></a>
## java_binary_001

版：1.0。用途：固定演算子の二項式。優先順位を保持する。

```text
<left> <operator> <right>
```

|許可入力|型・選択|
|---|---|
|left|node:expression|
|operator|binary|
|right|node:expression|

<a id="java_instanceof_001"></a>
## java_instanceof_001

版：1.0。用途：型の適合確認。

```text
<value> instanceof <type>
```

|許可入力|型・選択|
|---|---|
|value|node:expression|
|type|node:type|

<a id="java_unary_001"></a>
## java_unary_001

版：1.0。用途：単項演算・前置後置更新。

```text
<operator><value>
```

|許可入力|型・選択|
|---|---|
|operator|unary|
|value|node:expression|
|postfix|boolean|

<a id="java_assign_001"></a>
## java_assign_001

版：1.0。用途：代入・複合代入。左辺は代入可能な式に限定。

```text
<target> <operator> <value>
```

|許可入力|型・選択|
|---|---|
|target|node:expression|
|operator|assignment|
|value|node:expression|

<a id="java_conditional_001"></a>
## java_conditional_001

版：1.0。用途：条件演算子。

```text
<condition> ? <yes> : <no>
```

|許可入力|型・選択|
|---|---|
|condition|node:expression|
|yes|node:expression|
|no|node:expression|

<a id="java_lambda_parameter_001"></a>
## java_lambda_parameter_001

版：1.0。用途：型推論するラムダ引数。

```text
<name>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|

<a id="java_lambda_001"></a>
## java_lambda_001

版：1.0。用途：式本体・ブロック本体のラムダ。通常関数と区別。

```text
(<parameters>) -> <body>
```

|許可入力|型・選択|
|---|---|
|parameters|list:lambdaParameter／parameter|
|body|node:expression／block|

入力型の契約は[形式](../ref_java_format.md)を参照する。
