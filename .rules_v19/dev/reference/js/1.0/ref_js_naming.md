# JavaScript 命名リファレンス

版：draft-2。

<a id="toc"></a>

## 目次

- [名前を選ぶ](#rules)
- [入力条件](#contract)
- [値と型](#value-types)
- [関数・クラス](#functions-classes)
- [定義・名前の修飾](#definition-modifiers)
- [外部定義・共有契約](#external-contracts)
- [画面・ファイル](#screen-files)
- [固定名・意味語の辞書](#dictionary)

<a id="rules"></a>

## 名前を選ぶ

|値・用途|使用する形|ID|
|---|---|---|
|Object|`mapXxx`|[js_name_005](#js_name_005)|
|FileList|`listXxx`|[js_name_049](#js_name_049)|
|Set|`setXxx`|[js_name_050](#js_name_050)|
|ArrayBuffer|`objBuffer`|[js_name_051](#js_name_051)|
|Uint8Array|`listByte`|[js_name_052](#js_name_052)|
|Array|`listXxx`|[js_name_028](#js_name_028)|
|JSON文字列|`jsonXxx`|[js_name_006](#js_name_006)|
|Date|`objDate`|[js_name_045](#js_name_045)|
|年月日時分秒|`yyyy / mn / dd / hh / mm / ss`|[js_name_027](#js_name_027)|
|タイムスタンプ|`tspCurrent / tspFirst / tspLast`|[js_name_047](#js_name_047)|
|真偽値|`blXxx`|[js_name_003](#js_name_003)|
|件数・回数|`numXxx / #numCount`|[js_name_007](#js_name_007)|
|状態文字列|`stateXxx`|[js_name_048](#js_name_048)|
|タイマー識別値|`#objTimer`|[js_name_046](#js_name_046)|
|DOM/jQuery|`objXxx`|[js_name_010](#js_name_010)|
|クラス・保持名|`ClassXxx / classXxx`|[js_name_001](#js_name_001)|
|関数・メソッド|`動詞＋対象語`|[js_name_014](#js_name_014)|
|パス・URL|`pathXxx / urlXxx`|[js_name_009](#js_name_009)|

外部契約で決まる名前を先に選び、それ以外は値の型・役割から基底ケースを選ぶ。private・番号・引数の対応等は基底ケースに組み合わせる。

<a id="contract"></a>

## 入力条件

新規の処理分類・関数名・説明の対応は[詳細設計リファレンス](ref_js_design.md#actions)を適用する。取得はselect系、確認結果取得はselectXxxState系、一連処理はexec系とし、旧名の出現を新規の採用条件にしない。各名称の型・単位・所属は本書の基底ケースと組み合わせる。

名称は、詳細設計の名称定義から選ぶ。名称定義には完成した綴り、意味、型・単位、所属スコープ、参照先、適用する命名IDを保持する。実装時に名前を自由入力・再生成しない。

- 同じ綴りでも所属・意味が異なる値は別の名称定義にする。
- 外部契約のキー・API名は定義された綴りを保持する。
- 使用する意味語・役割が未登録の場合は、詳細設計で定義してから選ぶ。

[目次へ戻る](#toc)

<a id="value-types"></a>

## 値と型

<a id="js_name_003"></a>

### js_name_003：真偽値

- 版：draft-1。

- 形・例：bl + 登録済み対象/状態語。例：`blSuccess`。
- 適用・入力制約：設計上booleanであることを条件にする。文字列のchecked等は型と意味を先に確定する。

<a id="js_name_004"></a>

### js_name_004：ary接頭辞の扱い

- 版：draft-1。

- 形・例：新規のObjectは`mapXxx`、Arrayは`listXxx`。
- 使用条件：新規の名称定義にaryを選ばない。Objectは005、Arrayは028、FileListは049、Setは050を使用する。

<a id="js_name_005"></a>

### js_name_005：Objectのmap接頭辞

- 版：draft-1。

- 形・例：map + 登録済み対象/用途語。初期化形：`let mapXxx = {};`。
- 適用・入力制約：{}で初期化するObject、およびJSON解析後に得るObjectの名称定義に適用する。配列は028のlistを使用する。キー・値の項目定義を詳細設計で確定し、参照時も同じ名称定義を使用する。JavaScriptのMap型とは区別する。Date・DOM・クラスインスタンス等へmapを一律適用するという意味ではない。

<a id="js_name_006"></a>

### js_name_006：JSON文字列

- 版：draft-1。

- 形・例：`jsonXxx`。
- 使用条件：JSONを表すstring型の値に使用する。解析後のObjectは005、配列は028を使用する。

<a id="js_name_007"></a>

### js_name_007：件数・数量

- 版：draft-1。

- 形・例：`numXxx`。例：`numFile`、回数カウンタの`#numCount`。
- 使用条件：件数・回数・数量の値に使用する。privateは017と組み合わせる。タイムスタンプは047を使用する。

<a id="js_name_008"></a>

### js_name_008：日付・日時の値

- 版：draft-1。

- 形・例：`dateXxx` / `datetimeXxx`。例：`dateTaken` / `datetimePost`。
- 使用条件：日付・日時文字列等の型と単位を名称定義へ対応付ける。Dateインスタンスは045、タイムスタンプは047、年月日時分秒の成分は027を使用する。

<a id="js_name_009"></a>

### js_name_009：パス・URL

- 版：draft-1。

- 形・例：path または url + 登録済み対象語。例：`pathDir / urlCurrent`。
- 適用・入力制約：URL/パスの種別、相対/絶対、基準位置を設計で決める。語順の異なるthumbnailPath等を自動変換しない。

<a id="js_name_010"></a>

### js_name_010：DOM/jQueryオブジェクト

- 版：draft-1。

- 形・例：`objXxx`。例：`objGoogleSignIn`。
- 使用条件：DOM/jQueryの値に使用する。Dateは045、タイマー識別値は046を使用する。objという接頭辞だけで型を判断しない。

<a id="js_name_011"></a>

### js_name_011：業務値・意味のある数値

- 版：draft-1。

- 形・例：登録済み意味語のlowerCamelCase。例：`userId / fileSize / latitude`。
- 適用・入力制約：値の意味・型・単位・役割が確定した名称定義を選ぶ。どの名前でも許可する正規表現の受け皿にしない。

<a id="js_name_027"></a>

### js_name_027：日時成分

- 版：draft-1。

- 形・例：`yyyy`＝年、`mn`＝月、`dd`＝日、`hh`＝時、`mm`＝分、`ss`＝秒。
- 使用条件：日時を分解した成分に使用する。型、桁数、0埋めを名称定義へ保持する。日付書式トークンや外部契約キーには、その契約の綴りを使用する。

<a id="js_name_028"></a>

### js_name_028：Arrayのlist接頭辞

- 版：draft-1。

- 形・例：`let listXxx = [];`。例：`listArticle` / `listPick`。
- 使用条件：Arrayと、その一覧を受け渡す引数・戻り値に使用する。要素型と用途を名称定義へ保持する。

<a id="js_name_034"></a>

### js_name_034：const宣言の名前

- 版：draft-1。

- 形・例：値の意味に対応する基底ケースを使う。
- 使用条件：constであることだけを理由に名称の字形を変更しない。外部契約・固定キーの名前はその定義を保持する。

<a id="js_name_045"></a>

### js_name_045：Dateインスタンス

- 版：draft-1。

- 形・例：`let objDate = new Date(...);`。
- 使用条件：Date型であることを確認した値に使用する。役割の追加が必要な場合は、名称定義で意味語を確定する。

<a id="js_name_046"></a>

### js_name_046：ブラウザのタイマー識別値

- 版：draft-1。

- 形・例：`#objTimer`。
- 使用条件：ブラウザのsetInterval()の戻り値を保持し、clearInterval()へ渡すフィールドに使用する。DOM用010とは型・役割を分ける。

<a id="js_name_047"></a>

### js_name_047：タイムスタンプ

- 版：draft-1。

- 形・例：`tspCurrent` / `tspFirst` / `tspLast`。
- 使用条件：1970年からの経過ミリ秒を表す時刻の値に使用する。tspはtimestamp、Current/First/Lastは現在値・開始・終了を表す。単位は名称定義へ保持する。

<a id="js_name_048"></a>

### js_name_048：状態文字列

- 版：draft-1。

- 形・例：`stateXxx`。例：`stateLoginContinue`。
- 使用条件：checked / notChecked等の状態文字列に使用する。booleanは003を使用し、保存値は契約どおり保持する。

[目次へ戻る](#toc)

<a id="js_name_049"></a>

### js_name_049：FileList

- 版：draft-1。

- 形・例：`listXxx`。例：`listFile`。
- 使用条件：HTMLのファイル入力等から取得したFileListと、その一覧を受け渡す引数・戻り値に使用する。Arrayの028と名前の接頭辞を共有し、名称定義の型はFileListとして区別する。Arrayへ変換したことにはしない。

<a id="js_name_050"></a>

### js_name_050：Set

- 版：draft-1。

- 形・例：`setXxx`。例：`let setArticleId = new Set();`。
- 使用条件：JavaScriptのSet型で、重複しない値の集合を保持する場合に使用する。要素型と用途を名称定義へ保持する。Array・FileList・Objectとは型も名称の役割も分ける。

<a id="js_name_051"></a>

### js_name_051：ArrayBuffer

- 版：draft-1。
- 形・例：`objBuffer`。
- 使用条件：バイナリデータの記憶領域を表すArrayBuffer。名称定義の型はArrayBufferとする。Array・Objectのキー付き辞書・Uint8Arrayと混同しない。参照・引数の同じ意味の値には同じ名称定義を使用する。

<a id="js_name_052"></a>

### js_name_052：Uint8Array

- 版：draft-1。
- 形・例：`listByte`。
- 使用条件：符号なし8bit整数のバイト列を表すUint8Array。型はUint8Array、要素値は0〜255として区別する。ArrayBufferをビューで参照する場合は同じ記憶領域との関係を定義する。通常のArrayへ変換したことにはしない。

<a id="functions-classes"></a>

## 関数・クラス

<a id="js_name_001"></a>

### js_name_001：クラス定義

- 版：draft-1。

- 形・例：Class + 登録済み責務語。例：`ClassLibTime`。
- 適用・入力制約：Classを固定し、責務語はクラス定義IDから選ぶ。

<a id="js_name_002"></a>

### js_name_002：クラスインスタンス

- 版：draft-1。

- 形・例：class + クラス定義の責務語。例：`classLibTime`。
- 適用・入力制約：対応クラス名の先頭だけを小文字にする。一般オブジェクトへclassを付けない。

<a id="js_name_014"></a>

### js_name_014：業務処理の関数・メソッド

- 版：draft-1。

- 形・例：登録済み処理動詞 + 対象語。例：`selectUserList / checkFormat`。
- 適用・入力制約：select/trans/refresh/regist/update/delete/check/exist/linkを既存の意味に合わせて選ぶ。getとの同義扱いはしない。

<a id="js_name_015"></a>

### js_name_015：コールバック・Promise受け口

- 版：draft-1。

- 形・例：`callback` / `callbackXxx` / `funcCallback` / `resolve` / `reject` / `progress`。
- 使用条件：コールバック、Promiseの解決・拒否、進捗通知の役割に対応する名前を選ぶ。

<a id="js_name_016"></a>

### js_name_016：thisを保持するbind用関数

- 版：draft-1。

- 形・例：temp + 登録済みイベント/処理語、thisTemp固定キー。例：`tempCallback / thisTemp`。
- 適用・入力制約：tempXxx.bind({thisTemp : this})の関係を保持する。thisTempキーと一時的な一般値のTemp接尾辞を混同しない。

<a id="js_name_017"></a>

### js_name_017：privateフィールド・メソッド

- 版：draft-1。

- 形・例：宣言：`#名前`、参照：`this.#名前`。例：`#classLibTime`。
- 使用条件：基底の変数・関数の命名に#を付け、同じクラスのprivate定義へ対応させる。

<a id="js_name_024"></a>

### js_name_024：認証サービス別のサインイン関数

- 版：draft-1。

- 形・例：登録済みサービス名 + SignIn。例：`googleSignIn / twitterSignIn`。
- 適用・入力制約：google/line/twitter/facebookの4サービスに限定する。014の動詞先頭形へ機械的に変形せず用途を分ける。

<a id="js_name_025"></a>

### js_name_025：初期化・操作・補助処理の関数

- 版：draft-1。

- 形・例：登録済み動詞＋対象語、または単独語。例：`init` / `setEvent` / `getDateTime`。
- 使用条件：init/get/set/show/start/stop/read/upload/download/exec/decode/return/create/loopから作用に合う動詞を選ぶ。業務処理の動詞は014を参照する。

<a id="js_name_036"></a>

### js_name_036：親子クラスの名前

- 版：draft-1。

- 形・例：親Class名＋子の責務語。例：`ClassXxxYyy` / `classXxxYyy`。
- 使用条件：親子の所属関係を設計定義へ対応付け、保持名はクラス名の先頭を小文字にする。

[目次へ戻る](#toc)

<a id="definition-modifiers"></a>

## 定義・名前の修飾

<a id="js_name_012"></a>

### js_name_012：定義済みの名前への参照

- 版：draft-1。

- 形・例：参照先定義と同じ綴り。例：`userId`。
- 使用条件：所属スコープと定義IDを一致させる。別スコープの同名を同じ定義として扱わない。

<a id="js_name_013"></a>

### js_name_013：引数・戻り値の名前の対応

- 版：draft-1。

- 形・例：同じ意味の値は呼出元・呼出先で同じ名称定義を使う。
- 使用条件：変換前後で意味が変わる値は別定義とする。基底の命名ケースと組み合わせる。

<a id="js_name_018"></a>

### js_name_018：用途を限定した短縮名・単語名

- 版：draft-1。

- 形・例：役割別辞書から選ぶ。例：`i` / `e` / `error` / `file` / `response`。
- 使用条件：役割と所属範囲が明確な局所名に使用する。使用する語・意味・型を名称定義へ登録する。

<a id="js_name_019"></a>

### js_name_019：番号付きの名前

- 版：draft-1。

- 形・例：基底の名称定義 + _ + 設計上の番号。例：`promise_1 / objDate_1`。
- 適用・入力制約：複数の同役割値を区別する場合のみ。番号は設計で確定したデータを使い、基底の命名条件も適用する。

<a id="js_name_029"></a>

### js_name_029：綴りの確定

- 版：draft-1。

- 形・例：意味語辞書の正しい綴り。例：`typeBunki`。
- 使用条件：確定した名称定義を選ぶ。同じ意味語は変数名・関数名で綴りを揃える。

<a id="js_name_040"></a>

### js_name_040：略語・修飾語・単位

- 版：draft-1。

- 形・例：登録済みの綴り。例：`Id` / `Sns` / `Temp` / `Max` / `tsp`。
- 使用条件：固定名の大小文字を保持する。日時成分は027、タイムスタンプは047を使う。略語・修飾語と意味を名称定義へ保持する。

[目次へ戻る](#toc)

<a id="external-contracts"></a>

## 外部定義・共有契約

<a id="js_name_020"></a>

### js_name_020：Object/JSONのキー

- 版：draft-1。

- 形・例：契約で定義したキー。例：`schemaVersion` / `client_id` / `area-station`。
- 使用条件：大小文字、_、-、数値キーを契約どおり保持する。identifierキー、引用キー、添字の構文は各コードピースで選ぶ。

<a id="js_name_021"></a>

### js_name_021：標準グローバル・外部SDKの入口

- 版：draft-1。

- 形・例：標準API・SDKの定義名。例：`Math` / `Date` / `Promise` / `$` / `google`。
- 使用条件：下記の固定名辞書とAPI・SDK定義を参照し、名前の綴りを変更しない。

<a id="js_name_022"></a>

### js_name_022：言語/APIで固定されるメソッド名

- 版：draft-1。

- 形・例：constructor / toString。例：`constructor / toString`。
- 適用・入力制約：constructorの字句と既存toStringを保持する。言語予約語を任意の名前へ差し替えない。

<a id="js_name_023"></a>

### js_name_023：メンバー参照

- 版：draft-1。

- 形・例：`this.メソッド名()` / `this.#フィールド名.メソッド名()`。
- 使用条件：自分のメソッドはthis、保持した別インスタンスは対応するフィールドを受け手にする。受け手の型・実定義とメンバー名を一致させる。

<a id="js_name_026"></a>

### js_name_026：別ファイルから供給される名前

- 版：draft-1。

- 形・例：公開定義と同じ名前。例：`importJs` / `ClassLibTime`。
- 使用条件：固定名辞書のプロジェクト定義を参照する。読込元と所属スコープが確定した名前を使用する。

<a id="js_name_035"></a>

### js_name_035：import/export・別名・分割代入

- 版：draft-1。

- 形・例：外部の契約名とローカルの名称定義を対応付ける。
- 使用条件：外部名は固定する。別名には、ローカルでの役割に対応する基底命名を選ぶ。

<a id="js_name_037"></a>

### js_name_037：DBカラム由来の名前

- 版：draft-1。

- 形・例：登録済みDB列名と同じ綴り。例：`tm_userId / ts_1_pathIcon`。
- 適用・入力制約：tm_/ts_/ts_1_/ts_2_等は列契約に従う。一般のローカル変数へ自由なsnake_caseを許可する根拠にしない。

<a id="js_name_038"></a>

### js_name_038：サーバーAPIと関数名の対応

- 版：draft-2。

- 形・例：API定義と同じ処理名。
- 使用条件：ClassServerMethodの公開APIラッパー名、ClassServerの通信メソッド名、サーバーAPIの処理名を同一の完成名にする。定義と呼出しの両方へ同じ名称定義を割り当てる。APIパスがその処理名を表す場合はパスとも照合する。
- 外部契約として固定された既存API名は、一般関数の命名整理だけで別名へ変えない。改名する場合は各層と呼出元を含む別の変更契約を先に確定する。表示用の日本語説明・リクエストキー・局所変数名とは区別する。

<a id="js_name_042"></a>

### js_name_042：文字列で選ぶコールバックAPI名

- 版：draft-1。

- 形・例：APIで定義した処理名。例：`callbackSnsTwitterOAuth`。
- 使用条件：selectUrlCallbackApi等へ渡す名前はAPI定義から選ぶ。ローカル変数のcallback命名015とは区別する。

[目次へ戻る](#toc)

<a id="screen-files"></a>

## 画面・ファイル

<a id="js_name_030"></a>

### js_name_030：HTML idの名前

- 版：draft-1。

- 形・例：`idXxx`。例：`idMsgLogin` / `idGoogleSignIn`。
- 使用条件：HTMLの要素定義を参照する。idを格納する変数と、idの文字列値を区別する。

<a id="js_name_031"></a>

### js_name_031：セレクタ・イベント・属性・クエリの固定名

- 版：draft-1。

- 形・例：登録済みDOM/API契約の名前。例：`click / #idLogin / disabled / snsLogin`。
- 適用・入力制約：セレクタ全体はDOM/CSS構造として選ぶ。中のidは030、標準タグ/属性は固定契約。任意のCSS文字列を入力する欄にしない。

<a id="js_name_032"></a>

### js_name_032：動的セレクタの組立て

- 版：draft-1。

- 形・例：`"#" + idFile`。
- 使用条件：固定の#と030で確定したid参照を、登録済みの連結ピースで接続する。

<a id="js_name_033"></a>

### js_name_033：JavaScriptファイル名・配置名

- 版：draft-1。

- 形・例：画面定義名.js / クラス定義名.js。例：`aboutSite.js` / `ClassLibTime.js`。
- 使用条件：画面のHTML定義、または共通クラスの定義と対応させる。

<a id="js_name_039"></a>

### js_name_039：画面識別子とURL取得・移動名

- 版：draft-1。

- 形・例：`folder_html` / `selectUrl{Folder}{Html}` / `link{Folder}{Html}`。
- 使用条件：フォルダ、HTML、typePage、URL取得・移動関数が同じ画面定義を参照する。

<a id="js_name_041"></a>

### js_name_041：JSが生成するHTML内の名前

- 版：draft-1。

- 形・例：classはcls、共通classはclsCommon + 用途語。例：`clsCommonBlogCardList`。
- 適用・入力制約：タグ/属性はHTML契約、idは030、classはHTML/CSSの定義参照として作る。文字列の外側がJSだから変数名扱いにはしない。

<a id="js_name_043"></a>

### js_name_043：URLテンプレートの置換名

- 版：draft-1。

- 形・例：登録済み項目名を { と } で囲む。例：`{categoryId} / {articleSlug}`。
- 適用・入力制約：元のテンプレート定義のキーと置換元の項目定義を対応させる。自由なテンプレート式を入力しない。

<a id="js_name_044"></a>

### js_name_044：URL連結内のクエリキー

- 版：draft-1。

- 形・例：登録済みキーを ? または & と = で接続。例：`?urlCallback= / &urlResult=`。
- 適用・入力制約：キー名はAPI契約から選び、接続記号はURL組立てピース側へ固定する。値のURLは009の定義を参照する。

[目次へ戻る](#toc)

<a id="dictionary"></a>

## 固定名・意味語の辞書

- 局所名候補：`credit / data / day / dt / e / error / exif / extension / file / format / html / i / index / key / length / mail / month / msg / password / pat / patternId / pos / prefix / promise / rate / reader / response / s / slug / summary / token / unused / val / value / year`。018の条件で意味・型・所属を定義して使う。日時成分は027を優先する。
- 標準・SDK入口：`window / document / URL / Promise / console / JSON / decodeURIComponent / escape / Number / Date / undefined / RegExp / parseInt / setInterval / clearInterval / Array / Set / NaN / Math / String / Object / FileReader / ArrayBuffer / Uint8Array / XMLHttpRequest / FormData / Blob / sessionStorage / location / encodeURI / $ / google`。
- プロジェクトの公開名：`importJs / ClassLibCookie / ClassLibMath / ClassLibPattern / ClassLibServer / ClassLibTime / ClassLibUtility / ClassServer / ClassServerMethod / ClassCommon`。
- 修飾・略語：`Temp / First / Last / New / Valid / Base / Current / Max / Id / Mb / Sns`。完成した名称定義から選び、固定契約の大小文字を一律変換しない。
- `tsp`はtimestamp。Current / First / Lastは047の役割に対応付ける。

[目次へ戻る](#toc)
