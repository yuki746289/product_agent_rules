# JavaScript ブロックコメント リファレンス 1.23

## 目次

- [js_comment_block_001](#js_comment_block_001)

<a id="js_comment_block_001"></a>

### js_comment_block_001 ブロックで囲む無効化コード

- 版：draft-1。
- 許可入力：登録済みコメントピースの列。もとの行がコメントでないピースは plainPieceList に入れる。
- 固定部分：/*、内容、*/ の順。

```text
/*
<contentPieceList>
*/
```

中身は、もとのブロックコメントの中にあったコメントと無効化コードだけに使う。実行するコードには使わない。plainPieceList に入れたピースは、先頭の // を付けずに描く。

サンプル：

```javascript
/*
let a = 1;
*/
```
