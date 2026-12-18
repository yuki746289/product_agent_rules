# JavaScript 非同期・例外リファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_try_001 try-catch](#js_try_001)
- [js_try_002 try-catch-finally](#js_try_002)
- [js_await_001 await式](#js_await_001)
- [js_catch_001 catch節](#js_catch_001)

<a id="contract"></a>

## 共通条件

版：draft-2。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

<a id="js_try_001"></a>

## js_try_001 try-catch

- 許可入力：文Sのtry列とcatch列、js_parameter_001。
- 固定部分：try、catch、()、{}と実行順。

```text
try{
<tryStatementPieceList>
}catch(<catchParameterPiece>){
<catchStatementPieceList>
}
```

空のcatchでも理由はコメントCで設計する。

サンプル：

```javascript
try {
      // [L40204] 表示記事数が1以上の整数でない場合
      if(!Number.isInteger(numCard) || numCard < 1)return;
      // [L40204][T4002] Blogカード -> 有効な記事リスト取得
      let listArticle = this.#selectBlogArticleValidList(jsonArticleList);
      // [L40204] JSON不正・有効な記事が0件の場合は囲みは空のまま
      if(listArticle == null || listArticle.length < 1)return;
      // [L40205][T4005] Blogカード -> 選択記事リスト取得
      let listPick = this.#selectBlogArticlePickList(listArticle, numCard);
      // [L40205] 選んだ記事が0件の場合は囲みは空のまま
      if(listPick.length < 1)return;
      // [L40205][T4010] Blogカード -> カードリスト更新
      this.#refreshBlogCardList(idArea, listPick, urlArticle);
    //catch : 選択・描画の異常（囲みは空のまま）
    } catch(e) {
      // [L40206] 選択・描画の異常時は囲みは空のまま
    }
```

[目次へ戻る](#toc)

<a id="js_try_002"></a>

## js_try_002 try-catch-finally

- 許可入力：文Sの3列、js_parameter_001。
- 固定部分：try、catch、finallyと順序。

```text
try{
<tryStatementPieceList>
}catch(<catchParameterPiece>){
<catchStatementPieceList>
}finally{
<finallyStatementPieceList>
}
```

ログイン共通処理に1件。finallyでの待機解除を保持。

サンプル：

```javascript
try{
      //認証開始・結果取得の完了待ち
      await callback();
    //ログイン処理でエラーが発生した場合
    }catch(error){
      //メッセージ表示 -> 失敗
      classLibUtility.showMessageFailure("idMsgLogin", "ログインできませんでした。もう一度お試しください。", "none");
    //ログイン処理終了後
    }finally{
      //待機状態解除
      blLoginProcessing = false;
      $("#idLogin, #idTwitterSignIn, #idLineSignIn, #idFacebookSignIn").prop("disabled", false);
    }
```

[目次へ戻る](#toc)

<a id="js_await_001"></a>

## js_await_001 await式

- 許可入力：式Eを1件。
- 固定部分：awaitと1空白。

```text
await <expressionPiece>
```

async関数内の利用。一般同期関数に配置しない。

サンプル：

```javascript
await callback()
```

[目次へ戻る](#toc)

<a id="js_catch_001"></a>

## js_catch_001 catch節

- 許可入力：js_parameter_001、js_block_001。
- 固定部分：catch、()、ブロックへの接続。

```text
catch(<catchParameterPiece>)<blockPiece>
```

tryの子ピースとしてのみ使用する。単独の文として配置しない。本ピースはcatch引数を持つ形に使用する。

構成要素の例。単独の実行文にはせず、定義した親へ接続する。

```text
catch(e) {
      // [L40206] 選択・描画の異常時は囲みは空のまま
    }
```

[目次へ戻る](#toc)
