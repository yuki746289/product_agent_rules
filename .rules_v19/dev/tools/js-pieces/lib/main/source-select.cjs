'use strict';

// 案件71: 元ASTの適用条件と、実際の採用ピースを別々に確認する。
const { assert } = require('../io.cjs');
const { parser } = require('../function-source.cjs');

// [F201] 条件に合う専用候補を優先し、同順位の競合を拒否する。
// [F201][I022][I023][O012] 適用可能な専用候補を優先し競合を拒否
function choosePiece(candidates, context) {
  assert(Array.isArray(candidates) && candidates.length > 0, 'selection: missing candidates');
  const refs = new Set(), applicable = [], specific = [];
  for (const c of candidates) {
    assert(c && typeof c.ref === 'string' && !refs.has(c.ref), 'selection: duplicate candidate');
    assert(['specific', 'general'].includes(c.kind) && Number.isSafeInteger(c.priority) && c.priority >= 0,
      'selection: candidate contract');
    assert(typeof c.applicable === 'boolean' && typeof c.reason === 'string' && c.reason.length > 0,
      'selection: unknown applicability');
    refs.add(c.ref);
    if (c.applicable) { applicable.push(c); if (c.kind === 'specific') specific.push(c); }
  }
  const pool = specific.length ? specific : applicable;
  assert(pool.length > 0, 'selection: no applicable piece');
  let best = Infinity, winner = null, count = 0;
  for (const c of pool) {
    if (c.priority < best) { best = c.priority; winner = c; count = 1; }
    else if (c.priority === best) count++;
  }
  assert(count === 1, 'selection: ambiguous priority');
  return { ref: winner.ref, kind: winner.kind, reason: winner.reason, context };
}

// [T201] 未使用の下書きを除き、出力に接続するピースだけを収集する。
// [T201][I024][O013] 出力へ接続する使用箇所を収集
function reachable(model) {
  const pm = new Map(), seen = new Set(), queue = [...model.graph.roots];
  for (const p of model.graph.pieces) pm.set(p.id, p);
  for (const e of model.spacing.plans['FILE:roots'].entities) queue.push(e.id);
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id) || !pm.has(id)) continue;
    seen.add(id);
    const p = pm.get(id);
    for (const value of Object.values(p.slots)) {
      if (Array.isArray(value)) { for (const child of value) if (pm.has(child)) queue.push(child); }
      else if (pm.has(value)) queue.push(value);
    }
    for (const child of p.continuation || []) queue.push(child);
    for (const child of model.comments.leading[id] || []) queue.push(child);
    for (const child of model.comments.inline[id] || []) queue.push(child);
    for (const [key, values] of Object.entries(model.comments.tails))
      if (key.startsWith(id + ':')) for (const child of values) queue.push(child);
    for (const [key, plan] of Object.entries(model.spacing.plans))
      if (key.startsWith(id + ':')) for (const e of plan.entities) queue.push(e.id);
    for (const macro of model.graph.composition.decompositions)
      if (macro.roots.includes(id)) queue.push(macro.id);
  }
  return seen;
}

// [T202] 名前ではなく、定義された意味を参照する。
// [T202][I025][I026][O014] コメントの意味定義を参照
function getMeaning(model, piece) {
  let id = piece.slots.designMeaningRef || piece.slots.processLabelRef ||
    piece.slots.functionDescriptionRef || piece.slots.conditionMeaningRef;
  for (const d of model.graph.defs) if (d.id === id) return d.description || String(d.value);
  return null;
}

// [T203] 構文・値・順序を照合し、元ASTと使用箇所を対応付ける。
// [T203][I027][I028][O015] 元ASTとピースの構造・値を対応照合
function syntaxBindings(model, source) {
  const { ts } = parser();
  const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const sf = ts.createSourceFile('original.js', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  assert(sf.parseDiagnostics.length === 0, 'selection: original syntax');
  const pm = new Map(), dm = new Map(), result = new Map(), pending = [];
  for (const p of model.graph.pieces) pm.set(p.id, p);
  for (const d of model.graph.defs) dm.set(d.id, d);
  const root = pm.get(model.graph.roots[0]);
  const roots = root.slots.topLevelStatementPieceList || (root.slots.classPiece ? [root.slots.classPiece] :
    [root.slots.loadEventPiece, ...root.slots.declarationPieceList, ...root.slots.functionDeclarationStatementPieceList]);
  assert(roots.length === sf.statements.length, 'selection: top-level statement count');
  for (let i = roots.length - 1; i >= 0; i--) pending.push([roots[i], sf.statements[i]]);
  while (pending.length) {
    const [id, n] = pending.pop(), p = pm.get(id);
    assert(p && n && !result.has(n), 'selection: missing or duplicate AST binding');
    result.set(n, id);
    const q = p.slots, children = [];
    if (p.ref === 'js_statement_declare_001') { assert(ts.isVariableStatement(n), 'selection: declaration statement'); children.push([q.declarationPiece, n.declarationList]); }
    else if (/^js_declare_00[1-4]$/.test(p.ref)) {
      assert(ts.isVariableDeclarationList(n), 'selection: declaration list');
      const expected = n.flags & ts.NodeFlags.Const ? 'const' : n.flags & ts.NodeFlags.Let ? 'let' : 'var';
      assert((p.ref === 'js_declare_003' ? 'const' : p.ref === 'js_declare_004' ? 'var' : 'let') === expected,
        'selection: declaration kind changed');
      assert(q.declarationItemPieceList.length === n.declarations.length, 'selection: declaration arity');
      for (let i = 0; i < n.declarations.length; i++) children.push([q.declarationItemPieceList[i], n.declarations[i]]);
    } else if (p.ref === 'js_declaration_item_001') {
      assert(ts.isVariableDeclaration(n) && dm.get(q.variableDefinitionRef).value === n.name.getText(sf), 'selection: declaration name');
      assert(Boolean(q.initializerPiece) === Boolean(n.initializer), 'selection: initializer changed');
      if (q.initializerPiece) children.push([q.initializerPiece, n.initializer]);
    } else if (p.ref === 'js_statement_expr_001') { assert(ts.isExpressionStatement(n), 'selection: expression statement'); children.push([q.expressionPiece, n.expression]); }
    else if (p.ref === 'js_expr_this_001') assert(n.kind === ts.SyntaxKind.ThisKeyword, 'selection: this');
    else if (p.ref === 'js_expr_identifier_001') assert(ts.isIdentifier(n) && dm.get(q.definitionRef).value === n.text, 'selection: identifier changed');
    else if (p.ref === 'js_value_literal_001' || p.ref === 'js_expr_string_single_001') {
      const data = dm.get(q.literalDataRef || q.stringDataRef).value;
      const value = ts.isStringLiteralLike(n) ? n.text : ts.isNumericLiteral(n) ? Number(n.text)
        : n.kind === ts.SyntaxKind.TrueKeyword ? true : n.kind === ts.SyntaxKind.FalseKeyword ? false
        : n.kind === ts.SyntaxKind.NullKeyword ? null : undefined;
      assert(Object.is(data, value), 'selection: literal changed');
    } else if (p.ref === 'js_expr_member_001') {
      assert(ts.isPropertyAccessExpression(n) && dm.get(q.memberDefinitionRef).value === n.name.text, 'selection: member changed');
      children.push([q.receiverPiece, n.expression]);
    } else if (p.ref === 'js_expr_element_001') { assert(ts.isElementAccessExpression(n), 'selection: element'); children.push([q.receiverPiece, n.expression], [q.indexPiece, n.argumentExpression]); }
    else if (p.ref === 'js_expr_call_002' || p.ref === 'js_expr_new_001') {
      assert(p.ref === 'js_expr_call_002' ? ts.isCallExpression(n) : ts.isNewExpression(n), 'selection: call kind');
      children.push([q.calleePiece || q.constructorPiece, n.expression]);
      assert(q.argumentPieceList.length === (n.arguments || []).length, 'selection: call arity');
      for (let i = 0; i < q.argumentPieceList.length; i++) children.push([q.argumentPieceList[i], n.arguments[i]]);
    } else if (p.ref === 'js_class_001') {
      assert(ts.isClassDeclaration(n) && dm.get(q.classDefinitionRef).value === n.name.getText(sf), 'selection: class');
      const hasEnd = q.classMemberPieceList.some(id => pm.get(id).ref === 'js_end_001');
      const members = hasEnd ? n.members : n.members.filter(m => m.kind !== ts.SyntaxKind.SemicolonClassElement);
      assert(q.classMemberPieceList.length === members.length, 'selection: class members');
      for (let i = 0; i < members.length; i++) children.push([q.classMemberPieceList[i], members[i]]);
    } else if (p.ref === 'js_end_001' && Object.keys(q).length === 0) {
      assert(n.kind === ts.SyntaxKind.SemicolonClassElement, 'selection: class member end');
    } else if (p.ref === 'js_field_001' || p.ref === 'js_field_003') {
      assert(ts.isPropertyDeclaration(n) && !n.initializer &&
        dm.get(q.privateDefinitionRef || q.publicFieldDefinitionRef).value === n.name.getText(sf), 'selection: field');
    } else if (p.ref === 'js_field_002') {
      assert(ts.isPropertyDeclaration(n) && Boolean(n.initializer) &&
        dm.get(q.privateDefinitionRef).value === n.name.getText(sf), 'selection: function field');
      children.push([q.functionPiece, n.initializer]);
    } else if (p.ref === 'js_constructor_001' || p.ref === 'js_method_001' || p.ref === 'js_method_async_001') {
      assert((p.ref === 'js_constructor_001' ? ts.isConstructorDeclaration(n) : ts.isMethodDeclaration(n)) &&
        ts.isBlock(n.body), 'selection: class member body');
      if (p.ref === 'js_method_async_001')
        assert((n.modifiers || []).some(m => m.kind === ts.SyntaxKind.AsyncKeyword), 'selection: async method');
      if (p.ref !== 'js_constructor_001')
        assert(dm.get(q.methodDefinitionRef).value === n.name.getText(sf), 'selection: method name');
      assert(q.parameterPieceList.length === n.parameters.length, 'selection: member parameters');
      for (let i = 0; i < n.parameters.length; i++) children.push([q.parameterPieceList[i], n.parameters[i]]);
      assert(q.statementPieceList.length === n.body.statements.length, 'selection: member statements');
      for (let i = 0; i < n.body.statements.length; i++) children.push([q.statementPieceList[i], n.body.statements[i]]);
    } else if (p.ref === 'js_function_002') {
      assert((ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n)) && ts.isBlock(n.body) &&
        q.parameterPieceList.length === n.parameters.length, 'selection: function declaration');
      for (let i = 0; i < n.parameters.length; i++) children.push([q.parameterPieceList[i], n.parameters[i]]);
      const statements = q.statementPieceList || [q.statementPiece];
      assert(statements.length === n.body.statements.length, 'selection: function body');
      for (let i = 0; i < statements.length; i++) children.push([statements[i], n.body.statements[i]]);
    } else if (p.ref === 'js_function_004') {
      assert(ts.isArrowFunction(n) && !ts.isBlock(n.body), 'selection: arrow expression body');
      const parameters = q.parameterPieceList || [q.parameterPiece];
      assert(parameters.length === n.parameters.length, 'selection: arrow parameters');
      for (let i = 0; i < n.parameters.length; i++) children.push([parameters[i], n.parameters[i]]);
      children.push([q.expressionPiece, n.body]);
    } else if (/^js_function_00[135]$/.test(p.ref)) {
      assert(p.ref === 'js_function_003' ? ts.isArrowFunction(n) : ts.isFunctionExpression(n), 'selection: function kind');
      assert(ts.isBlock(n.body) && q.parameterPieceList.length === n.parameters.length, 'selection: function parameters');
      for (let i = 0; i < n.parameters.length; i++) children.push([q.parameterPieceList[i], n.parameters[i]]);
      const statements = q.statementPieceList || [q.statementPiece];
      assert(statements.length === n.body.statements.length, 'selection: function body');
      for (let i = 0; i < statements.length; i++) children.push([statements[i], n.body.statements[i]]);
    } else if (p.ref === 'js_parameter_001') assert((ts.isParameter(n) || ts.isVariableDeclaration(n)) && dm.get(q.parameterDefinitionRef).value === n.name.getText(sf), 'selection: parameter name');
    else if (p.ref === 'js_parameter_default_001') {
      assert(ts.isParameter(n) && Boolean(n.initializer) && dm.get(q.parameterDefinitionRef).value === n.name.getText(sf),
        'selection: default parameter');
      children.push([q.defaultValuePiece, n.initializer]);
    }
    else if (p.ref === 'js_assign_add_001') {
      assert(ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken, 'selection: assign add');
      children.push([q.targetPiece, n.left], [q.valuePiece, n.right]);
    } else if (p.ref === 'js_assign_003' || p.ref === 'js_expr_binary_001' || p.ref === 'js_expr_binary_002') {
      assert(ts.isBinaryExpression(n), 'selection: binary');
      if (p.ref === 'js_assign_003') {
        assert(n.operatorToken.kind === ts.SyntaxKind.EqualsToken, 'selection: assignment changed');
      } else if (p.ref === 'js_expr_binary_002') {
        assert(n.operatorToken.kind === ts.SyntaxKind.PlusToken, 'selection: leading-plus operator changed');
      } else {
        const operators = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '%': 'remainder',
          '==': 'equal', '===': 'strict_equal', '!=': 'not_equal', '!==': 'strict_not_equal',
          '<': 'less', '<=': 'less_equal', '>': 'greater', '>=': 'greater_equal',
          '&&': 'and', '||': 'or', '&': 'bit_and', '|': 'bit_or', '<<': 'shift_left', '>>': 'shift_right',
          'instanceof': 'instanceof' };
        assert(pm.get(q.operatorPiece).ref === 'js_op_' + operators[n.operatorToken.getText(sf)] + '_001',
          'selection: binary operator changed');
      }
      children.push([q.targetPiece || q.leftPiece, n.left], [q.valuePiece || q.rightPiece, n.right]);
    } else if (p.ref === 'js_expr_object_001') {
      assert(ts.isObjectLiteralExpression(n) && q.propertyPieceList.length === n.properties.length, 'selection: object');
      for (let i = 0; i < n.properties.length; i++) children.push([q.propertyPieceList[i], n.properties[i]]);
    } else if (p.ref === 'js_expr_property_001') {
      assert(ts.isPropertyAssignment(n) && dm.get(q.keyDefinitionOrStringRef).value === (ts.isIdentifier(n.name) ? n.name.text : n.name.text), 'selection: property key');
      children.push([q.valuePiece, n.initializer]);
    } else if (p.ref === 'js_expr_array_001' || p.ref === 'js_expr_array_rows_001') {
      assert(ts.isArrayLiteralExpression(n) && q.elementPieceList.length === n.elements.length, 'selection: array');
      for (let i = 0; i < n.elements.length; i++) children.push([q.elementPieceList[i], n.elements[i]]);
    } else if (p.ref === 'js_if_005') {
      assert(ts.isIfStatement(n) && !n.elseStatement, 'selection: guard if shape');
      const guardBody = ts.isBlock(n.thenStatement) ? n.thenStatement.statements : [n.thenStatement];
      assert(guardBody.length === 1 && ts.isReturnStatement(guardBody[0]) && !guardBody[0].expression,
        'selection: guard return body');
      children.push([q.conditionPiece, n.expression]);
    } else if (p.ref === 'js_if_001' || p.ref === 'js_if_002') {
      assert(ts.isIfStatement(n) && !n.elseStatement && !ts.isBlock(n.thenStatement), 'selection: single assignment if shape');
      const body = ts.isExpressionStatement(n.thenStatement) ? n.thenStatement.expression : null;
      assert(body && ts.isBinaryExpression(body) && body.operatorToken.kind === ts.SyntaxKind.EqualsToken,
        'selection: single assignment if body');
      children.push([q.conditionPiece, n.expression]);
      children.push([p.ref === 'js_if_002' ? q.callPiece : q.valuePiece, body.right]);
    } else if (/^js_if_00[789]$/.test(p.ref) || p.ref === 'js_if_010') {
      assert(ts.isIfStatement(n), 'selection: if shape');
      if (p.ref === 'js_if_010')
        assert(ts.isIfStatement(n.parent) && n.parent.elseStatement === n, 'selection: else-if connection');
      children.push([q.conditionPiece, n.expression]);
      const branch = p.ref === 'js_if_010' ? pm.get(q.branchPiece) : null;
      const body = branch ? branch.slots.statementPieceList || [q.branchPiece] : q.statementPieceList || [q.statementPiece];
      const statements = ts.isBlock(n.thenStatement) ? n.thenStatement.statements : [n.thenStatement];
      assert(body.length === statements.length, 'selection: if body');
      for (let i = 0; i < body.length; i++) children.push([body[i], statements[i]]);
      if (n.elseStatement) {
        assert(p.continuation?.length === 1, 'selection: branch continuation');
        const next = pm.get(p.continuation[0]);
        if (next.ref === 'js_if_010') children.push([next.id, n.elseStatement]);
        else {
          assert(next.ref === 'js_if_011', 'selection: branch continuation kind');
          const elseBody = pm.get(next.slots.branchPiece);
          assert(elseBody?.ref === 'js_block_001' && ts.isBlock(n.elseStatement), 'selection: else body');
          assert(elseBody.slots.statementPieceList.length === n.elseStatement.statements.length, 'selection: else body count');
          for (let i = 0; i < elseBody.slots.statementPieceList.length; i++)
            children.push([elseBody.slots.statementPieceList[i], n.elseStatement.statements[i]]);
        }
      } else assert(!p.continuation?.length, 'selection: unexpected branch continuation');
    } else if (p.ref === 'js_block_001') {
      assert(ts.isBlock(n), 'selection: block');
      assert(q.statementPieceList.length === n.statements.length, 'selection: block body');
      for (let i = 0; i < n.statements.length; i++) children.push([q.statementPieceList[i], n.statements[i]]);
    } else if (/^js_return_00[12]$/.test(p.ref)) {
      assert(ts.isReturnStatement(n) && Boolean(q.expressionPiece) === Boolean(n.expression), 'selection: return');
      if (q.expressionPiece) children.push([q.expressionPiece, n.expression]);
    } else if (p.ref === 'js_expr_conditional_001') {
      assert(ts.isConditionalExpression(n), 'selection: conditional');
      children.push([q.conditionPiece, n.condition], [q.truePiece, n.whenTrue], [q.falsePiece, n.whenFalse]);
    } else if (p.ref === 'js_expr_regex_001') {
      assert(ts.isRegularExpressionLiteral(n), 'selection: regex literal');
    } else if (p.ref === 'js_condition_and_001') {
      assert(ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken,
        'selection: condition and equality');
      const operands = [], collect = node => {
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
          collect(node.left); collect(node.right);
        } else operands.push(node);
      };
      collect(n);
      assert(q.comparisonPieceList.length === operands.length, 'selection: condition and equality count');
      for (let i = 0; i < operands.length; i++) children.push([q.comparisonPieceList[i], operands[i]]);
    } else if (p.ref === 'js_condition_and_002') {
      assert(ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken,
        'selection: condition and');
      const operands = [], collect = node => {
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
          collect(node.left); collect(node.right);
        } else operands.push(node);
      };
      collect(n);
      assert(q.conditionPieceList.length === operands.length, 'selection: condition and count');
      for (let i = 0; i < operands.length; i++) children.push([q.conditionPieceList[i], operands[i]]);
    } else if (p.ref === 'js_expr_increment_001' || p.ref === 'js_expr_decrement_001') {
      assert(ts.isPostfixUnaryExpression(n) &&
        n.operator === (p.ref === 'js_expr_decrement_001' ? ts.SyntaxKind.MinusMinusToken : ts.SyntaxKind.PlusPlusToken),
        'selection: increment');
      children.push([q.targetPiece, n.operand]);
    } else if (p.ref === 'js_continue_001') {
      assert(ts.isContinueStatement(n) && !n.label, 'selection: continue');
    } else if (p.ref === 'js_break_001') {
      assert(ts.isBreakStatement(n) && !n.label, 'selection: break');
    } else if (p.ref === 'js_expr_delete_001') {
      assert(ts.isDeleteExpression(n), 'selection: delete');
      children.push([q.propertyReferencePiece, n.expression]);
    } else if (p.ref === 'js_expr_group_001') {
      assert(ts.isParenthesizedExpression(n), 'selection: group');
      children.push([q.expressionPiece, n.expression]);
    } else if (p.ref === 'js_expr_typeof_001') {
      assert(ts.isTypeOfExpression(n), 'selection: typeof');
      children.push([q.expressionPiece, n.expression]);
    } else if (p.ref === 'js_await_001') {
      assert(ts.isAwaitExpression(n), 'selection: await');
      children.push([q.expressionPiece, n.expression]);
    } else if (p.ref === 'js_expr_negative_001' || p.ref === 'js_expr_not_002' || p.ref === 'js_expr_positive_001') {
      assert(ts.isPrefixUnaryExpression(n) &&
        n.operator === (p.ref === 'js_expr_not_002' ? ts.SyntaxKind.ExclamationToken
          : p.ref === 'js_expr_positive_001' ? ts.SyntaxKind.PlusToken : ts.SyntaxKind.MinusToken),
        'selection: unary');
      children.push([q.expressionPiece, n.operand]);
    } else if (p.ref === 'js_loop_while_001') {
      assert(ts.isWhileStatement(n), 'selection: while loop');
      children.push([q.conditionPiece, n.expression]);
      const statements = ts.isBlock(n.statement) ? n.statement.statements : [n.statement];
      assert(q.statementPieceList.length === statements.length, 'selection: while body');
      for (let i = 0; i < statements.length; i++) children.push([q.statementPieceList[i], statements[i]]);
    } else if (p.ref === 'js_loop_for_001') {
      assert(ts.isForStatement(n) && !ts.isBlock(n.statement), 'selection: for loop single');
      children.push([q.declarationPiece, n.initializer], [q.conditionPiece, n.condition], [q.updatePiece, n.incrementor]);
      children.push([q.statementPiece, n.statement]);
    } else if (p.ref === 'js_loop_for_002') {
      assert(ts.isForStatement(n) && ts.isBlock(n.statement), 'selection: for loop');
      children.push([q.declarationPiece, n.initializer], [q.conditionPiece, n.condition], [q.updatePiece, n.incrementor]);
      assert(q.statementPieceList.length === n.statement.statements.length, 'selection: for loop body');
      for (let i = 0; i < n.statement.statements.length; i++) children.push([q.statementPieceList[i], n.statement.statements[i]]);
    } else if (p.ref === 'js_loop_of_001') {
      assert(ts.isForOfStatement(n) && ts.isBlock(n.statement), 'selection: for-of');
      children.push([q.declarationPiece, n.initializer], [q.iterablePiece, n.expression]);
      assert(q.statementPieceList.length === n.statement.statements.length, 'selection: loop body');
      for (let i = 0; i < n.statement.statements.length; i++) children.push([q.statementPieceList[i], n.statement.statements[i]]);
    } else if (p.ref === 'js_loop_in_001') {
      assert(ts.isForInStatement(n) && ts.isBlock(n.statement), 'selection: for-in');
      children.push([q.declarationPiece, n.initializer], [q.objectPiece, n.expression]);
      assert(q.statementPieceList.length === n.statement.statements.length, 'selection: loop body');
      for (let i = 0; i < n.statement.statements.length; i++) children.push([q.statementPieceList[i], n.statement.statements[i]]);
    } else if (p.ref === 'js_throw_001') {
      assert(ts.isThrowStatement(n), 'selection: throw shape');
      children.push([q.expressionPiece, n.expression]);
    } else if (p.ref === 'js_call_001') {
      assert(ts.isCallExpression(n) && ts.isIdentifier(n.expression) &&
        dm.get(q.functionRef).value === n.expression.text, 'selection: named call');
      assert(q.argumentPieceList.length === n.arguments.length, 'selection: named call arity');
      for (let i = 0; i < q.argumentPieceList.length; i++) children.push([q.argumentPieceList[i], n.arguments[i]]);
    } else if (p.ref === 'js_if_003') {
      assert(ts.isIfStatement(n), 'selection: dispatch if shape');
      const clauses = [];
      let next = n;
      while (next && ts.isIfStatement(next)) { clauses.push(next); next = next.elseStatement; }
      assert(clauses.length === 3 && !next, 'selection: dispatch if branches');
      for (let k = 1; k <= 3; k++) {
        const clause = clauses[k - 1];
        assert(ts.isBlock(clause.thenStatement) && clause.thenStatement.statements.length === 1 &&
          ts.isExpressionStatement(clause.thenStatement.statements[0]) &&
          ts.isCallExpression(clause.thenStatement.statements[0].expression), 'selection: dispatch if call');
        children.push([q['conditionPiece_' + k], clause.expression]);
        children.push([q['callPiece_' + k], clause.thenStatement.statements[0].expression]);
      }
    } else if (p.ref === 'js_try_001' || p.ref === 'js_try_002') {
      assert(ts.isTryStatement(n), 'selection: try shape');
      assert((p.ref === 'js_try_002') === Boolean(n.finallyBlock), 'selection: try finally');
      assert(n.catchClause, 'selection: try catch');
      children.push([q.catchParameterPiece, n.catchClause.variableDeclaration]);
      assert(q.tryStatementPieceList.length === n.tryBlock.statements.length, 'selection: try body');
      for (let i = 0; i < q.tryStatementPieceList.length; i++) children.push([q.tryStatementPieceList[i], n.tryBlock.statements[i]]);
      assert(q.catchStatementPieceList.length === n.catchClause.block.statements.length, 'selection: catch body');
      for (let i = 0; i < q.catchStatementPieceList.length; i++) children.push([q.catchStatementPieceList[i], n.catchClause.block.statements[i]]);
      if (n.finallyBlock) {
        assert(q.finallyStatementPieceList.length === n.finallyBlock.statements.length, 'selection: finally body');
        for (let i = 0; i < q.finallyStatementPieceList.length; i++) children.push([q.finallyStatementPieceList[i], n.finallyBlock.statements[i]]);
      }
    } else throw Error('selection: unsupported source syntax binding ' + p.ref);
    for (let i = children.length - 1; i >= 0; i--) pending.push(children[i]);
  }
  return { sf, bindings: result };
}

// 先頭の枠のうち、項目の字下げと大見出しの形を確認する。
// 説明と署名は6空白、最初の引数は10空白、続きの引数は8空白、閉じは6空白。
// 説明の続きの行は6空白か8空白とする。署名と引数の右側のコメントは、字下げの対象にしない。
function checkHeaderFrameText(source, label) {
  const textLines = (Buffer.isBuffer(source) ? source.toString('utf8') : source).split(/\r?\n/)
    .filter(line => !/^\s*\/\/ @piece /.test(line));
  const headerLines = [];
  for (const line of textLines) {
    if (line.trim() && !line.trim().startsWith('//')) break;
    headerLines.push(line);
  }
  const isDiv = line => /^\s*\/{10,}\s*$/.test(line) || /^\s*\/\/\S+-{10,}\s*$/.test(line);
  const indentOf = line => {
    const m = /^\/\/(\s+)\S/.exec(line);
    return m ? m[1].length : null;
  };
  const signature = /^\/\/(\s+)(?:async\s+)?(?:this\.)?(?:let\s+[A-Za-z_$][\w$]*\s*=\s*)?(#?[A-Za-z_$][\w$]*)\s*(?:=\s*function\s*)?\(/;
  // 大見出しは、区画線と空のコメント行2行に挟まれた6空白の見出しとする。
  for (let i = 0; i + 6 < headerLines.length; i++) {
    if (!isDiv(headerLines[i]) || headerLines[i + 1].trim() !== '//' || headerLines[i + 2].trim() !== '//') continue;
    if (!/^\/\/\s+\S/.test(headerLines[i + 3]) || headerLines[i + 4].trim() !== '//' ||
        headerLines[i + 5].trim() !== '//' || !isDiv(headerLines[i + 6])) continue;
    assert(indentOf(headerLines[i + 3]) === 6,
      'header major form differs at line ' + (i + 4) + ' in ' + label);
  }
  const triples = [];
  for (let i = 0; i + 2 < headerLines.length; i++)
    if (isDiv(headerLines[i]) && /^\/\/\s+\S/.test(headerLines[i + 1]) && isDiv(headerLines[i + 2])) triples.push(i);
  for (let k = 0; k < triples.length; k++) {
    const end = k + 1 < triples.length ? triples[k + 1] : headerLines.length;
    const chunks = [];
    let cur = [];
    for (let i = triples[k] + 3; i < end; i++) {
      const line = headerLines[i];
      if (line.trim() === '' || line.trim() === '//') {
        if (cur.length) { chunks.push(cur); cur = []; }
      } else cur.push([i + 1, line]);
    }
    if (cur.length) chunks.push(cur);
    for (const chunk of chunks) {
      if (chunk.some(([, line]) => isDiv(line))) continue;
      const sigAt = chunk.findIndex(([, line]) => signature.test(line) &&
        (/\);\s*(\/\/.*)?$/.test(line) || /\(\s*$/.test(line) || /=\s*function\(\s*$/.test(line)));
      if (sigAt < 0) continue;
      for (let d = 0; d < sigAt; d++) {
        const expected = d === 0 ? 6 : null;
        const indent = indentOf(chunk[d][1]);
        assert(expected === null ? (indent === 6 || indent === 8) : indent === expected,
          'header entry form: description indent at line ' + chunk[d][0] + ' in ' + label);
      }
      assert(indentOf(chunk[sigAt][1]) === 6,
        'header entry form: signature indent at line ' + chunk[sigAt][0] + ' in ' + label);
      if (/\);\s*(\/\/.*)?$/.test(chunk[sigAt][1])) continue;
      let paramAt = 0;
      for (let j = sigAt + 1; j < chunk.length; j++) {
        const [lineNo, line] = chunk[j];
        const content = line.replace(/^\/\/\s*/, '');
        if (content === ');' || content === ');{') {
          assert(indentOf(line) === 6,
            'header entry form: closing indent at line ' + lineNo + ' in ' + label);
          paramAt = -1;
          break;
        }
        assert(indentOf(line) === (paramAt === 0 ? 10 : 8),
          'header entry form: parameter indent at line ' + lineNo + ' in ' + label);
        paramAt++;
        if (/\);\s*(\/\/.*)?$/.test(line)) { paramAt = -1; break; }
      }
    }
  }
}

function auditSelection(model, source) {
  const { ts } = parser(), mapped = syntaxBindings(model, source), pm = new Map(), active = reachable(model);
  for (const p of model.graph.pieces) pm.set(p.id, p);
  const units = [], failures = [];
  const root = pm.get(model.graph.roots[0]);
  const originalPage = mapped.sf.statements.length > 1 && mapped.sf.statements.filter(node =>
    ts.isExpressionStatement(node) && ts.isCallExpression(node.expression) &&
    node.expression.expression.getText(mapped.sf) === 'window.addEventListener' &&
    node.expression.arguments[0]?.text === 'load').length === 1;
  const originalClass = mapped.sf.statements.length === 1 && ts.isClassDeclaration(mapped.sf.statements[0]);
  units.push({ id: root.id, family: 'file', candidates: [
    { ref: 'js_file_screen_001', kind: 'specific', priority: 0, applicable: originalPage, reason: '固定画面のload・宣言・関数区画' },
    { ref: 'js_file_class_001', kind: 'specific', priority: 0, applicable: originalClass, reason: 'クラス単体のファイル構成' },
    { ref: 'js_file_001', kind: 'general', priority: 0, applicable: true, reason: '共通ファイル構成' }
  ] });
  for (const [node, id] of mapped.bindings) {
    const p = pm.get(id), candidates = [];
    let family = null;
    if (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
      family = 'function';
      const call = node.parent, member = ts.isCallExpression(call) && ts.isPropertyAccessExpression(call.expression) ? call.expression : null;
      const receiver = member && member.expression;
      const delegated = Boolean(member && member.name.text === 'on' && ts.isCallExpression(receiver) &&
        receiver.expression.getText(mapped.sf) === '$' && receiver.arguments.length === 1 &&
        receiver.arguments[0].getText(mapped.sf) === 'document' && call.arguments.length === 3 &&
        call.arguments[2] === node && ts.isFunctionExpression(node) && node.body.statements.length === 1 &&
        ts.isExpressionStatement(node.body.statements[0]) && ts.isCallExpression(node.body.statements[0].expression) &&
        !/[\r\n]|\/\/|\/\*/.test(node.getText(mapped.sf)));
      candidates.push({ ref: 'js_function_005', kind: 'specific', priority: 0, applicable: delegated,
        reason: delegated ? '登録済み委譲イベントの単一呼出コールバック' : '委譲イベント・単一処理・単行の条件を満たさない' });
      const asyncFunction = Boolean(node.modifiers?.some(m => m.kind === ts.SyntaxKind.AsyncKeyword));
      const functionRef = ts.isArrowFunction(node)
        ? (asyncFunction || ts.isBlock(node.body) ? 'js_function_003' : 'js_function_004')
        : asyncFunction ? 'js_function_002' : 'js_function_001';
      candidates.push({ ref: functionRef,
        kind: 'general', priority: 0, applicable: true, reason: '通常の関数種別を保持' });
    } else if (ts.isCallExpression(node)) {
      family = 'call';
      const named = ts.isIdentifier(node.expression);
      const absorbable = !(node.arguments || []).some(arg => ts.isFunctionExpression(arg) || ts.isArrowFunction(arg) ||
        ts.isObjectLiteralExpression(arg) || ts.isArrayLiteralExpression(arg));
      candidates.push({ ref: 'js_call_001', kind: 'specific', priority: 1, applicable: named && absorbable,
        reason: named && absorbable ? '名前付き関数呼出の登録形式' : '名前付きの直接呼出ではない、または引数に関数・オブジェクト・配列を含む' });
      let receiver = node, dom = true;
      while (ts.isCallExpression(receiver) && ts.isPropertyAccessExpression(receiver.expression)) {
        if (!['children', 'eq', 'css', 'prop', 'val', 'html', 'find', 'on', 'remove'].includes(receiver.expression.name.text)) { dom = false; break; }
        receiver = receiver.expression.expression;
      }
      dom = Boolean(dom && ts.isCallExpression(receiver) && receiver.expression.getText(mapped.sf) === '$' && ts.isPropertyAccessExpression(node.expression));
      candidates.push({ ref: 'js_event_dom_001', kind: 'specific', priority: 0, applicable: dom,
        reason: dom ? '登録メソッドだけからなるjQuery連鎖' : '登録DOM連鎖ではない' });
      candidates.push({ ref: 'js_expr_call_002', kind: 'general', priority: 0, applicable: true, reason: '一般の呼出式' });
      if (node.expression.getText(mapped.sf) === 'window.addEventListener' && node.arguments[0]?.text === 'load')
        units.push({ id: mapped.bindings.get(node.parent), family: 'load', candidates: [
          { ref: 'js_event_load_001', kind: 'specific', priority: 0, applicable: true, reason: '元ASTのload登録・callback内init/setEvent・importJs呼出を固定契約で検証' }
        ] });
    }
    if (family) units.push({ id, family, candidates });
    for (const [slot, nodes] of [['parameterPieceList', node.parameters], ['argumentPieceList', node.arguments],
      ['elementPieceList', node.elements], ['propertyPieceList', node.properties]]) {
      if (!nodes || nodes.length < 2) continue;
      const text = mapped.sf.text.slice(nodes[0].getStart(mapped.sf), nodes[nodes.length - 1].end);
      const layout = !/[\r\n]/.test(text) ? 'inline' : /(?:\r\n|\n|\r)[ \t]*,/.test(text) ? 'leading-comma' : 'trailing-comma';
      const ref = { inline: 'js_list_001', 'leading-comma': 'js_list_003', 'trailing-comma': 'js_list_002' }[layout];
      units.push({ id, slot, family: 'typed-list', candidates: [
        { ref: 'js_expr_array_rows_001', kind: 'specific', priority: 0,
          applicable: pm.get(id).ref === 'js_expr_array_rows_001', reason: '行形式の配列ピース自体が配置を持つ' },
        { ref, kind: 'specific', priority: 0, applicable: pm.get(id).ref !== 'js_expr_array_rows_001', reason: '元ASTの同種リスト2項目以上とカンマ配置' }
      ] });
    }
    if (ts.isIfStatement(node) && p.ref === 'js_if_010') {
      const elseIf = ts.isIfStatement(node.parent) && node.parent.elseStatement === node;
      units.push({ id, family: 'branch-chain', candidates: [
        { ref: 'js_if_010', kind: 'specific', priority: 0, applicable: elseIf, reason: elseIf ? '直前ifへのelse-if接続' : 'else-if接続ではない' },
        { ref: ts.isBlock(node.thenStatement) ? 'js_if_009' : 'js_if_007', kind: 'general', priority: 1, applicable: true, reason: '元の条件分岐を保持' }
      ] });
    } else if (ts.isIfStatement(node)) {
      const body = ts.isBlock(node.thenStatement) ? node.thenStatement.statements : [node.thenStatement];
      const notes = (ts.getLeadingCommentRanges(mapped.sf.text, node.pos) || []).map(range => mapped.sf.text.slice(range.pos, range.end));
      const guard = body.length === 1 && ts.isReturnStatement(body[0]) && !body[0].expression &&
        notes.at(-1)?.trim().endsWith('の場合');
      const assignment = p.slots.conditionMeaningRef && !node.elseStatement && ts.isExpressionStatement(node.thenStatement) &&
        ts.isBinaryExpression(node.thenStatement.expression) &&
        ts.isIdentifier(node.thenStatement.expression.left) &&
        node.thenStatement.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        notes.at(-1)?.trim().endsWith('の場合');
      // 縦揃え分岐列は構文バインドで全節の対応を検証済み。
      const chain = p.ref === 'js_if_003' && node.elseStatement && ts.isIfStatement(node.elseStatement);
      const blockFragment = model.graph.composition.rules.some(rule =>
        rule.ref === 'js_block_001' && rule.ids[0] === id);
      const blockRef = !ts.isBlock(node.thenStatement) ? 'js_if_007'
        : mapped.sf.getLineAndCharacterOfPosition(node.thenStatement.getStart(mapped.sf)).line ===
            mapped.sf.getLineAndCharacterOfPosition(node.thenStatement.end).line &&
          !node.elseStatement && !(ts.isIfStatement(node.parent) && node.parent.elseStatement === node) &&
          !blockFragment
          ? 'js_if_008' : 'js_if_009';
      units.push({ id, family: 'guard-input-contract', candidates: [
        { ref: 'js_if_003', kind: 'specific', priority: 0, applicable: Boolean(chain), reason: '単行の縦揃え分岐列' },
        { ref: 'js_if_001', kind: 'specific', priority: 0, applicable: Boolean(assignment), reason: '条件説明付き単純代入' },
        { ref: 'js_if_005', kind: 'specific', priority: 0, applicable: Boolean(guard), reason: guard ? '値なしreturnと元の条件説明' : '元に条件説明がない、または値なしreturnのガードではない' },
        { ref: blockRef, kind: 'general', priority: 0, applicable: true, reason: '元の条件分岐を保持' }
      ] });
    }
  }
  const blocks = [mapped.sf], pending = [...mapped.sf.statements];
  while (pending.length) {
    const node = pending.pop();
    if (ts.isBlock(node)) blocks.push(node);
    for (const child of node.getChildren(mapped.sf)) pending.push(child);
  }
  // 目的グループの境界は登録済みの所属と説明から決める。物理空行は参照しない。
  const purposeGroups = new Map();
  for (const rule of model.graph.composition.rules) {
    if (!['js_init_group_001', 'js_assign_002'].includes(rule.ref)) continue;
    for (const id of rule.ids) purposeGroups.set(id, rule);
  }
  for (const block of blocks) {
    const statements = block.statements;
    for (let i = 0; i < statements.length;) {
      const first = statements[i], descendants = [first];
      let nested = false;
      while (descendants.length) {
        const node = descendants.pop();
        if (ts.isFunctionLike(node) || ts.isClassLike(node)) nested = true;
        for (const child of node.getChildren(mapped.sf)) descendants.push(child);
      }
      const declaration = ts.isVariableStatement(first) && first.declarationList.declarations.length === 1;
      const assignment = ts.isExpressionStatement(first) && ts.isBinaryExpression(first.expression) &&
        first.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken;
      if (nested || !declaration && !assignment) { i++; continue; }
      const notes = ts.getLeadingCommentRanges(mapped.sf.text, first.pos) || [];
      const lastNote = notes.length ? mapped.sf.text.slice(notes[notes.length - 1].pos, notes[notes.length - 1].end).replace(/^\/\/\s*/, '').trim() : '';
      const purpose = /^(?:let |const |var |\w+\s*=)/.test(lastNote) ? '' : lastNote;
      let j = i + 1;
      while (j < statements.length) {
        const next = statements[j], gap = mapped.sf.text.slice(statements[j - 1].end, next.getStart(mapped.sf));
        const group = purposeGroups.get(mapped.bindings.get(first));
        const nextGroup = purposeGroups.get(mapped.bindings.get(next));
        if (group !== nextGroup || !/^[ \t]*(?:\/\/[^\r\n]*)?\s*$/.test(gap)) break;
        if (!group && (!purpose || /\/\//.test(gap))) break;
        if (declaration ? !(ts.isVariableStatement(next) && next.declarationList.declarations.length === 1 &&
          !(next.declarationList.declarations[0].initializer && ts.isFunctionLike(next.declarationList.declarations[0].initializer)))
          : !(ts.isExpressionStatement(next) && ts.isBinaryExpression(next.expression) && next.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken)) break;
        j++;
      }
      const ids = [...statements].slice(i, j).map(node => mapped.bindings.get(node));
      if (ids.length >= 2) units.push({ id: ids[0], ids, purpose, family: 'repeated-purpose-group', candidates: [
        { ref: declaration ? 'js_init_group_001' : 'js_assign_002', kind: 'specific', priority: 0, applicable: Boolean(purpose), reason: purpose ? '同種連続文と直接の共通目的コメント' : '直接の共通目的コメントがない。無効化コードは目的説明に転用しない' },
        { ref: pm.get(ids[0]).ref, kind: 'general', priority: 0, applicable: true, reason: '目的を推測せず元の各文を保持' }
      ] });
      else if (declaration && ids.length === 1 && first.declarationList.declarations[0].initializer && purpose === '初期化') {
        const inline = (ts.getTrailingCommentRanges(mapped.sf.text, first.end) || []).length > 0;
        units.push({ id: ids[0], family: 'initialization', candidates: [
          { ref: inline ? 'js_init_002' : 'js_init_001', kind: 'specific', priority: 0, applicable: true, reason: '元の初期化コメント・単独宣言・行末コメントの有無' }
        ] });
      }
      i = j;
    }
  }
  const headerIds = new Set(model.graph.composition.rules.find(r => r.ref === 'js_comment_header_002')?.ids);
  for (const id of active) {
    const p = pm.get(id);
    if (!p.ref.startsWith('js_comment_') || p.ref === 'js_comment_content_001') continue;
    const meaning = getMeaning(model, p), labels = new Set(['初期化', '値取得', '値設定', '結果設定', '結果取得', '戻り値', '表示', 'コールバック', '登録', '更新', '削除', '件数初期化']);
    // メソッド一覧の説明は、同名の処理コメントとは用途が異なる。
    if (p.ref === 'js_comment_note_001' && headerIds.has(id)) continue;
    if (p.ref === 'js_comment_note_001' || p.ref === 'js_comment_process_001') units.push({ id, family: 'comment', candidates: [
      { ref: 'js_comment_process_001', kind: 'specific', priority: 0, applicable: Boolean(meaning && labels.has(meaning.trim())), reason: '登録した処理目的語彙との一致' },
      { ref: 'js_comment_note_001', kind: 'general', priority: 0, applicable: true, reason: 'その他の前提・補足注記' }
    ] });
  }
  let eligible = 0, selected = 0;
  const decisions = [];
  for (const unit of units) {
    const choice = choosePiece(unit.candidates, unit.family), actual = new Set([pm.get(unit.id).ref]);
    for (const rule of model.graph.composition.rules)
      if (rule.ids.includes(unit.id) && (!unit.slot || rule.roles?.slot === unit.slot) &&
        (!unit.ids || JSON.stringify(rule.ids) === JSON.stringify(unit.ids))) actual.add(rule.ref);
    for (const macro of model.graph.composition.decompositions)
      if (macro.roots.includes(unit.id)) actual.add(pm.get(macro.id).ref);
    const pass = actual.has(choice.ref);
    if (choice.kind === 'specific') { eligible++; if (pass) selected++; }
    if (!pass) failures.push({ id: unit.id, expected: choice.ref, actual: [...actual] });
    decisions.push({ ...unit, expected: choice.ref, actual: [...actual], specific: choice.kind === 'specific', pass });
  }
  return { scope: ['file', 'load', 'function', 'call', 'comment', 'typed-list', 'guard-input-contract', 'repeated-purpose-group', 'initialization'], units: units.length, eligible, selected,
    usageRate: units.length ? selected / units.length * 100 : null,
    eligibleSelectionRate: eligible ? selected / eligible * 100 : null,
    unassessedFamilies: [],
    failures, decisions };
}

module.exports = { syntaxBindings, auditSelection, checkHeaderFrameText };
