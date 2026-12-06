# JavaScript モジュール構文リファレンス

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [名前付きimport](#js_import_named_001)
- [importの名前対応](#js_import_binding_001)
- [名前付きexport](#js_export_named_001)

<a id="contract"></a>
## 共通条件

ファイル直下の名前付きimportと名前付きexportに適用する。js_file_001のトップレベル列へ接続し、関数・クラス・制御構文の内部へ置かない。

外部名と局所名は別の定義とし、命名規則js_name_035へ対応付ける。モジュール名は設計で固定した文字列値、名前は登録済み識別子、項目は登録済み子ピースの順序付きリストで指定する。コード文字列を入力しない。

default import、namespace import、再export、export名の変更、import属性、TypeScript専用構文は対象外。生成時はモジュールとして構文だけを確認し、読込み・実行は行わない。

<a id="js_import_named_001"></a>
## js_import_named_001 名前付きimport

- 版：draft-1。
- 許可入力：空でないモジュール文字列定義と、1件以上の名前の参照またはjs_import_binding_001。asなしの項目は外部名と局所名が同じ識別子の参照で表す。
- 固定部分：import、波括弧、項目間のカンマと1空白、from、引用符、文末。
- 同じ局所名を重複して取り込まない。項目数による改行は行わない。

```text
import {<importSpecifierPieceList>} from <moduleDataRef>;
```

<a id="js_import_binding_001"></a>
## js_import_binding_001 importの名前対応

- 版：draft-1。
- 許可入力：外部の公開名の定義と、ファイル内で使用する局所名の定義。
- 固定部分：外部名、1空白、as、1空白、局所名。
- 両名が同じ場合もasを明示できる。外部名を局所命名規則で変更しない。

```text
<externalNameRef> as <localNameRef>
```

<a id="js_export_named_001"></a>
## js_export_named_001 名前付きexport

- 版：draft-1。
- 許可入力：ファイル直下で宣言またはimportした局所名の参照列。0件を許可する。
- 固定部分：export、波括弧、項目間のカンマと1空白、文末。
- 公開する局所名を重複させず、存在しない局所名を公開しない。

```text
export {<exportNamePieceList>};
```
