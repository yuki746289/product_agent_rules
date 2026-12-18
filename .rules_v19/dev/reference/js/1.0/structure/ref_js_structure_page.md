# JavaScript 画面用JS構成リファレンス

版：draft-1。

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [js_structure_page_001 画面ファイルの全体構成](#js_structure_page_001)
- [js_structure_page_002 クラス生成と画面初期化](#js_structure_page_002)

<a id="contract"></a>
## 共通条件

HTMLに対応する初期化・イベント・画面処理へ適用する。クラス定義のファイルとは区画を分け、画面のDOM・URL・認証・外部API契約を設計入力とする。

構成欄は[種類選択と構成の入力契約](ref_js_structure.md#composition)による。各欄を実装ピースの使用箇所IDへ対応付ける。名称・式・コメント本文の自由入力欄にはしない。空行・内部整列・コード内のID注記は同書の[配置](ref_js_structure.md#layout)を適用する。

<a id="js_structure_page_001"></a>
## js_structure_page_001 画面ファイルの全体構成

- 許可入力：画面定義、load、クラス・状態宣言、イベント設定、初期化、業務処理、画面遷移とパラメタ取得の関数。
- 固定部分：ヘッダー・分類別一覧→load→class and variable→function区画のsetEvent→初期化群→業務処理群→リンク／パラメタ群。

```text
<headerAndGroupedIndexPieces>
<loadPiece>
<classAndStateDeclarationPieces>
<functionSection: setEvent → initializationFunctions → businessFunctions → linkAndParameterFunctions>
```

[js_file_screen_001](../code/ref_js_code_file.md#js_file_screen_001)を構文の根として使用する。業務処理・リンク等がない画面は、その役割の定義を0件に固定する。loadは[js_event_load_001](../code/ref_js_code_event.md#js_event_load_001)のload→読込関数、読込完了callback内のinit→setEvent順を維持する。新規の文字列は二重引用符とする。

イベント登録はsetEventへ集め、内部空行は[js_blank_010](../ref_js_layout_blank_lines.md#js_blank_010)。loadと読込後初期化callbackの先頭は[js_blank_011](../ref_js_layout_blank_lines.md#js_blank_011)。それ以外の入れ子関数に一律適用しない。

構成例：aboutSiteは業務・リンク群0件の画面、loginは認証処理と遷移処理を持つ画面として、同じ区画順に対応付ける。

[目次へ戻る](#toc)

<a id="js_structure_page_002"></a>
## js_structure_page_002 クラス生成と画面初期化

- 許可入力：必要クラスの依存順、ライブラリObjectのキー、画面共通処理、初期表示・データ取得・位置初期化の処理定義。
- 固定部分：ライブラリ生成→ライブラリObject作成→ClassServer→ClassServerMethod→共通・機能クラス→画面初期化処理。

生成は宣言・代入・new・Objectの子ピースを使用する。ライブラリObjectの局所名はmap系、固定キーは受け手の契約と一致させる。生成したインスタンスを複数の依存先へ渡す場合は、同じ定義参照を渡す。用途のない機能クラスや子クラスを画面で直接生成しない。生成順を変えず、必要なクラスだけを依存契約から選ぶ。

初期表示・認証状態・初期データ・位置等の詳細な処理順は仕様の段階として確定する。initPosition等の役割が不要なら0件。呼出し説明・見出し・空行は各段階の登録規則へ対応付け、実装時に追加しない。

構成例：ライブラリ6インスタンスをmapClassLibにまとめ、同じObjectを通信・操作・共通クラスへ渡してから画面初期化を行う。

[目次へ戻る](#toc)

