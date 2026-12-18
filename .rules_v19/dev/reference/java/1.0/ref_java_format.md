# Javaピース形式

## 目次

- [正本](#正本)
- [定義と使用箇所](#定義と使用箇所)
- [配置と注記](#配置と注記)

## 正本

形式java-pieces、形式版1.0、言語java。UTF-8の.java.pieces.jsonでファイル全体を保持する。targetはプロジェクト相対path・encoding・lineEnding・finalNewline・releaseを持ち、releaseは14。referencesはmanifestPath・manifestSha256、structureは種類の固定ID、definitions・pieces・root・comments・alignmentを明記する。生成コードと参照MDを直接編集しない。

## 定義と使用箇所

definitionsはid・kind・value。identifierは予約語以外の単一名、qualifiedはドット区切りの型・package等の名前、meaningは確定済みの意味、dateは実在するYYYY/MM/DDの日付、string・character・integer・long・decimal・booleanは型付きの値。integer/longは範囲を確認し、大きなlongは10進文字列で保持する。meaningの行区切りと、コード文字列の入力は認めない。

piecesはid・ref・version・slots。node:XはカテゴリXの使用箇所ID、list:Xはその順序付き列、def:Xは定義ID。複数カテゴリは「|」、末尾?はnull可。nullableでもキーを省略しない。booleanは真偽値、choiceは固定選択、modifiers・演算子は登録された語だけを選ぶ。未登録slot・未知ID・循環・未接続・型違いを拒否する。

rootはjava_file_001。classのbodyにはmember/class/declaration/comment、通常本文にはstatement/declaration/commentを入力する。ラムダ・匿名クラス・例外型等を任意文字列で代用しない。ファイル種類を指定しただけで処理契約が合格するわけではなく、外部API・作用・型・依存・コメントの意味は設計で確定する。

## 配置と注記

ブロックのitemsがN件ならboundariesはN+1件。境界はref・version・countで、java_blank_none_001=0、unit=1、section=2、major=4。改行・字下げは構文から生成し、字下げは4空白。制御構文内部は0空行。comments.leadingは所有コード前のコメントID列、inlineは1行の処理説明を行末へ置く。

alignmentはkind=declarations/callsと対象ids。宣言は型・変数名・=を、呼出しは呼出先・引数列を同じグループ内で揃える。呼出し整列は同一引数数の単行だけに使用する。

WebSocket委譲の整列はkind=websocket-delegatesと専用ピースのids。単行の固定本文を保持し、関数名・引数型・引数名・委譲先を縦に揃える。通常関数・呼出しとは同じグループにしない。引数配置の選択は[設計](ref_java_design.md#引数の配置)に従う。

ID注記はファイル・型・メソッド・出力文の安全な位置へ生成する。式内部や文字列には挿入しない。同じ実行使用箇所を複数回出力しない。型・式の共有参照と、処理の二重実行は区別する。

整列対象は同一ブロックの連続した宣言／文に限定し、別スコープを結合しない。Java Unicodeエスケープをmeaningへ混入させず、更新ヘッダーにブロック終端を入力しない。
