# Java typeリファレンス

## 目次

- [java_type_name_001](#java_type_name_001)
- [java_type_generic_001](#java_type_generic_001)
- [java_type_diamond_001](#java_type_diamond_001)
- [java_type_array_001](#java_type_array_001)
- [java_type_wildcard_001](#java_type_wildcard_001)
- [java_type_parameter_001](#java_type_parameter_001)
- [java_type_union_001](#java_type_union_001)

<a id="java_type_name_001"></a>
## java_type_name_001

版：1.0。用途：単純型・完全修飾型・プリミティブ型。

```text
<name>
```

|許可入力|型・選択|
|---|---|
|name|def:qualified|

<a id="java_type_generic_001"></a>
## java_type_generic_001

版：1.0。用途：型引数を持つ型。

```text
<base><<arguments>>
```

|許可入力|型・選択|
|---|---|
|base|node:type|
|arguments|list:type|

<a id="java_type_diamond_001"></a>
## java_type_diamond_001

版：1.0。用途：生成式で型引数を推論するダイヤモンド。変数等の宣言型には使用しない。

```text
<base><>
```

|許可入力|型・選択|
|---|---|
|base|node:type|

<a id="java_type_array_001"></a>
## java_type_array_001

版：1.0。用途：配列型。次元ごとに組み合わせる。

```text
<element>[]
```

|許可入力|型・選択|
|---|---|
|element|node:type|

<a id="java_type_wildcard_001"></a>
## java_type_wildcard_001

版：1.0。用途：ワイルドカードと上限・下限。

```text
?<direction><bound>
```

|許可入力|型・選択|
|---|---|
|direction|choice:none／extends／super|
|bound|node:type?|

<a id="java_type_parameter_001"></a>
## java_type_parameter_001

版：1.0。用途：型変数の名前と境界型。

```text
<name><bounds>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|
|bounds|list:type|

<a id="java_type_union_001"></a>
## java_type_union_001

版：1.0。用途：複数例外の型。catchで選択する。

```text
<alternatives>
```

|許可入力|型・選択|
|---|---|
|alternatives|list:type|

入力型の契約は[形式](../ref_java_format.md)を参照する。
