# JavaScript 内部整列リファレンス

版：draft-2。

<a id="toc"></a>

## 目次

- [共通条件と選択](#contract)
- [代入・Object](#assign-object)
- [呼出し・引数](#calls)
- [参照・条件](#references)
- [展開順](#composition)

<a id="contract"></a>

## 共通条件と選択

本書はピース内部の横方向の空白を定める。関数のネスト深さによるインデントとブロック上下の空行は含めない。

- 入力は、詳細設計で確定した整列グループ、配置順、対象の実装ピースと下表の整列IDへの参照。列番号・空白数・コード文字列を自由入力しない。
- 同じ役割のスロットを持つ2行以上をグループにする。関係のない処理を見た目だけで同じグループにしない。単独行では基本書式を使う。
- 基本書式の記号・順序を保ち、登録された境界の空白だけを補う。構文ピースの「1空白」「記号の直前に空白なし」は基本書式であり、整列IDを選んだ対象境界だけ本書による追加を許可する。
- リテラル・正規表現・コメント本文のデータの内部は書き換えない。既存の空白を入力値の末尾へ埋めて列位置を調整しない。
- 幅は展開後の表示幅で求める。ASCII・半角は1、全角・日本語は2、結合文字は0とする。対象境界にタブを使わない。

|対象|選択するID|
|---|---|
|宣言・代入の演算子と値|[js_align_assign_001](#js_align_assign_001)|
|Objectのコロンと値|[js_align_object_001](#js_align_object_001)|
|呼出し名の後の開き丸括弧|[js_align_call_001](#js_align_call_001)|
|引数・区切りカンマ・閉じ丸括弧|[js_align_arguments_001](#js_align_arguments_001)|
|添字の開き角括弧・閉じ角括弧|[js_align_subscript_001](#js_align_subscript_001)|
|メンバー参照のドット|[js_align_member_001](#js_align_member_001)|
|演算・比較・分岐・三項式|[js_align_expression_001](#js_align_expression_001)|

<a id="assign-object"></a>

## 代入・Object

<a id="js_align_assign_001"></a>

### js_align_assign_001 宣言・代入の演算子と値

- 版：draft-1。

- 適用：同じ目的の連続した宣言・代入。対象となる宣言キーワードと左辺の開始を保つ。
- 固定：左側スロットの最大幅＋1空白で演算子を揃える。演算子の後は1空白を最低幅とし、右辺の開始を揃える。=と+=は元の演算子IDを保持する。
- 行末説明の開始はコメント側の規則で揃える。;は値の直後に置く。

```javascript
let latitude  = null;
let longitude = null;
```

<a id="js_align_object_001"></a>

### js_align_object_001 Objectのコロンと値

- 版：draft-1。

- 適用：同じObjectに属するプロパティ列。
- 固定：キーを同じ開始位置へ置き、最大幅＋1空白で:を揃える。:の後は1空白で値の開始を揃える。行頭カンマの有無は選択したリストピースが定める。
- 文字列キーの引用符も幅へ含める。行末説明はコメント側で処理する。

```javascript
{
    text     : textDate
  , datetime : datetimeDate
}
```

[目次へ戻る](#toc)

<a id="calls"></a>

## 呼出し・引数

<a id="js_align_call_001"></a>

### js_align_call_001 呼出しの開き丸括弧

- 版：draft-1。

- 適用：対応する呼出し・newのコンストラクタ名を、複数行で揃えるグループ。
- 固定：呼出し先スロットの最大幅で(を揃える。最長の呼出し先には追加空白を置かない。関数定義へは適用しない。

```javascript
classLibCookie = new ClassLibCookie();
classLibMath   = new ClassLibMath  ();
```

<a id="js_align_arguments_001"></a>

### js_align_arguments_001 引数・カンマ・閉じ丸括弧

- 版：draft-1。

- 適用：同じ引数構造を持つ呼出しのグループ。引数の件数・順序は各呼出しの設計で固定する。
- 固定：同じ番号の引数を同じ開始位置に置き、各スロットの最大幅で次のカンマまたは)を揃える。最長値の直後は追加空白なし。カンマの後は1空白とする。
- 複数行リストの行頭／行末カンマは、js_list_002・003の固定位置を維持する。改行位置を整列操作で変えない。
- 複数行の子ピースは先頭行の開始だけを合わせ、本文全体の幅で後続の列を押し広げない。

```javascript
execLogin(lineSignIn    );
execLogin(twitterSignIn );
execLogin(facebookSignIn);
```

[目次へ戻る](#toc)

<a id="references"></a>

## 参照・条件

<a id="js_align_subscript_001"></a>

### js_align_subscript_001 添字の角括弧

- 版：draft-1。

- 適用：対応する添字参照のグループ。
- 固定：受け手の最大幅で[を揃え、添字の最大幅で]を揃える。最長のスロットに追加空白を置かない。[]内部へ式・コメントを追加しない。

```javascript
let blExist = mapResult["blExist"];
let userId  = mapResult["userId" ];
```

<a id="js_align_member_001"></a>

### js_align_member_001 ドット

- 版：draft-1。

- 適用：対応するメンバー参照のグループ。
- 固定：展開した受け手の最大幅で.を揃える。最長の受け手に追加空白を置かない。.の後へ整列用空白を置かない。受け手・メンバーの定義と評価順を保持する。

```javascript
let tspCurrent = objDate     .getTime();
let tspFirst   = objDateFirst.getTime();
```

<a id="js_align_expression_001"></a>

### js_align_expression_001 演算・比較・分岐・三項式

- 版：draft-2。

- 適用：対応する二項演算、比較、if/else-if/elseの行内分岐、三項式のグループ。
- 固定：左右辺・二項演算子・?・:・分岐の括弧・波括弧・行末説明のうち、同じ構造に存在する対応スロットを左から順に最大幅で揃える。演算子を次行先頭へ置く形はjs_expr_binary_002の固定改行を保つ。比較演算子、?、:の前後は1空白以上、閉じ括弧と波括弧の直前は0空白以上とする。
- 真側がグループ全体で定数値の場合は値の右端を揃え、それ以外は左端を揃える。
- 比較・分岐の数、順序、演算子は各構文ピースで固定する。存在しないスロットを補うために式や分岐を増やさない。
- 複数行の等値ANDにはjs_condition_and_001を優先し、異なる比較・状態式はjs_condition_and_002を選ぶ。1行1条件と行末&&の固定形を保持する。比較項に共通する左右辺と比較演算子を先に揃え、続いて最終項以外の行末&&を揃える。boolean参照等に存在しない比較演算子を補わない。最終行へ整列だけの末尾空白を残さない。

```javascript
let yyyy = hasYear  ? "2000" : yearText;
let mn   = hasMonth ?   "01" : monthText;
```

[目次へ戻る](#toc)

<a id="composition"></a>

## 展開順

子ピースを展開し、内側の参照・引数から整列する。次に親の代入・Object・条件の列を揃え、最後に行末説明を揃える。外側の整列で子ピース内部の列を再計算しない。競合する整列IDを同じ境界へ重ねて選ばず、親が固定する記号の位置と専用AND規則を優先する。

実装コードの注記には、構文ピースと併用する整列ID・版も子ピースとして対応付ける。整列なしを選んだ境界は元のテンプレートの基本書式を使う。

[目次へ戻る](#toc)
