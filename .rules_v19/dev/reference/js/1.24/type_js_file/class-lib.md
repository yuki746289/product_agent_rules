# class-lib（共通クラス） 専用ピース

このファイルは分類専用のピース定義です。他の分類からは参照しません。共通ピースは各版の共通MDにあります。

<a id="js_structure_library_001"></a>
## js_structure_library_001 ライブラリクラス

- 許可入力：ファイル・クラス定義、依存・状態定義、constructor、公開・privateメソッド、関数フィールド、登録済みコメント。
- 固定部分：ファイル説明・一覧→クラス→フィールド→constructor→機能別公開メソッド→必要な内部処理。

```text
<headerAndIndexPieces>
<classPiece: fields → constructor → publicMethods → internalMembers>
```

ヘッダー・一覧の有無と各グループの件数は公開契約・説明項目から確定する。フィールドや内部処理が0件でも、未定義の役割をコメント例のコードとして実行しない。クラスの構文は[js_file_class_001](../code/ref_js_code_file.md#js_file_class_001)と[js_class_001](../code/ref_js_code_class.md#js_class_001)を選ぶ。空constructorは[js_constructor_001](../code/ref_js_code_class.md#js_constructor_001)と[js_blank_017](../ref_js_layout_blank_lines.md#js_blank_017)。

constructorは必要な依存保持・初期値設定に限る。各メソッドの引数、戻り値、外部作用、例外、コールバック完了とthisを契約へ定義する。タイマーや通信はその契約に従って必要なイベント・APIピースを選ぶ。通常関数の書式・処理段階・returnのみ等の個別ケースは共通規則を選ぶ。

構成例：ClassLibMathは状態0件・空constructor・公開変換メソッド。ClassLibTimeは状態と関数フィールドを持つ構成。いずれも同じ構成IDに、具体化した使用箇所IDを割り当てる。

[目次へ戻る](#toc)


<a id="js_structure_transport_001"></a>
## js_structure_transport_001 通信ライブラリ

- 許可入力：ヘッダー・一覧、通信設定・ヘッダー等の状態、constructor、公開通信メソッド、内部の転送・変換・エラー生成メソッド。
- 固定部分：ファイル説明・一覧→状態フィールド→constructor→公開通信処理→内部転送・変換・エラー処理。

```text
<headerAndIndexPieces>
<classPiece: transportStateFields → constructor → publicTransportMethods → internalTransferAndConversionMethods>
```

各メソッドへXMLHttpRequest・jQuery.ajax・FileReader・FormData・Blob等の呼出先契約と子ピースを対応付ける。HTTPの方式、ヘッダー、contentType・dataType・processData等の固定キーと値を設計する。異なる転送方式の設定を一括で流用しない。

通常の関数書式・処理段階見出し・空行・内部整列は共通規則へ対応付ける。通信設定Objectのsuccess/error、XHRやFileReaderのイベントは、各callbackの引数・this・完了条件を持つ定義とする。同期の戻り値と、非同期完了時に更新される値を区別する。既存の直接returnをPromiseへ変更したり、awaitや再試行を独自に追加したりしない。

構成例：ClassLibServerのヘッダー状態・要求／応答形式・運用モードと、POST・転送・内部変換を配置する。公開フィールドは[js_field_003](../code/ref_js_code_class.md#js_field_003)、private状態は[js_field_001](../code/ref_js_code_class.md#js_field_001)。


<a id="js_structure_transport_002"></a>
## js_structure_transport_002 キャッシュ付きPOST

- 許可入力：URL、同期非同期、要求、キャッシュ指定・キー、要求／応答形式、ヘッダー、運用モード、成功・失敗契約。
- 固定部分：キャッシュ参照／無効化→初期化・要求変換→通信→キャッシュ保存→結果返却。

```text
<cacheReadOrInvalidatePieces>
<initializationAndRequestConversionPieces>
<ajaxInvocationPiece: successCallback, errorCallback>
<cacheWritePieces>
<returnPiece>
```

キャッシュ有効で保存値がある場合は、JSON解析した値を返し通信を行わない。キャッシュ無効の既存契約では指定キーを削除する。要求の省略時初期値、JSON文字列化・Object送信、受信データのJSON解析・直接利用をそれぞれの形式定義から選ぶ。

jQuery.ajaxの固定キー・引数位置・callbackの作用を照合する。失敗callbackは設計したエラー応答を生成し、結果へ反映する。通信後の保存とreturnがcallback完了の前か後かを、同期非同期ごとに定義する。戻り値の評価時点とキャッシュ保存の時点を同一視しない。

thisを退避してcallbackから使う場合は、退避元・保持値・呼出先を共通定義に対応付ける。デバッグ出力は運用モードの条件と内容を契約で固定する。


<a id="js_structure_transport_003"></a>
## js_structure_transport_003 分割アップロード

- 許可入力：ファイル、分割サイズ・番号・開始位置・全件数、一時名、読込callback、内部送信、進捗通知、完了通知。
- 固定部分：初期値→分割読込関数の定義→初回呼出し。読込関数はslice→FileReader生成→位置更新→onloadend登録→readAsArrayBuffer。

callbackは読込状態判定→失敗通知とreturn、またはBase64変換→チャンク送信→番号更新→進捗通知→全件なら成功通知とreturn→次の読込呼出しの順で設計する。ファイル読込の完了とサーバ受信の完了を区別する。内部送信の同期非同期・戻り値・失敗経路は依存契約として固定する。

分割サイズ、端数、空ファイル、読込失敗、送信失敗、通知回数・引数、再帰の終了条件を定義し、未定義の状態を通常成功に含めない。仕様にない分割サイズ変更、並列化、再試行、例外抑制を追加しない。

FormDataを使う転送は[js_structure_transport_005](#js_structure_transport_005)を選ぶ。本分割形式の読込・進捗・再帰へ混ぜない。


<a id="js_structure_transport_004"></a>
## js_structure_transport_004 ダウンロード

- 許可入力：ファイル名・種類・パス、URL、要求、同期非同期、binary/textの分岐と転送契約。
- 固定部分：要求からファイル情報取得→種類判定→対応する内部転送処理の呼出し。

binaryとtextを別の契約として定義し、XHRのresponseType、応答形式、Blobの型、Object URL生成、要素のdownload属性・クリック・解放の有無と順序を各契約へ対応付ける。内部で作る要素の所有先・参照・後処理を推測で追加しない。未対応の種類を既定の種類へ変換しない。

通信・DOM等の各文は登録済み基本ピースから作る。変換演算・typed array・ブラウザAPI等に未登録の構文がある場合は、子ピースの登録後に完成コードを確定する。


<a id="js_structure_transport_005"></a>
## js_structure_transport_005 FormData転送

- 版：draft-1。
- 許可入力：URL、同期非同期、要求Object、ヘッダー、成功・失敗callback、返却契約。
- 固定部分：結果初期化→FormData生成→要求のキー列挙・append→this退避→ajax→結果返却。

FormData生成はnew、キー列挙はfor-in、appendは呼出しの各登録済み子ピース。要求の列挙条件・キー型・値型をAPI契約へ対応付け、Object全体のJSON文字列化に置き換えない。

ajaxのtype=POST、data=FormData、cache=false、contentType=false、processData=false、dataTypeは当該API契約の値に固定する。callbackで結果を代入し、失敗では定義済みエラー応答へ対応付ける。送信後のreturnとcallback完了を区別し、同期非同期の結果時点を契約へ記載する。構成例：ajaxUploadTempの要求プロパティをFormDataへ追加して送信する。


<a id="js_structure_transport_006"></a>
## js_structure_transport_006 XMLHttpRequestによるPOST

- 版：draft-1。
- 許可入力：URL、同期非同期、要求、content-type、状態判定、要求変換・送信・結果返却の契約。
- 固定部分：結果初期化→省略要求処理→XHR生成→open→ヘッダー設定→onreadystatechange登録→要求変換→send→結果返却。

openのHTTP方式はPOST。送信前に受信callbackを登録し、readyStateとstatusが契約の完了条件に一致するとき応答を結果へ設定する。callback内のthisがXHRを指すことを定義し、ライブラリインスタンスと混同しない。

要求変換は対応するURLパラメタ変換契約へ委譲し、送信データの表現とcontent-typeを一致させる。例外・非200・空応答・非同期の返却時点を設計で固定する。構成例：xhrPostの受信状態確認とURLパラメタ送信。Promiseへの置換・暗黙の待機を追加しない。

[目次へ戻る](#toc)

