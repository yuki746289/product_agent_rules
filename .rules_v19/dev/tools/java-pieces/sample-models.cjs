'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { sha256 } = require('../js-pieces/lib/io.cjs');
const root = path.resolve(__dirname, '../../../..');
const manifestPath = '.rules/dev/reference/java/1.0/reference_manifest.json';

function builder(name, structure = 'library') {
  const m = { format: 'java-pieces', formatVersion: '1.0', language: 'java', structure,
    target: { path: '.rules/dev/examples/pieces-java/' + name + '.java', encoding: 'utf-8', lineEnding: 'LF', finalNewline: true, release: 14 },
    references: { manifestPath, manifestSha256: sha256(fs.readFileSync(path.join(root, manifestPath))) },
    definitions: [], pieces: [], root: 'File', comments: { leading: {}, inline: {} }, alignment: [] };
  function def(id, kind, value) { m.definitions.push({ id, kind, value }); return id; }
  function p(id, ref, slots) { m.pieces.push({ id, ref, version: '1.0', slots }); return id; }
  function type(id, name) { return p(id, 'java_type_name_001', { name: def(id + 'Name', 'qualified', name) }); }
  function variable(id, type, name, value = null, modifiers = []) { return p(id, 'java_variable_001', { type, name: def(id + 'Name', 'identifier', name), modifiers, value }); }
  function ref(id, definition) { return p(id, 'java_name_001', { name: definition }); }
  function value(id, kind, value) { return p(id, 'java_literal_' + kind + '_001', { value: def(id + 'Value', kind, value) }); }
  function comment(id, text, kind = 'process') { return p(id, 'java_comment_' + kind + '_001', { meaning: def(id + 'Meaning', 'meaning', text), ...(['function', 'section'].includes(kind) ? { style: 'library' } : {}) }); }
  function block(id, items, counts = Array(items.length + 1).fill(0)) { return p(id, 'java_block_001', { items, boundaries: counts.map(count => ({ ref: { 0: 'java_blank_none_001', 1: 'java_blank_unit_001', 2: 'java_blank_section_001', 4: 'java_blank_major_001' }[count], version: '1.0', count })) }); }
  function parameter(id, type, name) { return p(id, 'java_parameter_001', { type, name: def(id + 'Name', 'identifier', name), final: false, varargs: false, annotations: [] }); }
  function method(id, name, returns, parameters, body, modifiers = ['public']) { return p(id, 'java_method_001', { name: def(id + 'Name', 'identifier', name), modifiers, annotations: [], typeParameters: [], returns, parameters, throws: [], parameterLayout: require('./schema.cjs').parameterLayout(structure,name,parameters.length), body }); }
  function call(id, receiver, name, args = []) { const callee = p(id + 'Member', 'java_member_001', { receiver, name: def(id + 'Name', 'identifier', name) }); return p(id, 'java_call_001', { callee, arguments: args, layout: 'inline' }); }
  function finish(members) {
    const body = block('ClassBody', members, [0, ...Array(Math.max(0, members.length - 1)).fill(2), 0]);
    const cls = p('Class', 'java_class_001', { name: def('ClassName', 'identifier', name), modifiers: ['public', 'final'], annotations: [], typeParameters: [], extends: null, implements: [], body });
    m.comments.leading.Class = [comment('ClassComment', name === 'LibAmountSample' ? '金額集計ライブラリ' : '金額保持ライブラリ', 'function')];
    p('File', 'java_file_001', { headers: [], package: def('PackageName', 'qualified', 'examples.piecesjava'), imports: [], types: [cls] }); return m;
  }
  return { m, def, p, type, variable, ref, value, comment, block, parameter, method, call, finish };
}

function amount() {
  const b = builder('LibAmountSample'), { m, p, type, variable, ref, value, comment, block, parameter, method } = b;
  const int = type('TInt', 'int'), array = p('TArray', 'java_type_array_001', { element: int });
  const input = parameter('Input', array, 'listAmount'), list = ref('EList', 'InputName');
  const zero = value('EZero', 'integer', 0), total = variable('Total', int, 'amountTotal', zero), totalRef = ref('ETotal', 'TotalName');
  const index = variable('Index', int, 'i', zero), indexRef = ref('EIndex', 'IndexName');
  const length = p('ELength', 'java_member_001', { receiver: list, name: b.def('DLength', 'identifier', 'length') });
  const condition = p('ECondition', 'java_binary_001', { left: indexRef, operator: '<', right: length });
  const increment = p('EIncrement', 'java_unary_001', { operator: '++', value: indexRef, postfix: true });
  const element = p('EItem', 'java_array_access_001', { array: list, index: indexRef });
  const amount = variable('Amount', int, 'amount', element), amountRef = ref('EAmount', 'AmountName');
  const positive = p('EPositive', 'java_binary_001', { left: amountRef, operator: '>', right: zero });
  const add = p('EAdd', 'java_assign_001', { target: totalRef, operator: '+=', value: amountRef });
  const addStatement = p('Add', 'java_statement_001', { expression: add });
  const branch = p('If', 'java_if_single_001', { condition: positive, then: addStatement });
  const loop = p('For', 'java_for_001', { initializer: index, condition, updates: [increment], body: block('LoopBody', [amount, branch]) });
  const result = p('Return', 'java_return_001', { value: totalRef });
  m.comments.leading.Total = [comment('CInit', '合計金額初期化')];
  m.comments.leading.For = [comment('CLoop', '金額ループ')];
  m.comments.leading.Amount = [comment('CAmount', '金額取得')];
  m.comments.leading.If = [comment('CCondition', '金額が正数', 'condition')];
  m.comments.leading.Return = [comment('CReturn', '合計金額返却')];
  const init = comment('CInitStage', '初期化', 'section'), sum = comment('CSumStage', '金額集計', 'section'), ret = comment('CReturnStage', '結果返却', 'section');
  const methodId = method('Select', 'selectPositiveAmountTotal', int, [input], block('MethodBody', [init, total, sum, loop, ret, result], [2, 1, 2, 1, 2, 1, 0]), ['public', 'static']);
  m.comments.leading.Select = [comment('CMethod', '正数金額合計取得', 'function')];
  return b.finish([methodId]);
}

function store() {
  const b = builder('LibStoreSample'), { m, p, type, variable, ref, value, comment, block, parameter, method, call } = b;
  const string = type('TString', 'String'), integer = type('TInteger', 'Integer'), int = type('TInt', 'int'), voidType = type('TVoid', 'void');
  const map = p('TMap', 'java_type_generic_001', { base: type('TMapBase', 'java.util.Map'), arguments: [string, integer] });
  const hashMap = p('THashMap', 'java_type_generic_001', { base: type('THashMapBase', 'java.util.HashMap'), arguments: [string, integer] });
  const field = variable('Field', map, 'mapAmount', null, ['private']);
  const fieldRef = p('EField', 'java_member_001', { receiver: p('EThis', 'java_this_001', {}), name: 'FieldName' });
  const create = p('ENew', 'java_new_001', { type: hashMap, arguments: [], layout: 'inline', anonymousBody: null });
  const init = p('Init', 'java_statement_001', { expression: p('EInit', 'java_assign_001', { target: fieldRef, operator: '=', value: create }) });
  m.comments.leading.Init = [comment('CInit', '初期化')];
  const constructor = p('Constructor', 'java_constructor_001', { name: b.def('DConstructorName', 'identifier', 'LibStoreSample'), modifiers: ['public'], annotations: [], parameters: [], throws: [], parameterLayout: 'inline', body: block('ConstructorBody', [init]) });
  m.comments.leading.Constructor = [comment('CConstructor', '初期化', 'function')];
  const key = parameter('Key', string, 'key'), input = parameter('InputAmount', int, 'amount');
  const keyRef = ref('EKey', 'KeyName'), inputRef = ref('EInput', 'InputAmountName');
  const put = p('Put', 'java_statement_001', { expression: call('EPut', fieldRef, 'put', [keyRef, inputRef]) });
  m.comments.leading.Put = [comment('CPut', '登録')];m.comments.inline.Put = [comment('CPutItem', '金額')];
  const regist = method('Regist', 'registAmount', voidType, [key, input], block('RegistBody', [put]));
  m.comments.leading.Regist = [comment('CRegist', '金額登録', 'function')];
  const getKey = parameter('GetKey', string, 'key'), getRef = ref('EGetKey', 'GetKeyName');
  const obtained = variable('Obtained', integer, 'amount', call('EGet', fieldRef, 'get', [getRef])), amountRef = ref('EObtained', 'ObtainedName');
  m.comments.leading.Obtained = [comment('CGet', '金額取得')];
  const condition = p('ENullCheck', 'java_binary_001', { left: amountRef, operator: '==', right: p('ENull', 'java_null_001', {}) });
  const assign = p('Default', 'java_statement_001', { expression: p('EDefault', 'java_assign_001', { target: amountRef, operator: '=', value: value('EZero', 'integer', 0) }) });
  const guard = p('IfDefault', 'java_if_single_001', { condition, then: assign });
  m.comments.leading.IfDefault = [comment('CGuard', '金額が未登録', 'condition'), comment('CDefault', '既定金額設定')];
  const result = p('Return', 'java_return_001', { value: amountRef });m.comments.leading.Return = [comment('CReturn', '金額返却')];
  const select = method('Select', 'selectAmount', int, [getKey], block('SelectBody', [obtained, guard, result], [1, 1, 1, 0]));
  m.comments.leading.Select = [comment('CSelect', '金額取得', 'function')];
  return b.finish([field, constructor, regist, select]);
}

module.exports = { builder, amount, store };
if (require.main === module) {
  const { run } = require('./core.cjs');
  for (const model of [amount(), store()]) {
    const file = path.join(root, model.target.path + '.pieces.json');
    if (fs.existsSync(file)) throw Error('Sample already exists: ' + file);
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(model, null, 2) + '\n');
    const result = run({ command: 'check', root, model: file });
    fs.writeFileSync(path.join(root, model.target.path), result.code);
    console.log(JSON.stringify({ sample: path.basename(model.target.path), counts: result.report.counts, sha256: result.report.codeSha256 }));
  }
}
