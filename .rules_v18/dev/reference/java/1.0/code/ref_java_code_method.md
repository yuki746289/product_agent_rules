# Java methodリファレンス

## 目次

- [java_parameter_001](#java_parameter_001)
- [java_method_001](#java_method_001)
- [java_constructor_001](#java_constructor_001)
- [java_websocket_delegate_001](#java_websocket_delegate_001)
- [java_variable_001](#java_variable_001)
- [java_annotation_001](#java_annotation_001)
- [java_annotation_pair_001](#java_annotation_pair_001)

<a id="java_parameter_001"></a>
## java_parameter_001

版：1.0。用途：型付き引数。可変長は末尾のみ。

```text
<annotations><final><type><varargs> <name>
```

|許可入力|型・選択|
|---|---|
|type|node:type|
|name|def:identifier|
|final|boolean|
|varargs|boolean|
|annotations|list:annotation|

<a id="java_method_001"></a>
## java_method_001

版：1.0。用途：通常メソッド。本文なしはabstract/nativeの契約を必要とする。

```text
<annotations><modifiers><typeParameters><returns> <name>(<parameters>)<throws> <body>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|
|modifiers|modifiers|
|annotations|list:annotation|
|typeParameters|list:typeParameter|
|returns|node:type|
|parameters|list:parameter|
|throws|list:type|
|parameterLayout|choice:inline／multiline|
|body|node:block?|

<a id="java_constructor_001"></a>
## java_constructor_001

版：1.0。用途：コンストラクタ。所属クラス名と一致させる。

```text
<annotations><modifiers><name>(<parameters>)<throws> <body>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|
|modifiers|modifiers|
|annotations|list:annotation|
|parameters|list:parameter|
|throws|list:type|
|parameterLayout|choice:inline／multiline|
|body|node:block|

<a id="java_websocket_delegate_001"></a>
## java_websocket_delegate_001

版：1.0。用途：WebSocketイベントの薄い委譲専用。引数順・委譲先・例外出力を固定し、他の業務処理を混在させない。

```text
<annotation>
public void <name>(Session <sessionName>, <payloadType> <payloadName>) {try{<receiver>.<delegate>(<sessionName>, <payloadName>);}catch (Exception e) {System.out.println("何かの例外が発生しました: " + e.getMessage());}}
```

|許可入力|型・選択|
|---|---|
|event|choice:messageString／messageBinary／messagePong／error／open／close|
|sessionName|def:identifier|
|payloadName|def:identifier|
|receiver|node:expression|

<a id="java_variable_001"></a>
## java_variable_001

版：1.0。用途：フィールド／局所変数／for・resource内の宣言。

```text
<modifiers><type> <name><value>;
```

|許可入力|型・選択|
|---|---|
|type|node:type|
|name|def:identifier|
|modifiers|modifiers|
|value|node:expression?|

<a id="java_annotation_001"></a>
## java_annotation_001

版：1.0。用途：マーカー・単一値・名前付きアノテーション。

```text
@<name><arguments>
```

|許可入力|型・選択|
|---|---|
|name|def:qualified|
|arguments|list:annotationValue|

<a id="java_annotation_pair_001"></a>
## java_annotation_pair_001

版：1.0。用途：アノテーションの名前付き要素。

```text
<name> = <value>
```

|許可入力|型・選択|
|---|---|
|name|def:identifier|
|value|node:expression|

### WebSocketの固定対応

WebSocket構成だけに使用する。Sessionとイベント値の順序を維持し、receiverには保持する依存の参照だけを入力する。引数名の重複とcatchのeとの衝突を拒否する。必要なAPI型・annotationのimportはファイルピースで定義する。

|event|annotation|公開関数|第2引数型|委譲先|
|---|---|---|---|---|
|messageString|@OnMessage|onMessage|String|onMessageByString|
|messageBinary|@OnMessage|onMessage|ByteBuffer|onMessageByByteBuffer|
|messagePong|@OnMessage|onMessage|PongMessage|onMessageByPongMessage|
|error|@OnError|onError|Throwable|onError|
|open|@OnOpen|onOpen|EndpointConfig|onOpen|
|close|@OnClose|onClose|CloseReason|onClose|

連続する委譲行はwebsocket-delegatesで整列し、間の空行は0。try/catch内部に空行・追加処理を入力しない。

入力型の契約は[形式](../ref_java_format.md)、引数改行の選択は[設計](../ref_java_design.md#引数の配置)を参照する。
