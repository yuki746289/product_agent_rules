# JavaScript 宣言・初期化リファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_init_001 単一変数](#js_init_001)
- [js_init_002 行末説明付き](#js_init_002)
- [js_init_group_001 同じ目的の連続宣言・初期化](#js_init_group_001)
- [js_value_literal_001 定数値](#js_value_literal_001)
- [js_value_hex_001 16進ビットマスク](#js_value_hex_001)
- [js_value_ref_001 定義済み参照](#js_value_ref_001)
- [js_declare_001 let宣言・初期値なし](#js_declare_001)
- [js_declare_002 let宣言・初期値あり](#js_declare_002)
- [js_declare_003 const宣言](#js_declare_003)
- [js_declare_004 var宣言](#js_declare_004)
- [js_declaration_item_001 宣言項目](#js_declaration_item_001)
- [js_statement_declare_001 宣言を文として配置](#js_statement_declare_001)

<a id="contract"></a>

## 共通条件

版：draft-1。

`<name>` は設計情報または登録済み子ピースの参照欄。自由なコードを入力する欄ではない。textブロックはテンプレート、javascriptブロックは置換後の完成例を示す。各入力は詳細設計で確定し、変更可能欄以外を書き換えない。

ネスト深さによるインデントとブロック前後の空行は、このリファレンスで管理しない。前後の空行は詳細設計で別途記述する。内部の整列は残す。

内部の横方向の整列は[内部整列リファレンス](../../1.0/ref_js_layout_alignment.md)の登録IDから選ぶ。選択した境界に限って基本書式へ空白を補い、固定記号・評価順・子ピースの改行位置は変えない。列番号や空白数を自由入力しない。

<a id="js_init_001"></a>

## js_init_001 単一変数

- 用途：局所変数を宣言して初期値を設定する。
- コメント：js_comment_process_001 の「初期化」。

```text
//初期化
let <variableRef> = <valuePiece>;
```

変更可能：設計の変数定義を示す variableRef、登録済みの値ピースを示す valuePiece。

固定：let、=、;、コメントと宣言の位置。const・varへの切替、同じ行への別の文の追加は許可しない。既存変数への再代入は js_assign_001 を使う。

サンプル：

```javascript
//初期化
let userId = "";
```

<a id="js_init_002"></a>

## js_init_002 行末説明付き

- 用途：宣言した値の意味を行末に補足する。
- コメント：js_comment_process_001 と js_comment_inline_001。

```text
//初期化
let <variableRef> = <valuePiece>;  //<itemMeaningRef>
```

変更可能：変数定義、登録済みの値ピース、設計の変数定義にある意味への参照。説明全体を自由記述しない。

固定：初期化の構文、行末コメント前の2空白、コメントの位置。単一宣言での位置合わせのためだけに不要な空白を増やさない。

サンプル：

```javascript
//初期化
let blLoginPage = true;  //ログインページからのアクセス
```

<a id="js_value_literal_001"></a>

## js_value_literal_001 定数値

- 用途：文字列、有限数、boolean、nullの値を子ピースとして渡す。
- 入力：設計で確定した型と値。JavaScript式を文字列として受け取らない。

```text
<literalDataRef>
```

出力規則：文字列は二重引用符で囲み、引用符・改行等をエスケープする。数値・boolean・nullはそれぞれの固定表記にする。undefined、正規表現、関数、Object、配列、演算式は本ピースの対象外とし、対応する登録済みの別ピースを選ぶ。

完成例：

```javascript
"tokyo"
```

上の例では literalDataRef は「型：文字列、値：tokyo」という設計データを指す。引用符付きのコードを手入力する意味ではない。変数名の置換と混同しない。

<a id="js_value_hex_001"></a>

## js_value_hex_001 16進ビットマスク

- 版：draft-1。
- 用途：ビット演算で使用する非負整数のマスクを16進表記する。
- 許可入力：マスクの値と意味、ビット幅8・16・32のいずれかを持つ設計データ。値は0以上、選択した幅の最大値以下の整数。
- 固定部分：小文字の0x、ビット幅の4分の1の桁数、小文字の0〜9/a〜f。不足桁は左へ0を補う。

```text
0x<hexMaskDataRef>
```

hexMaskDataRefはコード文字列ではなく、値とビット幅から確定する16進数字列。演算子や識別子を混入しない。符号付きの演算結果は親の演算契約へ定義する。マスク以外の通常数値へ一律に適用しない。

完成例：値3・幅8bitのマスク。

```javascript
0x03
```

<a id="js_value_ref_001"></a>

## js_value_ref_001 定義済み参照

- 用途：変数・引数・フィールド・関数自体を、定義との対応を保って参照する。
- 入力：設計で確定した定義の識別子と所属。参照文字列を自由入力しない。

```text
<definitionRef>
```

生成される表記の例は userId、blAreaId、initTwitterLoginResult、this.#blLogin。実在する定義から選び、可視範囲と所属を確認する。privateフィールドは、それを宣言するクラス内でのみ使う。要素参照・メソッド連鎖・呼出し・演算を追加することは許可せず、別ピースで表す。

完成例：

```javascript
userId
```

<a id="js_declare_001"></a>

## js_declare_001 let宣言・初期値なし

- 版：draft-2。
- 許可入力：js_declaration_item_001列。
- 固定部分：letと宣言順。

```text
let <declarationItemPieceList>
```

初期化と区別。forの中はDのみを使い、文末はfor側が固定する。 宣言Dの本体。文全体ではjs_statement_declare_001、for内ではfor側の固定区切りへ接続する。

サンプル：

```javascript
let key
```

[目次へ戻る](#toc)

<a id="js_declare_002"></a>

## js_declare_002 let宣言・初期値あり

- 版：draft-2。
- 許可入力：js_declaration_item_001列（初期値あり）。
- 固定部分：letと宣言順。

```text
let <declarationItemPieceList>
```

コメント位置を固定した既存js_init_001・002が適合する場合はそちらを優先。 宣言Dの本体。文全体ではjs_statement_declare_001、for内ではfor側の固定区切りへ接続する。

サンプル：

```javascript
let i=0
```

[目次へ戻る](#toc)

<a id="js_declare_003"></a>

## js_declare_003 const宣言

- 版：draft-2。
- 許可入力：初期値付きjs_declaration_item_001列。
- 固定部分：const。

```text
const <declarationItemPieceList>
```

login.decodeJwtResponse由来。letへ置換しない。 宣言Dの本体。文全体ではjs_statement_declare_001、for内ではfor側の固定区切りへ接続する。

サンプル：

```javascript
const base64Url = token.split('.')[1]
```

[目次へ戻る](#toc)

<a id="js_declare_004"></a>

## js_declare_004 var宣言

- 版：draft-2。
- 許可入力：js_declaration_item_001列。
- 固定部分：var。

```text
var <declarationItemPieceList>
```

login.googleSignIn由来。外部から呼ぶための公開契約を設計で保持。 宣言Dの本体。文全体ではjs_statement_declare_001、for内ではfor側の固定区切りへ接続する。

サンプル：

```javascript
var googleSignIn = function(response) {

    //Google認証結果のログイン処理
    // [T52905]
    let callback = function(){


      /////////////////////////////////////////////////////////////////////
      //  値取得
      /////////////////////////////////////////////////////////////////////

      //トークン
      let idTokenString = response.credential;  //Encoded JWT ID token

      //decode jwt
      let responsePayload = decodeJwtResponse(idTokenString);

      //表示
      console.log("ID          : " + responsePayload.sub        );
      console.log("Full Name   : " + responsePayload.name       );
      console.log("Given Name  : " + responsePayload.given_name );
      console.log("Family Name : " + responsePayload.family_name);
      console.log("Image URL   : " + responsePayload.picture    );
      console.log("Email       : " + responsePayload.email      );


      /////////////////////////////////////////////////////////////////////
      //  ログイン
      /////////////////////////////////////////////////////////////////////

      //sns -> google -> コールバック : OAuth
      let aryResult = classServerMethod.callbackSnsGoogleOAuth(idTokenString);  //ロードのタイミグで、クラスが読み込まれていない場合がある

      //値取得
      let blExist           = aryResult["blExist"          ];
      let userId            = aryResult["userId"           ];
      let tokenLogin        = aryResult["tokenLogin"       ];
      let blRegistLoginUser = aryResult["blRegistLoginUser"];  //ユーザ登録
      let accountType       = aryResult["accountType"      ];  //アカウント種類


      /////////////////////////////////////////////////////////////////////
      //  ログイン
      /////////////////////////////////////////////////////////////////////

      //初期化
      let blLoginContinue   = true;  //ログイン状態の維持
      let msg               = "googleアカウントでログインできませんでした";

      //ログイン登録 & 移動
      registLoginUserAndMove(blExist, blLoginContinue, userId, tokenLogin, blRegistLoginUser, msg, accountType);
    }

    //ログイン共通待機処理
    execLogin(callback);
  }
```

[目次へ戻る](#toc)

<a id="js_declaration_item_001"></a>

## js_declaration_item_001 宣言項目

- 版：draft-2。
- 許可入力：変数定義、初期値有無の選択、初期値ありの場合は式E。
- 固定部分：名前、初期値ありなら=。

```text
<variableDefinitionRef>[ = <initializerPiece>]
```

[]は入力仕様上の選択を表す図示。出力に角括弧を付けない。

サンプル：

```javascript
e
```

[目次へ戻る](#toc)

<a id="js_statement_declare_001"></a>

## js_statement_declare_001 宣言を文として配置

- 版：draft-2。
- 許可入力：宣言Dを1件、js_end_001または既存用js_end_002。
- 固定部分：宣言と文末の接続。

```text
<declarationPiece><endPiece>
```

forヘッダーでは使わない。初期化コメント等はCとして接続する。

サンプル：

```javascript
let s = "";
```

[目次へ戻る](#toc)

<a id="js_init_group_001"></a>

## js_init_group_001 同じ目的の連続宣言・初期化

- 版：draft-1。
- 入力：同じ目的・同じブロック内で連続するlet宣言文（初期値なしを含む）の使用箇所ID列。2件以上、件数の上限なし。
- 宣言の間に別目的のコメント、空行、別処理、入れ子の実行範囲を挟まない。目的は設計済みの共通処理コメントまたは注記集約の目的へ対応付ける。
- 構成規則のidsを宣言文の順序付き一覧とし、roles.purposeに目的を指定する。子はjs_statement_declare_001・js_declare_001／002・js_declaration_item_001と登録済みの値ピースで表す。

```text
<declarationStatementPieceList>
```

固定：初期化の順序、各宣言文の境界、共通コメントと各行末説明の所有先。最長の変数名に合わせて等号を揃える。ID注記は処理群の先頭へまとめる。用途の異なる値を件数や整列だけを理由にまとめない。単独の初期化はjs_init_001、行末説明付きはjs_init_002を選ぶ。

[目次へ戻る](#toc)
