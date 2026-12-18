# JavaScript if・条件式リファレンス

<a id="toc"></a>

## 目次

- [共通条件と選択順](#contract)
- [js_if_001 単純代入](#js_if_001)
- [js_if_002 関数結果の代入](#js_if_002)
- [js_if_003 単行・縦揃え3分岐](#js_if_003)
- [js_if_004 複数行の分岐](#js_if_004)
- [js_if_005 早期return](#js_if_005)
- [js_condition_and_001 等値AND条件](#js_condition_and_001)
- [js_if_006 AND条件のif](#js_if_006)
- [条件式と式の子ピース](#children)
- [js_if_007 ブロックなしの単文if](#js_if_007)
- [js_if_008 1行のブロックif](#js_if_008)
- [js_if_009 複数行のブロックif](#js_if_009)
- [js_if_010 else-if節](#js_if_010)
- [js_if_011 else節](#js_if_011)
- [js_if_012 親見出しと分岐見出しを持つ分岐列](#js_if_012)
- [js_condition_and_002 比較・状態式のAND](#js_condition_and_002)

<a id="contract"></a>

## 共通条件と選択順

版：draft-3。

基本の単文代入・関数呼出し・早期終了を優先し、処理が複数ならブロック形式を選ぶ。条件式は登録済み条件ピースで組み立てる。処理・条件・説明を自由に書く欄は設けない。

`<conditionPiece>`、`<valuePiece>`、`<childPiece>` はIDと版と入力値を持つ子ピースへの参照。`<variableRef>`、`<functionRef>`等は設計の実定義への参照。テンプレートの表示文字列へ任意のコードを直接埋めない。

関数内のネスト深さによるインデント、ブロック上下の空行は管理対象外。上下の空行は詳細設計で別途記述する。条件の継続行、比較演算子、値、波括弧、行末コメント等のピース内部の整列は残す。

親見出しと各分岐見出しを組み合わせる分岐列は[js_if_012](#js_if_012)を選ぶ。短い単行・縦揃え形式はjs_if_003、条件説明付き2分岐はjs_if_004をそれぞれの用途で保持する。012は行数・行幅だけで選ばず、仕様の親分類と分岐別の目的から選ぶ。

条件・分岐の順序と短絡評価を保持する。整列を理由に条件の並べ替えや == と === の置換を行わない。

コメントの正本は [コメントリファレンス](../ref_js_comment.md)。以下のテンプレート内の意味・説明は設計情報への参照であり、自由記述ではない。

内部の横方向の整列は[内部整列リファレンス](../ref_js_layout_alignment.md)の登録IDから選ぶ。選択した境界に限って基本書式へ空白を補い、固定記号・評価順・子ピースの改行位置は変えない。列番号や空白数を自由入力しない。

<a id="js_if_001"></a>

## js_if_001 単純代入

- 版：draft-1。

- 用途：条件成立時に単純代入1つを実行する。

```text
//<conditionMeaningRef>の場合
if(<conditionPiece>)<targetRef> = <valuePiece>;
```

変更可能：条件の子ピース、設計済みの代入先、登録済みの値ピース。条件説明は条件の意味から確定する。

固定：ifの構造、括弧、=、;、条件説明の位置。代入先に宣言を追加したり、処理文を増やしたりしない。右辺に関数呼出しがある場合は js_if_002 を選ぶ。

サンプル：

```javascript
//地域idが無効の場合
if(!blAreaId)areaId = "tokyo";
```

構成：js_condition_not_001＋js_value_ref_001、代入先areaId、js_value_literal_001の文字列tokyo。

[目次へ戻る](#toc)

<a id="js_if_002"></a>

## js_if_002 関数結果の代入

- 版：draft-1。

- 用途：条件成立時に1つの関数を呼び、その結果を代入する。

```text
//<conditionMeaningRef>の場合
//<functionDescriptionRef>
if(<conditionPiece>)<targetRef> = <callPiece>;
```

変更可能：条件ピース、代入先の定義、js_call_001。条件説明は条件の意味、関数説明は呼出先の実定義の説明から取得する。

固定：条件説明→関数説明→if文の順序、1回の呼出し結果を1つの代入先へ渡す構造。引数列は値ピースの列として確定し、コード文字列を直接入力しない。

サンプル：

```javascript
//検索条件が未保存の場合
//初期検索条件取得
if(blMissingSearchCondition)arySearchCondition = this.#selectInitSearchCondition();
```

privateメソッドを持つクラス内の例。呼出先・所属・引数の対応は詳細設計で確定する。処理結果を使用しない呼出しは、結果代入を無断削除して転用せず、対応する別形を追加する。

[目次へ戻る](#toc)

<a id="js_if_003"></a>

## js_if_003 単行・縦揃え3分岐

- 版：draft-1。

- 用途：3候補それぞれで、短い関数呼出し1つを実行する。

```text
//<conditionMeaningRef_1>の場合
//<conditionMeaningRef_2>の場合
//<conditionMeaningRef_3>の場合
     if(<conditionPiece_1>){<callPiece_1>;}  //<functionDescriptionRef_1>
else if(<conditionPiece_2>){<callPiece_2>;}  //<functionDescriptionRef_2>
else if(<conditionPiece_3>){<callPiece_3>;}  //<functionDescriptionRef_3>
```

変更可能：各条件ピース、各js_call_001、対応する設計済み説明。固定：3分岐、各1呼出し、最後もelse if、条件説明を先頭へまとめる配置、各行末の処理説明。分岐数・elseの有無・処理数が違う場合は、適合する別形を作成してから使う。

整列：ifとelse ifの末尾、条件の開始、条件式の閉じ括弧、開始波括弧、呼出しの開始、閉じ波括弧、行末コメントを揃える。呼出しの;は各呼出しの終端へ置き、閉じ波括弧まで空白を補う。閉じ波括弧の後は2空白とする。

サンプル：

```javascript
//Twitterからの復帰の場合
//Facebookからの復帰の場合
//LINEからの復帰の場合
     if(accountType == "twitter" ){execLogin(initTwitterLoginResult );}  //Twitterログイン結果取得
else if(accountType == "facebook"){execLogin(initFacebookLoginResult);}  //Facebookログイン結果取得
else if(accountType == "line"    ){execLogin(initLineLoginResult    );}  //LINEログイン結果取得
```

行末説明は各コールバックの機能を示す。execLogin自体の説明へ一律置換せず、コールバックの定義を含む設計上の実行内容への参照として確定する。

[目次へ戻る](#toc)

<a id="js_if_004"></a>

## js_if_004 複数行の分岐

- 版：draft-1。

- 用途：ifとelse ifの各分岐で複数の子ピースを実行する。

```text
//<conditionMeaningRef_1>の場合
if(<conditionPiece_1>){
  <childPieceList_1>
//<conditionMeaningRef_2>の場合
}else if(<conditionPiece_2>){
  <childPieceList_2>
}
```

変更可能：2つの条件ピース、意味への参照、各分岐の登録済み子ピース列。子ピースは処理順のリストとして詳細設計で指定し、展開後に各分岐が複数の実行文を持つものとする。連続代入ピース1つで複数文を表してもよい。リストはID・版・入力情報で指定し、未登録の複数文を1欄へ直接入力しない。

固定：if/else-ifの2分岐、条件説明を各節の前に置くこと、括弧・波括弧、各分岐が複数処理であること。ネスト深さの字下げとブロック前後の空行は扱わない。

サンプル：

```javascript
//ログイン済みの場合
if(blLogin){
  //値設定
  this.#blLogin     = true;    //ログインチェック
  this.#userIdLogin = userId;  //ログインユーザ
//ログインしていない場合
}else if(!blLogin){
  //値設定
  this.#blLogin     = false;  //ログインチェック
  this.#userIdLogin = "";     //ログインユーザ
}
```

後続分岐の条件説明は、意味上は次のelse-ifに所属し、出力上は直前ブロックの閉じ括弧の直前へ置く。条件説明とif・}else ifは同じ開始列とし、本文の列へ揃えない。閉じ括弧とelse ifの間は0空白・改行なしの固定形とする。

各分岐はjs_assign_002で構成し、参照先と値はjs_value_ref_001またはjs_value_literal_001で指定する。

[目次へ戻る](#toc)

<a id="js_if_005"></a>

## js_if_005 早期return

- 版：draft-1。

- 用途：関数を値なしで直ちに終了する。

```text
//<conditionMeaningRef>の場合
if(<conditionPiece>)return;
```

変更可能：条件ピースと、その条件の設計済み意味。固定：returnに値を付けないこと、単文形式、;、コメントの位置。returnが許可される関数内で使う。break・continue・throw・値付きreturnへの変更は別ピースとする。

サンプル：

```javascript
//ログイン処理中の場合
if(blLoginProcessing)return;
```

[目次へ戻る](#toc)

<a id="js_condition_and_001"></a>

## js_condition_and_001 等値AND条件

- 版：draft-1。

- 用途：2件以上の等値比較を、1行1条件でAND連結する。
- 採用条件：ユーザー指定「1行につき1条件、行末の&&は1つ、等号位置を揃える」。ClassCreateIcon.jsの1行複数比較の形は本ピースとして採用しない。

```text
<leftPiece_1> == <rightPiece_1> &&
<leftPiece_2> == <rightPiece_2> &&
<leftPiece_N> == <rightPiece_N>
```

変更可能：比較行の数（2件以上）、各左右辺の登録済み値・参照・呼出し・演算ピース。条件の順序は詳細設計で確定した順を保持する。入力は比較ペアのリストとし、条件式全文を自由入力しない。

固定：各行に比較1つ、演算子==、最終行以外の行末に&&を1つ、最終行に&&を付けない構造。右辺の演算子を含む文字列リテラル等は、構文上の&&と混同しない。不等号・OR・混在式はこのピースへ自由に書かず別形を作る。

整列規則：

1. 全行の左辺の開始位置を同じにする。
2. 最長の左辺の長さに1空白を加えた列へ、全行の==を置く。
3. ==の後に1空白を置き、右辺の開始位置を揃える。
4. 最長の右辺の長さに1空白を加えた列へ、最終行以外の&&を置く。
5. 最終行には&&も、その列へ合わせるためだけの行末空白も置かない。

サンプル：

```javascript
obj.getFullYear() == DY     &&
obj.getMonth()    == DM - 1 &&
obj.getDate()     == DD     &&
obj.getHours()    == TH     &&
obj.getMinutes()  == TM     &&
obj.getSeconds()  == TS
```

各左辺はjs_call_001、DY等はjs_value_ref_001、DM - 1はjs_expr_subtract_001。これらの参照・値を設計から選び、式を自由記述しない。==を===へ変えると型変換の扱いが変わるため、同じ形式の整列操作には含めない。

[目次へ戻る](#toc)


<a id="js_condition_and_002"></a>

### js_condition_and_002 比較・状態式のAND

- 版：draft-1。

- 許可入力：真偽の意味を設計した式Eの順序付き列。2件以上。全項が==比較でjs_condition_and_001へ適合する場合は001を優先する。
- 固定部分：1行1項、最終項以外の行末に&&を1つ。左からの短絡評価。

```text
<conditionPiece_1> &&
<conditionPiece_2> &&
<conditionPiece_N>
```

Nは設計で確定した件数。2件なら中間行は0件、3件以上なら中間行を条件の数だけ繰り返す。異なる比較演算・boolean参照・登録済み呼出し等を接続できる。OR・代入・三項式を1項とする場合は、優先順位に従いjs_expr_group_001で括弧を設計する。

比較演算子と行末&&はjs_align_expression_001で対応スロットを揃える。親ifの継続行の開始は、if(直後の最初の条件に合わせる。全条件の種類・値・順序・括弧は変更しない。

[目次へ戻る](#toc)

<a id="js_if_006"></a>

## js_if_006 AND条件のif

- 版：draft-1。

- 用途：js_condition_and_001と登録済み処理列を組み合わせる。

```text
//<conditionMeaningRef>の場合
if(<condition_and_first_row> &&
   <condition_and_next_row>  &&
   <condition_and_last_row>){
  <childPieceList>
}
```

上の条件欄は js_condition_and_001 の行リストを配置するための図示。任意の条件文字列を渡す欄ではない。最初の条件はif(直後、継続条件は最初の左辺に合わせて表示し、条件式内部の==と&&の整列を保つ。ネスト深さによるインデントの派生形は作らない。

変更可能：登録済みの条件リスト、設計で確定した全条件の意味、登録済み子ピースの処理列。固定：if構造、条件のAND連結、最終条件の直後に `){` を置く構造、コメントと本体の位置。本ピース外の上下の空行は詳細設計で指定する。

完成例（条件の抽出とif化を明示した説明用の組立て）：

```javascript
//各日時項目が一致する場合
if(obj.getFullYear() == DY     &&
   obj.getMonth()    == DM - 1 &&
   obj.getDate()     == DD     &&
   obj.getHours()    == TH     &&
   obj.getMinutes()  == TM     &&
   obj.getSeconds()  == TS){
  //値設定
  blValid = true;
}
```

blValidは詳細設計で宣言済みの変数を参照する例。本体は js_assign_001＋js_value_literal_001。日時変数・呼出先・条件の意味は詳細設計で確定する。

[目次へ戻る](#toc)

<a id="children"></a>

## 条件式と式の子ピース

条件・処理・説明は、次の子ピースを組み合わせて指定する。

<a id="js_condition_flag_001"></a>

### js_condition_flag_001

- 版：draft-1。

booleanとして設計された値への参照。入力は js_value_ref_001。例は blLoginProcessing。数値・文字列の真偽変換まで任意に許す形式ではない。

<a id="js_condition_not_001"></a>

### js_condition_not_001

- 版：draft-1。

boolean値の否定。固定表記は ! と子のboolean参照。例は !blAreaId。副作用のある未登録式や別の比較を自由入力しない。

<a id="js_condition_equal_001"></a>

### js_condition_equal_001

- 版：draft-1。

2つの登録済み値・参照・呼出し・演算ピースを == で比較する。固定表記は「左辺＋1空白＋==＋1空白＋右辺」。例は accountType == "twitter"。ANDの複数行形式ではjs_condition_and_001が列幅を揃える。

<a id="js_call_001"></a>

### js_call_001

- 版：draft-1。

設計の実定義から選択した関数を呼び出す。固定構造は関数参照と括弧、引数列。引数は値・参照等の子ピースのリストで、0件を許可する。関数名・括弧込みの呼出し全体を自由入力しない。

例は this.#selectInitSearchCondition()、obj.getFullYear()、execLogin(initTwitterLoginResult)。関数自体を引数として渡す場合は js_value_ref_001、関数を実行する場合は本ピースとし、両者を区別する。複数行引数、メソッド連鎖、任意式の直後の呼出しは別形が必要。

<a id="js_expr_subtract_001"></a>

### js_expr_subtract_001

- 版：draft-1。

登録済みの値・参照ピースを左右辺に取り、二項の減算を行う。固定表記は「左辺＋1空白＋-＋1空白＋右辺」。例：`DM - 1`。左右辺は数値、または数値変換の前提を設計で確定した値に限定する。演算子や多段の式を自由入力しない。

<a id="js_if_007"></a>

## js_if_007 ブロックなしの単文if

- 版：draft-3。
- 許可入力：式Eの条件、ブロックでない文S1件。let・const宣言文、class宣言は直接配置せずjs_if_009のブロックへ入れる。elseの対応が変わる入れ子ifもブロックで囲む。
- 固定部分：if、()、単文1件。

```text
if(<conditionPiece>)<statementPiece>
```

js_if_001/002/005のコメント付き基本形が適合すれば優先。値付きreturn、continueも子ピースで表す。

サンプル：

```javascript
if(!blExist)continue;
```

[目次へ戻る](#toc)

<a id="js_if_008"></a>

## js_if_008 1行のブロックif

- 版：draft-2。
- 許可入力：式E、文S1件以上の設計済み列。
- 固定部分：if、()、{}、1行完結。

```text
if(<conditionPiece>){<statementPieceList>}
```

ClassBlogのHTML代入やClassFileOperationのメッセージ+returnに対応。処理数は設計で固定し、文字列で増やさない。

サンプル：

```javascript
if(numDatetime < numDatetimeFirst){datetimeFirst = datetime;}
```

[目次へ戻る](#toc)

<a id="js_if_009"></a>

## js_if_009 複数行のブロックif

- 版：draft-3。
- 許可入力：式E、文S列（0件可）。
- 固定部分：if、()、{}、複数行。

```text
if(<conditionPiece>){
<statementPieceList>
}
```

js_if_012の親見出し・分岐見出し構成が適合する場合は012の子として使う。それ以外はjs_if_004/006が適合すれば優先。空の本体は仕様上の理由をCで示す。

サンプル：

```javascript
if(!urlAuthentication){
      //ログイン失敗メッセージを表示
      $("#idMsgLogin").text("ログインできませんでした");
      return;
    }
```

[目次へ戻る](#toc)

<a id="js_if_010"></a>

## js_if_010 else-if節

- 版：draft-3。
- 許可入力：式E、単文Sまたはjs_block_001。
- 固定部分：else ifと直前ifへの接続。

```text
else if(<conditionPiece>)<branchPiece>
```

単体の文として配置不可。分岐列は親ifと順序付きリストで確定。行内ブロック列はif/else if/else、括弧・{}・行末コメントを縦揃え。

複数行ブロックの閉じ括弧と後続のelse if／elseは同じ行へ接続する。接続空白は親の固定形式で決め、通常は0空白、js_if_012では1空白とする。単行・縦揃え分岐の節ごとの改行は専用形式を維持する。次節の説明は意味上の所属と出力位置を別々に対応付ける。直前分岐を説明する閉じ括弧行末のコメントを、次節の説明へ付け替えない。行末コメントで接続が遮られる場合は、同じ説明対象の登録済みコメントとして前の本文内へ配置し、同じ行への接続を保つ。

単行・縦揃え分岐の節接続を示す構成例。

```javascript
if(false){}
else if(accountType == "line"    ){execLogin(initLineLoginResult    );}
```

[目次へ戻る](#toc)

<a id="js_if_011"></a>

## js_if_011 else節

- 版：draft-4。
- 許可入力：文Sまたはjs_block_001。
- 固定部分：elseと直前if/else-ifへの接続、条件なし。

```text
else<branchPiece>
```

単体配置不可。通常のSにelseを許可しない。branchPieceがブロックならelseの直後へ直結する。単文ならelseの直後へ改行を1件置き、elseと識別子が1語に連結しない固定境界とする。let・const・class宣言と、elseの対応が曖昧になる入れ子ifはjs_block_001へ入れる。

複数行ブロックの閉じ括弧と後続のelse if／elseは同じ行へ接続する。接続空白は親の固定形式で決め、通常は0空白、js_if_012では1空白とする。単行・縦揃え分岐の節ごとの改行は専用形式を維持する。次節の説明は意味上の所属と出力位置を別々に対応付ける。直前分岐を説明する閉じ括弧行末のコメントを、次節の説明へ付け替えない。行末コメントで接続が遮られる場合は、同じ説明対象の登録済みコメントとして前の本文内へ配置し、同じ行への接続を保つ。

サンプル：

```javascript
if(blSuccess){callback();}else{return;}
```

[目次へ戻る](#toc)

<a id="js_if_012"></a>

## js_if_012 親見出しと分岐見出しを持つ分岐列

- 版：draft-1。
- 用途：1つの親分類の下に、分岐ごとの見出しを持つ長いif／else-if列を配置する。
- 許可入力：親見出しC、先頭分岐見出しC、js_if_009の使用箇所参照、後続節と各分岐見出しCの順序付き対応。見出しはjs_comment_section_001、後続節はjs_if_010（1件以上）と末尾のjs_if_011（0〜1件）。条件・本文は各節の登録済み子ピースと設計定義を参照する。
- 固定部分：親分類→先頭分岐見出し→if→後続分岐見出しと継続節の順。見出しを自由なコード・コメント文字列として入力しない。

```text
<parentHeadingPiece>

<firstBranchHeadingPiece>
<ifChainPiece>
```

このテンプレートは組合せピースであり、ifChainPieceを一度だけ展開する。後続分岐見出しは別の実行文にせず、対応する継続節の配置情報として接続する。親見出しは子の処理分類をまとめるもので、独立した実行段階へ加算しない。

配置は[js_blank_018](../ref_js_layout_blank_lines.md#js_blank_018)を使う。親見出しの前2空行、後1空行。先頭分岐見出しの直後0空行でifを置く。各分岐内部は従来どおり0空行とし、次の分岐見出しの前後にも空行を加えない。setEvent内部・外側の制御構文の直接内部では、その内部0空行を優先する。

各分岐見出しは意味上は直後のif／else-if／elseに所属する。後続分岐の見出しは、出力上は直前ブロックの閉じ括弧の直前へ置き、見出し3行すべてをifおよび} else ifと同じ開始列に揃える。本文のインデントへ合わせない。外側のネストによる字下げだけを理由に別IDを作らない。

閉じ括弧とelseの間は1空白、改行なし。elseとifの間も1空白とし、} else if(<conditionPiece>){、末尾elseは} else{とする。コメントの意味上の所属と出力先を詳細設計で明示し、前の分岐の行末説明を次の分岐へ移さない。

構成例（各見出し・条件・代入先・値は設計定義から選択）：

```javascript
/////////////////////////////////////////////////////////////////////
//  値更新・登録
/////////////////////////////////////////////////////////////////////

/////////////////////////////////////////////////////////////////////
//  投稿編集
/////////////////////////////////////////////////////////////////////
if(operation == "editContents"){
  //値設定
  blEdit = true;
/////////////////////////////////////////////////////////////////////
//  コメント編集
/////////////////////////////////////////////////////////////////////
} else if(operation == "editComment"){
  //値設定
  blEdit = true;
/////////////////////////////////////////////////////////////////////
//  返信編集
/////////////////////////////////////////////////////////////////////
} else if(operation == "editReplay"){
  //値設定
  blEdit = true;
}
```

本文はjs_assign_001、条件はjs_condition_equal_001と登録済み値・参照、見出しはjs_comment_section_001で組み立てる。例の変数名・文言を固定値として転用しない。見出しと本文の説明は各子ピースの規則を適用する。

[目次へ戻る](#toc)
