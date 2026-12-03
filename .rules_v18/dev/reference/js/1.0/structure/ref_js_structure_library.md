# JavaScript ライブラリクラス構成リファレンス

版：draft-1。

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [js_structure_library_001 ライブラリクラス](#js_structure_library_001)

<a id="contract"></a>
## 共通条件

基盤機能を提供するクラスに適用する。純粋な計算だけでなく、日時・Cookie等の作用を持つ機能も含む。HTTP通信・キャッシュ・転送を直接実装する場合は[通信ライブラリ小分類](ref_js_structure_library_transport.md#js_structure_transport_001)を選ぶ。クラスの名前だけで作用なしと判断しない。画面load・画面のクラス一式生成をこの種類の必須区画にしない。

構成欄は[種類選択と構成の入力契約](ref_js_structure.md#composition)による。各欄を実装ピースの使用箇所IDへ対応付ける。名称・式・コメント本文の自由入力欄にはしない。空行・内部整列・コード内のID注記は同書の[配置](ref_js_structure.md#layout)を適用する。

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

