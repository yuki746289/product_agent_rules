# JavaScript API通信クラス構成リファレンス

版：draft-1。

<a id="toc"></a>
## 目次

- [共通条件](#contract)
- [js_structure_server_001 API通信クラスの全体構成](#js_structure_server_001)
- [js_structure_server_002 API通信の直接委譲](#js_structure_server_002)
- [js_structure_server_003 アップロードの委譲](#js_structure_server_003)
- [js_structure_server_004 ダウンロードの委譲](#js_structure_server_004)

<a id="contract"></a>
## 共通条件

ClassServerの通信委譲に適用する。通信API自体の実装はライブラリ側、業務引数からのリクエスト作成と結果処理はAPI操作クラス側の契約とする。

構成欄は[種類選択と構成の入力契約](ref_js_structure.md#composition)による。各欄を実装ピースの使用箇所IDへ対応付ける。名称・式・コメント本文の自由入力欄にはしない。空行・内部整列・コード内のID注記は同書の[配置](ref_js_structure.md#layout)を適用する。

<a id="js_structure_server_001"></a>
## js_structure_server_001 API通信クラスの全体構成

- 版：draft-2。
- 許可入力：依存ライブラリ、公開接続情報、constructor、機能分類とAPI委譲メソッドの定義。
- 固定部分：ヘッダー・機能分類別一覧→フィールド→constructor→一覧と同じ機能分類のAPI委譲メソッド。

```text
<headerAndGroupedIndexPieces>
<classPiece: dependencyFields → connectionFields → constructor → groupedApiMethods>
```

接続情報の公開フィールドは[js_field_003](../code/ref_js_code_class.md#js_field_003)を選ぶ。constructorは依存保持→通信ライブラリ設定→接続情報取得→ルートURL生成の順。URLのプロトコル・ホスト・コンテキスト、要求／応答形式、運用モードは値と外部契約として定義し、固定の本番URLや環境値を補わない。constructor・メソッド終端は}。

API委譲はPOST用[js_structure_server_002](#js_structure_server_002)、アップロード用[js_structure_server_003](#js_structure_server_003)、ダウンロード用[js_structure_server_004](#js_structure_server_004)を契約から選ぶ。機能分類を越えて末尾へ追加せず、一覧の定義と対応する区画へ配置する。

[目次へ戻る](#toc)

<a id="js_structure_server_002"></a>
## js_structure_server_002 API通信の直接委譲

- 許可入力：公開メソッド定義、受け手、ルートURL、APIパス、同期非同期の真偽値、要求・キャッシュ指定・キャッシュキーの引数定義。
- 固定部分：通常の短いメソッド説明→定義→通信呼出しを直接return。API呼出しの引数はURL、同期非同期、要求、キャッシュ指定、キャッシュキーの順。

```text
<methodDescriptionPiece>
<methodDefinitionRef>(<requestParameter>, <cacheParameter>, <cacheKeyParameter>){
  return <transportReceiver>.ajaxPost(<rootUrl> + <endpoint>, <asyncValue>, <requestRef>, <cacheRef>, <cacheKeyRef>);
}
```

このテンプレートは[js_method_001](../code/ref_js_code_class.md#js_method_001)・通常引数列・return・呼出し・アクセス・加算の子ピースから構成する。欄の名称は設計定義であり、任意の式文字列ではない。実際の固定API名ajaxPostは呼出先契約へ対応付ける。

定義引数と呼出し引数はそれぞれ1行。メソッド内部に処理コメント・見出し・URLや戻り値の一時変数を追加しない。本文の前後は[js_blank_101](../ref_js_layout_blank_lines.md#js_blank_101)・[js_blank_013](../ref_js_layout_blank_lines.md#js_blank_013)で0空行。説明と定義も0空行。外側の分類見出し・メソッド間は採用空行IDで固定する。

同期はfalse、非同期はtrueを、通信契約の完了方式から選ぶ。Asyncという名前だけで値・返却時点を推定しない。キャッシュ指定とキーは対応する引数から渡し、呼出元のfalseを省略値へ変えない。URL・キャッシュ引数・API名・戻り値の契約が違う呼出しへ本形式を転用しない。

構成例：selectSampleの要求・キャッシュ指定・キーを受け取り、同じ定義に対応するselectSampleのAPIパスへ直接委譲する。説明・引数一覧・実定義は同じ関数定義を参照する。

[目次へ戻る](#toc)



<a id="js_structure_server_003"></a>
## js_structure_server_003 アップロードの委譲

- 版：draft-1。
- 許可入力：要求、完了callback、進捗callback、転送URLと受け手の契約。
- 固定部分：メソッド説明→3引数の公開定義→ajaxUploadの直接return。

```text
<methodDescriptionPiece>
<methodDefinitionRef>(<requestParameter>, <completionParameter>, <progressParameter>){
  return <transportReceiver>.ajaxUpload(<rootUrl> + <endpoint>, false, <requestRef>, <completionRef>, <progressRef>);
}
```

定義と呼出しの引数は1行。本文先頭・末尾は0空行。通常メソッド・引数列・return・呼出し・加算を構文の子とし、URLの文字列は二重引用符。callbackの役割と引数・回数・完了条件は[分割アップロード](ref_js_structure_library_transport.md#js_structure_transport_003)と対応させる。

完了・進捗をキャッシュ指定・キャッシュキーとして扱わない。メソッドの直接returnと転送完了callbackは別の通知であり、同期のboolean成功を独自に返さない。構成例：要求とcallback／progressを、uploadFileのURLと同期指定falseに続けて渡す。

<a id="js_structure_server_004"></a>
## js_structure_server_004 ダウンロードの委譲

- 版：draft-1。
- 許可入力：要求、既存互換引数2件、URL、転送方式、受け手の返却契約。
- 固定部分：メソッド説明→3引数の公開定義→ajaxDownloadの直接return。同期非同期指定はtrue。

```text
<methodDescriptionPiece>
<methodDefinitionRef>(<requestParameter>, <compatibilityParameter1>, <compatibilityParameter2>){
  return <transportReceiver>.ajaxDownload(<rootUrl> + <endpoint>, true, <requestRef>, <compatibilityRef1>, <compatibilityRef2>);
}
```

通常メソッド・引数列・return・呼出し・加算の子で構成する。定義・呼出しの引数は1行、本文先頭・末尾は0空行。互換引数は既存公開契約として所属・値・転送先で使用されないことを定義し、不要と推測して引数個数や順序を変更しない。呼出元が省略する場合と明示的に値を渡す場合も契約へ対応付ける。

受け手の公開宣言引数はURL・同期非同期・要求の3件で、後続2件は同受け手で使用されない。下位の返却Objectのblは現行では処理末尾の固定値であり、HTTP成功・ファイル受信完了として扱わない。呼出元が別形式のJSON応答を期待する場合は、既知の例外を再現する契約か、確定済みの専用返却方式かを設計に明示する。正常完了を推測して補わない。構成例：downloadFileをURLへ加えて、要求と既存互換引数を同じ順で渡す。

[目次へ戻る](#toc)
