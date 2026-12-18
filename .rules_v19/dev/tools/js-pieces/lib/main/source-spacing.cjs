'use strict';

const { assert } = require('../io.cjs');
const fmt = require('../source-format.cjs');
const render = require('../render-graph.cjs');
const { syntaxBindings } = require('./source-select.cjs');

function functionStarts(model, source) {
  const { sf, bindings } = syntaxBindings(model, source);
  const nodes = new Map();
  for (const [node, id] of bindings) nodes.set(id, node);
  const results = [];
  for (const [key, plan] of Object.entries(model.spacing.plans)) {
    const first = plan.boundaries[0];
    if (!['js_blank_012', 'js_blank_102'].includes(first?.ref)) continue;
    const owner = nodes.get(key.split(':')[0]);
    const body = owner?.body;
    assert(body?.statements, 'spacing: function body ' + key);
    const lines = body.getText(sf).slice(1, -1).trim().split(/\r?\n/);
    // 条件説明が文に所属する場合も、出力上の説明1行＋文1行で判定する。
    const single = body.statements.length === 1 && lines.length === 2 &&
      /^\/\/\s*\S/.test(lines[0]) && !/[\r\n]/.test(body.statements[0].getText(sf));
    results.push({ key, first, expected: single ? 'js_blank_102' : 'js_blank_012' });
  }
  return results;
}

// 境界の位置はピースから取得し、実際の行数は出力文字列で測る。
function inspect(model, registry, source) {
  const { graph, comments, spacing } = model;
  const layout = graph.composition.rules.find(r => r.ref === 'js_layout_source_format_001');
  const positions = new Map();
  const canonical = render(graph, registry, comments, spacing, false, '', null, positions);
  const tokens = fmt.scanTokens(canonical), out = fmt.scanTokens(source), order = [];
  layout.roles.tokens.forEach((t, i) => { order[t.index] = i; });
  assert(out.length === order.length, 'spacing: token count');
  const changes = new Map(), specified = new Map();
  let checked = 0, implicit = 0;
  for (const [key, plan] of Object.entries(spacing.plans)) {
    for (const b of plan.boundaries) {
      const at = positions.get(b.after || '/' + b.before);
      if (at === undefined) {
        assert(b.count === 0, 'spacing: unlocated nonzero boundary ' + key);
        implicit++;
        continue;
      }
      let lo = 0, hi = tokens.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (tokens[mid].end <= at) lo = mid + 1;
        else hi = mid;
      }
      const i = lo === tokens.length ? lo : order[lo];
      assert(!specified.has(i) || specified.get(i).b.count === b.count, 'spacing: duplicate ' + key);
      specified.set(i, { key, b });
      checked++;
    }
  }
  // 空ブロック・引数列・継続節・コンパクト形式を含め、指定されない空行を全トークン間で検出する。
  for (let i = 0; i <= out.length; i++) {
    const { key, b } = specified.get(i) || { key: 'implicit', b: { count: 0 } };
    const start = out[i - 1]?.end ?? 0, end = out[i]?.start ?? source.length;
    const gap = source.slice(start, end), lines = gap.split('\n').length - 1;
    const actual = Math.max(0, lines - Number(i > 0));
    if (actual === b.count) continue;
    if (!specified.has(i)) assert(out[i - 1]?.text === '{' && out[i]?.text === '}',
      'spacing: unplanned blank ' + source.slice(start - 30, end + 30));
    const indent = lines ? gap.slice(gap.lastIndexOf('\n') + 1) :
      source.slice(source.lastIndexOf('\n', start - 1) + 1, start).match(/^[ \t]*/)[0] + '  ';
    const count = b.count + Number(i > 0);
    changes.set(i, { start, end, text: '\n'.repeat(count) + indent, delta: count - lines, key, b, actual });
  }
  return { canonical, layout, changes, implicit, checked };
}

function applyProductSpacing(model, registry) {
  const { graph, comments, spacing } = model;
  const source = fmt.renderSourceFormat(model, render(graph, registry, comments, spacing, false), { annotate: false });
  let changed = false;
  for (const { first, expected } of functionStarts(model, source)) {
    if (first.ref === expected) continue;
    Object.assign(first, { ref: expected, version: registry.get(expected).version,
      count: expected === 'js_blank_102' ? 0 : 1 });
    changed = true;
  }
  const { canonical, layout, changes } = inspect(model, registry, source);
  if (!changed && !changes.size) return;
  const old = layout.roles, edits = [...changes.values()].sort((a, b) => a.start - b.start);
  let result = '', last = 0;
  for (const e of edits) {
    result += source.slice(last, e.start) + e.text;
    last = e.end;
  }
  result += source.slice(last);
  const offsets = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === '\n') offsets.push(i + 1);
  const annotations = old.annotations.map(mark => {
    const start = offsets[mark.line - 1];
    const pos = start + source.slice(start).match(/^[ \t]*/)[0].length;
    let line = mark.line;
    for (const e of edits) {
      if (e.end > pos) break;
      line += e.delta;
    }
    return { ...mark, line };
  });
  layout.roles = fmt.createFormat(model, result, canonical, annotations, old.sourcePath);
  layout.roles.sourceCommit = old.sourceCommit;
  layout.roles.uncommentedConditions = old.uncommentedConditions;
  const check = inspect(model, registry, result);
  assert(!check.changes.size, 'spacing conflict ' + JSON.stringify([...check.changes.values()][0]));
}

module.exports = { applyProductSpacing, inspect, functionStarts };
