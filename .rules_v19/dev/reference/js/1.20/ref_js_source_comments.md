# JavaScript 元コードの更新履歴コメント

<a id="toc"></a>
## 目次

- [更新履歴ブロック](#js_comment_source_header_001)
- [空の行](#js_comment_source_empty_001)
- [更新日時](#js_comment_source_date_001)
- [処理概要](#js_comment_source_summary_001)
- [変更見出し](#js_comment_source_changes_001)
- [変更項目](#js_comment_source_change_001)
- [日付付き変更項目](#js_comment_source_dated_change_001)
- [過去の履歴](#js_comment_source_history_001)
- [サービス追加](#js_comment_source_service_001)
- [処理概要の継続行](#js_comment_source_continuation_001)

<a id="js_comment_source_header_001"></a>
## 更新履歴ブロック

- 版：draft-1。
- 用途：元コードの先頭にある `/** … */` 形式の更新履歴を保持する。
- 入力：1件以上の rowPieceList。子は本書の行ピースのみ。
- 行の順序、同分類の複数項目、空行、補足を保持する。分類別に結合しない。
- 行の本文は1行の意味・日付定義へ参照する。完成コメントや複数行文字列を渡さない。
- ブロック終端を含む本文は禁止。生成器は元コードを読まない。
- 初回の設計・照合で元コードを使用できる。後から承認された機能・コメントの変更は別途保持する。

```text
/**
<rowPieceList>
 */
```

<a id="js_comment_source_empty_001"></a>
## 空の行

版：draft-1。入力なし。物理的な空行ではなく、ブロック内の星だけの行。

```text
 *
```

<a id="js_comment_source_date_001"></a>
## 更新日時

版：draft-1。dateRef は YYYY/MM/DD の日付定義。

```text
 * 更新日時: <dateRef>
```

<a id="js_comment_source_summary_001"></a>
## 処理概要

版：draft-1。meaningRef は1行の処理概要。

```text
 * 処理概要: <meaningRef>
```

<a id="js_comment_source_changes_001"></a>
## 変更見出し

版：draft-1。入力なし。

```text
 * 前回バージョンとの違い:
```

<a id="js_comment_source_change_001"></a>
## 変更項目

版：draft-1。category は固定値 ADD、MOD、DEL のいずれか。meaningRef は1行の変更内容。同分類の行を複数回使用できる。

```text
 * - [<category>]: <meaningRef>
```

<a id="js_comment_source_dated_change_001"></a>
## 日付付き変更項目

版：draft-1。dateRef は日付、category と meaningRef は変更項目と同じ。

```text
 * - <dateRef> [<category>]: <meaningRef>
```

<a id="js_comment_source_history_001"></a>
## 過去の履歴

版：draft-1。dateRef は日付、meaningRef は1行の履歴。本文が空の場合はコロン直後で終える。空でない場合にだけ半角空白を1個付ける。

```text
 * <dateRef>までの履歴:<meaningRef>
```

<a id="js_comment_source_service_001"></a>
## サービス追加

版：draft-1。service は固定値 LINE、meaningRef は1行の追加内容。

```text
 * <service>追加: <meaningRef>
```

<a id="js_comment_source_continuation_001"></a>
## 処理概要の継続行

版：draft-1。meaningRef は設計ID [S数字] から始まる1行の補足。処理概要またはその継続行の直後でのみ使用する。項目名を追加しない。

```text
 * <meaningRef>
```
