# Java commentリファレンス

## 目次

- [java_comment_header_001](#java_comment_header_001)

- [java_comment_process_001](#java_comment_process_001)
- [java_comment_condition_001](#java_comment_condition_001)
- [java_comment_function_001](#java_comment_function_001)
- [java_comment_section_001](#java_comment_section_001)

<a id="java_comment_process_001"></a>
## java_comment_process_001

版：1.0。用途：対象・処理分類から確定した処理説明。

```text
//<meaning>
```

|許可入力|型・選択|
|---|---|
|meaning|def:meaning|

<a id="java_comment_condition_001"></a>
## java_comment_condition_001

版：1.0。用途：条件の肯否・対象と一致する意味を入力する。

```text
//<meaning>の場合
```

|許可入力|型・選択|
|---|---|
|meaning|def:meaning|

<a id="java_comment_function_001"></a>
## java_comment_function_001

版：1.0。用途：関数・型の見出し。幅は67/77/80の固定選択。

```text
<divider>
//
//  <meaning>
//
<divider>
```

|許可入力|型・選択|
|---|---|
|meaning|def:meaning|
|style|choice:servlet／library／wide|

<a id="java_comment_section_001"></a>
## java_comment_section_001

版：1.0。用途：処理段階の見出し。

```text
<divider>
//  <meaning>
<divider>
```

|許可入力|型・選択|
|---|---|
|meaning|def:meaning|
|style|choice:servlet／library／wide|

入力型の契約は[形式](ref_java_format.md)を参照する。

<a id="java_comment_header_001"></a>
## java_comment_header_001

版：1.0。用途：更新ヘッダー。日付・概要・差分は設計で確定する。

```text
/**
 * 更新日時: <date>
 * 処理概要: <summary>
 * 前回バージョンとの違い:
 * - [ADD]: <added>
 * - [MOD]: <modified>
 * - [DEL]: <deleted>
 */
```

|許可入力|型|
|---|---|
|date|def:date|
|summary|def:meaning|
|added|def:meaning|
|modified|def:meaning|
|deleted|def:meaning|

meaningにブロック終端やJava Unicodeエスケープを混入しない。dateは実在するYYYY/MM/DDの日付。
