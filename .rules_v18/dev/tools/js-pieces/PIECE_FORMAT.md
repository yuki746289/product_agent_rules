# JavaScriptピースファイル形式

形式：js-pieces。版：1.0。

<a id="toc"></a>
## 目次

- [正本と出力](#source)
- [構成](#structure)
- [定義と入力](#inputs)
- [配置と生成](#render)
- [参照と失敗条件](#errors)

<a id="source"></a>
## 正本と出力

ファイル全体のピース定義をUTF-8のJSONで保持する。拡張子は.js.pieces.json、参照用の生成MDは.js.pieces.mdとする。MDと出力JSを個別に編集せず、同じJSONから生成する。

全体側の基準配置は .document/v{n}.{m}/02_詳細設計/ピース/js/ とし、製品用は元コードのプロジェクト相対パスを保つ。独立サンプルはサンプル/{案件番号}/で分け、同名の製品正本を上書きしない。JSON内のtarget.pathは実際の出力先を保持する。

<a id="structure"></a>
## 構成

|項目|定義|
|---|---|
|format / formatVersion / language|js-pieces / 1.0 / javascript|
|target|プロジェクト相対の出力path、encoding、lineEnding、finalNewline。encodingはutf-8、lineEndingはLFまたはCRLF、finalNewlineは真偽値|
|references|採用一覧のプロジェクト相対manifestPathとバイト列SHA-256であるmanifestSha256。各ID・版・定義MDを固定する|
|graph|ファイル名name、定義defs、使用箇所pieces、順序付きroots、構成composition、行内引数inlineParameters、分岐接続branchConnections、整列alignment|
|comments|leading / inline / tails。所有する使用箇所または所属キーから、コメントピースの順序付きID列へ対応|
|documentation（任意）|functionsに実装関数pieceId・設計ID・説明・引数の型/説明・戻り値契約を保持。[一覧/確認表の形式](REPORT_FORMAT.md)に従う。旧モデルは不足を未確認として扱う|
|spacing|plans。所有使用箇所ID:入力名をキーに、entitiesとboundariesを定義。トップレベルはFILE:roots|

未使用の任意カテゴリは空配列・空Objectで明示する。任意の実装コード・完成コード・元JSの本文や範囲を生成入力として埋め込まない。

<a id="inputs"></a>
## 定義と入力

定義はid、role、valueを持ち、型type・意味description・所属scope・命名namingCaseを保持できる。bindingは参照の区別（解決済みの同一宣言、外部の固定名等）を保持する。役割はidentifier/private/literal/comment-style/date/meaning/design-ids/hex-mask/regex-pattern/regex-flags/style/statement-boundaryを使用する。値は役割と参照先が許可した型・範囲に限定し、文字列でコードを代用しない。literalはJSONの値をJavaScriptリテラルへ変換する。正規表現のパターン・フラグと通常文字列を区別する。

使用箇所はid、ref、version、slotsと任意のcontinuationを持つ。ref/versionは採用一覧と一致させる。slotsの名前・件数・入力型は参照ピースの許可入力に従い、値は定義ID・子の使用箇所ID・順序付きID列・許可された固定選択とする。continuationは同じ分岐列の後続使用箇所の順序付きID列とし、文の実行順と区別しない。

composition.rulesは構成ID・版・対象idsを対応させる。decompositionsは組合せ使用箇所id・基本構文roots・固定役割を保持し、同じコードを二重出力しない。使用しない定義・組合せも参照上の役割を識別し、未接続の実行対象を隠さない。

<a id="render"></a>
## 配置と生成

rootsとFILE:rootsから順序を展開する。entitiesはidとコメント扱いのcommentを保持し、leading=trueの場合は所有する先行コメントも展開する。省略時は配置表に並べたコメントとの重複を避ける。boundariesはbefore/after・空行規則ref/version・確定countを保持する。先頭と末尾を含め、entitiesがN件なら境界はN+1件を対応させる。構文内の固定境界と外部の空行計画を重複加算しない。

leadingは所有するコードの前、inlineは行末、tailsは指定された所属の終端へ置く。branchConnectionsは前後の節・見出し・固定空白を定義する。inlineParametersは専用条件を満たす使用箇所だけを列挙する。alignment.groupsで規則IDと対象・幅を保持し、assignment/call/argument/subscriptの展開値は同じグループから導出する。

字下げは構文の所属から機械的に付け、ネスト深さごとの別ピースにしない。引用符・括弧・改行・コメント形式・注記位置は採用定義と配置に従う。ピースID注記は安全な所有単位へ出力する。

同じ入力・採用定義・形式と変換器の版から同じバイト列を出す。出力先や原本JSを読み取って不足を補わない。元コードは初回定義と比較検証に使用できるが、展開の入力にはしない。

<a id="errors"></a>
## 参照と失敗条件

生成前にJSON形式、各カテゴリの型、定義/使用箇所IDの一意性、入力の名前・型・許可範囲、子/所有/配置の参照、循環、全ルート、空行境界・整列、採用一覧と定義MDのSHA・版を検証する。未定義・未登録・未対応・版不一致・曖昧な入力を成功としない。

生成物の保存前に承認された出力先と既存ファイルの基準版を照合する。再生成一致・構文確認・設計との対応は必要な動作確認を代替しない。履歴はGit、調査・進捗・検証・旧版との差は案件の管理資料へ記録し、正本JSONと参照MDへ混在させない。
