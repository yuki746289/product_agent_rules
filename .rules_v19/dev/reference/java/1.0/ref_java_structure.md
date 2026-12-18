# Javaファイル種類

## 目次

- [選択](#選択)
- [専用形式](#専用形式)

## 選択

|structure|種類・役割|構成と固定契約|
|---|---|---|
|rest_servlet|REST入口|package→import→クラス見出し→WebServlet→HttpServlet継承→doGet/doPost。要求取得・確認・Operation呼出し・終了・出力・例外出力を分離|
|websocket|WebSocket入口・Configurator|ServerEndpointとOnOpen/OnMessage/OnClose等、またはmodifyHandshake。HTTPのJSON出力定型を流用しない|
|filter|HTTP Filter|WebFilter→Filter実装→doFilter。要求/応答の処理後、必要なchain.doFilterを一度呼ぶ|
|operation_shared|共通Operation|Servlet初期化・終了、Export、WebSocket共通処理を責務ごとに分ける|
|operation_business|業務Operation|依存保持→constructor→業務メソッド。確認・ログイン・SNS・ファイル等の作用を保持|
|table_facade|テーブル操作の窓口|Select/Update子の保持と公開窓口。テーブルSQLを入口へ移さない|
|table_select|テーブル参照|SQL・条件Map準備→登録:where→DB取得→局所変数を返却|
|table_update|テーブル更新|対象→Map初期化→登録:set／登録:where→DB実行→結果返却|
|library_assembly|ライブラリ集約|各Libの生成・保持・終了順を依存契約で定義|
|database_library|DB窓口・接続・下位処理|接続とPreparedStatementの所有・例外・終了を定義。窓口と下位実装を分離|
|library|汎用ライブラリ|型の見出し・メソッド一覧・フィールド・constructor・通常処理。取得名と戻り値契約を対応|

## 専用形式

REST内では通常JSON API、非同期開始、ファイル転送、OAuthコールバックを区別する。リダイレクト・ファイル返却をJSON返却へ統一しない。WebSocketはエンドポイントとConfiguratorを区別する。DBライブラリは公開窓口・接続・PreparedStatement・照会・その他処理を区別する。

WebSocketイベントの薄い委譲は、[java_websocket_delegate_001](code/ref_java_code_method.md#java_websocket_delegate_001)でOnMessageのString／ByteBuffer／PongMessage、OnError、OnOpen、OnCloseを選ぶ。public void、Session→イベント値の順序、委譲先、例外時の標準出力を固定する。連続する委譲行は空行0とし、一つの整列グループへ所属させる。イベント本体の業務処理はOperationへ保持する。Configuratorは通常メソッドでmodifyHandshakeの単行引数定義を使う。

固定API名・応答キー・引数・終了順・例外処理を命名規則だけで変更しない。[構文](code/ref_java_code_file.md)・[設計](ref_java_design.md)と併用する。
