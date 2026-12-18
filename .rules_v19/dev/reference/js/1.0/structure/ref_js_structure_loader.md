# JavaScript JS読込用構成リファレンス

版：draft-1。

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [js_structure_loader_001 読込入口ファイル](#js_structure_loader_001)
- [js_structure_loader_002 依存一覧の読込と完了通知](#js_structure_loader_002)
- [js_structure_loader_003 画面条件による読込](#js_structure_loader_003)

<a id="contract"></a>
## 共通条件

importJs等の共通読込入口に適用する。依存ファイルの一覧、順序、完了判定、読込先と画面別の選択を定義する。画面の業務処理やクラス本体を読込関数へ混ぜない。

構成欄は[種類選択と構成の入力契約](ref_js_structure.md#composition)による。各欄を実装ピースの使用箇所IDへ対応付ける。名称・式・コメント本文の自由入力欄にはしない。空行・内部整列・コード内のID注記は同書の[配置](ref_js_structure.md#layout)を適用する。

<a id="js_structure_loader_001"></a>
## js_structure_loader_001 読込入口ファイル

- 許可入力：読込基準URL、順序付き依存一覧、完了通知契約、画面判定と読込表、定義後に必要な起動呼出し。
- 固定部分：ファイル説明→読込基準URL→共通読込関数→画面別読込関数→必要な起動呼出し。

```text
<headerPieces>
<baseUrlDeclaration>
<dependencyLoaderFunction>
<pageLoaderFunctionList>
<startupCallList>
```

共通読込は[js_structure_loader_002](#js_structure_loader_002)、画面別読込は[js_structure_loader_003](#js_structure_loader_003)。基準URLはdocument.currentScript.src等の設計した入口契約から求め、画面の階層だけから共通相対パスを推測しない。起動時の呼出しと画面load後の呼出しを区別する。

[目次へ戻る](#toc)

<a id="js_structure_loader_002"></a>
## js_structure_loader_002 依存一覧の読込と完了通知

- 許可入力：順序付きファイルパス一覧、基準URL、完了callback、カウンタ、script要素定義。
- 固定部分：一覧確定→カウンタ初期化→一覧ループ→script生成→URL・src・async設定→onload登録→headへ追加。onloadは件数更新→全件完了判定→callback。

依存一覧は配列の登録済みピースで作り、外部プラグイン→ライブラリ→ClassServer→ClassServerMethod→メインクラスの依存順を満たす。親子は親→子。各ファイルを一度だけ列挙し、依存が確定していないファイルを名前順で並べない。

script生成・プロパティ設定・appendChildは式文とAPI契約から構成する。asyncはfalseを固定し、onloadをappendChildより前に登録する。カウンタ更新、配列長との比較、完了callbackの順を変えない。読込失敗・空一覧・重複通知の扱いは完了契約へ定義し、既存コードに存在しない再試行・失敗処理を独自に追加しない。

構成例：共通依存一覧を読込基準URLに解決して追加し、一覧件数のonload後に画面の初期化callbackを呼ぶ。

[目次へ戻る](#toc)

<a id="js_structure_loader_003"></a>
## js_structure_loader_003 画面条件による読込

- 許可入力：画面パスの取得契約、画面識別キー、キーとファイルパスのObject、対象外条件、script追加処理。
- 固定部分：画面キー取得→読込表→対応パス取得→対象外ならreturn→script生成・src・async設定→headへ追加。

読込表は固定画面名とファイル契約へ対応付け、2項目以上は複数行Object。読込URLの相対基準はその関数の契約で固定し、共通読込の基準と自動的に同一視しない。定義後の起動呼出しが必要な場合は、依存関数の定義とDOM前提を満たす場所へ配置する。

構成例：infoのHTMLファイル名から対象JSを1件選び、該当なしなら何も追加しない。

[目次へ戻る](#toc)

