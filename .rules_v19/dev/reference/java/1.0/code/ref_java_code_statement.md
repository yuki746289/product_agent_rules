# Java statementリファレンス

## 目次

- [java_block_001](#java_block_001)
- [java_statement_001](#java_statement_001)
- [java_return_001](#java_return_001)
- [java_throw_001](#java_throw_001)
- [java_break_001](#java_break_001)
- [java_continue_001](#java_continue_001)
- [java_if_single_001](#java_if_single_001)
- [java_if_block_001](#java_if_block_001)
- [java_for_001](#java_for_001)
- [java_for_each_001](#java_for_each_001)
- [java_while_001](#java_while_001)
- [java_try_001](#java_try_001)
- [java_catch_001](#java_catch_001)
- [java_switch_001](#java_switch_001)
- [java_case_001](#java_case_001)
- [java_synchronized_001](#java_synchronized_001)

<a id="java_block_001"></a>
## java_block_001

版：1.0。用途：順序・空行を持つブロック。親の用途で入力を制限。

```text
{
<items>
}
```

|許可入力|型・選択|
|---|---|
|items|list:statement／member／class／declaration／comment／case|
|boundaries|blanks|

<a id="java_statement_001"></a>
## java_statement_001

版：1.0。用途：呼出し・生成・代入・更新の式文。

```text
<expression>;
```

|許可入力|型・選択|
|---|---|
|expression|node:expression|

<a id="java_return_001"></a>
## java_return_001

版：1.0。用途：戻り値返却または値なしの早期終了。

```text
return<value>;
```

|許可入力|型・選択|
|---|---|
|value|node:expression?|

<a id="java_throw_001"></a>
## java_throw_001

版：1.0。用途：例外送出。

```text
throw <value>;
```

|許可入力|型・選択|
|---|---|
|value|node:expression|

<a id="java_break_001"></a>
## java_break_001

版：1.0。用途：ループまたはswitch終了。

```text
break;
```

許可入力なし。

<a id="java_continue_001"></a>
## java_continue_001

版：1.0。用途：ループの次の反復。

```text
continue;
```

許可入力なし。

<a id="java_if_single_001"></a>
## java_if_single_001

版：1.0。用途：波括弧なしの単文if。入れ子ifは入力不可。

```text
if(<condition>)<then>
```

|許可入力|型・選択|
|---|---|
|condition|node:expression|
|then|node:statement|

<a id="java_if_block_001"></a>
## java_if_block_001

版：1.0。用途：ブロックif・else・else if。継続節を同一行接続。

```text
if(<condition>)<then><else>
```

|許可入力|型・選択|
|---|---|
|condition|node:expression|
|then|node:block|
|else|node:block／statement?|

<a id="java_for_001"></a>
## java_for_001

版：1.0。用途：カウンタfor。本文はブロック。

```text
for(<initializer>; <condition>; <updates>)<body>
```

|許可入力|型・選択|
|---|---|
|initializer|node:declaration／expression|
|condition|node:expression|
|updates|list:expression|
|body|node:block|

<a id="java_for_each_001"></a>
## java_for_each_001

版：1.0。用途：拡張for。走査対象の説明を付ける。

```text
for(<variable> : <iterable>)<body>
```

|許可入力|型・選択|
|---|---|
|variable|node:parameter|
|iterable|node:expression|
|body|node:block|

<a id="java_while_001"></a>
## java_while_001

版：1.0。用途：条件ループ。

```text
while(<condition>)<body>
```

|許可入力|型・選択|
|---|---|
|condition|node:expression|
|body|node:block|

<a id="java_try_001"></a>
## java_try_001

版：1.0。用途：通常try・resources・catch・finally。

```text
try<resources><body><catches><finally>
```

|許可入力|型・選択|
|---|---|
|resources|list:declaration|
|body|node:block|
|catches|list:catch|
|finally|node:block?|

<a id="java_catch_001"></a>
## java_catch_001

版：1.0。用途：例外型・変数・本文。

```text
catch(<parameter>)<body>
```

|許可入力|型・選択|
|---|---|
|parameter|node:parameter|
|body|node:block|

<a id="java_switch_001"></a>
## java_switch_001

版：1.0。用途：従来のコロン形式switch。式switchは未対応。

```text
switch(<value>){
<cases>
}
```

|許可入力|型・選択|
|---|---|
|value|node:expression|
|cases|list:case|

<a id="java_case_001"></a>
## java_case_001

版：1.0。用途：caseまたはdefault。break等の作用を明記する。

```text
<value>:
<body>
```

|許可入力|型・選択|
|---|---|
|value|node:expression?|
|body|node:block|

<a id="java_synchronized_001"></a>
## java_synchronized_001

版：1.0。用途：対象ロックを明示する同期ブロック。

```text
synchronized(<lock>)<body>
```

|許可入力|型・選択|
|---|---|
|lock|node:expression|
|body|node:block|

入力型の契約は[形式](../ref_java_format.md)を参照する。
