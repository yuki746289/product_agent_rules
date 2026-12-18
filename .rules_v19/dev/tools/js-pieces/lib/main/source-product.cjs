'use strict';

const { assert } = require('../io.cjs');
const { validateModel } = require('../validate.cjs');
const { createFormat, renderSourceFormat } = require('../source-format.cjs');
const renderGraph = require('../render-graph.cjs');
const header = require('./source-header.cjs');
const { fileKind } = require('../collection.cjs');
const spacing = require('./source-spacing.cjs');
const { auditSelection } = require('./source-select.cjs');

function rebuildProductHeader(input, registry) {
  const { assembleFrame, checkProductFrame, LINE } = require('./source-header.cjs');
  const { renderSourceFormat } = require('../source-format.cjs');
  const model = structuredClone(input);
  const { graph, target, comments, spacing } = model;
  assert(fileKind(model) === 'js_file_screen_001', 'frame: screen model required');
  const rules = graph.composition.rules;
  const header = rules.find(rule => rule.ref === 'js_comment_header_002');
  const layout = rules.find(rule => rule.ref === 'js_layout_source_format_001');
  const plan = spacing.plans['FILE:roots'];
  const entities = plan.entities;
  const pieces = new Map(graph.pieces.map(piece => [piece.id, piece]));
  const plain = renderSourceFormat(model, renderGraph(graph, registry, comments, spacing, false), { annotate: false });
  const lines = plain.split('\n');
  const added = require('./source-header.cjs').selectLoadHeading(graph, plan, pieces, registry, lines);
  const first = entities.findIndex(item => !item.comment);
  const attachment = rules.find(rule => rule.ref === 'js_comment_attach_001' && rule.ids[0] === entities[first].id);
  const leading = attachment?.roles.leading;
  assert(leading?.length && leading.every((id, i) => entities[first - leading.length + i].id === id),
    'frame: ambiguous body attachment');
  const body = first - leading.length;
  const start = entities.findIndex((item, i) => i < body && pieces.get(item.id).ref === 'js_comment_divider_003');
  assert(start >= 0 && body > start + 1, 'frame: missing opening position');
  const hasEnd = pieces.get(entities[body - 1].id).ref === 'js_comment_divider_003';
  const openId = entities[start].id;
  let serial = graph.pieces.length;
  let closeId = entities[body - 1].id;
  if (!hasEnd) {
    do { closeId = 'S_P' + String(++serial).padStart(6, '0'); } while (pieces.has(closeId));
  }

  const frame = assembleFrame(registry, openId, closeId, () =>
    entities.slice(start + 1, hasEnd ? body - 1 : body).map(item => pieces.get(item.id)));
  const top = lines.findIndex(line => /^\/{10,}$/.test(line));
  const bodyLine = lines.findIndex((line, i) => i > top && line.trim() && !line.startsWith('//'));
  assert(top >= 0 && bodyLine > top && /^  \/{69}$/.test(lines[bodyLine]), 'frame: body boundary');
  // 再作製時は既存の空行を取り除き、正本の境界設定から配置し直す。
  let last = bodyLine - 1;
  while (last > top && !lines[last].trim()) last--;
  assert(hasEnd === /^\/{10,}$/.test(lines[last]), 'frame: inconsistent input boundary');
  const original = layout.roles;
  graph.pieces[graph.pieces.indexOf(pieces.get(openId))] = frame[0];
  if (hasEnd) graph.pieces[graph.pieces.indexOf(pieces.get(closeId))] = frame.at(-1);
  else {
    graph.pieces.push(frame.at(-1));
    const boundary = plan.boundaries[body];
    plan.boundaries.splice(body, 0, { ...plan.boundaries[body - 1], before: boundary.before, after: closeId });
    boundary.before = closeId;
  }
  entities.splice(start, body - start, ...frame.map(piece => ({ id: piece.id, comment: true })));
  header.ids = entities.slice(0, start + frame.length).map(item => item.id);
  header.roles.headerAndIndex = [...header.ids];
  header.roles.frame = { open: openId, close: closeId };
  const canonical = renderGraph(graph, registry, comments, spacing, false);
  const framed = [LINE, LINE];
  framed.splice(1, 0, ...lines.slice(top + 1, last + 1 - Number(hasEnd)));
  const gap = plan.boundaries[header.ids.length];
  assert(gap.before === closeId && gap.after === leading[0] &&
    Number.isSafeInteger(gap.count) && gap.count >= 0, 'frame: invalid body spacing');
  const prefix = [...lines.slice(0, top), ...framed, ...Array(gap.count).fill('')];
  const output = [...prefix, ...lines.slice(bodyLine)].join('\n');
  const { end } = checkProductFrame(output, target.path, true);
  assert(prefix.length - end === gap.count, 'frame: body spacing mismatch');
  const shift = prefix.length - bodyLine + added;
  const annotations = original.annotations.map(item => ({
    ...item, line: item.line > bodyLine ? item.line + shift : item.line
  }));
  layout.roles = createFormat(model, output, canonical, annotations, target.path);
  layout.roles.sourceCommit = original.sourceCommit;
  layout.roles.uncommentedConditions = original.uncommentedConditions;
  validateModel(model, registry);
  return model;
}


// 同一目的の宣言・代入は正本の所属に基づいて決定する。
function groupedBoundaries(model, registry, layout) {
  const plans = Object.values(model.spacing.plans);
  const rules = model.graph.composition.rules;
  const groups = rules.filter(r => r.ref === 'js_init_group_001' || r.ref === 'js_assign_002');
  const audit = auditSelection(model, layout.source);
  for (const d of audit.decisions) {
    if (!d.pass && d.ids && ['js_init_group_001', 'js_assign_002'].includes(d.expected))
      groups.push({ ids: d.ids });
  }
  const pairs = new Set();
  for (const { ids } of groups)
    for (let i = 1; i < ids.length; i++) pairs.add(ids[i - 1] + ':' + ids[i]);
  // 同じオブジェクトへの連続した定数設定。関数登録や呼出しを含む代入はまとめない。
  const { ts } = require('../function-source.cjs').parser();
  const { sf, bindings } = require('./source-select.cjs').syntaxBindings(model, layout.source);
  const targets = new Map();
  for (const [node, id] of bindings) {
    if (!ts.isExpressionStatement(node) || !ts.isBinaryExpression(node.expression)) continue;
    const { left, right, operatorToken } = node.expression;
    if (operatorToken.kind !== ts.SyntaxKind.EqualsToken || !ts.isPropertyAccessExpression(left) ||
        !ts.isLiteralExpression(right)) continue;
    let base = left.expression;
    while (ts.isPropertyAccessExpression(base)) base = base.expression;
    if (ts.isIdentifier(base) || base.kind === ts.SyntaxKind.ThisKeyword)
      targets.set(id, left.expression.getText(sf));
  }
  for (const plan of plans) {
    for (const { before, after } of plan.boundaries) {
      if (targets.has(before) && targets.get(before) === targets.get(after))
        pairs.add(before + ':' + after);
    }
  }
  const gaps = plans.flatMap(plan => plan.boundaries.filter(gap =>
    ['js_blank_002', 'js_blank_004'].includes(gap.ref) && pairs.has(gap.before + ':' + gap.after)));
  if (!gaps.length) return;
  for (const gap of gaps) {
    Object.assign(gap, { ref: 'js_blank_003', version: registry.get('js_blank_003').version, count: 0 });
    layout.changed = true;
  }
}

// [F743] 書式の適用前に、本文の構文と対応する使用箇所を確定する。
function rebuildProduct(input, registry) {
  assert(require('../collection.cjs').isProduct(input), 'rebuild: supported source model required');
  const model = fileKind(input) === 'js_file_screen_001'
    ? rebuildProductHeader(input, registry)
    : structuredClone(input);
  const { graph, comments, spacing } = model;
  const canonical = () => renderGraph(graph, registry, comments, spacing, false);
  const rules = graph.composition.rules;
  const layout = rules.find(r => r.ref === 'js_layout_source_format_001');
  const old = layout.roles;
  const plain = renderSourceFormat(model, canonical(), { annotate: false });
  const inputLayout = { source: plain, annotations: old.annotations };
  const sections = require('./source-header.cjs').rebuildSections(model, registry, inputLayout);
  groupedBoundaries(model, registry, sections);
  const { source, annotations, changed } = sections;
  const audit = auditSelection(model, source);
  const pieces = new Map(graph.pieces.map(p => [p.id, p]));
  for (const decision of audit.decisions.filter(d => !d.pass)) {
    const { id, expected: ref, ids, purpose } = decision;
    const piece = pieces.get(id);
    const version = registry.get(ref).version;
    if (ref === 'js_function_001' && piece.ref === 'js_function_005') {
      const child = piece.slots.statementPiece;
      const fixed = 'js_blank_108';
      const boundary = (before, after) => ({ before, after, ref: fixed,
        version: registry.get(fixed).version, count: 0 });
      piece.ref = ref;
      piece.version = version;
      piece.slots.statementPieceList = [child];
      delete piece.slots.statementPiece;
      spacing.plans[id + ':statementPieceList'] = {
        entities: [{ id: child, comment: false, leading: true }],
        boundaries: [boundary(null, child), boundary(child, null)], fixed
      };
    } else if (['js_init_group_001', 'js_assign_002'].includes(ref) && purpose) {
      const plan = Object.values(spacing.plans).find(plan => plan.entities.some(e => e.id === id));
      const start = plan.entities.findIndex(e => e.id === id);
      for (let i = 1; i < ids.length; i++) {
        const gap = plan.boundaries[start + i];
        assert(gap.before === ids[i - 1] && gap.after === ids[i], 'group: non-adjacent statements');
        if (gap.count) {
          gap.ref = 'js_blank_003';
          gap.version = registry.get(gap.ref).version;
          gap.count = 0;
        }
      }
      const prior = rules.find(rule => rule.ref === ref && rule.ids[0] === id);
      if (prior) {
        assert(ids.every((v, i) => prior.ids[i] === v) && prior.ids.length === ids.length + 1 &&
          prior.roles.purpose === purpose, 'group: conflicting purposes');
        const gap = plan.boundaries[start + ids.length];
        Object.assign(gap, { ref: 'js_blank_004', version: registry.get('js_blank_004').version, count: 1 });
        prior.ids = ids;
      } else rules.push({ ref, version, ids, roles: { purpose } });
    } else throw Error('selection: ' + id + ' requires ' + ref);
  }
  if (changed || audit.failures.length || source !== plain) {
    assert(!old.sourceCorrections?.length, 'unexpected product corrections');
    layout.roles = createFormat(model, source, canonical(), annotations, old.sourcePath);
    layout.roles.sourceCommit = old.sourceCommit;
    layout.roles.uncommentedConditions = old.uncommentedConditions;
  }
  require('./source-header.cjs').restoreClassHeading(model, registry);
  require('./source-index.cjs').rebuildIndex(model, registry);
  require('./source-spacing.cjs').applyProductSpacing(model, registry);
  validateModel(model, registry);
  return model;
}


// 保存前に出力そのものを検査する。元のJSや履歴リポジトリには依存しない。
function verifyProduct(model, registry, code) {
  const text = code.toString('utf8');
  const { end } = header.checkProductFrame(text, model.target.path, fileKind(model) === 'js_file_screen_001');
  header.checkSections(model, text);
  if (fileKind(model) === 'js_file_screen_001') header.checkLoadHeading(text, end);
  const plain = text.replace(/^ *\/\/ @piece .*\r?\n/gm, '');
  const scan = spacing.inspect(model, registry, plain);
  assert(!scan.changes.size, 'product: blank line mismatch');
  assert(spacing.functionStarts(model, plain).every(x => x.first.ref === x.expected),
    'product: function layout mismatch');
  const selected = auditSelection(model, plain);
  assert(!selected.failures.length, 'product: incorrect piece selection');
  const indexed = structuredClone(model);
  require('./source-index.cjs').rebuildIndex(indexed, registry);
  assert(require('node:util').isDeepStrictEqual(indexed, model), 'product: stale method index');
  return { boundaries: scan.checked, zeroOnly: scan.implicit, selectionUnits: selected.units };
}

module.exports = { rebuildProduct, verifyProduct };
