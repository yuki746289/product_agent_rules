# JavaScript ファイル種類・構成リファレンス

版：draft-2。

<a id="toc"></a>
## 目次

- [種類の選択](#js_structure_select_001)
- [構成の入力契約](#composition)
- [専用形式と共通規則](#priority)
- [配置と実装への引継ぎ](#layout)

<a id="js_structure_select_001"></a>
## js_structure_select_001 種類の選択

ファイルの責務・公開先・生成関係を設計定義として確定し、次のいずれかを選ぶ。配置パスは選択の補助条件であり、ファイル名だけで確定しない。同一ファイルに異なる責務がある場合も主たる種類を1件選び、各区画の許可された役割へ対応付ける。

|種類|選択条件|構成規則|
|---|---|---|
|ライブラリクラス|計算・日時・Cookie・文字列等の基盤機能。HTTP通信の実装は通信小分類を選ぶ|[通常](../../1.0/structure/ref_js_structure_library.md#js_structure_library_001)／[通信](../../1.0/structure/ref_js_structure_library_transport.md#js_structure_transport_001)|
|API通信クラス|APIごとのパス・同期非同期・キャッシュ契約を通信ライブラリへ渡すClassServer|[js_structure_server_001](../../1.0/structure/ref_js_structure_server.md#js_structure_server_001)|
|API操作クラス|APIごとのリクエスト作成とClassServer呼出し、結果処理を行うClassServerMethod|[js_structure_server_method_001](../../1.0/structure/ref_js_structure_server_method.md#js_structure_server_method_001)|
|メインクラス|機能共通処理・画面部品。外部アクセスと依存契約から通常/公開子保持/親受取/親窓口/限定依存を選択|[通常](../../1.0/structure/ref_js_structure_main_class.md#js_structure_main_001)／[公開子保持](../../1.0/structure/ref_js_structure_main_class.md#js_structure_main_002)／[親受取](../../1.0/structure/ref_js_structure_main_class.md#js_structure_main_003)／[親窓口](ref_js_structure_main_class_facade.md#js_structure_main_004)／[限定依存](ref_js_structure_main_class_facade.md#js_structure_main_005)|
|画面用JS|HTMLに対応し、load・初期化・イベント設定・画面処理を持つ|[js_structure_page_001](../../1.0/structure/ref_js_structure_page.md#js_structure_page_001)|
|JS読込用|依存スクリプトの読込順・完了通知・画面に応じた読込を管理する|[js_structure_loader_001](../../1.0/structure/ref_js_structure_loader.md#js_structure_loader_001)|

標準API、外部配布ライブラリ、生成物の実装形式をこの表へ自動的に適用しない。採用する構成が未登録の場合は、定義を登録するまで設計を確定しない。

<a id="composition"></a>
## 構成の入力契約

構成規則は、基本構文へ配置順・用途・固定呼出先等の制約を加える。構成IDと構文IDを両方採用し、構文の固定記号を再定義しない。

|入力|許可する参照|
|---|---|
|ファイル定義|出力先、種類、責務、公開先、依存契約、構成ID・版|
|区画定義|登録済み区画の役割、順番、所属、含まれる使用箇所IDの順序付き列|
|ヘッダー・見出し・一覧|[コメントリファレンス](../../1.0/structure/../ref_js_comment.md)のID・版と、設計済み意味データ|
|クラス|[js_class_001](../../1.0/structure/../code/ref_js_code_class.md#js_class_001)と、許可されたクラス要素M|
|関数・引数・文・式|[接続規則](../../1.0/structure/../code/ref_js_code_file.md#grammar)の型に適合する登録済み子ピース|
|依存生成・API呼出し|受け手、呼出先、引数順、入出力・作用・完了条件を持つ契約定義と、その子ピース|
|選択・繰返し|専用規則が許可する候補・件数・順序。0件は対象役割が不要と定義済みの場合のみ|

各テンプレートの欄には使用箇所IDを割り当てる。括弧内の説明や欄名自体を完成コードへ出力しない。入力列へ未登録の文、任意コード文字列、追加区画を混ぜない。構成の適合確認は、実際の子の役割・件数・順序・契約を照合する。

同じ区画の順序は仕様・基本設計の処理順、依存順、公開一覧順から固定する。アルファベット順や元コードの行番号を新たな既定値にしない。一覧と実定義は同じ関数定義を参照する。

<a id="priority"></a>
## 専用形式と共通規則

- 専用規則に明記した呼出し順、引数配置、直接return、コメント、空行の制約を、その適用箇所に限って選ぶ。
- その他は[新規設計リファレンス](../../1.0/structure/../ref_js_design.md)、[命名](../../1.0/structure/../ref_js_naming.md)、[コメント](../../1.0/structure/../ref_js_comment.md)、[空行](../../1.0/structure/../ref_js_layout_blank_lines.md)、[整列](../../1.0/structure/../ref_js_layout_alignment.md)の採用ID・版を使用する。
- 二重引用符、let原則、2項目以上の配列・Objectの複数行、メソッド・constructor直後に余分なセミコロンを付けない条件は、専用形式でも維持する。
- 引数・一覧の説明と名前は設計定義から生成し、APIパス・JSONキー・DOM名等の外部契約と局所名を区別する。
- 「既存に似た記述がある」ことだけで例外を作らない。専用形式で指定されていない差異や、採用規則間の矛盾は解決するまで未確定とする。

<a id="layout"></a>
## 配置と実装への引継ぎ

ファイル→区画→メソッド・関数定型→基本構文の順に、使用箇所IDを対応付ける。構成規則は既存の構文ツリーへ用途上の制約として対応付け、同じ子コードを二度展開しない。

空行境界は構成の区画・本文へ対応させ、[空行リファレンス](../../1.0/structure/../ref_js_layout_blank_lines.md)のID・版・確定値を設計で固定する。専用規則の固定空行は一般の関数・処理段階より優先し、前後の空行数を加算しない。関数内ネストのインデントで別の構成IDを作らない。

採用した構成ID・版と、その規則が制約する使用箇所の対応を詳細設計へ記載する。実装コードでも安全なファイル・クラス・関数の注記へ構成ID・版を付け、構文ピースのIDを併記する。式の途中やifとelseの間に注記を挟まない。実装時に種類、区画順、書式を選び直さない。
