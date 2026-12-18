'use strict';

const vm = require('node:vm');
const renderGraph = require('./render-graph.cjs');
const { assert } = require('./io.cjs');

function regexLiteral(pattern, flags = '') {
  assert(pattern.length > 0 && !/[\r\n\u2028\u2029]/.test(pattern), 'invalid regex literal body');
  let escaped = false;
  let classDepth = 0;
  for (const char of pattern) {
    if (escaped) { escaped = false; continue; }
    if (char === '\\') { escaped = true; continue; }
    if (char === '[' && (classDepth === 0 || flags.includes('v'))) classDepth++;
    if (char === ']' && classDepth > 0) classDepth--;
    if (char === '/') assert(classDepth > 0, 'unescaped regex delimiter');
  }
  new RegExp(pattern, flags);
  return pattern;
}

// [F601][I057][I058][I059][O032] 明示された履歴書式のモデルだけ専用展開へ接続
function generateJs(model, registry, options = {}) {
  // v18以前の採用集合は当時の入力契約・描画を維持する。
  if (require('./collection.cjs').isPrior(model)) return require('./v18-generate-js.cjs').generateJs(...arguments);

  const graph = model.graph;
  const definitions = new Map(graph.defs.map(definition => [definition.id, definition]));
  for (const piece of graph.pieces) if (piece.ref === 'js_expr_regex_001') regexLiteral(definitions.get(piece.slots.patternDataRef).value, definitions.get(piece.slots.flagSet).value);
  const refs = new Set();
  for (const piece of graph.pieces) refs.add(piece.ref + '@' + piece.version);
  for (const rule of graph.composition.rules) refs.add(rule.ref + '@' + rule.version);
  for (const group of graph.alignment.groups) refs.add(group.ref + '@' + (group.version || registry.get(group.ref).version));
  for (const plan of Object.values(model.spacing.plans)) for (const boundary of plan.boundaries) refs.add(boundary.ref + '@' + boundary.version);
  assert(registry.has('js_file_001'), 'missing file reference');
  const fileAnnotation = '// @piece js_file_001@' + registry.get('js_file_001').version + ' children=' + [...refs].sort().join(',') + '\n';
  // [F601][L002] 明示的な履歴専用モデルだけを書式再現へ接続する。
  const historicalFormat = require('./source-format.cjs').verifyFormat(model);
  const sourceLayout = graph.composition.rules.some(rule => rule.ref === 'js_layout_source_001');
  let code;
  if (historicalFormat) {
    const canonical = renderGraph(graph, registry, model.comments, model.spacing, false);
    code = require('./source-format.cjs').renderSourceFormat(model, canonical, { receipt: options.sourceReceipt });
  } else {
    code = (sourceLayout ? '' : fileAnnotation) + renderGraph(graph, registry, model.comments, model.spacing, true, fileAnnotation);
    if (!model.target.finalNewline) code = code.replace(/\n$/, '');
    if (model.target.lineEnding === 'CRLF') code = code.replace(/\n/g, '\r\n');
  }
  // Parse only: generated product code must never execute inside the converter.
  if (graph.pieces.some(piece => ['js_import_named_001','js_export_named_001'].includes(piece.ref))) {
    const checked = require('node:child_process').spawnSync(process.execPath,
      ['--check','--input-type=module'], { input: code, encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024 });
    assert(!checked.error && checked.status === 0,
      'module syntax check failed: ' + (checked.error?.message || checked.stderr || 'no exit status'));
  } else new vm.Script(code, { filename: model.target.path });
  const indexAudit = require('./function-index.cjs').auditIndex(model,registry,code);
  if(options.onIndexAudit) options.onIndexAudit(indexAudit);
  return Buffer.from(code, 'utf8');
}

module.exports = { generateJs, regexLiteral };
