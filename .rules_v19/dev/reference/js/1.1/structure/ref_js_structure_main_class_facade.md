# JavaScript 親窓口・内部クラス構成リファレンス

版：draft-1。

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [js_structure_main_004 子を非公開保持する親窓口](#js_structure_main_004)
- [js_structure_main_005 限定した共通関数を受け取る内部クラス](#js_structure_main_005)

<a id="contract"></a>
## 共通条件

メインクラスのインスタンス合成で、外部は親の同名公開関数を使い、子へ親インスタンスを渡さない場合に使用する。extends・superによる継承には使用しない。子を公開保持する既存構成とは、外部アクセスと依存契約から区別する。

入力は[構成の入力契約](ref_js_structure.md#composition)に従う。構成は基本構文ツリーの役割・順序・接続を制約し、任意コードやコメント全文を受け取らない。構文・命名・コメント・空行・整列の正本は採用集合に固定した既存リファレンスを使用する。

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
