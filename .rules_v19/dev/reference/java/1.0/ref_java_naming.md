# Java命名

## 目次

- [型・メソッド](#型メソッド)
- [変数](#変数)

## 型・メソッド

|対象|形式|
|---|---|
|REST／ページServlet|Sv＋操作＋対象|
|業務／テーブル操作|Operation＋対象／OperationTable＋対象＋Select・Update|
|汎用ライブラリ|Lib＋対象|
|WebSocket|Ws＋対象。Configurator等の外部契約名を維持|
|取得／登録／更新／削除|selectXxx／registXxx／updateXxx／deleteXxx|
|存在／確認／変換|existXxx／checkXxx／transXxx|
|初期化／終了|initXxx／finishXxx|

公開API・override・標準APIの固定名は保持する。既存getXxx等の一括改名は行わない。新規の名前は処理対象と契約から定義し、同じ処理のコメント・一覧・呼出し元と対応させる。

## 変数

booleanはblXxx、MapはmapXxx、ListはlistXxx、件数・総数はnumXxx、パスはpathXxx。limit・offset・座標・日時・ID等、意味が明確な数値へ機械的にnumを付けない。Map<String,Object>の応答、Map<String,String>のDB行、List<Map<String,String>>の一覧を型として区別する。変数はcamelCase、型はUpperCamelCase。既存DBキー・JSONキーは契約として維持する。
