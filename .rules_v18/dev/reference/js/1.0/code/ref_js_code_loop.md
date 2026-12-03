# JavaScript ループリファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_loop_for_001 カウンタfor・単文](#js_loop_for_001)
- [js_loop_of_001 for-of](#js_loop_of_001)
- [js_loop_in_001 for-in](#js_loop_in_001)
- [js_loop_while_001 while](#js_loop_while_001)
- [js_continue_001 continue](#js_continue_001)
- [js_break_001 break](#js_break_001)
- [js_loop_for_002 カウンタfor・ブロック](#js_loop_for_002)

<a id="contract"></a>

## 共通条件

版：draft-3。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

<a id="js_loop_for_001"></a>

## js_loop_for_001 カウンタfor・単文

- 版：draft-2。

- 許可入力：宣言D、式Eの条件・更新、ブロックでない文Sを1件。
- 固定部分：for、()内の;2つ、処理の順序。

```text
for(<declarationPiece>; <conditionPiece>; <updatePiece>)<statementPiece>
```

i++等の更新式も独立した子ピースで指定する。

サンプル：

```javascript
for (let i=0;i<length;i++)format = format.replace(/S/, milliSeconds.substring(i, i + 1));
```

[目次へ戻る](#toc)


<a id="js_loop_for_002"></a>

### js_loop_for_002 カウンタfor・ブロック

- 版：draft-1。

- 許可入力：宣言Dの初期化、式Eの条件・更新を各1件と、文Sの順序付き列。
- 固定部分：for、()内の;2つ、{}、初期化→条件→本文→更新の順。

```text
for(<declarationPiece>; <conditionPiece>; <updatePiece>){
<statementPieceList>
}
```

条件・更新・初期化の省略は許可しない。空本文は目的が定義済みの場合に限る。本文内は制御構文の0空行を適用する。ブロックなしの単文forはjs_loop_for_001を選ぶ。

[目次へ戻る](#toc)

<a id="js_loop_of_001"></a>

## js_loop_of_001 for-of

- 版：draft-2。

- 許可入力：初期値なしの単一let宣言D、式E、文S列。
- 固定部分：for、of、{}。

```text
for(<declarationPiece> of <iterablePiece>){
<statementPieceList>
}
```

for-inと列挙対象が異なるため別ID。

サンプル：

```javascript
for(let fileName of aryFileName){
      //登録
      aryPathFile.push(this.#pathDir + fileName);
    }
```

[目次へ戻る](#toc)

<a id="js_loop_in_001"></a>

## js_loop_in_001 for-in

- 版：draft-2。

- 許可入力：初期値なしの単一let宣言D、式E、文S列。
- 固定部分：for、in、{}。

```text
for(<declarationPiece> in <objectPiece>){
<statementPieceList>
}
```

サンプル：

```javascript
for(let key in aryExtensionType){
      //初期化
      let aryExtension = aryExtensionType[key];
      //初期化
      let blExist = aryExtension.indexOf(extension) == -1 ? false : true;
      //
      if(!blExist)continue;
      //値設定
      extensionType = key;
      //
      break;
    }
```

[目次へ戻る](#toc)

<a id="js_loop_while_001"></a>

## js_loop_while_001 while

- 版：draft-2。

- 許可入力：式Eの条件、文S列。
- 固定部分：while、条件評価→処理→再評価。

```text
while(<conditionPiece>){
<statementPieceList>
}
```

対象例はClassBlogの候補抽出。

サンプル：

```javascript
while(listPick.length < numPick && listCandidate.length > 0){
      // [L40402] 位置を無作為に選ぶ
      let index = Math.floor(Math.random() * listCandidate.length);
      // [L40402] 候補から取り出す（取り出した記事は候補から外れるため重複しない）
      let mapArticle = listCandidate.splice(index, 1)[0];
      // [L40402] 登録
      listPick.push(mapArticle);
    }
```

[目次へ戻る](#toc)

<a id="js_continue_001"></a>

## js_continue_001 continue

- 版：draft-2。

- 許可入力：なし。
- 固定部分：continue;。

```text
continue;
```

ループ内でのみ使用。ラベル付きは含まない。

サンプル：

```javascript
continue;
```

[目次へ戻る](#toc)

<a id="js_break_001"></a>

## js_break_001 break

- 版：draft-2。

- 許可入力：なし。
- 固定部分：break;。

```text
break;
```

ループ内でのみ使用。ラベル付きは含まない。

サンプル：

```javascript
break;
```

[目次へ戻る](#toc)
