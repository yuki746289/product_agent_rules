# JavaScript イベント・API利用の組合せリファレンス

<a id="toc"></a>

## 目次

- [共通条件](#contract)
- [js_event_load_001 画面load・読込後初期化](#js_event_load_001)
- [js_event_delegate_001 委譲イベント登録](#js_event_delegate_001)
- [js_event_dom_001 DOM連鎖操作](#js_event_dom_001)
- [js_event_bind_001 thisTempで束縛](#js_event_bind_001)
- [js_event_ajax_001 記事JSON取得のajax](#js_event_ajax_001)
- [js_event_file_read_001 Promiseによるテキスト読込](#js_event_file_read_001)

<a id="contract"></a>

## 共通条件

版：draft-3。

許可入力は設計定義または登録済み子ピースの参照とする。式E・文S等の集合、リストの接続規則は[ファイル構成リファレンス](ref_js_code_file.md#grammar)を正本とする。自由なコード文字列やコメント本文を渡して未対応構文を吸収しない。

関数内ネストの字下げ、ブロック上下の空行は管理外。内部の整列は保持する。コメントCは対応箇所へ接続し、例で省略されていることをコメント不要の判断に使わない。

本書は基本構文に用途上の制約を追加する組合せ。通常関数とアロー、thisの束縛、Promiseの完了通知、APIの引数順を維持する。サンプルを丸ごと自由入力する用途ピースは作らない。

内部の横方向の整列は[内部整列リファレンス](../ref_js_layout_alignment.md)の登録IDから選ぶ。選択した境界に限って基本書式へ空白を補い、固定記号・評価順・子ピースの改行位置は変えない。列番号や空白数を自由入力しない。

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
