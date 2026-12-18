# Java fileリファレンス

## 目次

- [java_file_001](#java_file_001)
- [java_import_001](#java_import_001)
- [java_class_001](#java_class_001)

<a id="java_file_001"></a>
## java_file_001

版：1.0。用途：更新ヘッダー・package・import・型の順に組み立てるファイル。

```text
<headers><package>
<imports>
<types>
```

|許可入力|型・選択|
|---|---|
|headers|list:comment|
|package|def:qualified?|
|imports|list:import|
|types|list:class|

<a id="java_import_001"></a>
## java_import_001

版：1.0。用途：通常import／static import／ワイルドカードを固定選択する。

```text
import <static><name><wildcard>;
```

|許可入力|型・選択|
|---|---|
|name|def:qualified|
|static|boolean|
|wildcard|boolean|

<a id="java_class_001"></a>
## java_class_001

版：1.0。用途：通常クラス・継承・実装・内部クラス。

```text
<annotations><modifiers>class <name><typeParameters><extends><implements> <body>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|
|modifiers|modifiers|
|annotations|list:annotation|
|typeParameters|list:typeParameter|
|extends|node:type?|
|implements|list:type|
|body|node:block|

入力型の契約は[形式](../ref_java_format.md)を参照する。
