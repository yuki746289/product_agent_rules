# class-main（主クラス） 専用ピース

このファイルは分類専用のピース定義です。他の分類からは参照しません。共通ピースは各版の共通MDにあります。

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


<a id="js_structure_main_004"></a>
## js_structure_main_004 子を非公開保持する親窓口

- 適用条件：複数の内部実装を生成し、定義済みの選択値に応じて同名関数へ委譲する。子の保持先を外部契約にしない。
- 許可入力：親/子のクラス定義、private子保持フィールド、依存生成順、選択値と分岐順、公開関数と子の同名関数の契約、共通初期化と限定共通関数の定義、登録済み構文の使用箇所ID列。
- 固定部分：private子保持→constructorで依存と限定共通関数を準備して子生成→公開初期化で共通初期化と選択先初期化→同じ選択先への同名委譲。既定の選択先・引数・返却/例外・通知・初期化順は契約へ固定する。

```text
<headerAndIndexPieces>
<classPiece: privateDependencyAndStateFields → constructor → publicFacadeMethods → commonAndInternalMethods>
```

子フィールドは[privateフィールド](../../1.0/code/ref_js_code_class.md#js_field_001)。子の生成はnewと代入、選択はif/else、呼出しとreturnは各登録ピースを使用する。公開関数名と委譲先の関数名を一致させる。子の公開別名、子を返すgetter、親インスタンスそのものの受渡し、子から共通初期化へ戻る循環を追加しない。

共通機能を渡す場合は、実使用に必要な関数だけをObjectへ格納し、関数の定義元インスタンスへbindする。Objectの受け手へthisが変わることを防ぎ、引数順・同期値/Promise・例外・通知を維持する。bindは[js_expr_member_001](../../1.0/code/ref_js_code_expression.md#js_expr_member_001)と[js_expr_call_002](../../1.0/code/ref_js_code_expression.md#js_expr_call_002)の合成とし、thisTemp用の固定ピースへ置換しない。共有状態・インスタンス・任意のプロパティアクセス口を共通機能Objectへ混ぜない。

構成例：画面は親のinitとinitArticleListだけを使用する。親は内部選択を保持し、共通初期化→対象子initの順に処理する。広告等の追加設定が契約にある場合、画面は初期化と一覧描画の間に従来の公開設定関数を呼ぶ。

[目次へ戻る](#toc)


<a id="js_structure_main_005"></a>
## js_structure_main_005 限定した共通関数を受け取る内部クラス

- 適用条件：親窓口から生成・操作される内部実装で、必要な共通機能は束縛済み関数のObjectから使い、親インスタンスを受け取らない。
- 許可入力：内部クラス定義、ライブラリ等の依存契約、共通関数Objectのprivate保持、許可キーと各関数の引数/返却/作用、初期化と描画/イベントの契約、登録済み構文の使用箇所ID列。
- 固定部分：private依存・状態→constructorの依存保持→公開初期化/機能→内部処理。依存保持はライブラリ→ClassServer→ClassServerMethod→必要な共通機能の順。存在する役割だけを使用する。

```text
<headerAndIndexPieces>
<classPiece: privateDependencyAndStateFields → constructor → publicInitializationAndOperations → internalMembers>
```

親フィールドと親引数を設けず、初期化はこの内部クラス自身の状態・コールバック・イベントを設定する。親の初期化を呼ばない。共通関数Objectは[js_field_001](../../1.0/code/ref_js_code_class.md#js_field_001)で保持し、定義済みキーの関数を通常の式・呼出しピースで呼ぶ。Objectのキー列を任意コードの代用にせず、各キーの依存先・受け手・引数・結果・失敗を設計で定義する。

既存の内部コールバックでthisTempを使う場合、その内部クラスを指す契約を維持する。共通関数のbind先とは区別する。constructorでイベントを追加登録せず、既存の初期化・イベント担当と回数を維持する。

構成例：内部クラスはmapArticleCommonの許可された関数だけを使用する。親のメソッド名と引数は既存契約として保持できるが、親オブジェクトの公開アクセスや独自の再初期化経路にはしない。

[目次へ戻る](#toc)

