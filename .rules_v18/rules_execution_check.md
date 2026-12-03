# ルール実行確認

## 目的

`.rules_v18` の app / batch / quick_fix / analyze ルールを、定義された順序で実行できるか確認します。
ルール改修後に、参照順序、成果物、確認タイミングおよび格納先に矛盾がないことを確認します。

## ピース方式の確認

- [ ] 全開発区分でピース管理を標準とし、未対応言語・構文を未対応として扱う。
- [ ] 正本/更新/採用参照/変換器/生成物の版とSHA、許可入力・接続・配置を追跡する。
- [ ] 関数一覧・変更一覧・確認表・最終集約表を実データから生成し、未実施・スキップ・不足を合格にしない。
- [ ] 受入項目・関数確認範囲・依存/条件の変更で該当結果を失効させる。
- [ ] 生成コードの全行再読をせず、手順10は有効な各工程結果の集約で完了判定する。
- [ ] 承認済み範囲は続行し、範囲変更・不整合・未承認の判断・失敗・指定停止点では停止する。
- [ ] 同梱変換器の試験と、別途導入する従来検査器の対応・実行状態を区別する。

以下の従来の全行目視・帳票・各工程一律停止は非生成部分または未承認工程へ適用する。ピース対象は共通運用を優先し、同じ検査を重複実行しない。

## 前提

- 起点ルールは `.rules/dev/rules_dev.md` とする。
- 共通ルールとして `.rules/rules_common.md` を参照する。
- プロジェクト固有ルールとして `.rules/dev/rules_dev_custom.md` を参照する。ファイルが空の場合は追加ルールなしとして扱う。
- 追加ルールが必要な場合は `.rules/dev/rules_dev_other.md` を参照する。
- 参照ルール・入力・承認範囲を示し、承認済み工程は続行する。範囲外・判断が必要な事項は確認する。
- 未承認の途中成果物および他工程の未使用ルールは参照しない。
- 通常開発の仕様書と仕様確認結果は、`.document/v{n}.{m}/00_全体仕様/`へ格納する。
- 通常開発の手順3〜10とquick_fixの手順1〜3は、`.document/v{n}.{m}/01_開発案件/02_未完了/{NN}_{案件名}_v{n}.{m}/`へ格納する。

## 共通確認

- [ ] `.document/v{n}.{m}/00_全体仕様/`と`01_開発案件/`を作成できること。
- [ ] `01_開発案件/`に`00_開発案件一覧.md`、`01_完了/`および`02_未完了/`を作成できること。
- [ ] 案件番号を2桁で採番し、変更・再利用せず、`{NN}_{案件名}_v{n}.{m}`形式で管理できること。
- [ ] 通常開発の手順1〜2と手順3〜10で成果物の格納先が正しく分かれていること。
- [ ] quick_fixの手順1〜3の成果物が対象案件の未完了フォルダに作成されること。
- [ ] 開発案件一覧へ工程、状態、依存、ブランチ、commit SHA、確認ファイルおよびActions証跡を記録できること。
- [ ] 合格した案件だけを未完了から完了へ移動し、一覧と参照リンクを更新できること。
- [ ] `.document/v{n}.{m}`を全体仕様基準版として扱い、major・minor更新条件、版を上げない変更および対象リリースの別管理を判定できること。
- [ ] analyzeの手順1〜6の成果物、workflow、manifest、checkpointおよびログの格納先を特定できること。
- [ ] 工程の承認範囲と停止点を守り、承認済みの機械工程を再承認待ちで止めないこと。
- [ ] 各成果物の作成後に該当するログへ記録すること。
- [ ] app、batch、class、quick_fixおよびanalyzeの各ログファイルが存在し、対象工程の記録先を特定できること。
- [ ] 矛盾が見つかった場合、作業を停止してユーザへ報告すること。

## app 手順確認

### 対象ルール

- `.rules/dev/app/rules_app_1_spec.md`
- `.rules/dev/app/rules_app_2_spec_confirm.md`
- `.rules/dev/app/rules_app_3_request.md`
- `.rules/dev/app/rules_app_4_base.md`
- `.rules/dev/app/rules_app_5_base_confirm.md`
- `.rules/dev/app/rules_app_6_detail.md`
- `.rules/dev/app/rules_app_7_detail_confirm.md`
- `.rules/dev/app/rules_app_8_code.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_python.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_python_confirm.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_html.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_html_confirm.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_css.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_css_confirm.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_javascript.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_javascript_confirm.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_java.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_java_confirm.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_sql.md`
- `.rules/dev/app/rules_app_8_code/rules_app_8_code_sql_confirm.md`
- `.rules/dev/app/rules_app_9_code_confirm.md`
- `.rules/dev/app/rules_app_10_final_confirm.md`
- `.rules/dev/app/other/ui/rules_app_ui_design.md`
- `.rules/dev/app/other/ui/app_ui_design_confirm.md`
- `.rules/dev/app/other/replace/rules_app_replace.md`
- `.rules/dev/app/other/replace/app_replace_confirm.md`
- `.rules/dev/app/other/performance/rules_app_performance_optimization.md`
- `.rules/dev/app/other/performance/app_performance_optimization_confirm.md`

### 実行確認

- [ ] 手順1で `.document/v{n}.{m}/00_全体仕様/`、`00_index.md`、`01_差分仕様.md` およびapp用の全項目別仕様書を作成できること。
- [ ] 前バージョンの確認結果を除く全仕様ファイルをコピーし、未変更仕様も継承できること。
- [ ] 手順2で仕様書だけを対象に、矛盾、欠落、仕様継承および仕様書間の整合性を確認できること。
- [ ] 手順2でインデックスのリンク、仕様ID、全項目別仕様書を確認し、総合判定を記載した `99_仕様確認.md` を出力できること。
- [ ] 手順2で仕様書変更一覧と実際のファイル差分、および `01_差分仕様.md` が一致していることを確認できること。
- [ ] 手順2で設計書やコードとの突合せを行わないこと。
- [ ] 手順3で `{filename}_v{n}.{m}_3_request.md` を作成できること。
- [ ] 手順4で `{filename}_v{n}.{m}_4_base.md` を作成できること。
- [ ] 手順5で `{filename}_v{n}.{m}_5_base_confirm.md` を作成できること。
- [ ] 手順6で `_6_detail.md` と `_6_detail.json` を作成できること。
- [ ] 手順6で実装ファイル構成、ファイル変更区分、およびファイル別関数一覧を作成できること。
- [ ] 手順6でDB変更の有無を判定し、対象がある場合はDB物理設計を作成し、対象がない場合は「該当なし」と記載できること。
- [ ] 詳細設計を分割した場合、本体と分割ファイルのリンク、バージョン、ID、集計および統合JSONの整合性を維持できること。
- [ ] 手順7で実装ファイル構成、ファイル別関数一覧、DB物理設計、および全分割ファイルを確認できること。
- [ ] 手順7で `_7_detail.json` を作成できること。
- [ ] 手順8でコードを作成できること。
- [ ] 手順9で `_9_code_confirm.md` を作成できること。
- [ ] 手順10で `_10_final_confirm.md` を作成できること。
- [ ] 手順10で仕様・要件・設計・生成/反映・試験の有効な結果と未解決項目を集約し、同じ検査を繰り返さず完了判定できること。
- [ ] 手順10で仕様書変更一覧を起点に、変更仕様の実装漏れと `KEEP` 仕様の意図しない変更を確認できること。
- [ ] 手順3〜10の成果物、検証記録および確認ファイルが同じapp案件フォルダに集約されていること。
- [ ] 手順10と全確認ファイルの合格後にだけ、app案件フォルダを`01_完了/`へ移動できること。
- [ ] 参照画像、モックアップ、ワイヤーフレームまたは構造的な画面変更がある場合、`ui-design`を適用できること。
- [ ] UI開発で再現度A/B/C、UI要件ID、素材実現性および許容差異を管理できること。
- [ ] UI開発で基本設計後に実装前プレビューを提示し、ユーザ承認前に詳細設計へ進まないこと。
- [ ] UI開発で承認済みプレビューと詳細設計を実装前に照合し、要件を一部分だけへ縮小しないこと。
- [ ] UI開発で実アプリケーションの画面幅別スクリーンショットと参照資料比較を保存できること。
- [ ] UI開発で既存機能回帰と視覚差異を別々に確認できること。
- [ ] UI開発で未承認差異0件およびユーザの最終目視承認を完了条件にできること。
- [ ] UI開発の開始時にUI確認ファイルを案件の成果物フォルダへコピーし、各工程で更新できること。
- [ ] UI開発でページ、URL、状態および画面幅ごとの最終承認済み正本を特定できること。
- [ ] UI確認の主ファイルを索引・総合判定に使用し、ページ別確認ファイルと必要な共通確認ファイルを作成できること。
- [ ] UI開発で正本追加前の不足機能・情報へUI追加要件IDを付け、確認ブロックID単位で実装・比較・再確認を追跡できること。
- [ ] UI開発で`320px`、`375px`、`414px`、`799px`、`800px`、`801px`、`1024px`、`1366px`を確認できること。
- [ ] UI開発で実際のinnerWidth/innerHeight、URL、環境、SHA/ビルド、DPR、向き、スクロール位置を証跡へ記録できること。
- [ ] UI開発でCSS/JavaScript/画像の配信元・更新状態、キャッシュ、Service Workerおよび古いビルドの混入を確認できること。
- [ ] UI開発で正本・実装結果・並列比較画像を同一条件で保存し、どちらの画像かを識別できること。
- [ ] UI開発で機械検査、機能試験、視覚確認およびユーザ目視を別々に判定できること。
- [ ] UI修正後に影響する共通ブロック、全必須幅および関連状態を再確認できること。
- [ ] UI確認ファイルに未確認、未完了またはNGが残る場合、該当工程および最終確認をPASSにしないこと。
- [ ] appの置換・移行・再構築では`replace`を適用し、appリプレースルールと確認ファイルを使用できること。
- [ ] appリプレースで現行の正本、基準コミット、外部契約、移行、切替、復旧、ロールバックおよび廃止範囲を管理できること。
- [ ] appリプレースで承認されていない互換エイリアス、ラッパー、二重経路または旧参照を残さないこと。
- [ ] UIを含むappリプレースでは`replace`と`ui-design`の両方を適用し、両方の確認ファイルがPASSになること。
- [ ] appリプレース確認ファイルに未確認、未完了またはNGが残る場合、該当工程および最終確認をPASSにしないこと。
- [ ] appの起動、画面応答、メモリ、I/Oまたは大量データ処理を改善する場合、`performance`を適用できること。
- [ ] app性能最適化で実測基準、目標、ボトルネック、変更前後測定、機能回帰およびUI回帰を管理できること。
- [ ] appのPython差分ではapp用Pythonコード実装規約を全文確認し、手順9で全章を照合できること。
- [ ] appのPython差分では `rules_app_8_code_python_confirm.md` を案件へコピーし、snake_case、処理種別・構造prefix、見出し、コメント、空白行、位置揃え、`main()`および戻り値を確認できること。
- [ ] app共通規約のcamelCase、`//`およびC系header例をPythonへ適用せず、Python規約を優先できること。
- [ ] appのHTML、CSS、JavaScript、JavaまたはSQL差分では、対応する言語別コード実装規約を全文確認し、手順9で全章を照合できること。
- [ ] appのHTML、CSS、JavaScript、JavaまたはSQL差分では、専用確認ファイルを案件へコピーし、未確認またはNGが残る場合は手順8・9・10を合格にしないこと。
- [ ] 画面構成、id、class、共通枠およびレスポンシブは、HTML規約とCSS規約をUIの汎用例より優先できること。
- [ ] appのCSSでメディアクエリを対象部品の基礎セレクタ直後のレスポンシブ分類へまとめ、無関係な定義間やファイル末尾へ分散させないこと。
- [ ] appの変更CSSで `#id...` セレクタを使用せず、画面固有は `.cls...`、共通部品は `.clsCommon...` で指定できること。
- [ ] appのCSSで新規境界を`max-width : 800px`と`min-width : 801px`に分離し、既存の`min-width : 800px`を維持する場合は理由と800pxでの優先結果を記録できること。
- [ ] app性能確認ファイルに未確認、未完了またはNGが残る場合、該当工程および最終確認をPASSにしないこと。

### コード確認の単位・共通実行ルールの追補

- [ ] 共通のルール実行・ファイル操作ルールが起点から参照され、空のカスタム規約だけでも共通条件が有効になること。
- [ ] HTMLはapp・batchともページ単位、app CSSはファイル単位、その他はID単位とし、例外を一般のID別合否規定より優先できること。
- [ ] app CSSの静的35項目、後続6項目、全体最終5項目をファイルごとに判定し、ID別判定表を再展開しないこと。
- [ ] ファイル読込・構造解析を共有しても、ID方式の各ID・各項目の検査結果をコピーせず、最新SHA・範囲・直接証拠を保持すること。
- [ ] 内部のみ・外部へ影響・未確定を記録し、個別確認後に修正対象全体と全影響先を最終確認できること。
- [ ] 共通ツールを配布済みと誤認せず、実在・入力契約・引数・正常/異常回帰を確認するまで強制チェックを未確認として残せること。
- [ ] 各言語規約にある配置・クラス名等の例を取り込み先へ対応付け、外部の旧仕様書やレールビュー固有設定を必須依存として扱わないこと。
- [ ] appの全対応言語、および専用規約がないJSON等のソース・設定・スキーマで、追加・変更・削除したファイル1件につきファイル別確認ファイルを1件作成し、ファイル単位の合否を出力できること。
- [ ] appの各ファイルについて、作成・変更直後にブラウザ・実行不要の静的確認を先行実施し、最新SHA、判定および根拠を記録してから次のファイルまたは後続確認へ進めること。
- [ ] appのファイル別確認で、静的確認、実行確認およびブラウザ確認を分類し、不要な後続確認は理由付きの対象外、必要な後続確認は対象画面・状態・幅・操作・環境付きの未確認として記録できること。
- [ ] appのファイル別確認で、静的確認判定、実行・ブラウザ確認判定および最終判定を分離し、後続確認待ちを最終合格にしないこと。
- [ ] appのGit変更ファイル集合とファイル別確認対象を照合し、不足0件、過剰0件、未確認0件および不合格0件の場合だけ手順9を合格にできること。
- [ ] appの対象ファイルへ1文字でも変更が発生した場合、静的確認、実行・ブラウザ確認および最終判定を失効させ、最新差分SHAで全適用項目を再確認するまで未確認へ戻せること。
- [ ] appの共通CSS、共通JavaScript、共通DOM、共通テンプレート、共通設定または共通処理を変更した場合、影響する全ページ・全処理の実行・ブラウザ確認結果も失効させて再確認できること。
- [ ] appの追加、削除、改名または移動について、追加確認と削除確認を分け、参照0件、代替先、理由、参照元更新および影響を確認できること。
- [ ] appの代表ファイル、抜き取り結果、言語別集計または一括検査結果を、他ファイルの個別合格へ流用しないこと。
- [ ] appの実装前、各ファイル変更直後、再修正直後および手順9最終判定前に、変更対象・確認対象・最新SHA・未確認・NGを照合する強制チェックを実行できること。
- [ ] appの強制チェックについて、コマンド、実行日時、対象件数、終了コードおよび結果を案件確認ファイルへ記録できること。
- [ ] appの強制チェックで、未実行、異常終了、対象不足・過剰、SHA不一致、未確認またはNGが1件でもある場合、手順8・9・10をfail closedで不合格にできること。
- [ ] appの強制チェック結果を全ファイルの元データへ逆照合し、異なる分類の複数ファイルで目視結果との一致を確認できること。

## batch 手順確認

### 対象ルール

- `.rules/dev/batch/rules_batch_1_spec.md`
- `.rules/dev/batch/rules_batch_2_spec_confirm.md`
- `.rules/dev/batch/rules_batch_3_request.md`
- `.rules/dev/batch/rules_batch_4_base.md`
- `.rules/dev/batch/rules_batch_5_base_confirm.md`
- `.rules/dev/batch/rules_batch_6_detail.md`
- `.rules/dev/batch/rules_batch_7_detail_confirm.md`
- `.rules/dev/batch/rules_batch_8_code.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_python.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_python_confirm.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_html.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_html_confirm.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_css.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_css_confirm.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_javascript.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_javascript_confirm.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_java.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_java_confirm.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_sql.md`
- `.rules/dev/batch/rules_batch_8_code/rules_batch_8_code_sql_confirm.md`
- `.rules/dev/batch/rules_batch_9_code_confirm.md`
- `.rules/dev/batch/rules_batch_10_final_confirm.md`
- `.rules/dev/batch/other/replace/rules_batch_replace.md`
- `.rules/dev/batch/other/replace/batch_replace_confirm.md`
- `.rules/dev/batch/other/performance/rules_batch_performance_optimization.md`
- `.rules/dev/batch/other/performance/batch_performance_optimization_confirm.md`

### 実行確認

- [ ] 手順1で `.document/v{n}.{m}/00_全体仕様/`、`00_index.md`、`01_差分仕様.md` およびbatch用の全項目別仕様書を作成できること。
- [ ] 前バージョンの確認結果を除く全仕様ファイルをコピーし、未変更仕様も継承できること。
- [ ] 手順2で仕様書だけを対象に、矛盾、欠落、仕様継承および仕様書間の整合性を確認できること。
- [ ] 手順2でインデックスのリンク、仕様ID、全項目別仕様書を確認し、総合判定を記載した `99_仕様確認.md` を出力できること。
- [ ] 手順2で仕様書変更一覧と実際のファイル差分、および `01_差分仕様.md` が一致していることを確認できること。
- [ ] 手順2で設計書やコードとの突合せを行わないこと。
- [ ] 手順3で `{filename}_v{n}.{m}_3_request.md` を作成できること。
- [ ] 手順4で `{filename}_v{n}.{m}_4_base.md` を作成できること。
- [ ] 手順5で `{filename}_v{n}.{m}_5_base_confirm.md` を作成できること。
- [ ] 手順6で `_6_detail.md` と `_6_detail.json` を作成できること。
- [ ] 手順6で実装ファイル構成、ファイル変更区分、およびファイル別関数一覧を作成できること。
- [ ] 手順6でDB変更の有無を判定し、対象がある場合はDB物理設計を作成し、対象がない場合は「該当なし」と記載できること。
- [ ] 詳細設計を分割した場合、本体と分割ファイルのリンク、バージョン、ID、集計および統合JSONの整合性を維持できること。
- [ ] 手順7で実装ファイル構成、ファイル別関数一覧、DB物理設計、および全分割ファイルを確認できること。
- [ ] 手順7で `_7_detail.json` を作成できること。
- [ ] 手順8でコードを作成できること。
- [ ] 手順9で `_9_code_confirm.md` を作成できること。
- [ ] 手順10で `_10_final_confirm.md` を作成できること。
- [ ] 手順10で仕様・要件・設計・生成/反映・試験の有効な結果と未解決項目を集約し、同じ検査を繰り返さず完了判定できること。
- [ ] 手順10で仕様書変更一覧を起点に、変更仕様の実装漏れと `KEEP` 仕様の意図しない変更を確認できること。
- [ ] 手順3〜10の成果物、検証記録および確認ファイルが同じbatch案件フォルダに集約されていること。
- [ ] 手順10と全確認ファイルの合格後にだけ、batch案件フォルダを`01_完了/`へ移動できること。
- [ ] batchの置換・移行・再構築では`replace`を適用し、batchリプレースルールと確認ファイルを使用できること。
- [ ] batchリプレースで基準コミット、基準入力・出力、ハッシュ、件数、実行条件および外部契約を固定できること。
- [ ] batchリプレースで結果互換とソース互換を区別し、承認されていない旧API、互換エイリアス、ラッパーまたは旧参照を残さないこと。
- [ ] batchリプレースで全件の値、型、欠損、順序、丸め、ID、件数およびハッシュを確認できること。
- [ ] batchリプレースで日次差分、月次および全再集計の一致、再実行、再開、冪等性、checkpoint、性能、切替および復旧を確認できること。
- [ ] batchリプレース確認ファイルに未確認、未完了またはNGが残る場合、該当工程および最終確認をPASSにしないこと。
- [ ] batchの大量データ、長時間処理、メモリ、I/O、分割・並列または再計算を改善する場合、`performance`を適用できること。
- [ ] batch性能最適化で入力ハッシュ、基準値、目標、ボトルネック、全件同値、再開、復旧および変更前後測定を管理できること。
- [ ] batchのPython差分ではbatch用Pythonコード実装規約を全文確認し、手順9で全章を照合できること。
- [ ] batchのPython差分では `rules_batch_8_code_python_confirm.md` を案件へコピーし、snake_case、処理種別・構造prefix、見出し、コメント、空白行、位置揃え、`main()`および戻り値を確認できること。
- [ ] batch共通規約のcamelCase、`//`およびC系header例をPythonへ適用せず、Python規約を優先できること。
- [ ] batchのHTML、CSS、JavaScript、JavaまたはSQL差分では、対応する言語別コード実装規約を全文確認し、手順9で全章を照合できること。
- [ ] batchのHTML、CSS、JavaScript、JavaまたはSQL差分では、専用確認ファイルを案件へコピーし、未確認またはNGが残る場合は手順8・9・10を合格にしないこと。
- [ ] batchのCSSでメディアクエリを対象部品の基礎セレクタ直後のレスポンシブ分類へまとめ、無関係な定義間やファイル末尾へ分散させないこと。
- [ ] batchの変更CSSで `#id...` セレクタを使用せず、画面固有は `.cls...`、共通部品は `.clsCommon...` で指定できること。
- [ ] batchのCSSで新規境界を`max-width : 800px`と`min-width : 801px`に分離し、既存の`min-width : 800px`を維持する場合は理由と800pxでの優先結果を記録できること。
- [ ] batch性能確認ファイルに未確認、未完了またはNGが残る場合、該当工程および最終確認をPASSにしないこと。

## quick_fix 手順確認

### 対象ルール

- `.rules/dev/quick_fix/rules_quick_fix_1_request.md`
- `.rules/dev/quick_fix/rules_quick_fix_2_code.md`
- `.rules/dev/quick_fix/rules_quick_fix_3_code_confirm.md`

### 実行確認

- [ ] quick_fixが既存仕様を変更しない修正だけを対象としていること。
- [ ] quick_fixで仕様書を作成、変更、削除できないこと。
- [ ] 手順1で修正内容の要件を作成できること。
- [ ] 手順2で承認範囲内のコード修正を行えること。
- [ ] 手順3で要件、既存仕様、コード、影響範囲および動作確認結果を突き合わせられること。
- [ ] 手順3で `99_仕様確認.md` の総合判定が合格である最新バージョンの `00_index.md` と、リンク先の全項目別仕様書を参照できること。
- [ ] 手順3で仕様変更が発生していないことを確認できること。
- [ ] quick_fixの手順1〜3が同じ案件フォルダにあり、手順3の合格後にだけ`01_完了/`へ移動できること。
- [ ] 仕様変更が判明した場合に作業を停止してユーザへ報告できること。
- [ ] 通常開発へ切り替える前にユーザ確認を取ること。
- [ ] ユーザが承認した場合のみ、通常開発を手順1から開始できること。

## analyze 手順確認

### 対象ルール

- `.rules/dev/analyze/rules_analyze_1_request.md`
- `.rules/dev/analyze/rules_analyze_2_workflow.md`
- `.rules/dev/analyze/rules_analyze_3_workflow_confirm.md`
- `.rules/dev/analyze/rules_analyze_4_implementation.md`
- `.rules/dev/analyze/rules_analyze_5_execute.md`
- `.rules/dev/analyze/rules_analyze_6_result_confirm.md`

### 実行確認

- [ ] 手順1で目的、対象、方法、完了条件、公開範囲、通知および停止条件を確定できること。
- [ ] 連続値のカテゴリ化と総当たり分析について、閾値、境界、欠損、0件および全組み合わせを管理できること。
- [ ] 手順2で全workflowとjobを一覧化し、分析方式、入出力、依存、分割、並列、時間、再開、通知および実行場所を定義できること。
- [ ] Actionsの制限を確認し、timeout、安全余裕、shard、最大並列数、checkpointおよび結果統合を設計できること。
- [ ] 手順3で分析条件、全体ワークフロー、public/private分離および実行可能性を確認できること。
- [ ] 手順3のユーザ承認後、重大な停止条件がない限り手順4〜5を追加確認なしで一括実行できること。
- [ ] 手順4で最小権限、固定参照、安全なログ、再開、再試行および統合を備えたworkflowと分析処理を作成できること。
- [ ] private管理・public実行で、private情報をpublicのログ、artifact、cache、通知および名称へ残さないこと。
- [ ] コードで解析困難な場合、承認済みworkflowに従ってChatGPT分析を行い、入力、プロンプト、条件、根拠および結果をGit管理できること。
- [ ] 設定間隔の定期通知、節目通知、異常通知、停滞通知および完了通知を実施できること。
- [ ] 通知へ推定残り時間、予想終了日時、推定精度および前回予測との差を出力できること。
- [ ] 手順5で全件、失敗、除外、未処理および0件を記録し、未処理0まで継続できること。
- [ ] 手順6で網羅性、公平性、再現性、shard整合性、公開範囲および通知履歴を確認できること。
- [ ] 分析後に修正が必要でも自動変更せず、適切な開発工程への切替についてユーザ確認を取ること。


## analyze性能最適化（v13継承）

### 対象ルール

- `.rules/dev/performance/rules_performance_optimization.md`
- `.rules/dev/performance/performance_optimization_confirm.md`

### 実行確認

- [ ] 性能検証を必要とする実装の対象・優先順位・停止条件を特定する。
- [ ] pandas / NumPy / Polars 等を実測と適用性で比較し、対象外の候補は理由を残す。
- [ ] 代表データと完全対象のSHA・件数・欠損・型・順序等を確認し、結果が変わらないことを独立検証する。
- [ ] 実行時間・メモリ・タイムアウト余裕と、並列化・checkpoint・再開設計を確認する。
- [ ] 不合格・未確認・必要な追加承認があればPASSとしない。
- [ ] 性能最適化確認ファイルの証拠URL/Run ID/入力SHA/判定を保存する。
- [ ] 旧成果物・非公開情報・Productionの変更禁止、実行リポジトリと承認ゲートを守る。

## 判定

- [ ] appの手順1〜10を順番に実行できること。
- [ ] batchの手順1〜10を順番に実行できること。
- [ ] quick_fixの手順1〜3を順番に実行できること。
- [ ] analyzeの手順1〜6を順番に実行できること。
- [ ] UI、性能最適化、appリプレースおよびbatchリプレースの適用条件を判定し、必要な追加ルールと確認ファイルを基本手順へ併用できること。
- [ ] app・batchのPythonコード実装規約と `*_python_confirm.md` を、手順8・9・10へ矛盾なく適用できること。
- [ ] 各追加確認ファイルを案件の成果物フォルダへコピーし、修正後の再確認まで記録できること。
- [ ] `.document/v{n}.{m}/00_全体仕様/`と`01_開発案件/`の作成、前バージョン継承、案件一覧、完了・未完了管理およびGit管理ルールに矛盾がないこと。
- [ ] 参照ルール、成果物、ユーザ確認およびログ出力の流れに矛盾がないこと。
- [ ] NGまたは未確認が残っている場合、OK判定にしていないこと。

## 確認結果

- 判定: OK / NG / 保留
- 確認日:
- 確認者:
- NG件数:
- 保留件数:
- 未確認件数:
- 修正が必要なルールファイル:
- ユーザ確認事項:

## v17追加規定の反映確認

- [ ] 試験専用ファイルを配置・参照・用途から識別し、製品向け詳細確認と分離して、実行条件・件数・結果を記録できること。製品・運用補助・検査器は例外に含めないこと。
- [ ] 修正前に作業フォルダ・リポジトリ・ブランチ・既存差分を確認し、別worktreeの使用条件と利用者の差分確認方法を保持すること。
- [ ] 全行・全出現箇所の確認とコメントの書式/意味照合を区別し、未判断を合格にしないこと。HTMLのページ単位・app CSSのファイル単位を維持すること。
- [ ] 合格済み証拠の再利用条件を項目・段階ごとに照合し、変更/影響項目を再確認すること。未実施・古い条件・証拠不足を合格にしないこと。
- [ ] 新規/変更のUI比較計画に対し、対象・幅・状態・SHA・画像・取得条件・個別判定を対応付け、検査器の入力契約と導入条件を別途確認すること。
- [ ] 個別のプロジェクト設定や未確定ルール案を含めず、配布用rules_dev_custom.mdが空であること。
