# app CSSコード実装規約

## 1. 目的・適用

appの手順8でCSSファイルを新規作成または変更する場合に適用します。`.rules/dev/app/rules_app_8_code.md` と本規約を両方全文確認して下さい。

CSSの命名、レスポンシブおよび共通クラスは、本ファイルを手順8のCSS規約として適用します。

実装前に本規約の全章を確認し、実装後は同じフォルダの確認ファイルへ全項目の適用有無、判定および根拠を記録して下さい。

## 2. 優先順位と適用原則

- ユーザの明示指示、承認済み仕様・設計、本規約、app手順8の共通規約、周辺コードの順に優先して下さい。
- app手順8のcamelCase例、`//` の概念例およびC系header例と本規約が異なる場合は、本規約を優先して下さい。
- 対象ファイルまたは同一分類の周辺コードで規約と異なる書き方が複数の関数にわたり確立されている場合は、既存コードとの統一を優先して下さい。単発の記述だけで判断しないで下さい。
- 規約適用だけを目的として、変更対象外のコードを一括整形、改名または移動しないで下さい。
- 画面のレイアウト、id、class、共通枠、読込順およびレスポンシブは、HTML規約とCSS規約を詳細規約とします。汎用的なUI手順と重なる場合も、この詳細規約を優先して下さい。

## 3. 承認済み規約

## 1. 目的

- 仕様ID: APP-CODE-CSS-001

CSS修正時に、既存の共通部品、画面別スタイル、レスポンシブ境界、JavaScript生成DOMとの関係を壊さないための規約を定義する。

## 2. ファイル配置と責務

|配置|責務|規約|
|---|---|---|
|`WebContent/USER/css/importCss.css`|CSS入口|jQuery UI、共通CSSの読込入口として扱う。|
|`WebContent/USER/css/common/clsCommon.css`|共通CSS本体|全画面影響があるため、変更時は広めに確認する。|
|`WebContent/USER/css/common/clsCommonImport.css`|共通class CSS読込|共通部品CSSの読込順を管理する。|
|`WebContent/USER/css/common/class/*.css`|共通部品|SNS、ユーザー一覧、チャット、モーダル、レイアウト等の部品単位。|
|`WebContent/USER/css/main/**/*.css`|画面別CSS|単一画面の表示差分やページ固有調整を記載する。|
|`WebContent/USER/plugin/**`|第三者CSS|原則変更しない。|

### 2.1 カラーCSS・ページCSSの責務原則

- カラー値の定義、共通部品、ページ共通、ページ固有の責務を分離し、同じ定義を複数の責務へ重複して置かない。
- カラーCSSの正確な配置、import入口、ページ区分および移行対象は、プロジェクトのカスタム規約で定義する。
- カラーCSSのimportは承認済みの単一入口へ集約し、各HTML、画面別CSSまたは共通部品CSSから個別のカラーCSSを直接importしない。
- ページ固有のレイアウト、文字、余白および装飾は、原則として外部の画面別CSSへ記載する。同じ責務のCSSを外部CSSとHTML埋め込みCSSの両方へ記載してはいけない。
- HTML埋め込みCSSを使用できるのは、承認済み仕様で外部CSSを使用しない理由と適用範囲を定めた場合だけとする。外部CSSへ移行した定義は埋め込みCSSから削除する。
- 正式なCSSファイル名は責務または対象ページを表す名称とし、案件番号、作業番号、承認状態または一時的な移行名を含めない。

### 2.2 CSS移行・統合時の全体確認

- HTML埋め込みCSSの外部化、CSSファイルの分割・統合、責務移動、セレクタ一括変更、他ファイルからのコピーまたはファイルの大部分を書き換えた場合は、差分だけでなく対象CSSファイルを先頭から末尾まで確認する。
- 移行元に既存の誤記や規約違反があっても、そのまま移動してはならない。移行先では新規・変更差分として、構文、プロパティ名・値、セレクタ、DOM階層、カスケード、メディアクエリ、記述形式および参照関係を確認する。
- 複数のCSSを統合した場合は、重複セレクタ、意図しないセレクタリスト連結、競合する宣言、無効な宣言、同一部品へ分散したメディアクエリおよび不要になったclassを整理する。
- 移行元の削除、参照0件、代替先および影響画面の確認結果を、対象ファイルのファイル別確認へ記録する。
- CSS自動検査の成功だけで合格にしてはならない。自動検査の検出対象外となるプロパティ値、DOM一致、カスケード、メディアクエリ順序、1行定義、インデントおよびファイルヘッダーを個別に確認する。
- 代表CSSだけを確認して、同じ移行・置換・整形を行った他のCSSを合格にしてはならない。変更CSS全件を独立して先頭から末尾まで確認し、ファイル別に結果を出力する。
- CSS強制チェックでは、対象ファイル集合、最新SHA、標準ヘッダー、分類・セレクタ説明、`/* サイズ・位置 */`、`/* 装飾 */`、idセレクタ、空白子孫結合、無効セレクタ、具体色、カラー変数命名・未定義参照、import入口、重複セレクタ、未参照classおよびメディアクエリ配置を検査対象にする。
- 自動判定が確定できない重複セレクタ、class必要性、DOM階層、メディアクエリ配置および長い定義の分類は、候補を0件として無視せず、対象ファイル・行・判定理由をファイル別確認へ記録する。
- CSS強制チェックが未実行、異常終了または違反候補未判定の場合は、CSS言語別確認と手順9を不合格にする。

## 3. セレクタ命名

|対象|規約|例|
|---|---|---|
|共通class|`clsCommon` + 部品名。|`clsCommonArticleBase`, `clsCommonChatList`|
|画面固有class|`cls` + 画面/部品名。|`clsBoxLogin`, `clsBoxSearchCondition`|
|idセレクタ|使用禁止。`id...`はHTMLとJavaScriptの操作・識別用として保持し、表示スタイルは必ずclassセレクタで指定する。|禁止: `#idOpenLayersMap` / 使用: `.clsOpenLayersMap`|
|子要素指定|新規または変更する自作CSSでは空白による子孫結合を使用せず、対象DOMまでの全階層を `>` による直接子結合で記述する。セレクタのclass名だけを変更した場合も変更セレクタとして扱う。|`.clsCommonUserList > tbody > tr > td:nth-child(1)`|
|セレクタ起点|ページまたは独立部品のトップDOMにclassを定義し、内部の固定DOMは原則として `>`、要素名および必要最小限の `nth-child` で繋ぐ。内部要素ごとにclassを追加してはならない。|`.clsCommonArticleDetail > div:nth-child(2) > dl > dt`|
|class追加条件|classの追加・維持は、ページ/独立部品の起点、複数箇所で再利用する部品、JavaScript参照、状態表現、階層が変動する生成DOMのいずれかに該当する場合だけとする。|状態: `.clsCurrent` / JS参照: `.clsCommonMenuButton`|
|単発装飾class|1箇所だけで使用し、固定DOMをトップclassから直接子で特定できる装飾専用classは原則追加しない。既存の単発classを変更範囲で維持する場合も必要性を確認する。|避ける: `.clsPageCardTitle` / 使用: `.clsPageCard > div > h2`|
|`nth-child`|DOM順序が仕様または生成処理で固定されている場合だけ使用する。順序が変動する要素、意味を持つ状態、JS操作対象を `nth-child` だけで識別しない。|固定DOM: `> button:nth-child(2)`|
|既存例外|変更しない既存セレクタは対象外とする。DOMを固定できず空白の子孫結合が不可欠な場合だけ、対象セレクタ、理由、DOM生成元、影響範囲および承認記録を確認ファイルへ記載し、自動検査の許可リストへ登録する。未承認例外は認めない。|承認済み例外だけを許可|

## 4. 記述スタイル

|項目|規約|
|---|---|
|コメント|既存の大きな区切りコメント、部品階層コメントに合わせる。|
|プロパティ整列|同一セレクタの宣言ブロック全体で、`/* サイズ・位置 */`、`/* 装飾 */` 等の分類コメントをまたいで最長プロパティ名の1文字後へコロンを揃える。カスタムプロパティを含む全宣言を同じコロン列とし、プロパティ名とコロンの間は1文字以上の半角空白にする。|
|単位|既存に合わせて `px`, `%`, `rem`, `calc()` を使う。|
|色|全ての具体的な色値を承認済みカラーCSSのカスタムプロパティとして定義し、利用側は `var(--color-...)` で参照する。同じ意味の色を不用意に増やさない。|
|短縮記法|周辺の書き方に合わせる。全体整形目的の置換はしない。|

### 4.1 カラー変数

- `#fff`、`rgb()`、`rgba()`、`hsl()`、`hsla()`、名前付き色および `transparent` 等の具体的な色値は、承認済みカラーCSS内のカスタムプロパティ定義にだけ記載する。
- カラーCSS以外では、文字色、背景色、境界色、影、グラデーション、SVG色等を含め、具体的な色値を直接指定せず `var(--color-...)` を使用する。`currentColor` と `inherit` は具体的な色値ではないため使用してよい。
- 変数名は `--color-{category}-{name}` とし、`category` は小文字で始まるlowerCamelCaseにする。例は `--color-home-*`、`--color-page-*`、`--color-pageLogin-*` とする。
- 変数名は色相名ではなく用途と責務を表す。ページ固有色はページcategory、全ページ共通色は共通category、キャラクター固有色はキャラクターcategoryへ分ける。
- 同じ値でも用途または変更単位が異なる場合は別変数とし、同じ用途の重複変数は作成しない。

## 5. CSSファイルテンプレート

CSSファイルの先頭は、既存共通CSSに合わせて次の大型コメントを基本にする。

```css



/***************************************************************************************************
*
*
*  {対象名}
*
*    更新日 : yyyy/MM/dd
*
*
***************************************************************************************************/
```

機能分類は次の形式で区切る。

```css

/****************************************************************************/
/*  {分類名}                                                                */
/****************************************************************************/

/* {セレクタ説明} */
.clsCommonXxx > tbody > tr > td {
  /* サイズ・位置 */
  position         : relative;
  left             : 0px;
  top              : 0px;
  width            : auto;
  height           : auto;
  margin           : 0px;
  /* 装飾 */
  padding          : 0px;
  border           : 0px solid var(--color-system-border);
}
```

|項目|規約|
|---|---|
|分類コメント|`/*  user list                                                               */` のように既存幅の区切りコメントを使用する。|
|セレクタコメント|`/* user list -> tbody -> tr -> td */` のようにDOM階層または対象部品を書く。|
|プロパティ分類|複数行の定義では宣言数に関係なく `/* サイズ・位置 */`、`/* 装飾 */` を分ける。|
|1行定義|`nth-child` の幅、表示切替など短い定義は既存に合わせて1行で書いてよい。|
|レスポンシブ分類|`/*  レスポンシブ                                                                */` の分類を作り、`width <= 800px`、`width >= 801px` のコメントを置く。|

### 5.1 プロパティ分類一覧

本一覧を `/* サイズ・位置 */` と `/* 装飾 */` の分類に関する唯一の正本とする。検査ツールは本一覧を直接読み取り、独自の分類一覧を保持してはいけない。

- 一覧にないプロパティは分類未定義として不合格にし、使用前に本一覧へ追加して承認を得る。
- 複数行の定義では宣言数に関係なく、使用する分類のコメントを必須とし、全プロパティを対応する分類コメントの直後へ配置する。
- 1行定義だけは分類コメントを省略できる。複数行へ変更した時点で分類コメントを追加する。
- 両分類を使用する場合は `/* サイズ・位置 */`、`/* 装飾 */` の順とし、同じ分類コメントを同一セレクタ内へ重複して記載しない。
- コロンは同一セレクタの宣言ブロック全体で、分類コメントをまたいで最長プロパティ名の1文字後へ揃える。カスタムプロパティを含む全宣言を同じコロン列とし、宣言が1件の場合もプロパティ名との間を半角空白1文字にする。
- `padding`、`padding-top`、`padding-right`、`padding-bottom`、`padding-left`および論理方向の`padding-*`は「装飾」とする。
- `--`で始まるカスタムプロパティの定義は本分類の対象外とし、カラー変数規約等の専用規約で確認する。

<!-- CSS_PROPERTY_CLASSIFICATION_START -->
|プロパティ|分類|
|---|---|
|`align-content`|サイズ・位置|
|`align-items`|サイズ・位置|
|`align-self`|サイズ・位置|
|`aspect-ratio`|サイズ・位置|
|`bottom`|サイズ・位置|
|`box-sizing`|サイズ・位置|
|`clear`|サイズ・位置|
|`clip`|サイズ・位置|
|`clip-path`|サイズ・位置|
|`column-gap`|サイズ・位置|
|`display`|サイズ・位置|
|`flex`|サイズ・位置|
|`flex-basis`|サイズ・位置|
|`flex-direction`|サイズ・位置|
|`flex-flow`|サイズ・位置|
|`flex-grow`|サイズ・位置|
|`flex-shrink`|サイズ・位置|
|`flex-wrap`|サイズ・位置|
|`float`|サイズ・位置|
|`gap`|サイズ・位置|
|`grid`|サイズ・位置|
|`grid-area`|サイズ・位置|
|`grid-auto-columns`|サイズ・位置|
|`grid-auto-flow`|サイズ・位置|
|`grid-auto-rows`|サイズ・位置|
|`grid-column`|サイズ・位置|
|`grid-column-end`|サイズ・位置|
|`grid-column-start`|サイズ・位置|
|`grid-row`|サイズ・位置|
|`grid-row-end`|サイズ・位置|
|`grid-row-start`|サイズ・位置|
|`grid-template`|サイズ・位置|
|`grid-template-areas`|サイズ・位置|
|`grid-template-columns`|サイズ・位置|
|`grid-template-rows`|サイズ・位置|
|`height`|サイズ・位置|
|`inset`|サイズ・位置|
|`justify-content`|サイズ・位置|
|`justify-items`|サイズ・位置|
|`justify-self`|サイズ・位置|
|`left`|サイズ・位置|
|`margin`|サイズ・位置|
|`margin-bottom`|サイズ・位置|
|`margin-left`|サイズ・位置|
|`margin-right`|サイズ・位置|
|`margin-top`|サイズ・位置|
|`max-height`|サイズ・位置|
|`max-width`|サイズ・位置|
|`min-height`|サイズ・位置|
|`min-width`|サイズ・位置|
|`order`|サイズ・位置|
|`overflow`|サイズ・位置|
|`overflow-x`|サイズ・位置|
|`overflow-y`|サイズ・位置|
|`place-content`|サイズ・位置|
|`place-items`|サイズ・位置|
|`place-self`|サイズ・位置|
|`position`|サイズ・位置|
|`right`|サイズ・位置|
|`row-gap`|サイズ・位置|
|`top`|サイズ・位置|
|`transform`|サイズ・位置|
|`transform-origin`|サイズ・位置|
|`width`|サイズ・位置|
|`z-index`|サイズ・位置|
|`-webkit-box-orient`|装飾|
|`-webkit-line-clamp`|装飾|
|`animation`|装飾|
|`animation-delay`|装飾|
|`animation-direction`|装飾|
|`animation-duration`|装飾|
|`animation-fill-mode`|装飾|
|`animation-iteration-count`|装飾|
|`animation-name`|装飾|
|`animation-play-state`|装飾|
|`animation-timing-function`|装飾|
|`appearance`|装飾|
|`background`|装飾|
|`background-attachment`|装飾|
|`background-blend-mode`|装飾|
|`background-clip`|装飾|
|`background-color`|装飾|
|`background-image`|装飾|
|`background-origin`|装飾|
|`background-position`|装飾|
|`background-repeat`|装飾|
|`background-size`|装飾|
|`border`|装飾|
|`border-bottom`|装飾|
|`border-bottom-color`|装飾|
|`border-bottom-left-radius`|装飾|
|`border-bottom-right-radius`|装飾|
|`border-bottom-style`|装飾|
|`border-bottom-width`|装飾|
|`border-collapse`|装飾|
|`border-color`|装飾|
|`border-left`|装飾|
|`border-left-color`|装飾|
|`border-left-style`|装飾|
|`border-left-width`|装飾|
|`border-radius`|装飾|
|`border-right`|装飾|
|`border-right-color`|装飾|
|`border-right-style`|装飾|
|`border-right-width`|装飾|
|`border-spacing`|装飾|
|`border-style`|装飾|
|`border-top`|装飾|
|`border-top-color`|装飾|
|`border-top-left-radius`|装飾|
|`border-top-right-radius`|装飾|
|`border-top-style`|装飾|
|`border-top-width`|装飾|
|`border-width`|装飾|
|`box-shadow`|装飾|
|`caret-color`|装飾|
|`color`|装飾|
|`content`|装飾|
|`cursor`|装飾|
|`filter`|装飾|
|`font`|装飾|
|`font-family`|装飾|
|`font-size`|装飾|
|`font-style`|装飾|
|`font-variant`|装飾|
|`font-weight`|装飾|
|`letter-spacing`|装飾|
|`line-clamp`|装飾|
|`line-height`|装飾|
|`list-style`|装飾|
|`list-style-image`|装飾|
|`list-style-position`|装飾|
|`list-style-type`|装飾|
|`opacity`|装飾|
|`object-fit`|装飾|
|`object-position`|装飾|
|`outline`|装飾|
|`outline-color`|装飾|
|`outline-offset`|装飾|
|`outline-style`|装飾|
|`outline-width`|装飾|
|`overflow-wrap`|装飾|
|`padding`|装飾|
|`padding-block`|装飾|
|`padding-block-end`|装飾|
|`padding-block-start`|装飾|
|`padding-bottom`|装飾|
|`padding-inline`|装飾|
|`padding-inline-end`|装飾|
|`padding-inline-start`|装飾|
|`padding-left`|装飾|
|`padding-right`|装飾|
|`padding-top`|装飾|
|`pointer-events`|装飾|
|`resize`|装飾|
|`scrollbar-color`|装飾|
|`scrollbar-width`|装飾|
|`table-layout`|装飾|
|`text-align`|装飾|
|`text-decoration`|装飾|
|`text-indent`|装飾|
|`text-overflow`|装飾|
|`text-shadow`|装飾|
|`text-transform`|装飾|
|`transition`|装飾|
|`transition-delay`|装飾|
|`transition-duration`|装飾|
|`transition-property`|装飾|
|`transition-timing-function`|装飾|
|`user-select`|装飾|
|`vertical-align`|装飾|
|`visibility`|装飾|
|`white-space`|装飾|
|`word-break`|装飾|
|`writing-mode`|装飾|
<!-- CSS_PROPERTY_CLASSIFICATION_END -->

## 6. レスポンシブ規約

|項目|規約|
|---|---|
|主境界|現行の主なブレークポイントは `800px` とする。|
|境界確認|`799px`, `800px`, `801px` を確認し、新規の `max-width : 800px` と `min-width : 801px` の分離、および既存の `min-width : 800px` を維持する場合の競合を確認する。|
|基本確認幅|`320px`, `375px`, `414px`, `799px`, `800px`, `801px`, `1024px`, `1366px`。|
|横スクロール|スマートフォン幅で意図しない横スクロールを発生させない。|
|固定高|`100vh`, `calc()` を使う画面は、ヘッダー/フッター/入力欄の高さと重なりを確認する。|
|表|スマートフォンで非表示にする列は、thead/tbodyの同じ列番号を揃える。|

### 6.1 連続可変化の優先

- 固定幅による横超過は、最初に `max-width: 100%`、`min()`、`max()`、`clamp()`、`box-sizing: border-box`、flex/gridの折り返しで解消できるか確認する。
- PC表示と狭幅表示を同じDOM・同じレイアウトの連続変化で両立できる場合、`@media screen and (max-width : 800px)` を追加しない。
- PC用／スマートフォン用DOMの表示切替、列の表示切替、要素順序変更など、段階的な切替が必要な場合のみメディアクエリを使用する。
- メディアクエリを追加または維持する場合は、連続可変化だけでは対応できない理由を仕様書または確認記録へ記載し、799px、800px、801pxで競合と表示優先を確認する。
- 既存メディアクエリは一括削除せず、対象DOMと表示切替の意図を確認してから、維持、置換または削除を判断する。

### 6.2 メディアクエリの配置と順序

- CSSファイルは、ファイルヘッダー・クラス一覧、対象部品の基礎セレクタ、レスポンシブ分類、対象部品の詳細な子要素定義の順に記載する。
- 「レスポンシブを先頭に配置する」とは、ファイルヘッダーとクラス一覧、および同一詳細度で上書き元になる基礎セレクタの直後へ配置することをいう。基礎セレクタより前へ置いて、後続の通常定義に打ち消される構成にしてはいけない。
- 同じ対象部品の `@media` は、`/*  レスポンシブ */` の分類へまとめる。関係のないセレクタ定義の間へ分散したり、理由なくファイル末尾へ追記したりしてはいけない。
- 1ファイルに独立した複数部品がある場合は、各部品の基礎セレクタ直後に、その部品のレスポンシブ分類を配置してよい。対象部品と無関係な共通の `@media` ブロックへ混在させない。
- 新規の主境界は、狭幅側を `max-width : 800px`、広幅側を `min-width : 801px` とし、800pxで両方を成立させない。既存の `min-width : 800px` を維持する場合は、維持理由と800pxで適用される規則・優先結果を確認記録へ残す。
- 同時に成立する同一詳細度の条件は、広い条件から狭い条件へ並べる。`max-width` は例として1024px、800px、414px、320pxの順、`min-width` は801px、1024px、1200pxの順とし、後段ほど限定した条件で上書きする。
- 既存メディアクエリの移動はカスケード結果を変える可能性があるため、配置だけを目的とした一括移動を禁止する。移動する場合は対象セレクタの通常時と全確認幅の算出スタイルを比較し、表示結果が変わらないことを確認する。

## 7. 共通CSSと画面別CSSの使い分け

|状況|配置|
|---|---|
|1画面だけの崩れ|画面別CSSまたは対象HTMLの既存style近辺。|
|同じ部品を使う全画面で崩れている|`common/class/*.css`。|
|レイアウト全体の崩れ|`clsCommonLayout_*.css`。|
|SNS記事/コメント/返信表示の崩れ|`clsCommonArticleBase*.css`, `clsCommonArticleLike.css`, `clsCommonArticleFavorite.css`。|
|記事一覧の表示形式切替・詳細カード・写真一覧の崩れ|`clsCommonArticleView.css`, `clsCommonArticleDetail.css`, `clsCommonArticlePhoto.css`（いいね・お気に入りは`clsCommonArticleLike.css`, `clsCommonArticleFavorite.css`）。|
|チャット表示の崩れ|`clsCommonChat*.css`。|
|ユーザー一覧/ブックマーク一覧の崩れ|該当する `clsCommon*List.css`。|

## 8. JS生成DOMとの関係

- `articleList.js`, `ClassArticle.js`, `ClassArticleBase.js`, `ClassArticleDetail.js`, `ClassArticlePhoto.js`, `ClassChat.js`, `ClassUser.js`, `ClassSearchCondition.js` などがDOMを生成するため、CSS修正時は静的HTMLだけで完了判断しない。
- `nth-child` 指定を変更する場合、生成順序と対象DOMの子要素数を確認する。
- 新規または変更するセレクタは、HTMLまたはJavaScript生成DOMを確認し、対象DOMまでの全階層を `>` で連結する。class名だけを変更した既存セレクタも対象とし、空白の子孫結合を残してはいけない。
- `display : none`, `position : fixed`, `position : absolute`, `z-index`, `overflow`, `height : calc(...)` は表示崩れを起こしやすいため、修正後に実画面で確認する。

## 8.1 共通CSS/埋め込みCSSの追加規約

|項目|規約|
|---|---|
|共通CSS利用例|`common/class/*.css` では、必要に応じて先頭コメントにHTML利用例とJS利用例を記載する。モーダルなどDOM順序に依存する部品では特に記載する。|
|直接子セレクタ|共通部品の新規・変更セレクタでは、対象DOMまでの全階層を `>` で記述し、必要に応じて `nth-child` を使って階層と順序を固定する。|
|フッター表記|既存コードに `fotter` 表記がある場合は、対象id/class名として維持し、コメント上も既存ファイルと整合させる。|
|画面別CSSが空の場合|画面別CSSファイルが空でも、HTML内の `css -> embeded` に実体がある場合があるため、CSS仕様化時はHTMLの埋め込みCSSも確認する。|
|外部CSSと埋め込みCSS|同じページ・同じ責務ではどちらか一方だけを使用する。外部CSSを原則とし、併用または重複定義を禁止する。|
|レスポンシブ切替|新規のPC用/スマートフォン用要素切替は、`max-width : 800px` と `min-width : 801px` を使用する。既存の `min-width : 800px` を維持する場合は、同一境界で両方が効く箇所の表示優先を確認する。|

## 9. CSSセレクタID

- 新規または変更するCSSファイルでは、ファイル内の全セレクタ定義へ詳細設計と一致する `[CSS00001]` 形式のCSS IDをコメントで割り当てて下さい。
- CSS IDは当該案件の詳細設計全体で一意とし、ファイルごとに番号をリセットせず、削除・移動後も再採番しないで下さい。
- CSS IDはセレクタ文字列ではなく表示責務を識別します。責務を維持したセレクタ変更は同じIDの`MOD`とし、責務の廃止・新設時だけ旧IDを`DEL`、新IDを`ADD`にして下さい。
- CSS IDコメントは既存のセレクタ説明コメントへ統合し、`/* [CSS00001] 部品 -> 要素 */`形式を使用して下さい。CSS IDだけの意味不明なコメントを追加してはいけません。
- セレクタリストでは、各セレクタの直前に対応を識別できるコメントを記載し、1つのCSS IDを複数セレクタへ流用してはいけません。
- 同じセレクタでも、ファイル、at-ruleスコープまたは定義位置が異なる規則は別IDにして下さい。
- CSS IDはコメント専用です。DOMの`id`、class、data属性、CSS変数名またはJavaScript取得キーとして使用してはいけません。
- `@import`のみ等のセレクタ0件ファイルはCSS ID 0件を許可します。ファイル別詳細設計と確認結果へ理由を記録して下さい。
- CSS ID導入前に削除済みのCSSへ、新しいCSS IDを後付けしてはいけません。削除ファイルはファイル単位の`DEL`、代替先、削除理由および参照0件で管理して下さい。
- コード確認では、CSS IDの欠落・重複、設計のみ・コードのみ、セレクタ不一致、at-ruleスコープ不一致、セレクタリストのID不足およびMarkdown・JSON不一致を自動検査して0件にして下さい。
- 対象セレクタ集合の網羅性は、ID割当・設計生成と同じ走査結果の件数一致だけで判断しないで下さい。独立したCSS解析結果と、ファイル・ソースSHA・実セレクタ・宣言位置を照合し、通常規則、セレクタリスト、at-rule内部およびkeyframes内部の不足・過剰を0件にして下さい。独立解析で取得できない構文は未確認とし、別の正確な解析または対象ごとの直接確認を行って下さい。
- セレクタ抽出処理を修正した場合は、`@import`・`@charset`・文形式の`@layer`直後の先頭規則、ネストしたat-ruleの先頭規則、およびURL内のセミコロンを含む入力を独立した回帰ケースにし、セレクタとIDの双方が抽出されることを確認して下さい。

## 10. 禁止・注意事項

- 自作CSSでは、単独・複合・子孫・直接子・疑似クラス内を含めて `#id...` セレクタを使用してはいけない。
- 画面固有の表示スタイルは `.cls` + 画面/部品名、共通部品は `.clsCommon` + 部品名で指定する。`.class...` は使用しない。
- カラーCSS以外へ具体的な色値を直接記載してはいけない。既存の直接指定を変更範囲に含める場合は、承認済みカラーCSSへ変数を定義して置き換える。
- カラーCSSの単一import入口を迂回して個別のカラーCSSをimportしてはいけない。
- 同じ責務のCSSを外部CSSとHTML埋め込みCSSへ重複して記載してはいけない。
- CSSファイル名に案件番号、作業番号、`accepted`、`temporary`等の一時状態を表す語を使用してはいけない。
- 空白子孫結合を避けることだけを目的として、子要素・孫要素へ新しいclassを追加してはいけない。トップDOMから固定DOMを `>` と要素名で繋げるかを先に確認する。
- コード確認では、追加・変更したclassの使用箇所数とHTML/CSS/JavaScript参照を確認する。1箇所だけのclassおよびCSSからしか参照されないclassは、必要性を説明できない限り削減する。
- HTMLとJavaScriptで使用している `id...` は削除・改名せず、同じDOMへCSS用classを追加してCSSセレクタを置き換える。
- 変更対象に既存の `#id...` セレクタが含まれる場合は、その変更範囲をclassセレクタへ置き換え、変更CSSに `#id...` を残してはいけない。
- 第三者CSSを直接変更しない。
- 共通CSSを、単一画面の都合だけで変更しない。
- 新規または変更する自作CSSでは空白による子孫結合を使用しない。既存セレクタのclass名だけを変更する場合も、全階層を `>` へ置き換えてDOM構造と照合する。
- 例外は、対象セレクタ、直接子で記述できない理由、DOM生成元、影響範囲およびユーザ承認を確認記録へ残し、自動検査の許可リストへ登録した場合だけ認める。
- コード確認ではCSSセレクタ検査を実行し、変更した自作CSSの未承認空白子孫結合が0件であることを証拠として記録する。
- CSSセレクタ検査では、先頭結合子、セレクタリストの先頭・末尾カンマ、連続カンマなど、ブラウザが無効として破棄するセレクタも0件であることを確認する。
- CSSセレクタ検査は、通常規則だけでなく `@media`、`@supports` 等のネストしたat-rule内を全件対象とし、各at-ruleの先頭セレクタも読み飛ばしてはいけない。検査器を変更した場合は、at-rule直下の先頭へ未承認の空白子孫結合を置いた回帰ケースが検出されることを確認する。
- 既存のid/class名をCSS都合だけでリネームしない。
- 文字サイズ、余白、幅を一括置換しない。
- `!important` は既存競合の原因調査後、他に方法がない場合のみ使用する。

## 11. 参照した主なファイル

- `WebContent/USER/css/importCss.css`
- `WebContent/USER/css/common/clsCommon.css`
- `WebContent/USER/css/common/clsCommonImport.css`
- `WebContent/USER/css/common/class/clsCommonLayout_4.css`
- `WebContent/USER/css/common/class/clsCommonArticleBase.css`
- `WebContent/USER/css/common/class/clsCommonUserList.css`
- `WebContent/USER/css/common/class/clsCommonChatContentsList.css`
- `WebContent/USER/css/main/contents/articlePost.css`
- `WebContent/USER/css/main/contents/articleList.css`
- `WebContent/USER/css/main/login/login.css`
