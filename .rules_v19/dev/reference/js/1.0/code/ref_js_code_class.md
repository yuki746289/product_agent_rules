# JavaScript クラスリファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_class_001 クラス定義](#js_class_001)
- [js_field_001 privateフィールド宣言](#js_field_001)
- [js_field_002 関数式で初期化するprivateフィールド](#js_field_002)
- [js_field_003 publicフィールド宣言](#js_field_003)
- [js_constructor_001 コンストラクタ](#js_constructor_001)
- [js_method_001 通常・privateメソッド](#js_method_001)

<a id="contract"></a>

## 共通条件

版：draft-2。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

メソッド・constructorの終端は}とする。フィールド宣言や関数式を代入する文のセミコロンは、所属する構文で区別する。

<a id="js_class_001"></a>

## js_class_001 クラス定義

- 版：draft-3。
- 許可入力：クラスの定義名、js_field_001・002・003、js_constructor_001、js_method_001の列。
- 固定部分：class、{}。

```text
class <classDefinitionRef> {
<classMemberPieceList>
}
```

本ピースはextends・static・get/setを含まない。定義名は新規宣言の設計参照を選ぶ。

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

<a id="js_field_001"></a>

## js_field_001 privateフィールド宣言

- 許可入力：同じクラスのprivate定義。
- 固定部分：#識別子と;。

```text
<privateDefinitionRef>;
```

フィールド宣言の;はメソッド終端の;と区別する。

サンプル：

```javascript
#pathDir;
```

[目次へ戻る](#toc)

<a id="js_field_002"></a>

## js_field_002 関数式で初期化するprivateフィールド

- 許可入力：private定義、js_function_001。
- 固定部分：=とフィールド構造。

```text
<privateDefinitionRef> = <functionPiece>
```

対象はClassLibTime.#loopFunc。メソッド宣言とは別形。終端はjs_end_001または002を設計で選ぶ。

サンプル：

```javascript
#loopFunc = function(funcCallback){
    //コールバック関数を実行
    funcCallback(this.#timerCount);
    //カウンタ更新
    this.#timerCount++;
  }
```

[目次へ戻る](#toc)

<a id="js_field_003"></a>

## js_field_003 publicフィールド宣言

- 版：draft-1。
- 許可入力：同じクラスに所属する公開フィールドの名称定義。型・役割・外部参照先を定義する。
- 固定部分：公開識別子と;。#・let・const・varを付けない。

```text
<publicFieldDefinitionRef>;
```

初期値を持たない公開インスタンスフィールドに使用する。代入式・初期化子・static・get/setへ転用しない。constructorで初期化する場合は、その代入を別の登録済み子ピースで表す。フィールド宣言の;とメソッド終端を区別する。

サンプル：

```javascript
urlRoot;
```

[目次へ戻る](#toc)

<a id="js_constructor_001"></a>

## js_constructor_001 コンストラクタ

- 許可入力：js_parameter_001の列、文S列。
- 固定部分：constructor、()、{}、終端は}。

```text
constructor(<parameterPieceList>){
<statementPieceList>
}
```

メソッド・constructorの末尾に};を付けない。

サンプル：

```javascript
constructor(){
  }
```

[目次へ戻る](#toc)

<a id="js_method_001"></a>

## js_method_001 通常・privateメソッド

- 許可入力：公開またはprivateのメソッド定義、js_parameter_001列、文S列。
- 固定部分：()、{}、終端は}。

```text
<methodDefinitionRef>(<parameterPieceList>){
<statementPieceList>
}
```

private名の#はjs_expr_private_001。};は使用しない。本ピースはasyncメソッドを含まない。

サンプル：

```javascript
initNumCount(){
    //値更新
    this.#numCount = 0;
  }
```

[目次へ戻る](#toc)
