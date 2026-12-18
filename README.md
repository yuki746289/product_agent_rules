# product_agent_rules

AI エージェント向けの開発・確認ルールを管理するためのリポジトリです。

複数バージョンの `.rules_*` ディレクトリを保持し、別プロジェクトでは必要なルールセットを `.rules` として取り込んで利用します。

## Hybrid AI-Driven Development

**100% Reproducible Code Generation with a Hybrid Approach**

As AI development rules become more detailed, the cost of enforcing and verifying them can undermine the productivity gains of AI itself. This project separates AI-driven design decisions from deterministic code generation.

- Reusable, ID-based code pieces with customizable coding conventions
- Structured JSON as the single source of truth for implementation
- Deterministic source generation, formatting and machine validation
- Reduced repeated manual or AI-based code verification
- JavaScript and Java tooling in v19, within the supported reference and converter capabilities

```mermaid
flowchart TD
    A("Requirements") --> B("AI-driven detailed design")
    R("Piece reference files") --> B
    B --> C("Piece Code File - JSON")
    C --> D("Deterministic code generator")
    R --> D
    D --> E("Source code")
    D --> F("Generated reference documentation")
    E --> G("Machine validation")
    G --> H("Required behavior tests")
    classDef ai fill:#30343b,stroke:#5481b5,color:#ffffff;
    classDef digital fill:#303a34,stroke:#519368,color:#ffffff;
    classDef default fill:#333333,stroke:#999999,color:#ffffff;
    class B ai;
    class D,G digital;
```

Identical piece code, references, converter, output settings and execution conditions produce identical source bytes. This does not guarantee that AI design decisions are identical or that generated software is defect-free.

**Let AI make design decisions. Let programs handle deterministic operations.**

- [English article](docs/hybrid_code_generation_en.md)
- [Japanese article](docs/hybrid_code_generation_ja.md) / [Qiita](https://qiita.com/qiiChan/items/ee342ed5d49f8e63cb15)
- [Development rules v19](.rules_v19/)
- [JavaScript piece references](.rules_v19/dev/reference/js/)
- [JavaScript code generator](.rules_v19/dev/tools/js-pieces/)
- [JavaScript example](.rules_v19/dev/examples/pieces-js/)
- [Java code generator](.rules_v19/dev/tools/java-pieces/)
- [Java examples](.rules_v19/dev/examples/pieces-java/README.md)

## 使用準備

### 手順1. 取り込み先プロジェクトへルールを配置する

別プロジェクトへ取り込む場合は、`pull_rules.sh` を実行してください。

最新版の `.rules_v19` が、取り込み先リポジトリでは `.rules` という名前で配置されます。

### 手順2. AI エージェント用の指示を追加する

取り込み先プロジェクトの `AGENTS.md` など、AI エージェントが参照する指示ファイルには、以下を追加してください。

```markdown
- 開発・分析ルール
  - 開発または分析を行う場合、必ず`.rules/dev/rules_dev.md`を確認すること。
```

プロジェクト固有のルールは `.rules/dev/rules_dev_custom.md` に記載します。デフォルトは空です。`pull_rules.sh` でルールを更新しても、取り込み先にあるこのファイルの内容は保持されます。

## v19：JavaScriptの先頭情報と配置の検証

既存の正本を利用する場合は、[作製経路と採用版](.rules_v19/dev/custom/rules_dev_js_pieces.md#source-model)を確認してください。対応する1.25〜1.27の正本は `rebuild` で一覧・書式と出力を作り直せます。取り込み時はローカルの `dev/rules_dev_custom.md` が維持されるため、参照版を固定している場合はプロジェクト側で整合を確認してください。


v18を保持し、JSの参照と生成・検査を更新しました。全開発区分の製品コードで、ファイル全体のピースJSONを正本とし、コードと参照MDを完全自動生成する方式を標準にします。現在の同梱対応言語はJavaScriptとJavaです。未対応の言語・構文は不足として扱います。

- 手順6〜7は仕様判断・ピース選択・入力・変更影響を確定し、同じ完成コード・全要素を二重入力しません。
- 手順8〜9は機械検証・反映照合・必要な実試験を対応付け、生成コードの全行再読を原則不要とします。
- 手順10は有効な各工程結果の集約で完了判定し、同じ検査を繰り返しません。未確認・失効・不合格を合格にしません。
- 関数一覧・変更一覧・確認表・最終集約表を実データから生成します。承認済みの工程はその範囲で続行し、新しい判断・不整合・失敗・指定停止点では停止します。

[ピース共通運用](.rules_v19/dev/custom/rules_dev_pieces.md)、[JS規則](.rules_v19/dev/custom/rules_dev_js_pieces.md)、[JS変換器1.3.0](.rules_v19/dev/tools/js-pieces/README.md)、[Java規則](.rules_v19/dev/custom/rules_dev_java_pieces.md)、[Java変換器1.1.0](.rules_v19/dev/tools/java-pieces/README.md)、[変更・確認記録](修正_v19.md)を参照してください。

配布用dev/rules_dev_custom.mdは空のままです。JSは通常の新規作製に1.18、元コード由来の専用作製に1.27を使用します。既存の正本は採用版を維持し、ID・版・SHAを保持します。Javaは参照集合1.0の12 MD・68定義、変換器・更新処理・工程資料生成と[独立サンプル2組](.rules_v19/dev/examples/pieces-java/README.md)を同梱します。Java変換器の対応構文はrelease 14です。コード生成の合格だけで仕様判断・機能・連携・ブラウザの合格にはしません。

旧v18は[当時の変更記録](修正_v18.md)とルールセットを保持します。v17までの全行目視・証跡帳票の規定は、v19ではピース共通運用による読替えを優先します。

## v16から継承する確認単位と導入時の注意

v16では追補として、確認記録、CSS規約、設計ID、画面比較およびファイル操作安全ルールを更新しました。v19でも共通化対応を継承し、v18以前は変更しません。変更内容と確認記録は[修正_v16.md](修正_v16.md)を参照してください。同じv16でも更新前後を識別できるよう、取り込み時のcommit SHAを記録してください。

|対象|正式な判定単位|IDの扱い|
|---|---|---|
|HTML（app・batch）|ページ|設計・DOMとの対応情報として保持。ID別合否は作らない|
|CSS（app）|ファイル|設計・セレクタ照合と不備箇所の特定用に保持。ID別合否は作らない|
|その他（batch CSSを含む）|ID|ファイルごとの記録内で各対象ID・各項目を独立検査|

- ファイル読込・構造解析は共有し、実検査結果から記録を生成します。静的・実行/ブラウザ・全体最終は別々に判定し、未実施を合格へ読み替えません。
- 共通の実行・安全ルールは`dev/custom/rules_dev_rule_execution.md`と`dev/custom/rules_dev_file_operation.md`に同梱し、`dev/rules_dev.md`から必ず参照します。`dev/rules_dev_custom.md`は空のまま維持し、取り込み先の固有設定を保持します。
- 既存の言語別規約にあるWebContent等のパス・クラス構成は例です。実配置、サイト正式名称、URL、環境および追加規約は取り込み先の承認済み仕様・カスタム規約で対応付けます。
- `scripts/document/code-id-confirm-check.js`等の従来検査器は同梱していません。JSピース変換・一覧/確認表生成はdev/tools/js-pieces、Java用はdev/tools/java-piecesに同梱しています。コマンド例は別途導入・回帰確認した対応ツール向けです。導入契約は[共通コード確認ルール](.rules_v19/dev/app/rules_app_8_code/rules_code_id_confirm.md)を参照してください。未導入・未実行を合格にしません。
- レールビュー固有の設定、案件成果物、製品コードおよび作業ログは今回の反映対象に含めません。

## 使用方法

### 簡単な使用例

依頼前に、通常開発、簡易開発または分析を選びます。
v19 の通常開発では、最初に仕様書を作成・確認し、その後に要件定義、設計、実装、最終確認を行います。参照画像等を扱うapp開発では`ui-design`、既存実装を置き換えるappまたはbatch開発では`replace`追加分類を使用します。HTML、CSS、JavaScript、Java、SQLを作成または変更する場合は、appまたはbatchの言語別コード実装規約と `*_confirm.md` を使用します。

- `app`: アプリケーション向けの通常開発ルールです。仕様作成から実装後の最終確認までを扱います。
- `app + ui-design`: 参照画像、モックアップ、画面構造またはレスポンシブデザインを扱うapp開発です。再現度、UI要件ID、実装前プレビュー、画面比較およびユーザ目視承認を追加管理します。
- `app + replace`: 既存アプリケーションの実装、基盤、状態管理または連携方式を置き換えるapp開発です。外部契約、移行、切替、復旧、ロールバックおよび旧実装の廃止を追加管理します。
- `app + replace + ui-design`: UIを含むappリプレースです。appリプレースとUIの両方のルールおよび確認ファイルを使用します。
- `app + performance`: 起動、初期表示、操作応答、メモリ、I/Oまたは大量データ処理を改善するapp開発です。`app/other/performance/`のルールと確認ファイルを使用します。
- `batch`: バッチ処理やスクリプト向けの通常開発ルールです。仕様作成から実装後の最終確認までを扱います。
- `batch + replace`: 言語、ライブラリ、module、処理基盤または実行方式を置き換えるbatch開発です。基準入出力、全件同値、再実行、性能、切替、復旧および旧実装の廃止を追加管理します。
- `batch + performance`: 大量データ、長時間処理、メモリ、I/O、分割・並列または再計算を改善するbatch開発です。`batch/other/performance/`のルールと確認ファイルを使用します。
- `class`: クラス設計向けの通常開発ルールです。現在作成中のため、利用時は内容を確認してください。
- `quick_fix`: 既存仕様を変更しない軽微な修正向けの簡易開発ルールです。仕様変更や仕様書修正が必要な場合は使用できません。
- `analyze`: GitHub Actionsを原則として一括分析を行うルールです。全体ワークフロー、分割・並列、public/private分離、定期通知、終了予定およびChatGPT分析のGit管理を扱います。
- `analyze + performance`: 分析処理の測定、数値同値、checkpointおよび性能監査を扱います。分析では`.rules/dev/performance/`の既存ルールと確認ファイルを使用します。
- Pythonコードを作成・変更する場合、appは`app/rules_app_8_code/`、batchは`batch/rules_batch_8_code/`のPythonコード実装規約を参照し、同じフォルダの `*_python_confirm.md` を案件へコピーします。Pythonでは共通規約のcamelCase・C系コメント例ではなく、Python規約のsnake_case・`#`・Python用headerを優先します。
- HTML、CSS、JavaScript、Java、SQLを作成・変更する場合も、同じフォルダの言語別規約と `*_confirm.md` を使用します。共通規約のcamelCase例、コメント例またはheader例と異なる場合は、言語別規約を優先します。画面のレイアウト、id、class、共通枠、読込順およびレスポンシブは、HTML規約とCSS規約を優先します。

ピース管理の適用にreplace等の追加指定は不要です。移行・UI・性能に固有の追加要件がある場合は、その要件に対応する既存の追加規則を併用します。

依頼例:

```text
.rules/dev/rules_dev.md を確認してから進めてください。
今回は app ルールを使用します。
対象は sample_app です。
○○を作成したいです。
```

### 開発成果物の標準配置

v19でも`.document`を単数形の正式名称とし、全体仕様と開発案件を分けて管理します。

```text
.document/
└─ v{n}.{m}/
   ├─ 00_全体仕様/
   │  ├─ 00_index.md
   │  ├─ 01_差分仕様.md
   │  ├─ 項目別仕様書
   │  └─ 99_仕様確認.md
   └─ 01_開発案件/
      ├─ 00_開発案件一覧.md
      ├─ 01_完了/
      └─ 02_未完了/
         └─ {NN}_{案件名}_v{n}.{m}/
```

- 通常開発の手順1〜2は`00_全体仕様/`へ格納します。
- 通常開発の手順3〜10とquick_fixの手順1〜3は案件フォルダへ格納します。
- 合格した案件だけを`02_未完了/`から`01_完了/`へ移動します。
- `00_開発案件一覧.md`を案件番号、工程、状態、ブランチ、commitおよび証跡の正本とします。
- 案件番号は2桁で採番し、完了、取消または統合後も変更・再利用しません。
- `.document/v{n}.{m}`はリリース番号ではなく全体仕様の基準版です。アーキテクチャ等の主要前提変更はmajor、同じ主要構造内の全体仕様変更はminorを更新し、案件追加・実装修正・証跡追加だけでは更新しません。

## ディレクトリ構成

```text
.rules_v1/
.rules_v2/
.rules_v3/
.rules_v4/
.rules_v5/
.rules_v6/
.rules_v7/
.rules_v8/
.rules_v9/
.rules_v10/
.rules_v11/
.rules_v12/
.rules_v13/
.rules_v14/
.rules_v15/
.rules_v16/
.rules_v17/
.rules_v18/
.rules_v19/
pull_rules.sh
```

- `.rules_v1`: 初期版のルールセット
- `.rules_v2`: v2 のルールセット
- `.rules_v3`: v3 のルールセット
- `.rules_v4`: v4 のルールセット
- `.rules_v5`: v5 のルールセット
- `.rules_v6`: v6 のルールセット
- `.rules_v7`: v7 のルールセット
- `.rules_v8`: 旧版のルールセット
- `.rules_v9`: 旧版のルールセット
- `.rules_v10`: 旧版のルールセット
- `.rules_v11`: 旧版のルールセット
- `.rules_v12`: 旧版のルールセット
- `.rules_v13`: 旧版のルールセット（計算・分析最適化とチェックリスト）
- `.rules_v14`: 旧版のルールセット（案件別成果物管理、Pythonコード規約、UI・性能最適化・appリプレース・batchリプレースの追加ルールとチェックリスト）
- `.rules_v15`: 旧版のルールセット（HTML・CSS・JavaScript・Java・SQLの言語別コード実装規約と `*_confirm.md`。Python確認ファイルも `*_confirm.md`）
- `.rules_v16`: 旧版のルールセット（確認ファイル名を`*_confirm.md`へ統一し、CSSメディアクエリの配置・境界規約と、正本・ページ別・サイズ別・ブロックIDによるUI確認規約を追加）
- `.rules_v17`: 旧版のルールセット（共通追加規定、条件付き証拠再利用、UI比較証拠ゲート）
- `.rules_v18`: 旧版のルールセット（ピース管理と自動生成）
- `.rules_v19`: 最新版のルールセット（JS参照1.27まで、先頭一覧の再作製と空行検査）
- `pull_rules.sh`: 他リポジトリから最新版の `.rules_v19` を取り込むスクリプト

## ルールセットのバージョン管理

ルールセットの命名・更新は [RULE_VERSIONING.md](RULE_VERSIONING.md) に従います。

- ディレクトリ名は `.rules_v{n}` とし、`n`は1から始まる10進整数を使用します。
- `.rules_v01`のようなゼロ埋めは使用しません。
- GitHubの一覧は文字列順のため、`.rules_v10`が`.rules_v1`と`.rules_v2`の間に表示されることを許容します。
- 最新版は表示順ではなく、数値として最大のバージョン番号で判断します。

## ルールの取り込み

取り込み先のリポジトリで `pull_rules.sh` を実行します。

```bash
bash ./pull_rules.sh
```

既定では `yuki746289/product_agent_rules` から取得します。

### 取り込み対象

スクリプトを実行すると、取得元リポジトリにある `.rules_v19` の各項目が `.rules` へ配置されます。

```text
.rules_v19/* -> .rules/*
```

### 上書き確認

取り込み先に同名のファイルまたはディレクトリがある場合は、項目ごとに置換確認メッセージが表示されます。

```text
Replace '.rules/dev'? [y/yes/n/no]:
```

`y` または `yes` を入力すると、対象項目を削除してから `.rules_v19` の同名項目をコピーします。

`n` または `no` を入力すると、その項目をスキップして次の項目へ進みます。

### 注意

- `.rules` 直下の項目単位で置換されます。
- 取得元に存在しないローカル専用項目は保持されます。
- 置換をスキップした項目には、旧バージョンのファイルが残る場合があります。
- 取り込み後は `git status --short` や `git diff --stat` で差分を確認してください。

## ライセンス

このリポジトリは MIT License で公開しています。詳細は [LICENSE](LICENSE) を確認してください。
