# JavaScript 関数・戻り値・処理列リファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_function_001 通常の無名関数式](#js_function_001)
- [js_function_002 async無名関数式](#js_function_002)
- [js_function_003 ブロック本体のアロー](#js_function_003)
- [js_function_004 式本体・単一引数のアロー](#js_function_004)
- [js_function_005 単行の通常無名関数式](#js_function_005)
- [js_parameter_001 通常引数](#js_parameter_001)
- [js_return_001 値付きreturn](#js_return_001)
- [js_return_002 値なしreturn](#js_return_002)
- [js_block_001 文のまとまり](#js_block_001)

<a id="contract"></a>

## 共通条件

版：draft-2。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](../../1.0/code/ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数形式と呼出しAPIの選択は[API・関数形式選択](../ref_js_api_selection.md)を適用する。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

<a id="js_function_001"></a>

## js_function_001 通常の無名関数式

- 許可入力：js_parameter_001の列、文Sの順序付き列（0件可）。
- 版：draft-3。
- 固定部分：function、()、{}。

```text
function(<parameterPieceList>){
<statementPieceList>
}
```

複数行の本体に使用する。新規の通常関数は本文が1文でも本ピースを選ぶ。単行は登録済みの委譲・イベント用の固定形式に限ってjs_function_005を選ぶ。引数の配置は[新規設計の書式選択](../ref_js_design.md#layout)を適用する。thisは呼出し方で決まる。名前付き・generator・宣言形式は対象外とする。

サンプル：

```javascript
function(){
  }
```

[目次へ戻る](#toc)

<a id="js_function_002"></a>

## js_function_002 async無名関数式

- 許可入力：js_parameter_001の列、文Sの列。
- 固定部分：async function、()、{}。

```text
async function(<parameterPieceList>){
<statementPieceList>
}
```

Promiseを返す契約とawait可能範囲を設計する。

サンプル：

```javascript
async function(callback){

    //ログイン処理中の場合
    if(blLoginProcessing)return;

    //待機フラグ設定
    blLoginProcessing = true;

    //ログインボタン無効化
    $("#idLogin, #idTwitterSignIn, #idLineSignIn, #idFacebookSignIn").prop("disabled", true);

    //メッセージ表示 -> 待機
    classLibUtility.showMessageSuccess("idMsgLogin", "ログイン処理中です。しばらくお待ちください。", "none");

    //待機表示を描画してから処理を開始
    await new Promise(resolve => window.setTimeout(resolve, 50));

    //ログイン処理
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
  }
```

[目次へ戻る](#toc)

<a id="js_function_003"></a>

## js_function_003 ブロック本体のアロー

- 版：draft-3。

- 許可入力：js_parameter_001の列、文Sの列。
- 固定部分：()、=>、{}。

```text
(<parameterPieceList>) => {
<statementPieceList>
}
```

アロー形式を使用できる。通常のfunction式とはthis・arguments・super・new.targetの束縛が異なるため別IDとする。受け手と呼出し契約を設計で確定し、DOMイベント等で呼出し時のthisが必要な関数へ無条件に適用しない。コンストラクタ呼出しには使用しない。

引数の改行は詳細設計リファレンスの書式選択へ対応付け、引数0件は()とする。値を返す箇所にはreturnを明示する。複数の処理は文の列に分解し、通常のコメント・空行規則を適用する。

サンプル：

```javascript
(
  error
) => {
  //表示
  console.log(error);
}
```

[目次へ戻る](#toc)

<a id="js_function_004"></a>

## js_function_004 式本体・単一引数のアロー

- 版：draft-3。

- 許可入力：js_parameter_001を1件、式Eを1件。
- 固定部分：=>と暗黙の戻り値。

```text
<parameterPiece> => <expressionPiece>
```

式本体のアローを使用できる。通常引数1件と、登録済みの式1件に限る。単一引数・式本体の専用形式として引数を行内に置き、式の評価結果を暗黙に返す。複数処理や処理を分ける用途はjs_function_003を選び、returnを明示する。

複数引数・引数0件・Objectリテラルを直接返す形へ本ピースを拡張しない。未登録の場合は設計で定義を補完する。this等の束縛条件はjs_function_003と同じとする。

サンプル：

```javascript
value => value
```

[目次へ戻る](#toc)

<a id="js_function_005"></a>

## js_function_005 単行の通常無名関数式

- 版：draft-3。
- 新規の使用条件：登録済みの委譲・イベント用の固定形式。本文が1文であることだけでは選ばない。既存コードの形式調査と新規設計の選択条件を区別する。
- 許可入力：js_parameter_001の列、1行で展開できるブロックなしの文Sを1件。
- 固定部分：function、()、{}、1行完結。通常関数のthisの束縛を保持する。

```text
function(<parameterPieceList>){<statementPiece>}
```

複数の文・複数行の子ピース・async・名前付き関数・generatorには転用しない。説明コメントとピースID注記は、この関数を含む安全な親ピースの直前へ配置する。本文へ行コメントを挿入して閉じ括弧を隠さない。

```javascript
function(){returnLogin();}
```

[目次へ戻る](#toc)

<a id="js_parameter_001"></a>

## js_parameter_001 通常引数

- 許可入力：設計で定義した引数名・意味への参照。
- 固定部分：識別子1つ。

```text
<parameterDefinitionRef>
```

既定値・rest・分割代入は含まない。

サンプル：

```javascript
e
```

[目次へ戻る](#toc)

<a id="js_return_001"></a>

## js_return_001 値付きreturn

- 許可入力：式Eを1件。
- 固定部分：return、同じ行に値、;。

```text
return <expressionPiece>;
```

改行でreturnと値を分断しない。

サンプル：

```javascript
return s;
```

[目次へ戻る](#toc)

<a id="js_return_002"></a>

## js_return_002 値なしreturn

- 許可入力：なし。
- 固定部分：return;。

```text
return;
```

サンプル：

```javascript
return;
```

[目次へ戻る](#toc)

<a id="js_block_001"></a>

## js_block_001 文のまとまり

- 許可入力：文Sの順序付き列（0件可）。
- 固定部分：{}。

```text
{
<statementPieceList>
}
```

文Sは本資料群の閉じた集合。未対応コードの文字列を受け取らない。空のcatchやcallbackも0件で表す。

サンプル：

```javascript
{
  }
```

[目次へ戻る](#toc)
