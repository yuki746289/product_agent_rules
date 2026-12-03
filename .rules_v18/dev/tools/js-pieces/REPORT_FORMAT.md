# 一覧・確認表の自動生成

<a id="toc"></a>
## 目次

- [関数の定義](#functions)
- [変換時の一覧](#catalogs)
- [案件計画](#plan)
- [外部確認結果](#evidence)
- [実行と出力](#run)

<a id="functions"></a>
## 関数の定義

js-pieces 1.0の任意項目documentationを使用する。既存モデルは変更不要。未定義の関数の説明・型・戻り値は未確認として一覧に残し、生成成功を情報充足や意味判断の合格にしない。関数名・引数名・引数順・所属は実装ピースから取得し、文書側へ同じ名前を再入力しない。コメント内コード例は実行関数から除く。

```json
{
  "documentation": {
    "functions": [{
      "pieceId": "PFunction",
      "designIds": ["[F101]"],
      "description": "値取得",
      "parameters": [{"definitionId":"DValue","type":"string","description":"取得対象の値"}],
      "returns": {"kind":"value","type":"string","description":"取得した値"}
    }]
  }
}
```

pieceIdは実行対象の関数ピースを指す。関数形式はjs_method_001、js_method_async_001、js_constructor_001、js_function_001〜004。designIdsは既存のF/T IDを対応付け、重複を許可しない。parametersは実装の引数と同じ順序・件数とし、各definitionIdを照合する。returns.kindはvalue/void/constructor。型と説明は明記する。構造上の充足は意味や実動作の保証ではない。

更新にはreplace-sectionのsection=documentationを使用できる。元モデルに項目がない場合のbeforeSha256は、JSONのnullのUTF-8バイト列のSHA-256とする。生成JSと従来参照MDはdocumentationの有無で変えない。

<a id="catalogs"></a>
## 変換時の一覧

generate/updateは従来のJSON・JS・参照MD・result.jsonに、functions.json、functions.md、changes.json、changes.mdを追加する。関数一覧は全体の実行関数、変更一覧は更新前後の実データ差分を表す。関数の意味・仕様上のADD/MOD/DEL/KEEPは設計で判断する。

changesはdefinition/piece/documentation、構成・接続・配置・参照・出力設定の差分を記録する。挿入による後続要素のインデックス変化だけを移動とはしない。共通IDの順序変更をMOVE、rootsの差分をORDERとして記録する。generate/checkは比較元がないためnot-providedを出力し、「変更なし」とは判定しない。

<a id="plan"></a>
## 案件計画

case-reportはjs-piece-case-plan version=1のJSONを入力にする。パスはプロジェクト相対、sha256は実ファイルのUTF-8等のバイト列を対象とする。正本・仕様・試験条件と必須項目は設計時に確定する。

```json
{
  "format":"js-piece-case-plan",
  "version":1,
  "name":"対象案件",
  "conditions":{"environment":"Node.js 24","scope":"案件の承認済み条件"},
  "context":[{"path":"案件の仕様.md","sha256":"64桁のSHA-256"}],
  "targets":[{
    "id":"target1",
    "model":"全体正本/file.js.pieces.json",
    "conversion":null,
    "appliedPath":null
  }],
  "preserve":[],
  "requirements":[
    {"id":"R1","kind":"design","description":"要件と設計の整合","targets":["target1"],"evidence":null},
    {"id":"R2","kind":"test","description":"必要な正常・異常・連携の動作","targets":["target1"],"evidence":null}
  ]
}
```

contextは仕様・依存・前提の固定版を1件以上指定する。conditionsは環境・データ・状態・画面幅等の実行条件を文字列で明記する。計画内の必須要件の妥当性・網羅性は集約ツールが推測しない。

targetsは1件以上。modelは正本。conversion=nullなら機械検証・生成を保存せず1回実行する。既存の成功したgenerate/updateのresult.jsonを再利用する場合は、conversionにpathとsha256を指定する。変換器・全読取入力・全出力・正本/参照のSHAが一致する場合だけ再利用し、失効時は勝手に再実行せず失効と表示する。checkの結果や旧変換器の結果を保存済み生成の証拠へ読み替えない。

appliedPathは実際のtarget.pathと同じパス、未反映ならnull。保存済み生成結果とのバイト一致を1回確認する。対象外保持はpreserveのpath/sha256配列で明記する。対象/保持の重複を拒否する。全Git差分の範囲判断はこの列挙だけで代替せず、設計・管理の確認結果へ対応付ける。

既存ファイルの確認対象を限定する場合は、targetsの任意項目functionScopeを`{"pieceIds":["PFunction"],"reason":"変更・影響範囲の設計根拠"}`として指定する。全関数は一覧へ残すが、情報充足の完了条件は指定した関数に適用する。未指定は全関数を対象とする。関数内部に変更・影響がない場合だけ、設計根拠を明記してpieceIdsを空にできる。範囲の妥当性はdesign項目で確認し、受入結果のcriterionSha256でこの範囲も固定する。未変更関数の説明不足を理由に全ファイルを再設計しない。

変更一覧が必要ならtargetsの任意項目baseに元ピースのpath/sha256を指定する。比較元を推測しない。

requirementsはid・kind・description・targets・evidenceを持つ。kindはdesign/test/approval/management。各対象にdesignとtestの項目が最低限必要で、不足すれば未確認を追加する。必要な連携・ブラウザ・承認・範囲確認は別項目として列挙する。evidence=nullは未確認。結果を参照する場合はpath/sha256/resultIdを指定する。

<a id="evidence"></a>
## 外部確認結果

各試験・設計確認の実施側で、実施時点の入力と条件を固定したjs-piece-check-results version=1を出力する。集約時に過去の結果へ現在の入力SHAを後付けしない。

```json
{
  "format":"js-piece-check-results",
  "version":1,
  "kind":"test",
  "executedAt":"2026-12-03T12:00:00Z",
  "executor":"試験実行者またはツール",
  "command":"実行した試験コマンド",
  "exitCode":0,
  "conditions":{"environment":"Node.js 24","scope":"案件の承認済み条件"},
  "subjects":[{"path":"実際に固定した入力","sha256":"64桁のSHA-256"}],
  "artifacts":[{"path":"直接の実行結果.json","sha256":"64桁のSHA-256"}],
  "results":[{"id":"T1","status":"pass","expected":"期待結果","actual":"実結果","criterionSha256":"64桁の受入項目SHA-256"}]
}
```

kindは計画項目と一致させる。subjectsは仕様・前提・変換器・対象モデル・採用参照・反映コード等、当該項目の対象に必要な固定入力を列挙する。case-report.jsonのrequiredSubjectsByTargetは必要入力の確認に使えるが、過去の試験の実施証明にはならない。複数対象の項目は各対象の必要入力の和集合を照合する。試験ツール・依存・データはcontextまたはsubjectsで固定し、外部状態はconditionsへ記載する。

statusはpass/fail/skip/unknown。exitCode≠0またはfailは不合格、skip/unknown・項目未検出・証拠未指定は未確認。条件、対象、直接証拠の不一致は失効。設計確認や承認も実施者・実施日時・直接証拠を保持し、形式が整っているだけで意味判断や承認行為を保証したとは扱わない。

criterionSha256は、項目id・kind・description・対象IDと各対象の確定functionScopeを固定する。実施側で`lib/case-report.cjs`のcriterionSha256(requirement, targets)を使用できる。targetsは計画を解決したcase-report.jsonのtargetsと同じ構成を持つ。意味や範囲を変更した項目へ過去の結果を流用しない。単に現在のSHAを旧結果へ追記して実施済みとはしない。

<a id="run"></a>
## 実行と出力

```text
node .rules/dev/tools/js-pieces/js-pieces.cjs case-report --root . --plan <案件計画.json> --out-dir <新しい出力先>
```

既存出力・製品を上書きしない。functions.json/.md、changes.json/.md、checks.md、final.md、case-report.json、実行記録result.jsonを出力する。case-report.jsonのsummary.completeが完了判定、result.jsonのsuccessは資料生成処理の成功を表す。

終了コードは完了合格0、資料生成・入力不正1、CLI引数不正2、資料生成成功だが未確認/失効/不合格あり3。検査が実行済みか、条件照合して再利用か、外部実結果を参照したかを区別し、件数や時間へ二重加算しない。集約資料には時刻を埋めず、実行時刻・時間はresult.jsonへ分ける。

[目次へ戻る](#toc)
