# JavaScript 製品設計の選択条件

<a id="toc"></a>
## 目次

- [宣言・関数](#definitions)
- [初期化](#initialization)
- [説明の所属](#comments)

<a id="definitions"></a>
## 宣言・関数

- 通常の自作関数はletと関数式で定義する。FunctionDeclarationを新規選択しない。外部契約で必要なvarは、必要な公開名と呼出元を定義した個別ケースに限る。
- letを原則とする。constを選ぶ場合は用途と必要条件を個別定義する。
- 既定引数は原則選択しない。[js_parameter_default_001](code/ref_js_code_extension.md#js_parameter_default_001)の用途だけを例外とし、その他は呼出し側で値を明示する。
- for・for-in・for-of・whileは本文が1文でも波括弧で囲む。空文を処理として登録しない。
- アロー・反復APIは[API選択](../1.3/ref_js_api_selection.md)に従う。asyncの使用は、対象ファイル・関数、目的、返却Promise、呼出側の待機、失敗時処理を設計で定義し、報告する。

<a id="initialization"></a>
## 初期化

データの初期値はconstructorまたは初期化関数の中で設定する。関数式の定義代入とデータ初期化は区別する。初期化前の直接・間接参照、再初期化の作用、依存の生成順を定義する。document.currentScriptに依存する値は、対象スクリプトの実行中に同期して取得する。

<a id="comments"></a>
## 説明の所属

引数の説明はその引数、配列・Object・呼出し等の項目説明はその項目または区画へ所属させる。文全体・関数全体の前へ移して代用しない。先行説明・行末説明・所属終端の説明は別々に対応付ける。項目説明があるリストは、行コメントで後続の構文を隠さない複数行形式を選ぶ。コメント・空行の固定形式は[既存コメント](../1.0/ref_js_comment.md)と[空行](../1.0/ref_js_layout_blank_lines.md)を使う。
