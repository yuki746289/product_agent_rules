# JavaScript ファイル構成リファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [子ピースの接続規則](#grammar)
- [js_file_001 ファイル全体](#js_file_001)
- [js_file_screen_001 画面ファイルの構成](#js_file_screen_001)
- [js_file_class_001 クラスファイルの構成](#js_file_class_001)
- [js_end_001 明示的な文末](#js_end_001)
- [js_end_002 既存のASIによる文末](#js_end_002)

<a id="contract"></a>

## 共通条件

版：draft-6。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

<a id="grammar"></a>

## 子ピースの接続規則

式E・文S等は次の登録済みIDから選ぶ型付きの入力であり、JavaScript文字列を入力する欄ではない。名称・値・意味は、その箇所の設計定義へ対応付けて詳細設計で確定する。

|型|許可する構成|
|---|---|
|E：式|定数値、識別子、this、参照、呼出し、new、括弧、Object、配列、二項演算、否定、単項マイナス・プラス、typeof、三項、後置++・--、関数式、アロー、await、代入、プロパティのdelete、16進マスク。対応する登録済みIDのみ。単項+はjs_expr_positive_001、後置--はjs_expr_decrement_001|
|S：文|宣言文、式文、if、for（単文001／ブロック002）、for-of、for-in、while、return、continue、break、try。トップレベルだけclassを許可|
|D：宣言|js_declare_001〜004＋js_declaration_item_001。文末は親の文またはforが管理|
|P：引数|js_parameter_001の順序付きリスト。既定値・rest等は含まない|
|M：クラス要素|js_field_001・002・003、js_constructor_001、js_method_001。メソッド/constructorの末尾は必ず}
|C：コメント|ref_js_comment.mdの登録済み形式。説明は設計上の意味への参照|

リストの件数・順序・項目型を詳細設計で確定する。0件を許す親と1件以上を要求する親を各定義で区別する。別の演算子を使う場合は演算子IDを選び直し、固定記号を書き換えない。

基本ピースで表せる部分は共通にし、用途ピースはAPI名・順序・固定キー等の追加契約がある箇所へ重ねる。[種類別の構成規則](../structure/ref_js_structure.md)は、同じ子の構文ツリーへ用途・区画順・専用書式の制約を加え、コードを二重に展開しない。画面/ライブラリ/機能クラスという理由だけで同じifや代入のIDを増やさない。

ネスト深さの字下げとブロック上下の空行はピース管理外。内部の=、:、比較、&&、行末説明はグループ内の実幅から整列する。文字列・正規表現の内部を整列目的で書き換えない。


### 組合せの分解とコメント接続

コメント接続 js_comment_attach_001 は所有する子の型を保持する。組合せピースを基本構文へ分解する場合は、組合せの使用箇所ID・役割入力と、同じ構文を表す基本ピースのルートIDを配置欄で対応付ける。固定API・順序・関数種別・引数・文末・評価構造が一致する分解だけを許可し、同じコードを二度出力しない。コメント・空行・整列は分解先の使用箇所へ接続する。

<a id="js_file_001"></a>

## js_file_001 ファイル全体

- 版：draft-2。

- 許可入力：コメントC列、文Sのトップレベル列。
- 固定部分：設計で確定した配置順。

```text
<fileHeaderCommentPieceList>
<topLevelStatementPieceList>
```

ファイル全体のルート。順序を自由なコード文字列にしない。実行文の前後にもCを配置できる。

採用例：ユーザー指定に従い、メソッド/constructor直後のセミコロンを除いた。

```javascript
class ClassLibMath {


  ////////////////////////////////////////////////////////////////////////////////
  //
  //  private変数
  //
  ////////////////////////////////////////////////////////////////////////////////

  //初期化
  //#param;


  ////////////////////////////////////////////////////////////////////////////////
  //
  //  コンストラクタ
  //
  ////////////////////////////////////////////////////////////////////////////////
  constructor(){
  }


  ////////////////////////////////////////////////////////////////////////////////
  //
  //  値のスケールを変更する
  //
  //    val        : 変換前の値
  //    minVal     : 変換前の最小値
  //    maxVal     : 変換前の最大値
  //
  //    minValBase : 変換後の最小値
  //    maxValBase : 変換後の最大値
  //
  ////////////////////////////////////////////////////////////////////////////////
  transScale(val, minVal, maxVal, minValBase, maxValBase){

    //数値に変換
    val        = Number(val);
    minVal     = Number(minVal);
    maxVal     = Number(maxVal);
    minValBase = Number(minValBase);
    maxValBase = Number(maxValBase);

    //スケール変換
    return minVal + (val - minValBase) / (maxValBase - minValBase) * (maxVal - minVal);
  }

}

```

[目次へ戻る](#toc)

<a id="js_file_screen_001"></a>

## js_file_screen_001 画面ファイルの構成

- 版：draft-2。

- 許可入力：登録済みC、js_event_load_001、宣言D/文S、通常・async関数式の宣言。
- 固定部分：load登録→クラス変数→画面関数の順。

```text
<headerAndIndexCommentPieces>
<loadEventPiece>
<declarationPieceList>
<functionDeclarationStatementPieceList>
```

aboutSite/login由来。画面ごとの関数数は設計で固定。ファイル形式と基本構文IDを重複作成しない。

サンプル：

```text
js_file_screen_001
  js_event_load_001
  js_statement_declare_001 × 設計済みクラス変数数
  js_statement_declare_001 + js_function_001/002 × 設計済み関数数
```

[目次へ戻る](#toc)

<a id="js_file_class_001"></a>

## js_file_class_001 クラスファイルの構成

- 版：draft-2。

- 許可入力：コメントC、js_class_001。
- 固定部分：ファイル見出し→クラスの順。

```text
<headerAndIndexCommentPieces>
<classPiece>
```

ライブラリ/機能クラス共通。private変数→constructor→メソッド/関数フィールドの配置は設計で確定。

サンプル：

```text
js_file_class_001
  js_class_001
    js_field_001 × 設計済みフィールド数
    js_constructor_001
    js_method_001 × 設計済みメソッド数
```

[目次へ戻る](#toc)

<a id="js_end_001"></a>

## js_end_001 明示的な文末

- 版：draft-2。

- 許可入力：なし。
- 固定部分：;。

```text
;
```

変数宣言文・式文・return等、親が許可する文末だけ。クラスメソッド/constructor直後に配置しない。

サンプル：

```text
;
```

[目次へ戻る](#toc)

<a id="js_end_002"></a>

## js_end_002 既存のASIによる文末

- 版：draft-2。

- 許可入力：文の構造から確定した改行境界。
- 固定部分：文末セミコロンを追加しない。

```text
<statementBoundary>
```

既存再現用。returnと値を分断しない。継続され得る(や[で次文を始める場合は使用不可。新規設計での使用は基本ピースの固定終端を優先する。

サンプル：

```javascript
let init = function(){
  classCommon.init("law_aboutSite");
}

```

[目次へ戻る](#toc)
