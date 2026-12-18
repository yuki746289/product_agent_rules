# JavaScript 大区画コメント リファレンス 1.24

## 目次

- [js_comment_major_003](#js_comment_major_003)

<a id="js_comment_major_003"></a>

### js_comment_major_003 見出しが複数行の大区画のブロックコメント

- 版：draft-1。
- 許可入力：登録済み見出しの列（2行以上）と、登録済み内容ピースの列。
- 固定部分：/*、見出し列、内容、*/ の順。見出し列の各行は「* 」の後に2空白を置く。

```text
<blockOpenStyleRef>
*
*
*  <sectionMeaningRefList>
*
<blockContentPieceList>
*
<blockCloseStyleRef>
```

見出しが1行だけの場合は js_comment_major_001 を使う。このピースは、見出しが複数行に続く場合だけに使う。内容列は js_comment_major_001 と同じく、js_comment_content_001 で取り出した注記・コード例・空コメントの順序付き列（0件可）。

サンプル：

```javascript
/********************************************************************
  *
  *
  *  sns -> 初期化
  *  sns -> パラメタ取得
  *
  *
  ********************************************************************/
```
