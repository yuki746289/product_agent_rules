# JavaScript コメントリファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [コメントの接続と内部空白](#format)
- [処理・条件の説明](#descriptions)
- [見出し](#headings)
- [関数・項目の説明](#definitions)
- [値・コードの例](#code-examples)
- [ID・コメントの接続](#attachments)

<a id="contract"></a>

## 共通条件

版：draft-2。

新規の説明の構成は[詳細設計リファレンス](ref_js_design.md#comments)の処理・用語・条件定義を使用する。確認の説明は「対象＋確認」とし、関数名・処理・戻り値・作用・呼出し側との一致を確定する。コメントの記号・内部空白・接続は本書の各ピースを使用する。

コメントの形は登録済みピースから選び、内容は設計で確定した処理分類・対象名・条件の意味・関数定義の説明を参照する。コメント全文を自由に入力する欄は設けない。元になる意味が未確定の場合は、設計を確定するまで未確定とする。

条件の説明と呼出先の説明を別の役割として保持する。存在するだけ、語尾が一致するだけで内容一致とは扱わない。ネスト深さによる字下げ、ブロック上下の空行は扱わず、詳細設計側の配置情報へ分離する。

コメントの意味上の所属と出力位置を区別する。[js_if_004](code/ref_js_code_if.md#js_if_004)の後続条件説明、および[js_if_012](code/ref_js_code_if.md#js_if_012)の後続分岐見出しは次節の説明であり、直前ブロックの閉じ括弧直前へ出力する。説明・見出しの開始列は接続するif／else-ifの列に揃える。通常の本文コメントへ一律に移動しない。親見出しと子見出しの対応、各見出しと条件・本文の対応を設計定義で保持する。

閉じ括弧の行末で直前分岐を説明するコメントは、その分岐を説明する役割を保持する。継続節との同一行接続を妨げる場合は、同じ分岐本文内の登録済み説明として配置する。改行の結合だけでコメントの説明対象を変えない。

区切り線はスラッシュ線69/80/82文字、ラベル付きダッシュ線72/74文字の登録済み形式から選ぶ。任意の長さは入力しない。

<a id="format"></a>

## コメントの接続と内部空白

|役割|//直後の基本空白|
|---|---:|
|処理・条件・呼出し説明・通常注記|0|
|関数・区画の説明、下位説明|2|
|引数・項目・戻り値などの情報|4|
|メソッド一覧の開始行、情報の下位の値・日付|6|
|一覧のカンマで始まる継続行、情報の下位説明|8|
|行頭カンマ形式の一覧の最初の引数|10|

- 数値を自由入力せず、表の役割を選ぶ。外側の関数ネストによるインデントは含めない。
- 一覧の引数・)・;は実定義とリストピースへ対応付ける。複数行の最初の引数も一覧の子とし、一般の注記へ分類しない。
- コロンの後の説明を続ける行は[js_comment_continuation_001](#js_comment_continuation_001)で、直前の説明開始へ揃える。幅の違いだけの個別ピースを増やさない。
- Cを他のコメントへ接続する場合は[js_comment_content_001](#js_comment_content_001)で内容を取得する。親が行頭の//・*・ID接頭辞を一度だけ出力する。子の行頭記号を重ねない。
- 行末説明は、所有するコードの終端から2空白以上で配置する。コメント本文先頭の空白は役割で決め、意味データの先頭へ空白を埋め込まない。
- 横方向の幅・整列は[内部整列リファレンス](ref_js_layout_alignment.md)と同じ表示幅を使う。

<a id="descriptions"></a>

## 処理・条件の説明

- [js_comment_process_001 処理](#js_comment_process_001)
- [js_comment_condition_001 条件](#js_comment_condition_001)
- [js_comment_call_001 関数呼出し](#js_comment_call_001)
- [js_comment_inline_001 行末](#js_comment_inline_001)
- [js_comment_note_001 設計情報の注記](#js_comment_note_001)

<a id="js_comment_process_001"></a>

### js_comment_process_001 処理

- 版：draft-1。

- 選択語彙：初期化、値取得、値設定、登録、更新、削除、および設計の対象名と処理種別から確定した表現。

```text
//<processLabelRef>
```

processLabelRef は設計済みの処理分類への参照。対象名を使う場合は「対象＋処理種別」等の確定した表現を参照し、コード作成時に別の説明文を考え直さない。//と直後に空白を置かない形式を固定する。

完成例：

```javascript
//初期化
```

<a id="js_comment_condition_001"></a>

### js_comment_condition_001 条件

- 版：draft-1。

```text
//<conditionMeaningRef>の場合
```

変更可能：条件ピースが指す設計済みの条件の意味への参照。「の場合」は固定する。意味の定義は「の場合」を含まない形で参照し、語尾を重ねない。

条件式の否定、nullとの比較、ANDの全条件を含む意味と一致させる。条件の順序・肯否を変更したときは対応する意味の定義も確定し直す。

完成例：

```javascript
//地域idが無効の場合
```

<a id="js_comment_call_001"></a>

### js_comment_call_001 関数呼出し

- 版：draft-1。

```text
//<functionDescriptionRef>
```

変更可能：選択した実関数の説明への参照。呼出先のメソッド一覧・定義直前説明と対応させ、都合のよい別説明を自由記述しない。不一致があれば未確定として残す。必要な設計IDの表記は配置先のIDを使い、サンプルのIDをそのまま複製しない。

完成例：

```javascript
//初期検索条件取得
```

単文ifで関数結果を代入するときは、条件説明→呼出先説明→if文の順とする。短い縦揃え分岐は、専用の行末説明形式を使う。

<a id="js_comment_inline_001"></a>

### js_comment_inline_001 行末

- 版：draft-1。

```text
<ownerPiece>;  //<itemMeaningRef>
```

ownerPiece は説明対象のコードを示す図示であり、このコメントピースがセミコロンを追加する意味ではない。所有するコードピースの終端から最低2空白後へ // と意味を配置する。連続する行では、同じ列へ揃えるための追加空白を許可する。

変更可能：変数・フィールド定義の意味、または呼出先の説明への参照。意味の異なる説明を自由入力しない。複数行では所有ピースの整列規則に従ってコメント開始位置を揃える。

完成例：

```javascript
this.#blLogin = blExist;  //ログイン確認
```

<a id="js_comment_note_001"></a>

### js_comment_note_001 設計情報の注記

- 版：draft-3。
- 許可入力：設計済みの目的・前提・出力・理由・単位・参照URLと、コメントの接続表にある役割の参照。
- 固定部分：//と参照する意味。

```text
<notePrefixStyleRef><designMeaningRef>
```

notePrefixStyleRefは、通常注記0、下位説明2、情報4、下位の値6、下位説明8空白の登録形式から役割で選ぶ。項目ラベルとコロンを持つ行はjs_comment_field_001、説明の続きはjs_comment_continuation_001を優先する。コード文字列を意味欄へ渡さない。既存の孤立した//はjs_comment_empty_001。

サンプル：

```javascript
//左側
```

[目次へ戻る](#toc)

<a id="headings"></a>

## 見出し

- [js_comment_divider_001 スラッシュ線69文字](#js_comment_divider_001)
- [js_comment_divider_002 スラッシュ線80文字](#js_comment_divider_002)
- [js_comment_divider_003 スラッシュ線82文字](#js_comment_divider_003)
- [js_comment_divider_004 ラベル付きダッシュ線](#js_comment_divider_004)
- [js_comment_section_001 区画の見出し](#js_comment_section_001)
- [js_comment_major_001 大区画のブロックコメント](#js_comment_major_001)

<a id="js_comment_divider_001"></a>

### js_comment_divider_001 スラッシュ線69文字

- 版：draft-1。

- 許可入力：なし。固定部分：スラッシュ69文字の1行。

```text
/////////////////////////////////////////////////////////////////////
```

<a id="js_comment_divider_002"></a>

### js_comment_divider_002 スラッシュ線80文字

- 版：draft-1。

- 許可入力：なし。固定部分：スラッシュ80文字の1行。

```text
////////////////////////////////////////////////////////////////////////////////
```

<a id="js_comment_divider_003"></a>

### js_comment_divider_003 スラッシュ線82文字

- 版：draft-1。

- 許可入力：なし。固定部分：スラッシュ82文字の1行。

```text
//////////////////////////////////////////////////////////////////////////////////
```

<a id="js_comment_divider_004"></a>

### js_comment_divider_004 ラベル付きダッシュ線

- 版：draft-1。

- 許可入力：登録済みラベル「クラス」「変数」の選択。
- 固定部分：//、ラベル、表示幅80に達するまでのダッシュ。ラベル「クラス」は72本、「変数」は74本。任意の長さ・ラベルは入力しない。

```text
//クラス------------------------------------------------------------------------
//変数--------------------------------------------------------------------------
```

上の2行は選択肢。選んだ1行だけを出力する。複数の見出しとして同時に出力しない。

[目次へ戻る](#toc)

<a id="js_comment_section_001"></a>

### js_comment_section_001 区画の見出し

- 版：draft-3。
- 許可入力：設計済み区画名。
- 固定部分：//線、意味行、//線の順。

```text
<dividerPiece>
//  <sectionMeaningRef>
<dividerPiece>
```

dividerPieceはjs_comment_divider_001〜003から同じIDを上下へ選ぶ。水平線1行は各dividerピース、ラベル付きダッシュ線はjs_comment_divider_004を使用し、この3行ブロックの行を削って転用しない。上下の空行・関数内ネストは入力に含めない。

サンプル：

```javascript
/////////////////////////////////////////////////////////////////////
//  値取得
/////////////////////////////////////////////////////////////////////
```

[目次へ戻る](#toc)

<a id="js_comment_major_001"></a>

### js_comment_major_001 大区画のブロックコメント

- 版：draft-3。
- 許可入力：設計済み区画名と既存の区画書式。
- 固定部分：/*、*、*/の行構成。

```text
<blockOpenStyleRef>
*
*
*  <sectionMeaningRef>
*
<blockContentPieceList>
*
<blockCloseStyleRef>
```

字下げは対象外。スタイルは次の固定対から選び、開き・閉じの幅を個別入力しない。

|スタイル|開始行|終了行|
|---|---|---|
|標準|/＋*68文字|*68文字＋/|
|幅広の既存形式|/＋*78文字|*79文字＋/|

blockContentPieceListはjs_comment_content_001で取り出した、注記・コード例・空コメントの順序付き列（0件可）。親は各行へ*を一度だけ付け、情報・コード例の前は4空白、空コメントは*だけを出力する。見出しの前後の*だけの行はテンプレートどおりとし、内容列内の*だけの区切りはjs_comment_empty_001で指定する。入力列0件の行は出力しない。

サンプル：

```javascript
/********************************************************************
  *
  *
  *  funtion
  *
  *
  ********************************************************************/
```

[目次へ戻る](#toc)

<a id="definitions"></a>

## 関数・項目の説明

- [js_comment_function_001 関数見出し](#js_comment_function_001)
- [js_comment_header_001 更新情報のコメント](#js_comment_header_001)
- [js_comment_index_001 メソッド一覧](#js_comment_index_001)
- [js_comment_parameter_001 引数・項目の説明](#js_comment_parameter_001)
- [js_comment_signature_001 一覧の関数シグネチャ](#js_comment_signature_001)
- [js_comment_signature_let_001 一覧のlet付きシグネチャ](#js_comment_signature_let_001)
- [js_comment_signature_var_001 一覧のvar付きシグネチャ](#js_comment_signature_var_001)
- [js_comment_field_001 定義情報の項目](#js_comment_field_001)
- [js_comment_continuation_001 説明の継続行](#js_comment_continuation_001)
- [js_comment_content_001 親コメントへ渡す内容](#js_comment_content_001)

<a id="js_comment_function_001"></a>

### js_comment_function_001 関数見出し

- 版：draft-1。

```text
/////////////////////////////////////////////////////////////////////
//
//  <functionDescriptionRef>
//
/////////////////////////////////////////////////////////////////////
```

変更可能：設計で確定した実関数の説明への参照。区切り線・//・説明の前の2空白・行構成を固定する。区切り線の別幅や別種の見出しへ自由に変更しない。

見出しブロックの前後の空行は本ピースへ含めない。関数定義・メソッド一覧との対応、前後の空行は詳細設計で別途指定する。関数本体は[関数リファレンス](code/ref_js_code_function.md)の登録済みピースで構成する。

完成例：

```javascript
/////////////////////////////////////////////////////////////////////
//
//  分岐器更新
//
/////////////////////////////////////////////////////////////////////
```

<a id="js_comment_header_001"></a>

### js_comment_header_001 更新情報のコメント

- 版：draft-3。
- 許可入力：設計済み日付・処理概要・差分項目の参照。
- 固定部分：/**、*、*/、見出しと並び。

```text
/**
 * 更新日時: <dateDataRef>
 * 処理概要: <summaryRef>
 * 前回バージョンとの違い:
 * - [ADD]: <addRef>
 * - [MOD]: <modRef>
 * - [DEL]: <deleteRef>
 */
```

項目の値は設計定義から選ぶ。ADD/MODは0件以上の項目列を許可し、それぞれの種類の中では設計順を保持する。全体はADD→MOD→DEL順にする。独自ラベルの注記は意味を保って処理概要へ統合し、未登録のヘッダー行を追加しない。キー順と各行の*は固定し、rawComment欄は設けない。

サンプル：

```javascript
/**
 * 更新日時: 2026/11/11
 * 処理概要: [S50002] 共通ヘッダー生成後にユーザーアイコンを描画する。
 * 前回バージョンとの違い:
 * - [ADD]: なし。
 * - [MOD]: init内で既存initUserIconを呼び、認証結果に対応するアイコンを表示する。
 * - [DEL]: なし。
 */
```

[目次へ戻る](#toc)

<a id="js_comment_index_001"></a>

### js_comment_index_001 メソッド一覧

- 版：draft-3。
- 許可入力：関数定義の説明、登録済み引数ピースによるシグネチャ。
- 固定部分：コメント内の説明→シグネチャ。

```text
//      <functionDescriptionRef>
//      <functionSignaturePiece>
```

シグネチャを自由なコード文字列で入力しない。複数行の引数はjs_list_003とjs_parameter_001で構成する。開始・終了行は6空白、カンマで始まる継続行は8空白、最初の引数は10空白の固定形式とする。説明なしのシグネチャ行も既存の一覧項目に接続する。実関数・引数順と対応。

サンプル：

```javascript
//      init();
```

[目次へ戻る](#toc)

<a id="js_comment_parameter_001"></a>

### js_comment_parameter_001 引数・項目の説明

- 版：draft-3。
- 許可入力：実定義にある引数・項目と意味への参照。
- 固定部分：//、名前、:、説明の順。

```text
<parameterPrefixStyleRef><parameterDefinitionRef> : <parameterMeaningRef>
```

parameterPrefixStyleRefは、直接の項目なら//＋4空白、情報の下位項目なら//＋6空白から選ぶ。try・catch等の節名を説明する行はjs_comment_field_001を使用する。同じ見出し内では:と説明開始を実幅から整列する。単位・型・例は設計データの項目として選び、コードを説明欄へ埋めない。

サンプル：

```javascript
//    val        : 変換前の値
```

[目次へ戻る](#toc)

<a id="js_comment_signature_001"></a>

### js_comment_signature_001 一覧の関数シグネチャ

- 版：draft-1。
- 許可入力：実関数の名称定義と、js_parameter_001を並べたjs_list_001またはjs_list_003。
- 固定部分：関数名、丸括弧、引数順、末尾セミコロン。let・varを付けない。

```text
<functionDefinitionRef>(<parameterPieceList>);
```

js_comment_index_001のfunctionSignaturePiece専用のコメント内断片。親が行頭の//と6空白を一度だけ付ける。単独の実行文・式E・関数定義として配置しない。引数0件は()とし、実定義と名称・引数順を一致させる。署名全体を文字列で入力しない。

構成後の例：

```javascript
//      selectDateTime(objDate, format);
```

[目次へ戻る](#toc)

<a id="js_comment_signature_let_001"></a>

### js_comment_signature_let_001 一覧のlet付きシグネチャ

- 版：draft-2。
- 許可入力：関数の実定義とjs_parameter_001の列。
- 固定部分：コメント内のlet、()、;。

```text
//      let <functionDefinitionRef>(<parameterPieceList>);
```

既存loginの一覧2件専用のP3書式。実行可能な関数宣言と解釈しない。新規の一覧はjs_comment_index_001を優先する。

サンプル：

```javascript
//      let initGoogleSignIn();
```

[目次へ戻る](#toc)

<a id="js_comment_signature_var_001"></a>

### js_comment_signature_var_001 一覧のvar付きシグネチャ

- 版：draft-2。
- 許可入力：関数の実定義とjs_parameter_001の列。
- 固定部分：コメント内のvar、()、;。

```text
//      var <functionDefinitionRef>(<parameterPieceList>);
```

var付きのメソッド一覧に使うP3書式。実行するvar宣言はjs_declare_004で区別する。

サンプル：

```javascript
//      var googleSignIn(response);
```

[目次へ戻る](#toc)

<a id="js_comment_field_001"></a>

### js_comment_field_001 定義情報の項目

- 版：draft-1。

- 許可入力：関数・出力・データの設計定義にある項目ラベルとその意味、またはtry/catchの節への参照と目的。
- 固定部分：//、役割で決まる空白、ラベル、1空白以上、:、1空白、説明の順。情報項目は4空白、制御節のtry/catchは0空白。

```text
<fieldPrefixStyleRef><fieldLabelRef> : <fieldMeaningRef>
```

同じ情報群の:と説明開始を最長ラベルの表示幅で揃える。ラベルは「戻り値」「必須項目」「更新日」の設計定義、または制御節「try」「catch」から選び、コロン込みの説明文字列を入力しない。返すレコードの項目一覧は出力定義の順序を使用する。

```javascript
//    戻り値 : 有効な記事の配列
```

<a id="js_comment_continuation_001"></a>

### js_comment_continuation_001 説明の継続行

- 版：draft-1。

- 許可入力：直前の項目説明ピース、同じ項目の設計定義にある継続説明。
- 固定部分：//の後を、直前の項目説明の本文開始へ揃える。空白数を個別入力しない。

```text
//<derivedPadding><continuationMeaningRef>
```

derivedPaddingは、先行する情報用空白＋ラベル表示幅＋コロン前空白＋:の幅＋コロン後空白で求める。日本語は表示幅2。親の項目説明がない場合、独立した注記として転用しない。

```javascript
//    戻り値 : 有効な記事の配列
//             JSON不正の場合はnull
```

<a id="js_comment_content_001"></a>

### js_comment_content_001 親コメントへ渡す内容

- 版：draft-1。

- 許可入力：登録済みコメントCと、その設計入力。自身を子に選ばない。
- 固定部分：選んだ子の行頭//またはブロックの行頭*を一度だけ取り除き、残る内容・役割・設計参照を親へ渡す。本文中の//・*は取り除かない。
- 親がID注記なら、子の行頭空白を親のID接続用1空白へ置き換え、意味・コード例の内容を接続する。親がブロックコメントなら、各行へ親の*を付け、情報の階層は親の固定書式で保持する。

```text
<registeredCommentContentPiece>
```

コード例・無効化コードの内容も登録済みコードピースの展開結果を使う。コメント本文全体や改行入りのコード文字列を自由入力する欄にはしない。

```text
// [T4002] Blogカード -> 有効な記事リスト取得
*    let file = $("#idFile")[0].files[0];
```

上の2行はIDコメントとブロック内コード例の接続例。親が出力する行頭記号を子が重複して出力しない。

[目次へ戻る](#toc)

<a id="code-examples"></a>

## 値・コードの例

- [js_comment_disabled_001 無効化されたコード](#js_comment_disabled_001)
- [js_comment_data_example_001 値の具体例](#js_comment_data_example_001)
- [js_comment_code_example_001 コメント内のコード例](#js_comment_code_example_001)

<a id="js_comment_disabled_001"></a>

### js_comment_disabled_001 無効化されたコード

- 版：draft-3。
- 許可入力：登録済み文・式・フィールドのピース参照。
- 固定部分：//、コードを実行しない状態。

```text
<disabledPrefixStyleRef><registeredCodePiece>
```

disabledPrefixStyleRefは通常の//、情報内のコード例の//＋4空白から選ぶ。複数行なら各行へ選んだ接頭辞を置く。既存コメントアウトだけを対象とし、未対応コードの逃げ道にしない。

サンプル：

```javascript
//#param;
```

[目次へ戻る](#toc)

<a id="js_comment_data_example_001"></a>

### js_comment_data_example_001 値の具体例

- 版：draft-2。
- 許可入力：設計のデータ項目、登録済みの定数値ピース。
- 固定部分：コメント内の名前、=、値の順。

```text
//    <dataDefinitionRef> = <literalPiece>
```

ClassLibTimeのformat例5件。実行する代入文ではなく仕様上のデータ例。

サンプル：

```javascript
//    format = "YYYY-MM-DD hh:mm:ss"
```

[目次へ戻る](#toc)

<a id="js_comment_code_example_001"></a>

### js_comment_code_example_001 コメント内のコード例

- 版：draft-2。
- 許可入力：登録済みの文・式とその設計入力。
- 固定部分：//を付け、実行しない状態。

```text
//  <registeredCodePiece>
```

loginのaryCheck例、ClassFileOperationの大区画内のFile取得例。コメント内でも宣言・Object・呼出し・添字へ分解し、原文コード文字列を入力しない。

サンプル：

```javascript
//  aryCheck = {blank : false, min : 5, max : 10, pat : "[a-zA-Z0-9]*"}
```

[目次へ戻る](#toc)

<a id="attachments"></a>

## ID・コメントの接続

- [js_comment_empty_001 既存の空コメント](#js_comment_empty_001)
- [js_comment_id_001 設計IDを付ける](#js_comment_id_001)
- [js_comment_attach_001 文・式とコメントの接続](#js_comment_attach_001)

<a id="js_comment_empty_001"></a>

### js_comment_empty_001 既存の空コメント

- 版：draft-2。
- 許可入力：なし。
- 固定部分：//。

```text
//
```

既存再現用。新規では意味を確定したコメントを優先する。

サンプル：

```javascript
//
```

[目次へ戻る](#toc)

<a id="js_comment_id_001"></a>

### js_comment_id_001 設計IDを付ける

- 版：draft-3。
- 許可入力：設計で実在するF/T/L/I/O/V/S等のID列、登録済みコメント内容C。
- 固定部分：[ID]の連続表記とコメントの意味への接続。

```text
// <designIdRefList> <commentContentPiece>
```

commentContentPieceはjs_comment_content_001で行頭記号を除いた内容にする。IDはピースIDとは別物。既存のIDを新しいコードへそのまま複製しない。説明がないID単独行も既存用として区別する。

サンプル：

```javascript
// [F002] 初期化
```

[目次へ戻る](#toc)

<a id="js_comment_attach_001"></a>

### js_comment_attach_001 文・式とコメントの接続

- 版：draft-2。
- 許可入力：登録済みC列、登録済みの文・式・クラス要素、設計にある行末説明の有無。
- 固定部分：先行コメントは対応先の直前。行末説明は同じ実装対象に接続。

```text
<leadingCommentPieceList>
<codePiece>  //<inlineMeaningRef>
```

コード列へコメント文字列を混入しない。行末コメントなしは明示した0件の選択。区切りは2空白以上とし、グループ内の最大幅に整列する。

サンプル：

```javascript
//初期化
let blLoginPage = true;  //ログインページからのアクセス
```

[目次へ戻る](#toc)
