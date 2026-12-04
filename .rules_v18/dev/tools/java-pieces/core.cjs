'use strict';

const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { assert, parseJson, sha256, jsonBytes, createContext, resolveInside, saveBundle } = require('../js-pieces/lib/io.cjs');
const schema = require('./schema.cjs');
const capabilities = require('./data/capabilities.json');
const { apply } = require('./update.cjs');
const { functionCatalog, catalogMd, changeCatalog, changesMd } = require('./documentation.cjs');
const VERSION = '1.1.0';
function toolInventory() {
  const names=['java-pieces.cjs','core.cjs','schema.cjs','update.cjs','documentation.cjs','case-report.cjs','JavaAudit.java','data/capabilities.json','../js-pieces/lib/io.cjs','../js-pieces/lib/documentation.cjs'];
  return names.sort().map(file=>({path:file,sha256:sha256(fs.readFileSync(path.resolve(__dirname,file)))}));
}
const keywords = new Set(('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null _').split(' '));
const namePattern = /^[\p{ID_Start}_$][\p{ID_Continue}$]*$/u;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const categoryAllows = (actual, expected) => expected.split('|').includes(actual) || expected === 'annotationValue' && actual === 'expression';
function exact(value, fields, optional = []) {
  assert(object(value) && fields.every(key => Object.hasOwn(value, key)) && Object.keys(value).every(key => [...fields, ...optional].includes(key)), 'Unknown or missing field: ' + fields.join(','));
}
function integerText(value) { return typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : typeof value === 'string' && /^-?(?:0|[1-9][0-9]*)$/.test(value) ? value : null; }
function definition(d) {
  exact(d, ['id', 'kind', 'value']);
  const v = d.value;
  if (d.kind === 'identifier') assert(typeof v === 'string' && namePattern.test(v) && !keywords.has(v), 'Invalid identifier: ' + d.id);
  else if (d.kind === 'qualified') assert(typeof v === 'string' && v.split('.').every(part => namePattern.test(part)) && !/[\r\n]/.test(v), 'Invalid qualified name: ' + d.id);
  else if (d.kind === 'meaning') assert(typeof v === 'string' && v.length > 0 && v.length <= 2000 && !/[\r\n\u2028\u2029]/.test(v) && !/\\u+[0-9a-fA-F]{4}/.test(v), 'Invalid meaning: ' + d.id);
  else if (d.kind === 'date') {
    assert(typeof v === 'string' && /^\d{4}\/\d{2}\/\d{2}$/.test(v), 'Invalid date: ' + d.id);
    const [year, month, day] = v.split('/').map(Number), date = new Date(Date.UTC(year, month - 1, day));
    assert(date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day, 'Invalid calendar date');
  }
  else if (d.kind === 'string') assert(typeof v === 'string', 'Invalid string: ' + d.id);
  else if (d.kind === 'character') assert(typeof v === 'string' && v.length === 1 && !/[\ud800-\udfff]/.test(v), 'Invalid char: ' + d.id);
  else if (d.kind === 'boolean') assert(typeof v === 'boolean', 'Invalid boolean: ' + d.id);
  else if (d.kind === 'integer' || d.kind === 'long') {
    const text = integerText(v); assert(text !== null, 'Invalid integer: ' + d.id);
    const bits = d.kind === 'long' ? 64n : 32n;
    assert(BigInt(text) >= -(1n << bits - 1n) && BigInt(text) < 1n << bits - 1n, 'Integer out of range: ' + d.id);
  } else if (d.kind === 'decimal') assert((typeof v === 'number' && Number.isFinite(v) && v >= 0) || typeof v === 'string' && /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?[dDfF]?$/.test(v), 'Invalid decimal: ' + d.id);
  else throw Error('Unknown definition kind: ' + d.kind);
}

function load(root, model, readFile) {
  const context = createContext(root, readFile);
  exact(model.references, ['manifestPath', 'manifestSha256']);
  assert(capabilities.collections[model.references.manifestPath] === model.references.manifestSha256, 'Unsupported reference collection');
  const manifestBytes = context.read(model.references.manifestPath);
  assert(sha256(manifestBytes) === model.references.manifestSha256, 'Manifest SHA mismatch');
  const manifest = parseJson(manifestBytes, 'Java reference manifest');
  assert(manifest.language === 'java' && manifest.version === '1.0', 'Invalid Java manifest');
  const directory = path.dirname(context.resolve(model.references.manifestPath));
  const documents = new Map();
  for (const file of manifest.files) {
    const absolute = context.resolve(path.resolve(directory, file.path));
    const bytes = context.read(absolute); assert(sha256(bytes) === file.sha256, 'Reference SHA mismatch: ' + file.path);
    assert(!documents.has(absolute), 'Duplicate reference file');
    documents.set(absolute, bytes.toString('utf8').replaceAll('\r\n', '\n'));
  }
  const registry = new Map();
  for (const item of manifest.definitions) {
    const spec = schema.specs[item.id];
    assert(spec && item.version === spec.version && !registry.has(item.id), 'Unsupported or duplicate reference ID: ' + item.id);
    const text = documents.get(context.resolve(path.resolve(directory, item.file)));
    assert(text, 'Unpinned definition file: ' + item.id);
    const start = text.indexOf('<a id="' + item.id + '"></a>'); assert(start >= 0, 'Missing anchor: ' + item.id);
    const next = text.indexOf('<a id="', start + 5);
    const section = text.slice(start, next < 0 ? undefined : next);
    const match = section.match(/```text\n([\s\S]*?)\n```/);
    assert(match && match[1] === spec.template, 'Unsupported template change: ' + item.id);
    registry.set(item.id, { ...item, ...spec, template: match[1] });
  }
  assert(registry.size === Object.keys(schema.specs).length, 'Incomplete registered definitions');
  return { registry, inputs: context.reads };
}

function validate(model, registry) {
  exact(model, ['format', 'formatVersion', 'language', 'structure', 'target', 'references', 'definitions', 'pieces', 'root', 'comments', 'alignment']);
  assert(model.format === 'java-pieces' && model.formatVersion === '1.0' && model.language === 'java', 'Unsupported model format');
  assert(['rest_servlet', 'websocket', 'filter', 'operation_shared', 'operation_business', 'table_facade', 'table_select', 'table_update', 'library_assembly', 'database_library', 'library'].includes(model.structure), 'Unknown product structure');
  exact(model.target, ['path', 'encoding', 'lineEnding', 'finalNewline', 'release']);
  assert(typeof model.target.path === 'string' && model.target.path.endsWith('.java') && !/^(?:[A-Za-z]:|[\\/])/.test(model.target.path) && !model.target.path.split(/[\\/]/).includes('..'), 'Invalid target path');
  assert(model.target.encoding === 'utf-8' && ['LF', 'CRLF'].includes(model.target.lineEnding) && typeof model.target.finalNewline === 'boolean' && model.target.release === 14, 'Unsupported encoding/release');
  assert(Array.isArray(model.definitions) && Array.isArray(model.pieces), 'Invalid graph');
  const defs = new Map(), pieces = new Map();
  for (const d of model.definitions) { definition(d); assert(/^[A-Za-z]\w*$/.test(d.id) && !defs.has(d.id), 'Duplicate/invalid definition ID'); defs.set(d.id, d); }
  for (const p of model.pieces) {
    exact(p, ['id', 'ref', 'version', 'slots']);
    assert(/^[A-Za-z]\w*$/.test(p.id) && !pieces.has(p.id), 'Duplicate/invalid piece ID');
    assert(registry.has(p.ref) && registry.get(p.ref).version === p.version, 'Unknown piece reference/version: ' + p.ref);
    pieces.set(p.id, p);
  }
  const childRefs = new Map();
  const get = id => { assert(pieces.has(id), 'Missing child: ' + id); return pieces.get(id); };
  for (const p of pieces.values()) {
    const spec = registry.get(p.ref); exact(p.slots, Object.keys(spec.slots)); const children = [];
    for (const [key, contract] of Object.entries(spec.slots)) {
      const value = p.slots[key], nullable = contract.endsWith('?'), kind = nullable ? contract.slice(0, -1) : contract;
      if (nullable && value === null) continue;
      if (kind.startsWith('def:')) { assert(defs.has(value) && defs.get(value).kind === kind.slice(4), 'Definition kind mismatch: ' + p.id + '.' + key); }
      else if (kind.startsWith('node:') || kind.startsWith('list:')) {
        const list = kind.startsWith('list:') ? value : [value]; assert(Array.isArray(list), 'Expected list: ' + p.id);
        for (const id of list) { const child = get(id); assert(categoryAllows(registry.get(child.ref).category, kind.slice(5)), 'Child category mismatch: ' + p.id + '.' + key); children.push(id); }
      } else if (kind === 'boolean') assert(typeof value === 'boolean', 'Expected boolean: ' + p.id);
      else if (kind.startsWith('choice:')) assert(kind.slice(7).split('|').includes(value), 'Invalid fixed choice: ' + p.id);
      else if (['binary', 'unary', 'assignment'].includes(kind)) assert(schema[kind].includes(value), 'Invalid operator: ' + p.id);
      else if (kind === 'modifiers') assert(Array.isArray(value) && new Set(value).size === value.length && value.every(v => schema.modifiers.includes(v)), 'Invalid modifiers: ' + p.id);
      else if (kind === 'blanks') {
        assert(Array.isArray(value) && value.length === p.slots.items.length + 1, 'N+1 boundary mismatch: ' + p.id);
        for (const b of value) { exact(b, ['ref', 'version', 'count']); const blank = registry.get(b.ref); assert(blank?.category === 'blank' && blank.version === b.version && String(b.count) === blank.template, 'Invalid blank boundary: ' + p.id); }
      } else throw Error('Unsupported contract: ' + kind);
    }
    childRefs.set(p.id, children);
    if (p.ref === 'java_type_wildcard_001') assert((p.slots.direction === 'none') === (p.slots.bound === null), 'Wildcard bound mismatch');
    if (p.ref === 'java_type_union_001') assert(p.slots.alternatives.length >= 2, 'Union requires multiple alternatives');
    if (p.ref === 'java_type_generic_001') assert(p.slots.arguments.length > 0, 'Generic type requires arguments');
    if (p.ref === 'java_array_new_001') assert(p.slots.dimensions.length > 0, 'Array requires dimensions');
    if (p.ref === 'java_unary_001' && p.slots.postfix) assert(['++', '--'].includes(p.slots.operator), 'Invalid postfix operator');
    if (['java_assign_001', 'java_unary_001'].includes(p.ref) && (p.ref === 'java_assign_001' || ['++', '--'].includes(p.slots.operator))) assert(['java_name_001', 'java_member_001', 'java_array_access_001'].includes(get(p.slots.target || p.slots.value).ref), 'Invalid assignment target');
    if (p.ref === 'java_if_single_001') assert(!get(p.slots.then).ref.startsWith('java_if_'), 'Nested single if requires block');
    if (p.ref === 'java_statement_001') assert(['java_call_001', 'java_new_001', 'java_assign_001', 'java_unary_001'].includes(get(p.slots.expression).ref), 'Invalid expression statement');
    if (p.ref === 'java_try_001') assert(p.slots.resources.length || p.slots.catches.length || p.slots.finally !== null, 'Bare try is invalid');
    if (p.ref === 'java_comment_header_001') for (const key of ['summary', 'added', 'modified', 'deleted']) assert(!defs.get(p.slots[key]).value.includes('*/'), 'Block comment terminator is not allowed in meaning');
    if (p.slots.parameters) { const parameters = p.slots.parameters.map(get); const varargs = parameters.findIndex(n => n.slots.varargs); assert(varargs < 0 || varargs === parameters.length - 1, 'Varargs must be last'); }
    if (['java_method_001', 'java_constructor_001'].includes(p.ref)) assert(p.slots.parameterLayout === schema.parameterLayout(model.structure, defs.get(p.slots.name).value, p.slots.parameters.length), 'Definition argument layout does not match the category/count rule');
    if (p.ref === 'java_websocket_delegate_001') {
      assert(model.structure === 'websocket', 'WebSocket delegate is only valid in websocket structure');
      let receiver = get(p.slots.receiver);const receiverIds=new Set();
      while(receiver.ref==='java_member_001') {assert(!receiverIds.has(receiver.id),'Cyclic WebSocket dependency reference');receiverIds.add(receiver.id);receiver=get(receiver.slots.receiver);}
      assert(['java_name_001','java_this_001','java_super_001'].includes(receiver.ref), 'WebSocket receiver must be a dependency reference');
      const names = [defs.get(p.slots.sessionName).value, defs.get(p.slots.payloadName).value];
      assert(new Set(names).size === 2 && !names.includes('e'), 'WebSocket parameter names must be distinct and may not shadow catch e');
    }
  }
  exact(model.comments, ['leading', 'inline']);
  for (const [tableName, table] of Object.entries(model.comments)) {
    assert(object(table), 'Invalid comment ownership');
    for (const [owner, ids] of Object.entries(table)) {
      get(owner); assert(Array.isArray(ids) && new Set(ids).size === ids.length, 'Invalid owned comment list');
      for (const id of ids) { assert(registry.get(get(id).ref).category === 'comment', 'Non-comment attached'); if (tableName === 'inline') assert(get(id).ref === 'java_comment_process_001', 'Inline comment must be one line'); childRefs.get(owner).push(id); }
    }
  }
  assert(Array.isArray(model.alignment), 'Invalid alignment');
  const parents = new Map([...pieces.keys()].map(id => [id, []]));
  for (const [owner, children] of childRefs) for (const child of children) parents.get(child).push(owner);
  for (const p of pieces.values()) if (p.ref === 'java_type_diamond_001') {
    assert(get(p.slots.base).ref === 'java_type_name_001', 'Diamond base must be a named type');
    assert(parents.get(p.id).length > 0 && parents.get(p.id).every(id => get(id).ref === 'java_new_001' && get(id).slots.type === p.id), 'Diamond is only valid as the type of a new expression');
  }
  function nearestBlock(id) {
    let queue = [id]; const seen = new Set();
    while (queue.length) {
      const next = [], found = [];
      for (const current of queue) for (const parent of parents.get(current)) {
        if (seen.has(parent + ':' + current)) continue; seen.add(parent + ':' + current);
        const node = get(parent);
        if (node.ref === 'java_block_001' && node.slots.items.includes(current)) found.push({ block: node.id, item: current });
        else next.push(parent);
      }
      if (found.length) { assert(found.length === 1, 'Alignment target has ambiguous ownership'); return found[0]; }
      queue = next;
    }
    throw Error('Alignment target has no enclosing block');
  }
  for (const group of model.alignment) {
    exact(group, ['kind', 'ids']); assert(['declarations', 'calls', 'websocket-delegates'].includes(group.kind) && Array.isArray(group.ids) && group.ids.length > 1 && new Set(group.ids).size === group.ids.length, 'Invalid alignment group');
    for (const id of group.ids) assert(get(id).ref === ({declarations:'java_variable_001',calls:'java_call_001','websocket-delegates':'java_websocket_delegate_001'}[group.kind]), 'Alignment target mismatch');
    if (group.kind !== 'calls') {
      const owners = [...pieces.values()].filter(p => p.ref === 'java_block_001' && group.ids.every(id => p.slots.items.includes(id)));
      assert(owners.length === 1, 'Declaration alignment must stay in one block');
      const declarations = owners[0].slots.items.filter(id => registry.get(get(id).ref).category !== 'comment');
      const positions = group.ids.map(id => declarations.indexOf(id));
      assert(positions.every((value, index) => index === 0 || value === positions[index - 1] + 1), 'Declaration alignment requires adjacent ordered declarations');
    } else {
      const locations = group.ids.map(nearestBlock);
      assert(locations.every(location => location.block === locations[0].block), 'Call alignment must stay in one block');
      const items = get(locations[0].block).slots.items.filter(id => registry.get(get(id).ref).category !== 'comment');
      const positions = locations.map(location => items.indexOf(location.item));
      assert(positions.every((value, index) => index === 0 || value === positions[index - 1] + 1), 'Call alignment requires adjacent ordered statements');
    }
  }
  for (const p of pieces.values()) if(p.ref==='java_block_001') {
    const items=p.slots.items.filter(id=>registry.get(get(id).ref).category!=='comment');
    let run=[];
    const finish=()=>{if(run.length>1){assert(model.alignment.some(g=>g.kind==='websocket-delegates'&&g.ids.length===run.length&&g.ids.every((id,i)=>id===run[i])),'Consecutive WebSocket delegates require one ordered alignment group');for(let i=1;i<run.length;i++)assert(p.slots.boundaries[p.slots.items.indexOf(run[i])].count===0,'Consecutive WebSocket delegates require zero blank lines');}run=[];};
    for(const id of items) {if(get(id).ref==='java_websocket_delegate_001')run.push(id);else finish();}finish();
  }
  assert(get(model.root).ref === 'java_file_001', 'Root must be file');
  const active = new Set(), seen = new Set();
  function visit(id) { assert(!active.has(id), 'Cyclic piece graph: ' + id); if (seen.has(id)) return; active.add(id); for (const child of childRefs.get(id)) visit(child); active.delete(id); seen.add(id); }
  visit(model.root); assert(seen.size === pieces.size, 'Unconnected piece');
  return { defs, pieces, edges: childRefs, counts: { pieces: pieces.size, definitions: defs.size } };
}

function generate(model, registry, graph) {
  const { defs, pieces } = graph, emitted = new Set();
  const width = text => [...text].reduce((sum, c) => sum + (/\p{Mark}/u.test(c) ? 0 : /[\u1100-\u115f\u2329\u232a\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u.test(c) || c.codePointAt(0) > 0xffff ? 2 : 1), 0);
  const pad = (text, columns) => text + ' '.repeat(Math.max(0, columns - width(text)));
  const indent = s => s.split('\n').map(line => line ? '    ' + line : '').join('\n');
  const d = id => defs.get(id).value;
  const spec = id => registry.get(pieces.get(id).ref);
  const fill = (id, values) => spec(id).template.replace(/<([a-zA-Z]\w*)>/g, (_, key) => { assert(Object.hasOwn(values, key), 'Renderer missing slot: ' + pieces.get(id).ref + '.' + key); return values[key]; });
  const modifiers = values => values.length ? values.join(' ') + ' ' : '';
  const annotation = id => {
    const seen = new Set(), refs = new Set();
    function children(current) { for (const b of pieces.get(current).slots.boundaries || []) refs.add(b.ref + '@' + b.version); for (const child of graph.edges.get(current)) { if (seen.has(child)) continue; seen.add(child); const p = pieces.get(child); refs.add(p.ref + '@' + p.version); children(child); } }
    children(id);
    return '// @piece ' + pieces.get(id).ref + '@' + pieces.get(id).version + ' use=' + id + (refs.size ? ' children=' + [...refs].join(',') : '') + '\n';
  };
  const formatList = (items, layout, render = r) => {
    if (!items.length) return '';
    const hasComments = items.some(id => model.comments.leading[id]?.length);
    assert(!hasComments || layout === 'multiline', 'Argument comments require multiline layout');
    if (layout === 'inline') return items.map(x => render(x)).join(', ');
    return '\n' + items.map((id, i) => {
      const explanation = leading(id);
      return (explanation ? explanation.split('\n').map(line => '      ' + line).join('\n') + '\n' : '') + (i ? '    , ' : '      ') + render(id);
    }).join('\n') + '\n';
  };
  const ownershipEmitted = new Set();
  const leading = id => { ownershipEmitted.add('leading:' + id); return (model.comments.leading[id] || []).map(x => r(x)).join('\n'); };
  const precedence = { '||': 3, '&&': 4, '|': 5, '^': 6, '&': 7, '==': 8, '!=': 8, '<': 9, '>': 9, '<=': 9, '>=': 9, '<<': 10, '>>': 10, '>>>': 10, '+': 11, '-': 11, '*': 12, '/': 12, '%': 12 };
  const alignedDeclarations = new Map(), alignedCalls = new Map(), alignedDelegates = new Map();
  function expression(id, minimum = 0) {
    const p = pieces.get(id), s = p.slots; let text, priority = 16;
    switch (p.ref) {
      case 'java_name_001': text = fill(id, { name: d(s.name) }); break;
      case 'java_this_001': case 'java_super_001': case 'java_null_001': text = spec(id).template; break;
      case 'java_literal_string_001': text = fill(id, { value: JSON.stringify(d(s.value)).replaceAll('\\/', '/') }); break;
      case 'java_literal_character_001': { const v = d(s.value); text = fill(id, { value: "'" + (v === "'" ? "\\'" : JSON.stringify(v).slice(1, -1).replaceAll('\\"', '"')) + "'" }); break; }
      case 'java_literal_integer_001': case 'java_literal_long_001': text = fill(id, { value: integerText(d(s.value)) }); if (text.startsWith('-')) priority = 14; break;
      case 'java_literal_boolean_001': text = fill(id, { value: String(d(s.value)) }); break;
      case 'java_literal_decimal_001': { let v = String(d(s.value)); if (!/[.eEfFdD]/.test(v)) v += '.0'; text = fill(id, { value: v }); break; }
      case 'java_member_001': text = fill(id, { receiver: expression(s.receiver, 16), name: d(s.name) }); break;
      case 'java_call_001': {
        let callee = expression(s.callee, 16), args = formatList(s.arguments, s.layout, expression);
        const widths = alignedCalls.get(id);
        if (widths) { assert(s.layout === 'inline', 'Cannot align multiline calls'); callee = pad(callee, widths.callee); args = s.arguments.map((arg, i) => pad(expression(arg), widths.args[i])).join(', '); }
        text = fill(id, { callee, arguments: args }); break;
      }
      case 'java_new_001': text = fill(id, { type: r(s.type), arguments: formatList(s.arguments, s.layout, expression), anonymousBody: s.anonymousBody ? ' ' + block(s.anonymousBody, 'class') : '' }); break;
      case 'java_array_access_001': text = fill(id, { array: expression(s.array, 16), index: expression(s.index) }); break;
      case 'java_array_new_001': text = fill(id, { type: r(s.type), dimensions: s.dimensions.map(x => '[' + expression(x) + ']').join('') }); break;
      case 'java_array_initializer_001': text = fill(id, { type: s.type ? 'new ' + r(s.type) + '[]' : '', values: s.values.map(x => expression(x)).join(', ') }); break;
      case 'java_group_001': text = fill(id, { value: expression(s.value) }); break;
      case 'java_cast_001': priority = 14; text = fill(id, { type: r(s.type), value: expression(s.value, 14) }); break;
      case 'java_class_literal_001': text = fill(id, { type: r(s.type) }); break;
      case 'java_binary_001': priority = precedence[s.operator]; text = fill(id, { left: expression(s.left, priority), operator: s.operator, right: expression(s.right, priority + 1) }); break;
      case 'java_instanceof_001': priority = 9; text = fill(id, { value: expression(s.value, 9), type: r(s.type) }); break;
      case 'java_assign_001': priority = 1; text = fill(id, { target: expression(s.target, 2), operator: s.operator, value: expression(s.value, 1) }); break;
      case 'java_unary_001': priority = s.postfix ? 15 : 14; text = s.postfix ? expression(s.value, 15) + s.operator : fill(id, { operator: s.operator, value: expression(s.value, 15) }); break;
      case 'java_conditional_001': priority = 2; text = fill(id, { condition: expression(s.condition, 3), yes: expression(s.yes), no: expression(s.no, 2) }); break;
      case 'java_lambda_001': priority = 0; text = fill(id, { parameters: s.parameters.map(r).join(', '), body: spec(s.body).category === 'block' ? block(s.body, 'method') : expression(s.body) }); break;
      default: throw Error('Unsupported expression: ' + p.ref);
    }
    return priority < minimum ? '(' + text + ')' : text;
  }
  function item(id, context) {
    const p = pieces.get(id), category = spec(id).category;
    if (category === 'comment') return r(id);
    assert(!emitted.has(id), 'Executable piece emitted twice: ' + id); emitted.add(id);
    const before = leading(id), after = (model.comments.inline[id] || []).map(x => r(x).replace(/^\/\//, '')).join(' / ');
    ownershipEmitted.add('inline:' + id);
    return annotation(id) + (before ? before + '\n' : '') + r(id, context) + (after ? '  //' + after : '');
  }
  function block(id, context = 'normal') {
    const s = pieces.get(id).slots;
    const allowed = context === 'class' ? ['member', 'class', 'declaration', 'comment'] : ['statement', 'declaration', 'comment'];
    assert(s.items.every(x => allowed.includes(spec(x).category)), 'Invalid block member: ' + id);
    if (context === 'control') assert(s.boundaries.every(x => x.count === 0), 'Control body must have zero blank lines');
    let text = '';
    for (let i = 0; i < s.items.length; i++) text += '\n'.repeat((i ? 1 : 0) + s.boundaries[i].count) + item(s.items[i], context);
    text += '\n'.repeat(s.boundaries.at(-1).count);
    return fill(id, { items: indent(text) }).replace(/\{\n\n\}/g, '{\n}');
  }
  function r(id, context) {
    const p = pieces.get(id), s = p.slots;
    if (spec(id).category === 'expression') return expression(id);
    switch (p.ref) {
      case 'java_file_001': return s.headers.map(r).map(x => x + '\n').join('') + (s.package ? 'package ' + d(s.package) + ';\n\n' : '') + s.imports.map(r).join('\n') + (s.imports.length ? '\n\n' : '') + s.types.map(x => item(x, 'file')).join('\n\n');
      case 'java_import_001': return fill(id, { static: s.static ? 'static ' : '', name: d(s.name), wildcard: s.wildcard ? '.*' : '' });
      case 'java_class_001': return fill(id, { annotations: s.annotations.map(r).map(x => x + '\n').join(''), modifiers: modifiers(s.modifiers), name: d(s.name), typeParameters: s.typeParameters.length ? '<' + s.typeParameters.map(r).join(', ') + '>' : '', extends: s.extends ? ' extends ' + r(s.extends) : '', implements: s.implements.length ? ' implements ' + s.implements.map(r).join(', ') : '', body: block(s.body, 'class') });
      case 'java_type_name_001': return fill(id, { name: d(s.name) });
      case 'java_type_generic_001': return fill(id, { base: r(s.base), arguments: s.arguments.map(r).join(', ') });
      case 'java_type_diamond_001': return fill(id, { base: r(s.base) });
      case 'java_type_array_001': return fill(id, { element: r(s.element) });
      case 'java_type_wildcard_001': return fill(id, { direction: s.direction === 'none' ? '' : ' ' + s.direction + ' ', bound: s.bound ? r(s.bound) : '' });
      case 'java_type_parameter_001': return fill(id, { name: d(s.name), bounds: s.bounds.length ? ' extends ' + s.bounds.map(r).join(' & ') : '' });
      case 'java_type_union_001': return fill(id, { alternatives: s.alternatives.map(r).join(' | ') });
      case 'java_parameter_001': return fill(id, { annotations: s.annotations.map(r).map(x => x + ' ').join(''), final: s.final ? 'final ' : '', type: r(s.type), varargs: s.varargs ? '...' : '', name: d(s.name) });
      case 'java_lambda_parameter_001': return fill(id, { name: d(s.name) });
      case 'java_method_001': case 'java_constructor_001': return fill(id, { annotations: s.annotations.map(r).map(x => x + '\n').join(''), modifiers: modifiers(s.modifiers), typeParameters: s.typeParameters?.length ? '<' + s.typeParameters.map(r).join(', ') + '> ' : '', returns: s.returns ? r(s.returns) : '', name: d(s.name), parameters: formatList(s.parameters, s.parameterLayout), throws: s.throws.length ? ' throws ' + s.throws.map(r).join(', ') : '', body: s.body ? block(s.body, model.structure === 'rest_servlet' ? 'servletMethod' : 'method') : ';' }).replace(' ;', ';');
      case 'java_websocket_delegate_001': {
        const [annotation, name, payloadType, delegate] = schema.websocketProfiles[s.event], widths = alignedDelegates.get(id);
        const values = {annotation,name,payloadType,delegate,sessionName:d(s.sessionName),payloadName:d(s.payloadName),receiver:expression(s.receiver)};
        if (widths) for (const key of Object.keys(widths)) values[key] = pad(values[key], widths[key]);
        return fill(id, values);
      }
      case 'java_variable_001': { const widths = alignedDeclarations.get(id); return fill(id, { modifiers: modifiers(s.modifiers), type: widths ? pad(r(s.type), widths.type) : r(s.type), name: widths ? pad(d(s.name), widths.name) : d(s.name), value: s.value ? ' = ' + expression(s.value) : '' }); }
      case 'java_annotation_001': return fill(id, { name: d(s.name), arguments: s.arguments.length ? '(' + s.arguments.map(x => spec(x).category === 'expression' ? expression(x) : r(x)).join(', ') + ')' : '' });
      case 'java_annotation_pair_001': return fill(id, { name: d(s.name), value: expression(s.value) });
      case 'java_block_001': return block(id, context);
      case 'java_statement_001': return fill(id, { expression: expression(s.expression) });
      case 'java_return_001': return fill(id, { value: s.value ? ' ' + expression(s.value) : '' });
      case 'java_throw_001': return fill(id, { value: expression(s.value) });
      case 'java_break_001': case 'java_continue_001': return spec(id).template;
      case 'java_if_single_001': assert(!model.comments.leading[s.then]?.length, 'Single if body comment must belong to if'); return fill(id, { condition: expression(s.condition), then: r(s.then) });
      case 'java_if_block_001': assert(!s.else || ['java_block_001', 'java_if_block_001', 'java_if_single_001'].includes(pieces.get(s.else).ref), 'Invalid else clause'); return fill(id, { condition: expression(s.condition), then: block(s.then, 'control'), else: s.else ? ' else ' + (spec(s.else).category === 'block' ? block(s.else, 'control') : r(s.else)) : '' });
      case 'java_for_001': return fill(id, { initializer: (spec(s.initializer).category === 'expression' ? expression(s.initializer) : r(s.initializer)).replace(/;$/, ''), condition: expression(s.condition), updates: s.updates.map(x => expression(x)).join(', '), body: block(s.body, 'control') });
      case 'java_for_each_001': return fill(id, { variable: r(s.variable), iterable: expression(s.iterable), body: block(s.body, 'control') });
      case 'java_while_001': return fill(id, { condition: expression(s.condition), body: block(s.body, 'control') });
      case 'java_try_001': return fill(id, { resources: s.resources.length ? '(' + s.resources.map(x => r(x).replace(/;$/, '')).join('; ') + ')' : '', body: block(s.body, context === 'servletMethod' ? 'normal' : 'control'), catches: s.catches.map(x => ' ' + r(x)).join(''), finally: s.finally ? ' finally ' + block(s.finally, 'control') : '' });
      case 'java_catch_001': return fill(id, { parameter: r(s.parameter), body: block(s.body, 'control') });
      case 'java_switch_001': return fill(id, { value: expression(s.value), cases: indent(s.cases.map(r).join('\n')) });
      case 'java_case_001': return fill(id, { value: s.value ? 'case ' + expression(s.value) : 'default', body: indent(block(s.body, 'control').slice(2, -2)) });
      case 'java_synchronized_001': return fill(id, { lock: expression(s.lock), body: block(s.body, 'control') });
      case 'java_comment_process_001': case 'java_comment_condition_001': return fill(id, { meaning: d(s.meaning) });
      case 'java_comment_header_001': return fill(id, Object.fromEntries(Object.entries(s).map(([key, value]) => [key, d(value)])));
      case 'java_comment_function_001': case 'java_comment_section_001': return fill(id, { meaning: d(s.meaning), divider: '/'.repeat({ servlet: 67, library: 77, wide: 80 }[s.style]) });
      default: throw Error('Renderer not registered: ' + p.ref);
    }
  }
  for (const group of model.alignment) {
    if (group.kind === 'declarations') {
      const widths = { type: Math.max(...group.ids.map(id => width(r(pieces.get(id).slots.type)))), name: Math.max(...group.ids.map(id => width(d(pieces.get(id).slots.name)))) };
      for (const id of group.ids) { assert(!alignedDeclarations.has(id), 'Overlapping declaration alignment'); alignedDeclarations.set(id, widths); }
    } else if (group.kind === 'websocket-delegates') {
      const keys = ['name', 'payloadType', 'delegate', 'sessionName', 'payloadName'];
      const values = group.ids.map(id => {const s=pieces.get(id).slots, p=schema.websocketProfiles[s.event];return {name:p[1],payloadType:p[2],delegate:p[3],sessionName:d(s.sessionName),payloadName:d(s.payloadName)};});
      const widths = Object.fromEntries(keys.map(key => [key,Math.max(...values.map(value => width(value[key])))]));
      for (const id of group.ids) {assert(!alignedDelegates.has(id), 'Overlapping WebSocket alignment');alignedDelegates.set(id,widths);}
    } else {
      const arities = group.ids.map(id => pieces.get(id).slots.arguments.length); assert(arities.every(n => n === arities[0]), 'Call alignment arity mismatch');
      const widths = { callee: Math.max(...group.ids.map(id => width(expression(pieces.get(id).slots.callee)))), args: Array.from({ length: arities[0] }, (_, i) => Math.max(...group.ids.map(id => width(expression(pieces.get(id).slots.arguments[i]))))) };
      for (const id of group.ids) { assert(!alignedCalls.has(id), 'Overlapping call alignment'); alignedCalls.set(id, widths); }
    }
  }
  let code = annotation(model.root) + r(model.root) + (model.target.finalNewline ? '\n' : '');
  for (const [table, owners] of Object.entries(model.comments)) for (const [id, ids] of Object.entries(owners)) if (ids.length) assert(ownershipEmitted.has(table + ':' + id), 'Comment placement is not supported; refusing to omit: ' + table + ':' + id);
  if (model.target.lineEnding === 'CRLF') code = code.replaceAll('\n', '\r\n');
  return Buffer.from(code, 'utf8');
}

function run(options) {
  const started = performance.now(), context = createContext(options.root,options.readFile), phases = [];
  assert(['check', 'generate', 'update'].includes(options.command), 'Unknown command');
  const source = context.resolve(options.model);
  assert(source.endsWith('.java.pieces.json'), 'Model file must end with .java.pieces.json');
  if (options.command !== 'check') {
    const destination = context.resolve(options.outDir), relative = path.relative(context.root, destination).replaceAll('\\', '/');
    assert(!/^(?:src|WebContent|\.git|\.rules\/dev\/reference)(?:\/|$)/i.test(relative), 'Reserved output path');
    resolveInside(context.root, destination + '.pending');
    assert(!fs.existsSync(destination), 'output already exists: ' + destination);
    assert(!fs.existsSync(destination + '.pending'), 'pending output already exists: ' + destination + '.pending');
  }
  const bytes = context.read(source);
  let model = parseJson(bytes, 'Java piece model'), modelBytes = bytes, refs = load(context.root, model,options.readFile);
  const baseModel = model;
  let updateSha256, operations = 0;
  if (options.command === 'update') {
    validate(model, refs.registry);
    const patchBytes = context.read(options.update); updateSha256 = sha256(patchBytes);
    const updated = apply(model, bytes, parseJson(patchBytes, 'Java piece update'), source, context.root);
    model = updated.model; modelBytes = updated.bytes; operations = updated.operations; refs = load(context.root, model,options.readFile);
  }
  const graph = validate(model, refs.registry);
  phases.push({ name: 'load-validate-and-update', durationMs: performance.now() - started });
  resolveInside(context.root, model.target.path);
  let phaseStarted = performance.now();
  const code = generate(model, refs.registry, graph);
  const metadataBytes=options.documentation?context.read(options.documentation):null;
  const catalog=functionCatalog(model,metadataBytes?parseJson(metadataBytes,'Java documentation'):null,modelBytes);
  const changes=changeCatalog(options.command==='update'?baseModel:null,model);
  phases.push({ name: 'generate-java', durationMs: performance.now() - phaseStarted }); phaseStarted = performance.now();
  const syntax = cp.spawnSync(options.java || 'java', [path.join(__dirname, 'JavaAudit.java'), 'syntax', String(model.target.release), path.basename(model.target.path)], { input: code, encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024 });
  assert(!syntax.error && syntax.status === 0, 'Java parse failed: ' + (syntax.error?.message || syntax.stdout || syntax.stderr));
  const parsed = parseJson(Buffer.from(syntax.stdout), 'Java compiler result'); assert(parsed.success === true, 'Java parse did not succeed');
  phases.push({ name: 'jdk-syntax', durationMs: performance.now() - phaseStarted });
  const toolFiles = toolInventory();
  const report = { format: 'java-piece-conversion-result', version: 1, success: true, command: options.command, checkedAt: new Date().toISOString(), tool: { version: VERSION, files: toolFiles }, target: model.target, input: { path: path.relative(context.root, source).replaceAll('\\', '/'), sha256: sha256(bytes), ...(updateSha256 ? { updateSha256, operations } : {}) }, modelSha256: sha256(modelBytes), references: model.references, readInputs: [...context.reads, ...refs.inputs], counts: graph.counts, codeSha256: sha256(code), syntax: { success: true, release: parsed.release, compiler: 'JDK JavaCompiler.parse; no symbol/type resolution' }, phases, durationMs: performance.now() - started, limitations: ['構文解析は型解決・依存連携・実DB・Servlet実行の合格ではない', '全製品Javaのピース網羅・初回移行は今回の生成結果に含めない'] };
  const md = Buffer.from('# ' + path.basename(model.target.path) + ' ピース参照\n\n正本: ' + path.basename(source) + '\n\n|使用箇所|定義ID|版|入力|\n|---|---|---|---|\n' + model.pieces.map(p => '|' + [p.id, p.ref, p.version, '`' + JSON.stringify(p.slots).replaceAll('|', '&#124;') + '`'].join('|') + '|').join('\n') + '\n', 'utf8');
  report.mdSha256=sha256(md);report.documentationSha256=metadataBytes?sha256(metadataBytes):null;report.documentation=catalog.summary;
  let outputPath;
  if (options.command !== 'check') {
    const out = context.resolve(options.outDir), rel = path.relative(context.root, out).replaceAll('\\', '/');
    assert(!/^(?:src|WebContent|\.git|\.rules\/dev\/reference)(?:\/|$)/i.test(rel), 'Reserved output path');
    outputPath = saveBundle(context.root, options.outDir, { [path.basename(model.target.path)]: code, [path.basename(model.target.path) + '.pieces.json']: modelBytes, [path.basename(model.target.path) + '.pieces.md']: md,
      'functions.json':jsonBytes(catalog),'functions.md':Buffer.from(catalogMd(catalog)),
      'changes.json':jsonBytes(changes),'changes.md':Buffer.from(changesMd(changes)) }, report, options.operations);
  }
  return { model, code, md, catalog, changes, report, outputPath };
}
module.exports = { VERSION, load, validate, generate, run, toolInventory };
