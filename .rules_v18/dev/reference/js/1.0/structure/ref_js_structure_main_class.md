# JavaScript メインクラス構成リファレンス

版：draft-2。

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [js_structure_main_001 通常の機能クラス](#js_structure_main_001)
- [js_structure_main_002 子インスタンスを保持する親クラス](#js_structure_main_002)
- [js_structure_main_003 親インスタンスを受け取る子クラス](#js_structure_main_003)

<a id="contract"></a>
## 共通条件

機能共通処理・画面部品に適用する。通常・親・子の構成を生成関係から選ぶ。ここでいう親子はインスタンス保持による関係であり、extends・superによる継承として展開しない。

構成欄は[種類選択と構成の入力契約](ref_js_structure.md#composition)による。各欄を実装ピースの使用箇所IDへ対応付ける。名称・式・コメント本文の自由入力欄にはしない。空行・内部整列・コード内のID注記は同書の[配置](ref_js_structure.md#layout)を適用する。

<a id="js_structure_main_001"></a>
## js_structure_main_001 通常の機能クラス

版：draft-1。

- 許可入力：依存・状態・公開メソッド・内部処理と各役割の定義。
- 固定部分：ヘッダー・一覧→依存／状態フィールド→constructor→機能分類別公開メソッド→内部処理。

```text
<headerAndIndexPieces>
<classPiece: dependencyAndStateFields → constructor → groupedPublicMethods → internalMembers>
```

constructorの依存保持はライブラリ→ClassServer→ClassServerMethod→その他の機能依存の順で、実際に受け取る契約に対応させる。役割がない依存を必須化しない。機能の初期化・イベント・描画・状態取得はそれぞれの関数定義へ分け、通常メソッドの書式・コメント段階は共通規則を適用する。イベントや非同期コールバックへ渡すthisは[束縛ピース](../code/ref_js_code_event.md#js_event_bind_001)と依存契約で確定する。

構成例：ClassBlogやClassFileOperationは、本構成で依存・状態・公開機能・内部処理をそれぞれの設計へ割り当てる。

[目次へ戻る](#toc)

<a id="js_structure_main_002"></a>
## js_structure_main_002 子インスタンスを保持する親クラス

版：draft-1。

- 許可入力：通常構成、子クラス定義、子インスタンスの公開フィールド、子生成の順序・引数、子から利用する公開契約。
- 固定部分：通常構成＋子保持フィールド＋constructor末尾の子生成。

子の保持フィールドは[js_field_003](../code/ref_js_code_class.md#js_field_003)。親constructorの依存保持後に、定義済み順で子を生成し、ライブラリ・ClassServer・ClassServerMethod・親のthisをその子の4引数契約へ対応付ける。子生成は代入・newの登録済み子ピースを使用する。

子から使う親メソッドは公開とし、一覧と関数説明に登録済みの子クラス用注記を対応付ける。親からだけ使う内部処理とは区別する。固定idのイベントを親constructorで重複登録せず、担当する子のイベント設定へ対応付ける。

構成例：ClassArticleがclassArticleBase等を公開フィールドとして保持する。子クラス名・公開保持名・一覧・実生成は同じ関係定義を参照する。

[目次へ戻る](#toc)

<a id="js_structure_main_003"></a>
## js_structure_main_003 親インスタンスを受け取る子クラス

版：draft-2。

- 許可入力：通常構成、親クラス定義、親のprivate保持フィールド、親に委譲する初期化・機能の契約。
- 固定部分：通常構成＋親保持フィールド＋constructor第4引数の親インスタンス保持。

親の保持は[js_field_001](../code/ref_js_code_class.md#js_field_001)と代入で表す。子の初期化は契約上の引数で親の初期化を呼び、共通機能は保持した親インスタンスを通して呼ぶ。親privateフィールドを子から直接参照しない。必要な値は子自身の状態または親の引数・戻り値の契約で渡す。

ファイル説明で親と保持関係を対応付ける。画面は親だけを生成し、親の保持先を通して子の機能を呼ぶ。依存JSの読込は親→子。構成例：ClassArticleBaseがClassArticleを受け取りprivateフィールドに保持する。

[目次へ戻る](#toc)


### 子クラスの依存保持順

子constructorの保持順は、親→ライブラリ→ClassServer→ClassServerMethodとする。この子の保持順を通常構成の依存保持順より優先し、親の第4引数を最初に保存する。
