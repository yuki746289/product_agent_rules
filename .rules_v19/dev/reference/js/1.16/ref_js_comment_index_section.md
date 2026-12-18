# JavaScript メソッド一覧の分類見出し

<a id="js_comment_index_section_001"></a>
## js_comment_index_section_001

- 版：draft-1。
- 選択条件：ファイル先頭のメソッド一覧にある分類見出し。通常の処理見出しには使用しない。
- 許可入力：設計済みの分類名、登録済み区切り線のピース。分類名に整列用の空白を含めない。
- 固定部分：区切り線、//の後6空白の分類名、同じ区切り線の順。上下の空行は配置側で指定する。

```text
<dividerPiece>
//      <sectionMeaningRef>
<dividerPiece>
```

dividerPieceはjs_comment_divider_001〜003から選び、上下に同じピースを使用する。下の説明・署名はjs_comment_index_001へ接続する。
