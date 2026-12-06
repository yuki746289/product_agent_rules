# 独立したガードifの条件コメント集約

<a id="toc"></a>
## 目次

- [専用形式](#js_if_guard_group_001)

<a id="js_if_guard_group_001"></a>
## js_if_guard_group_001 条件コメント群と独立したガードif

- 版：draft-1。
- 用途：設計で同じ目的と指定した、同一ブロック内の連続した独立ガードifの条件コメントを先頭へまとめる。
- 選択条件：2件以上。各文はjs_if_007で、本文は単文のreturn・break・continue。else・else-if・入れ子の制御文は含めない。件数の上限は設けない。
- 構成規則専用。idsは先頭のifの使用箇所ID1件、roles.purposeは設計済みの共通目的、roles.guardsは全ifの順序付きID一覧、roles.prefixCommentsは各ifの条件コメントID一覧とする。通常の文ピースとして直接配置しない。
- 同じ配置計画のannotationGroupsに、同じ目的・同じ順序の全ifを指定する。各ifに所属する条件コメントはjs_comment_condition_001を1件ずつ保持する。説明は固定の「の場合」で終える。

```text
<conditionCommentPieceList>
<guardStatementPieceList>
```

出力は全ID注記→条件コメント群→if文群の順とする。条件コメント群とif文群は同じ順序で対応付け、if文の間へ説明・注記・空行を挟まない。既存の管理IDも対応するコメントに保持する。行末説明は対応するif文の行末に残す。

この形式の範囲に限り、[特別配置](../1.11/ref_js_layout_special.md#selection)の「各ifの直前」という一般配置に優先する。コメントの意味上の所属は各ifのまま保持し、出力位置だけを群の先頭へ変える。

条件の評価順、処理順、戻り値、return・break・continueの作用と退出先は変更しない。独立したifをelse-if列へ置換しない。空行、通常の説明コメント、別ブロック、別目的の処理をまたぐ指定は許可しない。

目的の未記入、1件以下、重複、順序違い、条件コメントの欠落・重複・所属違い、配置計画との不一致、未対応の本文は拒否する。指定がない既存モデルは各if直前の配置を維持する。

関数内の例：

```javascript
//項目Aが不正の場合
//項目Bが不正の場合
if(blInvalidA)return false;
if(blInvalidB)return false;
```

[目次へ戻る](#toc)
