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

function generateJs(model, registry) {
  const graph = model.graph;
  const definitions = new Map(graph.defs.map(definition => [definition.id, definition]));
  for (const piece of graph.pieces) if (piece.ref === 'js_expr_regex_001') regexLiteral(definitions.get(piece.slots.patternDataRef).value, definitions.get(piece.slots.flagSet).value);
  const refs = new Set();
  for (const piece of graph.pieces) refs.add(piece.ref + '@' + piece.version);
  for (const rule of graph.composition.rules) refs.add(rule.ref + '@' + rule.version);
  for (const group of graph.alignment.groups) refs.add(group.ref + '@' + (group.version || registry.get(group.ref).version));
  for (const plan of Object.values(model.spacing.plans)) for (const boundary of plan.boundaries) refs.add(boundary.ref + '@' + boundary.version);
  assert(registry.has('js_file_001'), 'missing file reference');
  let code = '// @piece js_file_001@' + registry.get('js_file_001').version + ' children=' + [...refs].sort().join(',') + '\n';
  code += renderGraph(graph, registry, model.comments, model.spacing, true);
  if (!model.target.finalNewline) code = code.replace(/\n$/, '');
  if (model.target.lineEnding === 'CRLF') code = code.replace(/\n/g, '\r\n');
  // Parse only: generated product code must never execute inside the converter.
  new vm.Script(code, { filename: model.target.path });
  return Buffer.from(code, 'utf8');
}

module.exports = { generateJs, regexLiteral };
