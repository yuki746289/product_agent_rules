# AI開発ルール（ハーネス）の限界とハイブリッド方式による再現性100%のコード生成

[English version](hybrid_code_generation_en.md) | [Qiita掲載記事](https://qiita.com/qiiChan/items/ee342ed5d49f8e63cb15)

## 1. ハーネスの落とし穴

AIで実装を進めていくと、「AIをより詳細にハーネスしたい。」という考えになっていきます。

その結果、コーディング規約や確認ルールなどが次々と増えていき、気づいてみると、

**「わずか数百行のコードを実装するだけでも半日かかる。」**

といった状態に陥ってしまうことがあります。

AIを使って開発を効率化するはずが、逆にルールによって開発効率が落ちてしまう。

これでは、AIの力が発揮できず、本末転倒です。

## 2. ハーネスの限界

何でそうなるのかと考えた時に、

**「テキストでの命令には限界がある。」**

ということになると思います。

基本設計くらいまでなら、それほど問題はないと思います。

しかし、実装はほぼデジタルな作業なので、それをアナログ的なテキスト命令で制御しようとしても、再現性は担保できません。

これは、数式を日本語で表現する行為に似ていると思います。

例えば、以下の数式があります。

```math
x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}
```

数式であれば、これだけで済みます。

これを全て日本語で表現し、更にその内容が正しいかを日本語で確認するとなると、かなり面倒ですよね。

実装ルールを細かくテキストで定義し、AIに実装・確認させるというのは、これに近いことをやっているのではないでしょうか。

※ハーネスにはツールや検証機構なども含まれますが、今回は特にテキストによる制御について考えます。また、本記事ではAIによる解釈・判断を「アナログ処理」、決定論的なプログラム処理を「デジタル処理」と呼びます。

## 3. 解決策

では、どうするか。

大きく分けて、2つの方法があると思います。

### ① 完全デジタル方式

一つ目は、**完全デジタルでガチガチにコード制御する方法**です。

実装のための実装コードを作成します。

ルールをテキストで定義するのではなく、コードで定義するという考え方です。

ただ、全てをロジック化するとなると、それなりに大変です。

### ② デジタルとテキストのハイブリッド方式

もう一つは、**デジタルとテキストのハイブリッド方式で実装を行う方法**です。

簡単に説明すると、

> コードをブロック単位でサンプルピースとして作成しておき、それをパズルや積み木のように積み上げて実装する。

という方式です。

例えば、関数、変数宣言、if文、for文、コメントなどを、あらかじめピースとして用意しておきます。

AIが行うのは、仕様に合わせて、どのピースを使い、どのように組み合わせるかを考えることです。

組み合わせが決まれば、そこから先はデジタル処理です。

あらかじめサンプルとなるコードピースを作成しておく必要はありますが、コードへの変換は高速で、同じピースの組み合わせ・変換条件であれば、**コード生成の再現性も100%となります。**

また、コードのピースは、自分の好みやコーディング規約に合わせてカスタマイズすることも可能です。

```mermaid
flowchart LR
    subgraph T["従来方式"]
        direction TB
        T1("仕様・開発ルール") --> T2("AI：詳細設計")
        T2 --> T3("AI：コード作成")
        T3 --> T4("コードファイル")
        T4 --> T5("AI：コード確認")
        T5 -->|不備あり| T6("AI：コード修正")
        T6 --> T4
        T5 -->|問題なし| T7("実装完了")
    end

    subgraph H["ハイブリッド方式"]
        direction TB
        H1("仕様・開発ルール") --> H2("AI：詳細設計・ピース化")
        H2 --> H3("ピースコードファイル")
        H3 --> H4("コード自動生成")
        H4 --> H5("コードファイル")
        H5 --> H6("機械検証")
        H6 -->|合格| H7("実装完了")
    end

    T ~~~ H

    classDef ai fill:#30343b,stroke:#5481b5,color:#ffffff;
    classDef digital fill:#303a34,stroke:#519368,color:#ffffff;
    classDef normal fill:#333333,stroke:#999999,color:#ffffff;
    classDef issue fill:#3d3030,stroke:#c76b6b,color:#ffffff;

    class T2,T3,H2 ai;
    class T5,T6 issue;
    class H4,H6 digital;
    class T1,T4,T7,H1,H3,H5,H7 normal;

    style T fill:#292929,stroke:#555555,color:#ffffff;
    style H fill:#292929,stroke:#555555,color:#ffffff;
```

今回は、このハイブリッド方式について説明します。

---

## 4. ピースとは何か

では、具体的にピースとは何か。

例えば、JavaScriptのif文について考えてみます。

同じif文でも、書き方は幾つかありますよね。

**パターン①：ブロックなしの単文if（`js_if_007`）**

```javascript
if(condition)value = 0;
```

**パターン②：複数行のブロックif（`js_if_009`）**

```javascript
if(condition){
  value = 0;
  count++;
}
```

**パターン③：AND条件のif（`js_if_006`）**

```javascript
if(type == 1 &&
   mode == 2){
  value = 0;
}
```

**パターン④：分岐の組み合わせ（`js_if_009`、`js_if_010`、`js_if_011`）**

```javascript
if(conditionA){
  value = 1;
}else if(conditionB){
  value = 2;
}else{
  value = 3;
}
```

※上記は書き方の違いを示す説明例です。実際の選択には各リファレンスの適用条件や優先順位があります。

こういったコードのパターンをあらかじめピースとして登録しておきます。また、各ピースにはIDを割り当てます。

実際に作成したJavaScriptのリファレンスでは、if文について以下のようにID管理しています。

| ピースID | 内容 |
| --- | --- |
| `js_if_001` | 単純代入 |
| `js_if_002` | 関数結果の代入 |
| `js_if_003` | 単行・縦揃え3分岐 |
| `js_if_004` | 複数行の分岐 |
| `js_if_005` | 早期return |
| `js_if_006` | AND条件のif |
| `js_if_007` | ブロックなしの単文if |
| `js_if_008` | 1行のブロックif |
| `js_if_009` | 複数行のブロックif |
| `js_if_010` | else-if節 |
| `js_if_011` | else節 |
| `js_if_012` | 親見出しと分岐見出しを持つ分岐列 |

[実際のif文リファレンス（GitHub）](https://github.com/yuki746289/product_agent_rules/blob/main/.rules_v18/dev/reference/js/1.0/code/ref_js_code_if.md)

もちろん、if文だけではありません。関数、変数宣言、for文、演算子、コメント、空行などについても、同じようにピース化していきます。

どのような書き方をピースとして登録するかは、自分のコーディング規約や好みに合わせて決めればよいと思います。

```mermaid
flowchart TD
    A("if文<br/>js_if_007")
    B("比較式<br/>js_expr_binary_001")
    C("加算代入<br/>js_assign_add_001")
    D("変数参照<br/>js_expr_identifier_001")
    A --> E("ピースを組み合わせる")
    B --> E
    C --> E
    D --> E
    E --> F("if(amount > 0)amountTotal += amount;")
    style A fill:#30343b,stroke:#5481b5,color:#ffffff
    style B fill:#303a34,stroke:#519368,color:#ffffff
    style C fill:#3a352d,stroke:#bf9348,color:#ffffff
    style D fill:#37313e,stroke:#9475b8,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

**コードの書き方をAIに毎回考えさせるのではなく、あらかじめ決めておくという考え方です。**

---

## 5. ピースからどのように実装するか

ピースからコードを実装するために、以下の2種類のファイルを用意します。

- **ピースリファレンスファイル**：使用できるピースの定義
- **ピースコードファイル**：使用するピースと、その組み合わせを記述したもの

この2つのファイルを基に、変換プログラムによってコードを作成します。

### 5.1 ピースリファレンスファイル

例えば、以下のif文を実装するとします。

```javascript
if(amount > 0)amountTotal += amount;
```

この場合、使用するif文のピースは`js_if_007`になります。

リファレンスには、以下のような形式が定義されています。

```text
if(<conditionPiece>)<statementPiece>
```

このピースに必要な情報は、条件式と実行文です。

| 項目 | 展開後の内容 |
| --- | --- |
| conditionPiece | `amount > 0` |
| statementPiece | `amountTotal += amount;` |

ただし、条件式や実行文についても、直接コードを記述するのではなく、更に細かなピースを組み合わせて表現します。

積み木の中に、更に小さな積み木があるようなイメージです。

### 5.2 ピースコードファイル

では、どのピースを使用するのか。その情報を保存するのがピースコードファイルです。

実際のピースコードファイルから、先ほどのif文に該当する部分を抜粋します。

```json
{
  "id": "SIf",
  "ref": "js_if_007",
  "version": "draft-3",
  "slots": {
    "conditionPiece": "EPositive",
    "statementPiece": "SAdd"
  }
}
```

| 項目 | 内容 |
| --- | --- |
| `id` | この使用箇所のID |
| `ref` | 使用するリファレンスのID |
| `version` | リファレンスの版 |
| `slots` | 子ピースや定義への参照など、組み立てに必要な情報 |

この例では、条件式に`EPositive`、実行文に`SAdd`というピースを使用しています。

条件式の`EPositive`についても、以下のように定義しています。

```json
{
  "id": "EPositive",
  "ref": "js_expr_binary_001",
  "version": "draft-3",
  "slots": {
    "leftPiece": "EAmount",
    "operatorPiece": "OGreater",
    "rightPiece": "EZero"
  }
}
```

これらを展開すると、`amount > 0`という式になります。

このように、各ピースをIDで接続していきます。

### 5.3 ピースからコードへの変換

```mermaid
flowchart TD
    A("SIf：if文") -->|条件式| B("EPositive：二項式")
    A -->|実行文| C("SAdd：式文")
    B --> D("EAmount：amount")
    B --> E("OGreater：大なり演算子")
    B --> F("EZero：0")
    C --> G("EAdd：加算代入")
    C --> H("End：セミコロン")
    G --> I("ETotal：amountTotal")
    G --> D
    style A fill:#30343b,stroke:#5481b5,color:#ffffff
    style B fill:#3a352d,stroke:#bf9348,color:#ffffff
    style C fill:#303a34,stroke:#519368,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

ピースの組み合わせが決まっているので、あとはプログラムで展開していくだけです。

```javascript
if(amount > 0)amountTotal += amount;
```

ここにAIの判断は入りません。

なお、未登録・未対応のピースはエラーとし、AIが勝手にコードを補完することは認めません。不足しているピースや変換処理は別途追加します。

### 5.4 詳細設計と実装

では、ピースコードファイルはいつ作成するのか。

今回の開発ルールでは、詳細設計の段階で実装に必要な情報を確定させます。例えば、以下のような情報です。

- 使用するピースのID
- 関数名・変数名
- 条件式や演算子
- 処理の順序
- コメントの内容
- 空行の位置

既存コードを修正する場合は、新規仕様をどのようにピース化し、現行のピースコードファイルにどう当てはめるかをAIが考えます。変更しない部分まで作り直す必要はありません。

**ここまでがAIによるアナログ処理です。**

それ以降のピースの更新やコードへの変換は、プログラムによるデジタル処理となります。

```mermaid
flowchart TD
    A("新規仕様・変更仕様") --> B
    R("ピースリファレンス") --> B
    E("現行ピースコード") --> B
    subgraph Analog[アナログ処理：AI]
        B("詳細設計") --> C("ピース・更新内容の確定")
    end
    C --> D
    E --> D
    subgraph Digital[デジタル処理：プログラム]
        D("ピースコードの生成・更新") --> F("コードへの変換")
        R --> F
        F --> G("機械検証")
    end
    G --> H("必要な動作確認")
    classDef analog fill:#30343b,stroke:#5481b5,color:#ffffff
    classDef digital fill:#303a34,stroke:#519368,color:#ffffff
    class B,C analog
    class D,F,G digital

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
    style Analog fill:#292929,stroke:#555555,color:#ffffff;
    style Digital fill:#292929,stroke:#555555,color:#ffffff;
```

詳細設計で実装に必要な情報が決まっているので、実装時にAIが再びコードの書き方を考える必要はありません。

---

## 6. サンプルコード

では、実際に関数全体をピース化したサンプルを見ていきます。

今回は、金額の配列から正数のみを合計する関数を使用します。

```text
入力：[100, -50, 200, 0, 300]
出力：600
```

サンプルは、[開発ルールリポジトリのv18](https://github.com/yuki746289/product_agent_rules/tree/main/.rules_v18/dev/examples/pieces-js)に登録しています。

### 6.1 ピースリファレンスファイル

ピースリファレンスファイルは、Markdown形式（.md）で保存しています。

JavaScriptについては、関数、条件分岐、繰り返し、コメントなど、種類ごとにファイルを分けています。

| ファイル | 内容 |
| --- | --- |
| `ref_js_code_function.md` | 関数 |
| `ref_js_code_if.md` | 条件分岐 |
| `ref_js_code_loop.md` | 繰り返し |
| `ref_js_code_assign.md` | 代入 |
| `ref_js_code_expression.md` | 式・演算 |
| `ref_js_comment.md` | コメント |
| `ref_js_naming.md` | 命名規則 |
| `ref_js_layout_blank_lines.md` | 空行 |
| `ref_js_layout_alignment.md` | 整列 |

現在のJavaScript用リファレンスでは、採用集合1.7として259個のIDを管理しています（45ファイル）。

※全IDがコード変換に対応しているという意味ではありません。

[JavaScriptピースリファレンス（GitHub）](https://github.com/yuki746289/product_agent_rules/tree/main/.rules_v18/dev/reference/js)

### 6.2 ピースコードファイル

ピースコードファイルは、JSON形式で保存しています。

今回のサンプルでは、以下のファイルになります。

```text
selectPositiveAmountTotal.js.pieces.json
```

ファイル全体では、以下のような情報を管理しています。

| 項目 | 内容 |
| --- | --- |
| `target` | 出力先・文字コード・改行コード |
| `references` | 使用するリファレンス・バージョン・SHA-256 |
| `graph.defs` | 関数名・変数名・値など |
| `graph.pieces` | 使用するピース・接続情報 |
| `graph.roots` | ファイル全体の構成 |
| `comments` | コメントの配置 |
| `spacing` | 空行の配置 |
| `documentation` | 関数の説明・引数・戻り値 |

例えば、関数全体の構成は以下のように定義しています。

```json
{
  "id": "Function",
  "ref": "js_function_001",
  "version": "draft-3",
  "slots": {
    "parameterPieceList": [
      "Parameter"
    ],
    "statementPieceList": [
      "SInit",
      "SFor",
      "SReturn"
    ]
  }
}
```

処理の構成としては、初期化、金額集計、結果返却の3つになります。

```mermaid
flowchart TD
    A("Function：正数金額合計取得") --> P("Parameter：金額配列")
    A --> B("SInit：初期化")
    A --> C("SFor：金額集計")
    A --> D("SReturn：結果返却")
    C --> E("SAmount：金額取得")
    C --> F("SIf：正数判定")
    F --> G("EPositive：条件式")
    F --> H("SAdd：加算処理")
    style A fill:#30343b,stroke:#5481b5,color:#ffffff
    style C fill:#303a34,stroke:#519368,color:#ffffff
    style F fill:#3a352d,stroke:#bf9348,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

第5章で説明したif文も、この関数を構成するピースの一部ということになります。

また、例えば「金額が正数の場合」というコメントも、次のようなピースで管理しています。

```json
{
  "id": "CPositive",
  "ref": "js_comment_condition_001",
  "version": "draft-1",
  "slots": {
    "conditionMeaningRef": "DPositiveMeaning"
  }
}
```

`DPositiveMeaning`の値は「金額が正数」です。コメントのリファレンスと所属情報を基に、if文の前に`//金額が正数の場合`が生成されます。

ピースコードファイルの全文は長くなるため、以下のGitHubに掲載しています。

[selectPositiveAmountTotal.js.pieces.json](https://github.com/yuki746289/product_agent_rules/blob/main/.rules_v18/dev/examples/pieces-js/selectPositiveAmountTotal.js.pieces.json)

※掲載しているJSONは実際のファイルからの抜粋です。単独で実行可能な完全なファイルではありません。

### 6.3 コードファイル

ピースリファレンスファイルとピースコードファイルを基に、変換プログラムによってコードを作成します。

以下が、今回のサンプルに対応するJavaScriptです。

※読みやすさのため、ピースIDの注記のみ省略しています。

```javascript
/////////////////////////////////////////////////////////////////////
//
//  正数金額合計取得
//
/////////////////////////////////////////////////////////////////////
let selectPositiveAmountTotal = function(
    listAmount
){


  /////////////////////////////////////////////////////////////////////
  //  初期化
  /////////////////////////////////////////////////////////////////////

  //合計金額初期化
  let amountTotal = 0;


  /////////////////////////////////////////////////////////////////////
  //  金額集計
  /////////////////////////////////////////////////////////////////////

  //金額一覧を先頭から順に処理
  for(let i = 0; i < listAmount.length; i++){
    //金額取得
    let amount = listAmount[i];
    //金額が正数の場合
    if(amount > 0)amountTotal += amount;
  }


  /////////////////////////////////////////////////////////////////////
  //  結果返却
  /////////////////////////////////////////////////////////////////////

  //合計金額返却
  return amountTotal;
};
```

見ていただくと分かると思いますが、処理だけでなく、コメントや空行なども含めてコードを作成しています。

これらもピースコードファイルで管理しているので、AIがコメントの書式や空行の位置を実装時に考える必要はありません。

[selectPositiveAmountTotal.js（注記を含むコード全文）](https://github.com/yuki746289/product_agent_rules/blob/main/.rules_v18/dev/examples/pieces-js/selectPositiveAmountTotal.js)

### 6.4 ファイルの保存形式

今回使用しているファイルの関係をまとめると、以下のようになります。

| ファイル | 形式 | 内容 |
| --- | --- | --- |
| ピースリファレンスファイル | MD | ピースの定義 |
| ピースコードファイル | JSON（`.js.pieces.json`） | 実装に必要な情報 |
| ピースコード参照ファイル | MD（`.js.pieces.md`） | 人間が確認するための資料 |
| コードファイル | JS | 自動生成したコード |

```mermaid
flowchart TD
    A("ピースリファレンスファイル（MD）") --> C
    B("ピースコードファイル（JSON）") --> C
    C("コード変換プログラム") --> D("コードファイル（JS）")
    C --> E("ピースコード参照ファイル（MD）")
    style B fill:#30343b,stroke:#5481b5,color:#ffffff
    style C fill:#303a34,stroke:#519368,color:#ffffff

    classDef default fill:#333333,stroke:#999999,color:#ffffff;
```

ピースコードファイル（JSON）を実装の正本とし、コードファイルと参照用のMDファイルは、そこから自動生成します。

コードを修正したい場合も、JavaScriptを直接修正するのではなく、ピースコードファイル側を修正します。変換そのものに問題があれば、リファレンスや変換器を修正して再生成します。

### 6.5 コードの変換プログラム

変換プログラムについても、開発ルールと一緒にGitHubへ登録しています。

開発ルールv18を取り込み先プロジェクトの`.rules`として配置し、プロジェクトのルートから以下のように実行できます。

```bash
node .rules/dev/tools/js-pieces/js-pieces.cjs generate \
  --root . \
  --model .rules/dev/examples/pieces-js/selectPositiveAmountTotal.js.pieces.json \
  --out-dir generated-sample
```

実行環境はNode.js 24です。出力先には既存の成果物を上書きしない新しいディレクトリを指定します。

ピースリファレンス、ピースコードファイル、変換プログラム、出力設定、必要な実行条件が同じであれば、何度実行しても同じコードになります。

**コード生成の再現性は100%です。**

もちろん、AIが作成したピースの組み合わせ自体が正しいか、製品が仕様どおりに動作するかについては、別途確認する必要があります。

v18では、コードや参照資料だけでなく、関数一覧・変更一覧・確認表・最終集約表を生成する仕組みも用意しています。配布時の汎用試験は44項目合格（失敗・スキップ0）と記録しています。これは変換器・配布物の確認であり、製品の動作保証とは別です。

- [開発ルールリポジトリ](https://github.com/yuki746289/product_agent_rules)
- [開発ルール v18](https://github.com/yuki746289/product_agent_rules/tree/main/.rules_v18)
- [ピースコードファイル形式仕様](https://github.com/yuki746289/product_agent_rules/blob/main/.rules_v18/dev/tools/js-pieces/PIECE_FORMAT.md)
- [JavaScriptピース変換プログラム](https://github.com/yuki746289/product_agent_rules/tree/main/.rules_v18/dev/tools/js-pieces)
- [v18の変更内容・確認結果](https://github.com/yuki746289/product_agent_rules/blob/main/修正_v18.md)

---

## 7. まとめ

今回、デジタルとテキストのハイブリッド方式でコードを実装する仕組みを作成しました。

実際の開発環境では、既存の全JavaScriptファイルについてピースコードファイルを作成しています。

あらかじめピースリファレンスや変換プログラムを作成する必要があるので、初期構築にはそれなりに時間がかかります。ただ、一度作成してしまえば、他の開発でも使い回すことができます。

もちろん、詳細設計の段階で使用するピースや組み合わせを決める必要があるので、詳細設計にはそれなりに時間がかかります。

ただ、それを踏まえても、今回の方式には大きく2つのメリットがあると考えています。

- **従来のように全てをテキスト命令で管理する場合に比べ、実装・コード確認を劇的に速くできる。**
- **同一のピースコードファイル、リファレンス、変換器、出力設定、実行条件であれば、コード生成の再現性100%を担保できる。**

同じピースから同じコードが生成されるのであれば、変換器で保証できる部分について、AIに毎回同じ確認をさせる必要はないですよね。

詳細設計に時間をかけても、その後の実装や確認にかかる時間を大幅に削減できるというのが、この方式のメリットだと思います。

開発全体で具体的にどのくらい時間を削減できるのかについては、今後、詳細設計やピースの更新時間も含めて評価したいと考えています。

AIに対して、より詳細なルールを定義していくという方法もあると思います。

ただ、そもそもAIにやらせる必要のない作業まで、AIにやらせていないかという視点も必要なのではないでしょうか。

**AIが得意な作業はAIに任せ、デジタル処理で対応できる作業はプログラムに任せる。**

今回はコードの実装についてハイブリッド化しましたが、他の開発工程についても同じ考え方が適用できるのではないかと思っています。

---

### 関連技術・参考資料

構造化されたデータからコードを生成するという考え方自体は、DSLやモデル駆動開発など、以前からあるものです。今回の取り組みは、それをAI駆動開発におけるルール遵守や確認時間の削減に応用したものと考えています。

- [Leveraging LLMs for Multi-File DSL Code Generation: An Industrial Case Study](https://arxiv.org/abs/2604.24678)
- [GitHub Spec Kit](https://github.github.com/spec-kit/)
