# JavaScript 値設定・再代入リファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_assign_001 単一代入](#js_assign_001)
- [js_assign_002 連続代入](#js_assign_002)
- [js_assign_003 一般の代入式](#js_assign_003)
- [js_assign_add_001 加算・連結の複合代入](#js_assign_add_001)
- [js_statement_expr_001 式を実行する文](#js_statement_expr_001)

<a id="contract"></a>

## 共通条件

版：draft-1。

左辺は設計の変数・フィールド定義から選択する。右辺は登録済みの値・参照・呼出し・演算ピースを選ぶ。任意のJavaScript文・式を入力する欄は設けない。参照する子ピースの契約は [宣言・初期化](ref_js_code_init.md) と [if内の子ピース](ref_js_code_if.md#children) を参照する。

ネスト深さによる字下げとブロック上下の空行は扱わない。=・値・行末コメントの内部整列だけを本書で定める。親ピースがコメントを持つ単文ifの場合は、親の処理スロットへ代入文を組み込み、単独用の処理コメントを重複挿入しない。

内部の横方向の整列は[内部整列リファレンス](../../1.0/ref_js_layout_alignment.md)の登録IDから選ぶ。選択した境界に限って基本書式へ空白を補い、固定記号・評価順・子ピースの改行位置は変えない。列番号や空白数を自由入力しない。

<a id="js_assign_001"></a>

## js_assign_001 単一代入

- 用途：宣言済みの変数へ値を設定する。
- コメント：js_comment_process_001 の設計済みの目的表現。

```text
//<processLabelRef>
<targetRef> = <valuePiece>;
```

変更可能：代入先の定義、右辺の子ピース、設計で確定した処理分類と対象の参照。

固定：代入演算子=、セミコロン、コメントと文の順序。宣言、複合代入、インクリメント、別の呼出し文は追加しない。式全体を自由記述しない。

サンプル：

```javascript
//選択地域設定
areaIdSelected = areaId;
```

この例の右辺は js_value_ref_001。対象値を式で計算する場合は、その演算を登録済みの子ピースで表す。

<a id="js_assign_002"></a>

## js_assign_002 連続代入

- 版：draft-2。

- 用途：同じ目的の複数の代入をまとめ、各値の意味を行末に示す。
- コメント：js_comment_process_001 と js_comment_inline_001。

```text
<assignmentStatementPieceList>
```

変更可能：各代入先、各値ピース、各定義の意味への参照。構成規則のidsに代入文の使用箇所IDを順序付き一覧で指定し、roles.purposeに設計済みの共通目的を指定する。件数の上限は設けない。同じ形式の代入行は2行以上の繰り返しとして許可する。行の順序は詳細設計で確定し、整列時に入れ替えない。

整列：左辺を同じ開始位置に置き、最長の左辺に合わせて=を揃える。右辺の開始を揃え、;は各値の直後に置く。;の後は最低2空白とし、最長の値表記に合わせて行末コメントの開始位置を揃える。空白の調整で文字列内部を変更しない。

固定：各行が単純代入であること、値設定の共通コメント、各行末の説明、行の連続性。異なる目的の処理を整列のために同じ群へ混ぜない。

サンプル：

```javascript
//値設定
this.#blLogin     = blExist;  //ログインチェック
this.#userIdLogin = userId;   //ログインユーザ
```

privateフィールドの定義・所属と、blExist・userIdの参照先は詳細設計で指定する。本例だけを単独の実行可能ファイルとして扱わない。

<a id="js_assign_003"></a>

## js_assign_003 一般の代入式

- 版：draft-2。
- 許可入力：書換可能な識別子・メンバー・要素参照、式E。
- 固定部分：=と左右の1空白。

```text
<targetPiece> = <valuePiece>
```

文全体はjs_statement_expr_001とコメントCで組む。

サンプル：

```javascript
listArticle = []
```

[目次へ戻る](#toc)

<a id="js_assign_add_001"></a>

## js_assign_add_001 加算・連結の複合代入

- 版：draft-2。
- 許可入力：書換可能な参照、式E。
- 固定部分：+=。

```text
<targetPiece> += <valuePiece>
```

左辺を一度評価する契約を保持。

サンプル：

```javascript
html += htmlTemp
```

[目次へ戻る](#toc)

<a id="js_statement_expr_001"></a>

## js_statement_expr_001 式を実行する文

- 版：draft-2。
- 許可入力：実行する式E、js_end_001/既存用002。
- 固定部分：文としての境界。

```text
<expressionPiece><endPiece>
```

呼出しだけ、代入、await等に使う。rawCodeは入力にしない。

サンプル：

```javascript
init();
```

[目次へ戻る](#toc)
