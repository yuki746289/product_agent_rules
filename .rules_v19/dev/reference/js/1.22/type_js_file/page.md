# page（HTML呼び出し） 専用ピース

このファイルは分類専用のピース定義です。他の分類からは参照しません。共通ピースは各版の共通MDにあります。

<a id="js_structure_page_001"></a>
## js_structure_page_001 画面ファイルの全体構成

- 許可入力：画面定義、load、クラス・状態宣言、イベント設定、初期化、業務処理、画面遷移とパラメタ取得の関数。
- 固定部分：ヘッダー・分類別一覧→load→class and variable→function区画のsetEvent→初期化群→業務処理群→リンク／パラメタ群。

```text
<headerAndGroupedIndexPieces>
<loadPiece>
<classAndStateDeclarationPieces>
<functionSection: setEvent → initializationFunctions → businessFunctions → linkAndParameterFunctions>
```

[js_file_screen_001](../code/ref_js_code_file.md#js_file_screen_001)を構文の根として使用する。業務処理・リンク等がない画面は、その役割の定義を0件に固定する。loadは[js_event_load_001](../code/ref_js_code_event.md#js_event_load_001)のload→読込関数、読込完了callback内のinit→setEvent順を維持する。新規の文字列は二重引用符とする。

イベント登録はsetEventへ集め、内部空行は[js_blank_010](../ref_js_layout_blank_lines.md#js_blank_010)。loadと読込後初期化callbackの先頭は[js_blank_011](../ref_js_layout_blank_lines.md#js_blank_011)。それ以外の入れ子関数に一律適用しない。

構成例：aboutSiteは業務・リンク群0件の画面、loginは認証処理と遷移処理を持つ画面として、同じ区画順に対応付ける。

[目次へ戻る](#toc)


<a id="js_structure_page_002"></a>
## js_structure_page_002 クラス生成と画面初期化

- 許可入力：必要クラスの依存順、ライブラリObjectのキー、画面共通処理、初期表示・データ取得・位置初期化の処理定義。
- 固定部分：ライブラリ生成→ライブラリObject作成→ClassServer→ClassServerMethod→共通・機能クラス→画面初期化処理。

生成は宣言・代入・new・Objectの子ピースを使用する。ライブラリObjectの局所名はmap系、固定キーは受け手の契約と一致させる。生成したインスタンスを複数の依存先へ渡す場合は、同じ定義参照を渡す。用途のない機能クラスや子クラスを画面で直接生成しない。生成順を変えず、必要なクラスだけを依存契約から選ぶ。

初期表示・認証状態・初期データ・位置等の詳細な処理順は仕様の段階として確定する。initPosition等の役割が不要なら0件。呼出し説明・見出し・空行は各段階の登録規則へ対応付け、実装時に追加しない。

構成例：ライブラリ6インスタンスをmapClassLibにまとめ、同じObjectを通信・操作・共通クラスへ渡してから画面初期化を行う。

[目次へ戻る](#toc)


<a id="js_structure_page_003"></a>
## js_structure_page_003 事前初期化と通常初期化

- 版：draft-1。
- 種別：既存の宣言・関数・呼出し・イベント・コメントを組み合わせる構成ID。

### 選択条件

通常のload後の初期化より前に外部通知の受付状態・保留先が必要で、依存ライブラリを使わない準備と通常初期化を分ける画面で選ぶ。通常画面には[js_structure_page_001](../../1.0/structure/ref_js_structure_page.md#js_structure_page_001)を適用する。

### 構成・順序

|役割|定義する内容|
|---|---|
|先頭情報|ファイル名・更新情報・分類別メソッド一覧|
|受付用の宣言|受付状態・保留通知・期限管理など、通常初期化より前に必要な変数の宣言。データの初期値は専用の初期化関数で設定|
|期限計測|仕様の起点がJS実行時点なら、専用の計測初期化関数を定義して同期呼出し。通知先の関数が後で定義される場合は、実行時に解決するコールバックを渡す|
|イベント登録|loadで通常の依存読込を開始。先行イベントでpre_initを呼ぶ。使用するイベント・状態・既に通知済みの場合の扱いを設計で固定|
|既存の宣言・関数|既存のclass and variable、setEvent、初期化群、業務処理群の順序を保持|

事前初期化は一度だけ実行し、期限切れなどで既に失敗した状態や先に保留した通知を初期値で上書きしない。未初期化のライブラリを呼ばない。通常のクラス生成・共通初期化は[js_structure_page_002](../../1.0/structure/ref_js_structure_page.md#js_structure_page_002)の依存順を維持する。

### 固定する契約

- 初期化前・準備中・準備完了・失敗の判定と、通常の認証処理中状態との関係。
- 先行イベントと外部通知の前後関係、依存読込の成功・失敗、期限到達・遅延通知・重複通知の扱い。
- 完了・失敗時のタイマーと保留参照の解放、失敗後の再開条件。
- 対象関数名・使用箇所ID、通常初期化との責務、[分離理由の補足](../../1.8/ref_js_comment_function_reason.md#js_comment_function_reason_001)。

この用途では、受付用変数だけを共通クラス生成後のinitへ集約する条件より本構成を優先する。その他の画面状態の初期化位置は変えない。イベントを登録しただけで依存ライブラリの準備完了と判定しない。

graph.composition.rulesのidsとrolesで、ファイル根・受付用宣言・期限計測・先行イベント・通常読込・事前初期化・完了／失敗処理を実際のピースへ対応付ける。構文・コメント・空行・整列は既存の登録済みピースを使い、自由コードや未登録のテンプレートで補完しない。

[目次へ戻る](#toc)


<a id="js_event_ajax_001"></a>

## js_event_ajax_001 記事JSON取得のajax

- 版：draft-2。

- 許可入力：式Eのurl、有限数のtimeout、関数参照のsuccess、js_function_001のerror。
- 固定部分：$.ajaxと7キー、GET、true、json、キー順。

```text
$.ajax({
  type : "GET",
  url : <urlPiece>,
  async : true,
  dataType : "json",
  timeout : <timeoutDataRef>,
  success : <successPiece>,
  error : <errorPiece>
});
```

ClassBlog固有のAPI利用構造。認証ヘッダーを送らない前提を詳細設計で保持。新たなキー追加は本ピースの修正版。

サンプル：

```javascript
$.ajax({
      type     : "GET",
      url      : url,
      async    : true,    //true:非同期
      dataType : "json",
      timeout  : 10000,   //10秒
      success  : tempSuccess,
      error    : function(){
        // [L40203] 取得失敗時は囲みは空のまま
      }
    })
```

[目次へ戻る](#toc)


<a id="js_event_bind_001"></a>

## js_event_bind_001 thisTempで束縛

- 版：draft-2。

- 許可入力：同じ通常関数の定義参照、thisの所属。
- 固定部分：bind、thisTemp : this、代入元と先が同じ関数。

```text
<functionRef> = <functionRef>.bind({thisTemp : this});
```

ClassBlog/ClassFileOperation/ClassLibTimeに出現。アローへの置換は許可しない。

サンプル：

```javascript
tempSuccess = tempSuccess.bind({thisTemp : this});
```

[目次へ戻る](#toc)


<a id="js_event_delegate_001"></a>

## js_event_delegate_001 委譲イベント登録

- 版：draft-3。

- 許可入力：イベント名とselectorの設計文字列、複数行のjs_function_001または単行のjs_function_005。
- 固定部分：$(document).on、引数順。

```text
$(document).on(<eventDataRef>, <selectorDataRef>, <callbackPiece>);
```

loginのclick登録。外部API契約の型を持つ合成で、呼出し構文の正本は式E。

サンプル：

```javascript
$(document).on('click', '#idLoginReturn'     , function(){returnLogin();})
```

[目次へ戻る](#toc)


<a id="js_event_dom_001"></a>

## js_event_dom_001 DOM連鎖操作

- 版：draft-2。

- 許可入力：$呼出しまたはDOM子ピース、依存定義にあるメソッド、式E引数列。
- 固定部分：受け手→メンバー→呼出しの接続順。

```text
<domReceiverPiece>.<methodDefinitionRef>(<argumentPieceList>)
```

DOMメソッドはchildren/eq/css/prop/val/html/find/on/removeから選ぶ。任意のメソッド名をコード文字列で渡さない。連鎖は本ピースを再帰合成。

サンプル：

```javascript
$("#idBoxLogin")
```

[目次へ戻る](#toc)


<a id="js_event_file_read_001"></a>

## js_event_file_read_001 Promiseによるテキスト読込

- 版：draft-2。

- 許可入力：js_function_001のonload、式Eのfile。reader等の定義名を設計参照へ置換可。
- 固定部分：Promise生成→FileReader生成→onload登録→readAsTextの順。

```text
new Promise(function(resolve, reject){
  let reader = new FileReader();
  reader.onload = <onloadFunctionPiece>;
  reader.readAsText(<filePiece>);
})
```

onload内の結果設定・resolve、後続thenは子ピースで確定する。本ピースは失敗経路を含まない。

サンプル：

```javascript
new Promise(function(resolve, reject) {
      //FileReaderの作成
      let reader = new FileReader();
      //読込終了後の処理
      reader.onload = function(e){
        //値取得
        aryResult["text" ] = reader.result;
        aryResult["state"] = "success";
        //戻り値
        resolve(aryResult);
      }
      //テキスト形式で読み込む
      reader.readAsText(file);
    })
```

[目次へ戻る](#toc)


<a id="js_event_load_001"></a>

## js_event_load_001 画面load・読込後初期化

- 版：draft-3。

- 許可入力：イベント引数・初期化関数・イベント設定関数・読込関数を、同じ役割の設計済み定義へ置換可。
- 固定部分：load→callback生成→importJs、callback内のinit→setEvent。

```text
window.addEventListener("load", (e) => {
  let callback = function(){
    init();
    setEvent();
  }
  importJs(callback);
});
```

aboutSite/login共通。通常関数とアローの配置を維持。既存コメントCを別途接続。

サンプル：

```javascript
window.addEventListener("load", (e) => {
    //初期化
    let callback = function(){
      //初期化
      init();
      //イベント設定
      setEvent();
    }
    //javascript読み込み
    importJs(callback);
  })
```

[目次へ戻る](#toc)

