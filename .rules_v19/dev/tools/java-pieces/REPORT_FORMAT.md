# Java一覧・確認表の自動生成

## 目次

- [設計契約](#設計契約)
- [生成物](#生成物)
- [案件計画](#案件計画)
- [実結果と判定](#実結果と判定)
- [実行](#実行)

## 設計契約

実装正本は従来のjava-pieces JSON。名前・型・引数順・所属は実装ピースから取得し、設計契約へ同じ情報を再入力しない。設計上の説明・F/T対応・戻り値の意味だけを、次の別JSONで保持できる。実装コードの入力や別の実装正本にはしない。

```json
{
  "format":"java-piece-documentation",
  "version":1,
  "modelSha256":"対象ピースJSONの実バイト列のSHA-256",
  "functions":[{
    "pieceId":"Select",
    "designIds":["[F101]"],
    "description":"正数金額合計取得",
    "parameters":[{"definitionId":"InputName","description":"集計対象の金額一覧"}],
    "returns":{"kind":"value","description":"正数の金額を加算した合計"}
  }]
}
```

parametersは実装の順序・件数・定義IDと一致させる。returns.kindはvalue／void／constructorで、宣言型・constructorと照合する。重複したF/T ID、未知・重複した関数、誤った型区分、元モデルSHA不一致を拒否する。WebSocket専用ピースも登録された引数・名前・voidから一覧を作る。

契約未指定・一部関数の契約不足は未確認として残す。コードの生成成功や契約項目の充足を、意味判断・動作の合格にしない。全関数の再設計を要求せず、案件計画のfunctionScopeで変更・影響範囲を固定する。

## 生成物

generate／updateはJava・ピースJSON・参照MD・result.jsonに、functions.json／functions.mdとchanges.json／changes.mdを追加する。--documentationで設計契約を指定しても生成Javaは変わらない。

変更一覧は元ピースと新版の定義・ピース・配置・参照等の実差分。比較元がない場合はnot-providedとし、「変更なし」としない。挿入で後続インデックスが変わっただけではMOVEにしない。仕様上のADD／MOD／DEL／KEEPは設計で判断する。別JSONの意味情報の変更は、その入力SHAと案件の設計確認で追跡し、元契約の比較を推測しない。

## 案件計画

形式java-piece-case-plan、version=1。必須項目はname、conditions、context、targets、preserve、requirements。

|項目|入力|
|---|---|
|name|案件名|
|conditions|環境・データ・状態等を明記した文字列の辞書|
|context|仕様・前提のpath／sha256配列。1件以上|
|targets|対象配列。1件以上|
|preserve|対象外保持のpath／sha256配列|
|requirements|設計・試験・必要な承認・管理確認の必須項目|

targetsの必須項目はid、model、conversion、appliedPath。任意でdocumentation、base、functionScopeを持つ。パスはプロジェクト相対、SHAは実ファイルの64桁SHA-256。対象の重複・保持対象との重複は拒否する。

|対象の項目|契約|
|---|---|
|id／model|案件内で一意な対象ID／全体ピースJSON|
|documentation|設計契約のpath／sha256。省略・nullなら契約なし|
|conversion|nullなら保存せずcheckを1回実施。既存生成を再利用する場合はresult.jsonのpath／sha256|
|appliedPath|対象コードの実際の配置。target.pathと一致させる。未反映ならnullで未確認|
|base|変更一覧の比較元ピースJSONのpath／sha256。省略時は比較しない|
|functionScope|pieceIdsとreason。省略時は全関数。空配列にする場合も影響がない根拠を記載|

既存generate／updateの結果は、変換器の版・全構成ファイル、全読取入力・全出力、元モデル・採用参照・設計契約のSHAが一致するときだけ再利用する。失効時は勝手に再実行せず失効とする。checkの結果を保存済み生成の証拠へ読み替えない。

requirementsの各項目はid、kind、description、targets、evidence。kindはdesign／test／approval／management。各対象にdesignとtestが必要で、計画にない場合も未確認行を追加する。必要な連携・実画面・範囲確認等は設計で別項目として定義する。

evidenceはnullなら未確認。参照する場合はpath、sha256、resultId。計画の妥当性・網羅性はツールが推測しない。

## 実結果と判定

外部結果はjava-piece-check-results、version=1。実施時点でkind、executedAt、executor、command、exitCode、conditions、subjects、artifacts、resultsを固定する。subjectsとartifactsはpath／sha256配列で、直接の実結果artifactを1件以上持つ。

resultsの各項目はid、status、expected、actual、criterionSha256。statusはpass／fail／skip／unknown。criterionSha256は`case-report.cjs`の`criterionSha256(requirement, resolvedTargets)`で取得する。resolvedTargetsには、範囲を解決したcase-report.jsonのtargetsを使う。受入項目・対象・functionScopeの意味を変えた旧結果は失効する。

|状態|集約判定|
|---|---|
|証拠なし・項目未検出・skip・unknown・契約不足|未確認|
|非ゼロ終了・fail・反映コード／保持対象の不一致|不合格|
|入力・条件・受入項目・変換器・証拠の版不一致|失効|
|必要入力・条件・直接証拠が一致したpass|合格|

同じ結果ファイルは一度読み込み、対応する項目へ参照する。requiredSubjects／requiredSubjectsByTargetは必要入力の確認用であり、過去の結果へ現在のSHAを後付けして実施済みにするための一覧ではない。構文合格を型・依存連携・実Servlet／DBの合格にしない。

## 実行

```text
node .rules/dev/tools/java-pieces/java-pieces.cjs generate --root . --model <全体.java.pieces.json> --documentation <設計契約.json> --out-dir <新しい出力先>
node .rules/dev/tools/java-pieces/java-pieces.cjs case-report --root . --plan <案件計画.json> --out-dir <新しい出力先>
```

case-reportはfunctions.json／.md、changes.json／.md、checks.md、final.md、case-report.json、result.jsonを新規出力先へ保存する。既存物・製品配置・参照正本を上書きしない。

case-report.jsonのsummary.completeが完了条件の充足。result.jsonのsuccessは資料生成処理の成功で、両者を区別する。外部試験や設計判断そのものは実行しない。日時・計測時間は実行記録へ分け、集約本文には混ぜない。

終了コードは完了条件充足0、入力・資料生成失敗1、CLI引数不正2、資料生成成功だが未確認・失効・不合格あり3。

[変換器の使用方法](README.md)
