# class-server（サーバ通信クラス） 専用ピース

このファイルは分類専用のピース定義です。他の分類からは参照しません。共通ピースは各版の共通MDにあります。

<a id="js_structure_server_001"></a>
## js_structure_server_001 API通信クラスの全体構成

- 版：draft-2。
- 許可入力：依存ライブラリ、公開接続情報、constructor、機能分類とAPI委譲メソッドの定義。
- 固定部分：ヘッダー・機能分類別一覧→フィールド→constructor→一覧と同じ機能分類のAPI委譲メソッド。

```text
<headerAndGroupedIndexPieces>
<classPiece: dependencyFields → connectionFields → constructor → groupedApiMethods>
```

接続情報の公開フィールドは[js_field_003](../code/ref_js_code_class.md#js_field_003)を選ぶ。constructorは依存保持→通信ライブラリ設定→接続情報取得→ルートURL生成の順。URLのプロトコル・ホスト・コンテキスト、要求／応答形式、運用モードは値と外部契約として定義し、固定の本番URLや環境値を補わない。constructor・メソッド終端は}。

API委譲はPOST用[js_structure_server_002](#js_structure_server_002)、アップロード用[js_structure_server_003](#js_structure_server_003)、ダウンロード用[js_structure_server_004](#js_structure_server_004)を契約から選ぶ。機能分類を越えて末尾へ追加せず、一覧の定義と対応する区画へ配置する。

[目次へ戻る](#toc)


<a id="js_structure_server_002"></a>
## js_structure_server_002 API通信の直接委譲

- 許可入力：公開メソッド定義、受け手、ルートURL、APIパス、同期非同期の真偽値、要求・キャッシュ指定・キャッシュキーの引数定義。
- 固定部分：通常の短いメソッド説明→定義→通信呼出しを直接return。API呼出しの引数はURL、同期非同期、要求、キャッシュ指定、キャッシュキーの順。

```text
<methodDescriptionPiece>
<methodDefinitionRef>(<requestParameter>, <cacheParameter>, <cacheKeyParameter>){
  return <transportReceiver>.ajaxPost(<rootUrl> + <endpoint>, <asyncValue>, <requestRef>, <cacheRef>, <cacheKeyRef>);
}
```

このテンプレートは[js_method_001](../code/ref_js_code_class.md#js_method_001)・通常引数列・return・呼出し・アクセス・加算の子ピースから構成する。欄の名称は設計定義であり、任意の式文字列ではない。実際の固定API名ajaxPostは呼出先契約へ対応付ける。

定義引数と呼出し引数はそれぞれ1行。メソッド内部に処理コメント・見出し・URLや戻り値の一時変数を追加しない。本文の前後は[js_blank_101](../ref_js_layout_blank_lines.md#js_blank_101)・[js_blank_013](../ref_js_layout_blank_lines.md#js_blank_013)で0空行。説明と定義も0空行。外側の分類見出し・メソッド間は採用空行IDで固定する。

同期はfalse、非同期はtrueを、通信契約の完了方式から選ぶ。Asyncという名前だけで値・返却時点を推定しない。キャッシュ指定とキーは対応する引数から渡し、呼出元のfalseを省略値へ変えない。URL・キャッシュ引数・API名・戻り値の契約が違う呼出しへ本形式を転用しない。

構成例：selectSampleの要求・キャッシュ指定・キーを受け取り、同じ定義に対応するselectSampleのAPIパスへ直接委譲する。説明・引数一覧・実定義は同じ関数定義を参照する。

[目次へ戻る](#toc)


<a id="js_structure_server_003"></a>
## js_structure_server_003 アップロードの委譲

- 版：draft-1。
- 許可入力：要求、完了callback、進捗callback、転送URLと受け手の契約。
- 固定部分：メソッド説明→3引数の公開定義→ajaxUploadの直接return。

```text
<methodDescriptionPiece>
<methodDefinitionRef>(<requestParameter>, <completionParameter>, <progressParameter>){
  return <transportReceiver>.ajaxUpload(<rootUrl> + <endpoint>, false, <requestRef>, <completionRef>, <progressRef>);
}
```

定義と呼出しの引数は1行。本文先頭・末尾は0空行。通常メソッド・引数列・return・呼出し・加算を構文の子とし、URLの文字列は二重引用符。callbackの役割と引数・回数・完了条件は[分割アップロード](ref_js_structure_library_transport.md#js_structure_transport_003)と対応させる。

完了・進捗をキャッシュ指定・キャッシュキーとして扱わない。メソッドの直接returnと転送完了callbackは別の通知であり、同期のboolean成功を独自に返さない。構成例：要求とcallback／progressを、uploadFileのURLと同期指定falseに続けて渡す。


<a id="js_structure_server_004"></a>
## js_structure_server_004 ダウンロードの委譲

- 版：draft-1。
- 許可入力：要求、既存互換引数2件、URL、転送方式、受け手の返却契約。
- 固定部分：メソッド説明→3引数の公開定義→ajaxDownloadの直接return。同期非同期指定はtrue。

```text
<methodDescriptionPiece>
<methodDefinitionRef>(<requestParameter>, <compatibilityParameter1>, <compatibilityParameter2>){
  return <transportReceiver>.ajaxDownload(<rootUrl> + <endpoint>, true, <requestRef>, <compatibilityRef1>, <compatibilityRef2>);
}
```

通常メソッド・引数列・return・呼出し・加算の子で構成する。定義・呼出しの引数は1行、本文先頭・末尾は0空行。互換引数は既存公開契約として所属・値・転送先で使用されないことを定義し、不要と推測して引数個数や順序を変更しない。呼出元が省略する場合と明示的に値を渡す場合も契約へ対応付ける。

受け手の公開宣言引数はURL・同期非同期・要求の3件で、後続2件は同受け手で使用されない。下位の返却Objectのblは現行では処理末尾の固定値であり、HTTP成功・ファイル受信完了として扱わない。呼出元が別形式のJSON応答を期待する場合は、既知の例外を再現する契約か、確定済みの専用返却方式かを設計に明示する。正常完了を推測して補わない。構成例：downloadFileをURLへ加えて、要求と既存互換引数を同じ順で渡す。

[目次へ戻る](#toc)


<a id="js_structure_server_method_001"></a>
## js_structure_server_method_001 API操作クラスの全体構成

- 版：draft-2。
- 許可入力：依存ライブラリ・ClassServer、公開結果状態、constructor、機能分類別の公開API定義、既存内部処理の契約。
- 固定部分：ヘッダー・機能分類別一覧→依存・結果状態フィールド→constructor→機能分類別公開メソッド→既存内部処理。

```text
<headerAndGroupedIndexPieces>
<classPiece: dependencyFields → resultStateFields → constructor → groupedApiMethods → existingInternalMembers>
```

公開APIラッパーをprivateメソッドとして新設しない。既存privateメソッドへの参照を保持する場合は、既存定義・作用・受け手を契約として指定し、公開ラッパーをprivate区画へ配置しない。依存保持はライブラリ→ClassServerの順。結果状態の公開フィールドは[js_field_003](../code/ref_js_code_class.md#js_field_003)。

各ラッパーは通常API用[js_structure_server_method_002](#js_structure_server_method_002)、ファイル転送用[js_structure_server_method_004](#js_structure_server_method_004)を返却契約から選ぶ。同期非同期・結果処理の違いを選択項目で固定する。

[目次へ戻る](#toc)


<a id="js_structure_server_method_002"></a>
## js_structure_server_method_002 要求作成・呼出し・結果処理

- 版：draft-2。
- 許可入力：業務引数、要求キーと値、通信メソッド、キャッシュ指定、状態更新方式、失敗処理、返却値、各処理の説明。
- 固定部分：要求作成→契約で必要な要求補正→API呼出し→必要な状態更新→失敗判定→結果返却。処理が不要な段階は下記の契約に従って0件とする。

```text
<apiMethodHeading>
<methodPiece: requestCreation → requestAdjustment → serverInvocation → stateUpdate → failureGuard → resultReturn>
```

各段階は登録済みの宣言・Object・呼出し・代入・if・return等を使用する。短い処理コメントを各段階へ付け、段階数だけを理由に内部へ区切り見出しを追加しない。関数見出しは登録済み関数コメント。定義引数は引数ありなら複数行を基本とし、共通の行頭カンマを使用する。本文の処理間・先頭は採用済み空行IDと構成の適合条件で固定し、新しい組合せを行数だけで既存個別ケースへ当てはめない。

|段階|許可する選択と条件|
|---|---|
|要求作成|Objectのキー・順序・値をAPI契約へ対応付ける。2項目以上は複数行。空要求を必要とする契約では空Object。要求を取らないAPIに限り作成0件|
|要求補正|条件付き設定・削除は[js_structure_server_method_003](#js_structure_server_method_003)。要求補正がない契約は0件|
|API呼出し|ClassServerの公開契約へ、要求・指定されたキャッシュ値・キーを定義順で渡す。既定値を勝手に補わない|
|状態更新|返却Objectの定義済みキーからの代入、または契約を指定した既存共通処理への委譲。更新しない契約は0件。呼出先・JSON解析の有無・表示作用を明記|
|失敗判定|状態と成功失敗の意味に対応する条件。失敗時の戻り値・例外・作用は契約通り。同期の結果判定が存在しない完了方式は0件|
|結果返却|定義済みキーの直接返却、定義済み既定値を持つ変数の返却、戻り値なし。型と各状態を固定し、null・false・0・空配列を混同しない|

呼出し先の結果をObjectキーから直接返す形式は本用途の登録済み形式とし、返却だけの一時変数を強制しない。呼出し・状態更新・失敗判定・結果返却の評価順を変えない。仕様に追加の変換・副作用がある場合は、その段階と子ピースを個別定義してから使用する。

結果取得だけのselect系へエラー表示を含めない。既存の結果更新処理に表示作用がある場合は、そのまま取得専用として登録しない。結果取得と表示を分ける設計契約を確定する。登録・認証等のAPI操作は作用を明記する。

構成例：ユーザー一覧要求のキー・値を作り、対応APIを呼び、成功状態を更新し、契約上の失敗値または一覧キーを返す。返却方式は各APIの戻り値契約から選び、一覧という名前だけで空配列を既定値にしない。

[目次へ戻る](#toc)


<a id="js_structure_server_method_003"></a>
## js_structure_server_method_003 条件による要求補正

- 版：draft-1。
- 許可入力：作成済み要求Objectの使用箇所、条件、設定・削除するキーと値、条件ごとの順序。
- 固定部分：要求Object作成後・API呼出し前に補正する。

設定はifと代入の登録済み子ピース、削除はifと[js_expr_delete_001](../code/ref_js_code_expression.md#js_expr_delete_001)を選ぶ。条件・キー・値を定義し、未指定とnull・空文字・false・0を混同しない。キーを残して値をundefinedにする形式へ置き換えない。

要求作成時のキー順と、後から追加・削除する順序はそれぞれ固定する。同じプロパティへ複数の補正がある場合は評価順と最終状態を設計する。if内の空行は制御構文の0空行を適用する。

構成例：写真一覧モードでgallery等を設定し、offset／limitがnullの場合に対応プロパティを削除してからAPIを呼ぶ。条件説明は同じ条件定義を参照する。

[目次へ戻る](#toc)


<a id="js_structure_server_method_004"></a>
## js_structure_server_method_004 ファイル転送の返却処理

- 版：draft-1。
- 許可入力：業務引数、転送要求のキーと値、ClassServerの転送メソッド、直接返却される結果Objectとキー・意味の契約。
- 固定部分：転送要求作成→転送API呼出し→契約上の結果キーを返却。通常APIのJSON共通状態更新を行わない。

```text
<methodHeading>
<methodPiece: requestCreation → transferInvocation → resultKeyReturn>
```

各段階は宣言・Object・呼出し・メンバー／要素参照・returnの登録済み子ピースで構成する。直接の結果ObjectにjsonResponseが定義されていない場合、それをJSON解析する共通処理を呼ばない。その共通処理が更新するblSuccess等の以前の値を、今回の失敗判定へ流用しない。

構成例：downloadFileはfileName・fileType・filePathの要求を作り、ClassServerの転送メソッドから得たObjectのblを直接返す。blが固定値として返る契約と、実際のHTTP完了・ファイル受信完了を区別する。後者を表す成功値へ読み替えない。完了callbackへ切り替える設計では、その別の公開契約を先に定義する。

引数ありの定義は複数行、呼出し引数は基本1行。要求Objectは2項目以上を複数行とする。段階の短い説明コメントを付け、空行は採用済みのケースで固定する。

[目次へ戻る](#toc)

