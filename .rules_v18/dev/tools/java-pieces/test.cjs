'use strict';

const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { load, validate, generate, run, toolInventory } = require('./core.cjs');
const { apply, elementSha } = require('./update.cjs');
const { builder, amount, store } = require('./sample-models.cjs');
const { sha256, jsonBytes, parseJson, resolveInside } = require('../js-pieces/lib/io.cjs');
const root = path.resolve(__dirname, '../../../..'), started = performance.now();
const work = resolveInside(root, '.tmp/java-piece-tests-' + randomUUID());
fs.mkdirSync(work, { recursive: true });
const rel = f => path.relative(root, f).replaceAll('\\', '/');
const results = [], emitted = [], models = [], artifacts = [];
const base = amount(), registry = load(root, base).registry;
function test(name, action) {
  const start = performance.now();
  try { action(); results.push({ name, pass: true, durationMs: performance.now() - start }); }
  catch (error) { results.push({ name, pass: false, error: error.stack, durationMs: performance.now() - start }); }
}
function check(m) { return generate(m, registry, validate(m, registry)); }
function write(file, bytes) { const target = path.join(work, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, bytes); return target; }
function stmt(b, id, expression) { return b.p(id, 'java_statement_001', { expression }); }
function feature(name, returns, create, expected) {
  const b = builder(name), type = b.type('ResultType', returns), content = create(b), statements = content.statements || [];
  if (content.value) {
    const variable = b.variable('Result', type, 'result', content.value);
    statements.push(variable, b.p('Return', 'java_return_001', { value: b.ref('EResult', 'ResultName') }));
  }
  const method = b.method('Method', 'selectValue', type, [], b.block('MethodBody', statements), ['public', 'static']);
  const m = b.finish([method]); models.push(m); emitted.push({ name, expected }); return m;
}
function socketModel() {
  const b=builder('WsDelegateFixture','websocket');
  const type=b.type('TSocketHandler','SocketHandler');
  const field=b.variable('Handler',type,'handler',b.p('NewHandler','java_new_001',{type,arguments:[],layout:'inline',anonymousBody:null}),['static']);
  const receiver=b.ref('HandlerRef','HandlerName');
  const events=['messageString','messageBinary','messagePong','error','open','close'];
  const delegates=events.map((event,i)=>b.p('Event'+i,'java_websocket_delegate_001',{event,sessionName:b.def('Session'+i,'identifier','session'),payloadName:b.def('Payload'+i,'identifier',['text','byteBuffer','pongMessage','throwable','endpointConfig','closeReason'][i]),receiver}));
  const m=b.finish([field,...delegates]);
  m.pieces.find(p=>p.id==='ClassBody').slots.boundaries=Array(delegates.length+2).fill(null).map(()=>({ref:'java_blank_none_001',version:'1.0',count:0}));
  m.alignment=[{kind:'websocket-delegates',ids:delegates}];
  const name=b.def('DByteBufferImport','qualified','java.nio.ByteBuffer');b.p('ByteBufferImport','java_import_001',{name,static:false,wildcard:false});m.pieces.find(p=>p.id==='File').slots.imports.push('ByteBufferImport');
  return m;
}
function sources() {
  feature('LibPrecedenceSample', 'int', b => ({ value: b.p('Subtract', 'java_binary_001', { left: b.value('Ten', 'integer', 10), operator: '-', right: b.p('Right', 'java_binary_001', { left: b.value('Three', 'integer', 3), operator: '-', right: b.value('Two', 'integer', 2) }) }) }), '9');
  feature('LibBitsSample', 'int', b => ({ value: b.p('Or', 'java_binary_001', { left: b.p('Shift', 'java_binary_001', { left: b.value('One', 'integer', 1), operator: '<<', right: b.value('Three', 'integer', 3) }), operator: '|', right: b.value('Two', 'integer', 2) }) }), '10');
  feature('LibCastSample', 'int', b => ({ value: b.p('Cast', 'java_cast_001', { type: 'ResultType', value: b.value('Decimal', 'decimal', 3.75) }) }), '3');
  feature('LibLongSample', 'long', b => ({ value: b.value('Max', 'long', '9223372036854775807') }), '9223372036854775807');
  feature('LibCharSample', 'char', b => ({ value: b.value('Quote', 'character', "'") }), "'");
  feature('LibConditionalSample', 'String', b => ({ value: b.p('Condition', 'java_conditional_001', { condition: b.value('True', 'boolean', true), yes: b.value('Yes', 'string', '日本語 " \\ newline\n'), no: b.value('No', 'string', 'no') }) }), '日本語 " \\ newline\n');
  feature('LibArraySample', 'int', b => {
    const array = b.p('NewArray', 'java_array_initializer_001', { type: 'ResultType', values: [b.value('One', 'integer', 1), b.value('Two', 'integer', 2)] });
    return { value: b.p('Access', 'java_array_access_001', { array, index: b.value('Index', 'integer', 1) }) };
  }, '2');
  feature('LibLambdaSample', 'int', b => {
    const type = b.type('TOperator', 'java.util.function.IntUnaryOperator'), name = b.def('LambdaName', 'identifier', 'n');
    const parameter = b.p('Parameter', 'java_lambda_parameter_001', { name });
    const plus = b.p('Plus', 'java_binary_001', { left: b.ref('ELambdaName', name), operator: '+', right: b.value('One', 'integer', 1) });
    const lambda = b.p('Lambda', 'java_lambda_001', { parameters: [parameter], body: plus });
    const variable = b.variable('Operator', type, 'operator', lambda);
    return { statements: [variable], value: b.call('Apply', b.ref('EOperator', 'OperatorName'), 'applyAsInt', [b.value('Input', 'integer', 3)]) };
  }, '4');
  feature('LibAnonymousSample', 'int', b => {
    const type = b.type('TSupplier', 'java.util.function.IntSupplier');
    const local = b.variable('Local', 'ResultType', 'value', b.value('Nine', 'integer', 9));
    const method = b.method('Getter', 'getAsInt', 'ResultType', [], b.block('GetterBody', [local, b.p('GetterReturn', 'java_return_001', { value: b.ref('ELocal', 'LocalName') })]));
    const anonymous = b.p('Anonymous', 'java_new_001', { type, arguments: [], layout: 'inline', anonymousBody: b.block('AnonymousBody', [method]) });
    const variable = b.variable('Supplier', type, 'supplier', anonymous);
    return { statements: [variable], value: b.call('Get', b.ref('ESupplier', 'SupplierName'), 'getAsInt') };
  }, '9');
  feature('LibLoopSample', 'int', b => {
    const zero = b.value('Zero', 'integer', 0), counter = b.variable('Counter', 'ResultType', 'counter', zero), sum = b.variable('Sum', 'ResultType', 'sum', zero);
    const c = b.ref('ECounter', 'CounterName'), s = b.ref('ESum', 'SumName');
    const increment = stmt(b, 'Increment', b.p('EIncrement', 'java_unary_001', { operator: '++', value: c, postfix: true }));
    const guard = b.p('Skip', 'java_if_single_001', { condition: b.p('EqTwo', 'java_binary_001', { left: c, operator: '==', right: b.value('Two', 'integer', 2) }), then: b.p('Continue', 'java_continue_001', {}) });
    const stop = b.p('Stop', 'java_if_single_001', { condition: b.p('EqFive', 'java_binary_001', { left: c, operator: '==', right: b.value('Five', 'integer', 5) }), then: b.p('Break', 'java_break_001', {}) });
    const add = stmt(b, 'Add', b.p('EAdd', 'java_assign_001', { target: s, operator: '+=', value: b.value('One', 'integer', 1) }));
    const loop = b.p('While', 'java_while_001', { condition: b.p('LessSix', 'java_binary_001', { left: c, operator: '<', right: b.value('Six', 'integer', 6) }), body: b.block('LoopBody', [increment, guard, stop, add]) });
    return { statements: [counter, sum, loop], value: s };
  }, '3');
  feature('LibEachSample', 'int', b => {
    const zero = b.value('Zero', 'integer', 0), sum = b.variable('Sum', 'ResultType', 'sum', zero), s = b.ref('ESum', 'SumName');
    const array = b.p('Array', 'java_array_initializer_001', { type: 'ResultType', values: [b.value('One', 'integer', 1), b.value('Two', 'integer', 2), b.value('Three', 'integer', 3)] });
    const parameter = b.parameter('Parameter', 'ResultType', 'n');
    const add = stmt(b, 'Add', b.p('EAdd', 'java_assign_001', { target: s, operator: '+=', value: b.ref('EParameter', 'ParameterName') }));
    const loop = b.p('Each', 'java_for_each_001', { variable: parameter, iterable: array, body: b.block('LoopBody', [add]) });
    return { statements: [sum, loop], value: s };
  }, '6');
  feature('LibTrySample', 'int', b => {
    const scanner = b.type('TScanner', 'java.util.Scanner'), resource = b.variable('Resource', scanner, 'scanner', b.p('NewScanner', 'java_new_001', { type: scanner, arguments: [b.value('Text', 'string', '3')], layout: 'inline', anonymousBody: null }));
    const total = b.variable('Total', 'ResultType', 'total', b.value('Zero', 'integer', 0)), totalRef = b.ref('ETotal', 'TotalName');
    const assign = stmt(b, 'Read', b.p('ERead', 'java_assign_001', { target: totalRef, operator: '=', value: b.call('NextInt', b.ref('EScanner', 'ResourceName'), 'nextInt') }));
    const union = b.p('TUnion', 'java_type_union_001', { alternatives: [b.type('TIllegalArgument', 'IllegalArgumentException'), b.type('TIllegalState', 'IllegalStateException')] });
    const param = b.parameter('Exception', union, 'e');
    const fail = stmt(b, 'Fail', b.p('EFail', 'java_assign_001', { target: totalRef, operator: '=', value: b.value('MinusOne', 'integer', -1) }));
    const catcher = b.p('Catch', 'java_catch_001', { parameter: param, body: b.block('CatchBody', [fail]) });
    const tryNode = b.p('Try', 'java_try_001', { resources: [resource], body: b.block('TryBody', [assign]), catches: [catcher], finally: b.block('Finally', []) });
    return { statements: [total, tryNode], value: totalRef };
  }, '3');
  feature('LibIfSample', 'int', b => {
    const total = b.variable('Total', 'ResultType', 'total', b.value('Zero', 'integer', 0)), totalRef = b.ref('ETotal', 'TotalName');
    const set = (id, value) => stmt(b, id, b.p(id + 'Expr', 'java_assign_001', { target: totalRef, operator: '=', value: b.value(id + 'Value', 'integer', value) }));
    const branch = b.p('If', 'java_if_block_001', { condition: b.value('True', 'boolean', true), then: b.block('Yes', [set('SetYes', 7)]), else: b.block('No', [set('SetNo', 8)]) });
    return { statements: [total, branch], value: totalRef };
  }, '7');
  feature('LibSwitchSample', 'int', b => {
    const total = b.variable('Total', 'ResultType', 'total', b.value('Zero', 'integer', 0)), totalRef = b.ref('ETotal', 'TotalName');
    const set = (id, value) => stmt(b, id, b.p(id + 'Expr', 'java_assign_001', { target: totalRef, operator: '=', value: b.value(id + 'Value', 'integer', value) }));
    const one = b.value('One', 'integer', 1);
    const caseOne = b.p('CaseOne', 'java_case_001', { value: one, body: b.block('OneBody', [set('SetOne', 4), b.p('Break', 'java_break_001', {})]) });
    const other = b.p('CaseDefault', 'java_case_001', { value: null, body: b.block('DefaultBody', [set('SetDefault', 5)]) });
    return { statements: [total, b.p('Switch', 'java_switch_001', { value: one, cases: [caseOne, other] })], value: totalRef };
  }, '4');
  feature('LibSyncSample', 'int', b => {
    const object = b.type('TObject', 'Object'), value = b.variable('Value', 'ResultType', 'value', b.value('Zero', 'integer', 0)), ref = b.ref('EValue', 'ValueName');
    const set = stmt(b, 'Set', b.p('ESet', 'java_assign_001', { target: ref, operator: '=', value: b.value('One', 'integer', 1) }));
    const lock = b.p('Lock', 'java_new_001', { type: object, arguments: [], layout: 'inline', anonymousBody: null });
    return { statements: [value, b.p('Synchronized', 'java_synchronized_001', { lock, body: b.block('SyncBody', [set]) })], value: ref };
  }, '1');
}

function extraSources() {
  feature('LibCallAlignedSample','int',b=>{
    const math=b.ref('Math',b.def('DMath','identifier','Math'));
    const first=b.call('FirstCall',math,'max',[b.value('One','integer',1),b.value('Twenty','integer',20)]);
    const second=b.call('SecondCall',math,'max',[b.value('ThreeHundred','integer',300),b.value('Four','integer',4)]);
    const a=b.variable('FirstValue','ResultType','first',first),c=b.variable('SecondValue','ResultType','second',second);
    b.m.alignment=[{kind:'calls',ids:[first,second]}];
    return {statements:[a,c],value:b.p('Add','java_binary_001',{left:b.ref('EFirst','FirstValueName'),operator:'+',right:b.ref('ESecond','SecondValueName')})};
  },'320');
  const aligned = feature('LibAlignedSample', 'int', b => {
    const first=b.variable('First','ResultType','a',b.value('One','integer',1));
    const second=b.variable('Second',b.type('TLong','long'),'longAmount',b.value('LongOne','long','1'));
    b.m.alignment=[{kind:'declarations',ids:[first,second]}];
    return {statements:[first,second],value:b.p('Plus','java_binary_001',{left:b.ref('EFirst','FirstName'),operator:'+',right:b.p('Cast','java_cast_001',{type:'ResultType',value:b.ref('ESecond','SecondName')})})};
  }, '2');
  const header = feature('LibHeaderSample', 'int', b => ({ value: b.value('One', 'integer', 1) }), '1');
  for (const [id,kind,value] of [['HeaderDate','date','2026/12/03'],['HeaderSummary','meaning','集計結果取得'],['HeaderAdd','meaning','独立サンプル追加'],['HeaderModify','meaning','なし'],['HeaderDelete','meaning','なし']]) header.definitions.push({id,kind,value});
  header.pieces.push({id:'Header',ref:'java_comment_header_001',version:'1.0',slots:{date:'HeaderDate',summary:'HeaderSummary',added:'HeaderAdd',modified:'HeaderModify',deleted:'HeaderDelete'}});
  header.pieces.find(p=>p.id==='File').slots.headers.push('Header');
  feature('LibClassLiteralSample', 'String', b => ({ value: b.call('GetName', b.p('ClassLiteral', 'java_class_literal_001', { type: b.type('TString', 'String') }), 'getSimpleName') }), 'String');
  feature('LibInstanceSample', 'boolean', b => ({ value: b.p('InstanceOf', 'java_instanceof_001', { value: b.value('Text', 'string', 'x'), type: b.type('TString', 'String') }) }), 'true');
  feature('LibDimensionsSample', 'int', b => {
    const array = b.p('NewArray', 'java_array_new_001', { type: 'ResultType', dimensions: [b.value('Two', 'integer', 2), b.value('Three', 'integer', 3)] });
    return { value: b.p('Length', 'java_member_001', { receiver: b.p('Group', 'java_group_001', { value: array }), name: b.def('DLength', 'identifier', 'length') }) };
  }, '2');
  feature('LibWildcardSample', 'int', b => {
    const number = b.type('TNumber', 'Number');
    const wildcard = b.p('Wildcard', 'java_type_wildcard_001', { direction: 'extends', bound: number });
    const list = b.p('TList', 'java_type_generic_001', { base: b.type('TListBase', 'java.util.List'), arguments: [wildcard] });
    const arrayList = b.p('TArrayList', 'java_type_diamond_001', { base: b.type('TArrayListBase', 'java.util.ArrayList') });
    const variable = b.variable('List', list, 'list', b.p('NewList', 'java_new_001', { type: arrayList, arguments: [], layout: 'inline', anonymousBody: null }));
    return { statements: [variable], value: b.call('Size', b.ref('EList', 'ListName'), 'size') };
  }, '0');
  const annotations = feature('LibAnnotationSample', 'int', b => ({ value: b.value('One', 'integer', 1) }), '1');
  {
    const name = { id: 'DDeprecated', kind: 'qualified', value: 'Deprecated' };
    annotations.definitions.push(name);annotations.pieces.push({ id: 'Annotation', ref: 'java_annotation_001', version: '1.0', slots: { name: name.id, arguments: [] } });
    annotations.pieces.find(p => p.id === 'Method').slots.annotations.push('Annotation');
    annotations.definitions.push({ id: 'DTypeParam', kind: 'identifier', value: 'T' });
    annotations.pieces.push({ id: 'TypeParam', ref: 'java_type_parameter_001', version: '1.0', slots: { name: 'DTypeParam', bounds: [] } });
    annotations.pieces.find(p => p.id === 'Class').slots.typeParameters.push('TypeParam');
    annotations.definitions.push({ id: 'DSuppress', kind: 'qualified', value: 'SuppressWarnings' }, { id: 'DValueName', kind: 'identifier', value: 'value' }, { id: 'DSuppressText', kind: 'string', value: 'unchecked' });
    annotations.pieces.push({ id: 'SuppressText', ref: 'java_literal_string_001', version: '1.0', slots: { value: 'DSuppressText' } }, { id: 'SuppressPair', ref: 'java_annotation_pair_001', version: '1.0', slots: { name: 'DValueName', value: 'SuppressText' } }, { id: 'Suppress', ref: 'java_annotation_001', version: '1.0', slots: { name: 'DSuppress', arguments: ['SuppressPair'] } });
    annotations.pieces.find(p => p.id === 'Class').slots.annotations.push('Suppress');
  }
  const imports = feature('LibImportSample', 'int', b => ({ value: b.p('Max', 'java_call_001', { callee: b.ref('MaxName', b.def('DMax', 'identifier', 'max')), arguments: [b.value('One', 'integer', 1), b.value('Two', 'integer', 2)], layout: 'multiline' }) }), '2');
  imports.definitions.push({ id: 'DImport', kind: 'qualified', value: 'java.lang.Math' });
  imports.pieces.push({ id: 'Import', ref: 'java_import_001', version: '1.0', slots: { name: 'DImport', static: true, wildcard: true } });
  imports.pieces.find(p => p.id === 'File').slots.imports.push('Import');
  feature('LibThrowSample', 'int', b => ({ statements: [b.p('Throw', 'java_throw_001', { value: b.p('NewError', 'java_new_001', { type: b.type('TError', 'IllegalStateException'), arguments: [], layout: 'inline', anonymousBody: null }) })] }), 'throws');
  const parent = feature('LibSuperSample', 'boolean', b => ({ value: b.p('NotNull', 'java_binary_001', { left: b.call('ToString', b.p('Super', 'java_super_001', {}), 'toString'), operator: '!=', right: b.p('Null', 'java_null_001', {}) }) }), 'true');
  parent.pieces.find(p => p.id === 'Method').slots.modifiers = ['public']; emitted.at(-1).instance = true;
}

test('reference manifests and all 68 templates are fixed by SHA', () => { assert.equal(registry.size, 68); });
test('saved samples regenerate exactly', () => {
  for (const m of [amount(), store()]) assert.deepEqual(check(m), fs.readFileSync(path.join(root, m.target.path)));
});
test('pure generation is deterministic and immutable', () => { const before = JSON.stringify(base); assert.deepEqual(check(base), check(base)); assert.equal(JSON.stringify(base), before); });
test('duplicate and escaped duplicate JSON keys are rejected', () => { for (const value of ['{"a":1,"a":2}', '{"a":1,"\\u0061":2}']) assert.throws(() => parseJson(Buffer.from(value))); });
const reject = (name, change, expected) => test(name, () => { const m = structuredClone(base); change(m); assert.throws(() => check(m), expected); });
reject('unknown model fields rejected', m => m.code = 'free code', /Unknown/);
reject('unknown slot rejected', m => m.pieces[0].slots.extra = '', /Unknown/);
reject('duplicate piece ID rejected', m => m.pieces.push(m.pieces[0]), /Duplicate/);
reject('duplicate definition ID rejected', m => m.definitions.push(m.definitions[0]), /Duplicate/);
reject('unknown reference rejected', m => m.pieces[0].ref = 'free_code', /Unknown/);
reject('wrong reference version rejected', m => m.pieces[0].version = '0', /Unknown/);
reject('missing child rejected', m => m.pieces.find(p => p.id === 'Return').slots.value = 'Missing', /Missing/);
reject('cyclic graph rejected', m => m.pieces.find(p => p.id === 'TArray').slots.element = 'TArray', /Cyclic/);
reject('unconnected piece rejected', m => m.pieces.push({ id: 'Extra', ref: 'java_null_001', version: '1.0', slots: {} }), /Unconnected/);
reject('free source text cannot be an identifier', m => m.definitions.find(d => d.id === 'SelectName').value = 'f(){System.exit(0);}', /Invalid identifier/);
reject('Unicode escapes cannot inject source through comments', m => m.definitions.find(d => d.kind === 'meaning').value = 'text\\u000aSystem.exit(0);', /Invalid meaning/);
reject('out of range int rejected', m => m.definitions.find(d => d.id === 'EZeroValue').value = '2147483648', /range/);
reject('literal kind mismatch rejected', m => { const d = m.definitions.find(d => d.id === 'EZeroValue'); d.kind = 'string'; d.value = '0'; }, /kind/);
reject('unknown operator rejected', m => m.pieces.find(p => p.id === 'ECondition').slots.operator = 'eval()', /operator/);
reject('category mismatch rejected', m => m.pieces.find(p => p.id === 'Return').slots.value = 'MethodBody', /category/);
reject('diamond cannot be used as a declaration type', m => {
  m.definitions.push({id:'DiamondName',kind:'qualified',value:'java.util.ArrayList'});
  m.pieces.push({id:'DiamondBase',ref:'java_type_name_001',version:'1.0',slots:{name:'DiamondName'}},{id:'Diamond',ref:'java_type_diamond_001',version:'1.0',slots:{base:'DiamondBase'}});
  m.pieces.find(p=>p.id==='TArray').slots.element='Diamond';
}, /Diamond/);
reject('boundary N+1 mismatch rejected', m => m.pieces.find(p => p.id === 'LoopBody').slots.boundaries.pop(), /N\+1/);
reject('unregistered blank counts rejected', m => m.pieces.find(p => p.id === 'LoopBody').slots.boundaries[0].count = 5, /boundary/);
reject('control body blank line rejected', m => Object.assign(m.pieces.find(p => p.id === 'LoopBody').slots.boundaries[0], { ref: 'java_blank_unit_001', count: 1 }), /zero blank/);
reject('comment cannot silently disappear', m => m.comments.leading.Input = m.comments.leading.Return, /Argument comments require multiline/);
reject('main is not an enabled product structure', m => m.structure = 'main', /structure/);
reject('unsupported source release rejected', m => m.target.release = 21, /release/);
reject('path traversal rejected', m => m.target.path = '../Outside.java', /target path/);
test('wrong collection SHA rejected before generation', () => { const m = structuredClone(base); m.references.manifestSha256 = '0'.repeat(64); assert.throws(() => load(root, m), /collection/); });
test('CRLF and final newline settings are obeyed', () => { const m = structuredClone(base); m.target.lineEnding = 'CRLF'; m.target.finalNewline = false; const s = check(m).toString(); assert(!/(?<!\r)\n/.test(s)); assert(!s.endsWith('\n')); });
test('expression variants compile and produce expected values', () => {
  sources(); extraSources(); models.push(amount(), store(),socketModel());
  const commented=models.find(m=>m.target.path.endsWith('LibImportSample.java'));
  commented.definitions.push({id:'MaxArgumentMeaning',kind:'meaning',value:'比較対象'});
  commented.pieces.push({id:'MaxArgumentComment',ref:'java_comment_process_001',version:'1.0',slots:{meaning:'MaxArgumentMeaning'}});
  commented.comments.leading.One=['MaxArgumentComment'];
  const sourceFiles = models.map(m => { const code = check(m); return write(path.basename(m.target.path), code); });
  sourceFiles.push(write('SocketProbe.java', `package examples.piecesjava;
import java.nio.ByteBuffer;
@java.lang.annotation.Retention(java.lang.annotation.RetentionPolicy.RUNTIME) @interface OnMessage {}
@java.lang.annotation.Retention(java.lang.annotation.RetentionPolicy.RUNTIME) @interface OnError {}
@java.lang.annotation.Retention(java.lang.annotation.RetentionPolicy.RUNTIME) @interface OnOpen {}
@java.lang.annotation.Retention(java.lang.annotation.RetentionPolicy.RUNTIME) @interface OnClose {}
class Session {} class PongMessage {} class EndpointConfig {} class CloseReason {}
class SocketHandler {
  Object lastSession,lastPayload;String lastMethod;boolean fail;
  void apply(String name,Object session,Object payload){if(fail)throw new RuntimeException("probe");lastMethod=name;lastSession=session;lastPayload=payload;}
  void onMessageByString(Session s,String p){apply("messageString",s,p);}
  void onMessageByByteBuffer(Session s,ByteBuffer p){apply("messageBinary",s,p);}
  void onMessageByPongMessage(Session s,PongMessage p){apply("messagePong",s,p);}
  void onError(Session s,Throwable p){apply("error",s,p);}
  void onOpen(Session s,EndpointConfig p){apply("open",s,p);}
  void onClose(Session s,CloseReason p){apply("close",s,p);}
}
class SocketProbe {
 static void same(String event,Object session,Object payload){SocketHandler h=WsDelegateFixture.handler;Harness.equal(h.lastMethod,event);Harness.equal(String.valueOf(h.lastSession==session),"true");Harness.equal(String.valueOf(h.lastPayload==payload),"true");}
 static void run() throws Exception {
  WsDelegateFixture w=new WsDelegateFixture();Session s=new Session();String text="text";ByteBuffer binary=ByteBuffer.allocate(1);PongMessage pong=new PongMessage();Throwable error=new Throwable();EndpointConfig config=new EndpointConfig();CloseReason close=new CloseReason();
  w.onMessage(s,text);same("messageString",s,text);w.onMessage(s,binary);same("messageBinary",s,binary);w.onMessage(s,pong);same("messagePong",s,pong);w.onError(s,error);same("error",s,error);w.onOpen(s,config);same("open",s,config);w.onClose(s,close);same("close",s,close);
  Harness.equal(String.valueOf(WsDelegateFixture.class.getMethod("onMessage",Session.class,String.class).isAnnotationPresent(OnMessage.class)),"true");
  Harness.equal(String.valueOf(WsDelegateFixture.class.getMethod("onMessage",Session.class,ByteBuffer.class).isAnnotationPresent(OnMessage.class)),"true");
  Harness.equal(String.valueOf(WsDelegateFixture.class.getMethod("onMessage",Session.class,PongMessage.class).isAnnotationPresent(OnMessage.class)),"true");
  Harness.equal(String.valueOf(WsDelegateFixture.class.getMethod("onError",Session.class,Throwable.class).isAnnotationPresent(OnError.class)),"true");
  Harness.equal(String.valueOf(WsDelegateFixture.class.getMethod("onOpen",Session.class,EndpointConfig.class).isAnnotationPresent(OnOpen.class)),"true");
  Harness.equal(String.valueOf(WsDelegateFixture.class.getMethod("onClose",Session.class,CloseReason.class).isAnnotationPresent(OnClose.class)),"true");
  WsDelegateFixture.handler.fail=true;java.io.PrintStream previous=System.out;java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
  try(java.io.PrintStream capture=new java.io.PrintStream(bytes,true,java.nio.charset.StandardCharsets.UTF_8)){System.setOut(capture);w.onMessage(s,text);w.onMessage(s,binary);w.onMessage(s,pong);w.onError(s,error);w.onOpen(s,config);w.onClose(s,close);}finally{System.setOut(previous);WsDelegateFixture.handler.fail=false;}
  String output=bytes.toString(java.nio.charset.StandardCharsets.UTF_8);Harness.equal(String.valueOf(output.lines().count()),"6");Harness.equal(String.valueOf(output.lines().allMatch(line->line.equals("何かの例外が発生しました: probe"))),"true");
 }
}`));
  const calls = emitted.map(e => e.expected === 'throws' ? 'try{' + e.name + '.selectValue();throw new AssertionError("expected exception");}catch(IllegalStateException expected){checks++;}' : 'equal(String.valueOf(' + (e.instance ? 'new ' + e.name + '()' : e.name) + '.selectValue()), ' + JSON.stringify(e.expected) + ');');
  const harness = 'package examples.piecesjava; public class Harness { static int checks; static void equal(String a,String b){checks++;if(!a.equals(b))throw new AssertionError(a+" != "+b);} public static void main(String[] args){' + calls.join('\n') + '\nint[] input={100,-50,0,300};equal(String.valueOf(LibAmountSample.selectPositiveAmountTotal(input)),"400");equal(String.valueOf(input[1]),"-50");equal(String.valueOf(LibAmountSample.selectPositiveAmountTotal(new int[]{})),"0");LibStoreSample store=new LibStoreSample();equal(String.valueOf(store.selectAmount("missing")),"0");store.registAmount("a",7);equal(String.valueOf(store.selectAmount("a")),"7");store.registAmount("a",9);equal(String.valueOf(store.selectAmount("a")),"9");System.out.println("{\\"checks\\":"+checks+",\\"fail\\":0}");}}';
  sourceFiles.push(write('Harness.java', harness.replace('main(String[] args){','main(String[] args) throws Exception {SocketProbe.run();')));
  const compile = cp.spawnSync('java', [path.join(__dirname,'JavaAudit.java'), 'compile-run', '14', root, 'examples.piecesjava.Harness'], { input: sourceFiles.map(rel).join('\n'), encoding: 'utf8', timeout: 60000, maxBuffer: 8*1024*1024 });
  const record={command:'JDK JavaCompiler --release 14 (in memory) + Harness',exitCode:compile.status,stderr:compile.stderr,error:compile.error?.message||null};
  artifacts.push(record);assert.equal(compile.status,0,compile.stderr||compile.error?.message);
  const actual=JSON.parse(compile.stdout);assert.equal(actual.success,true);assert.equal(actual.execution.classFilesWritten,0);assert.equal(JSON.parse(actual.execution.stdout).fail,0);record.execution=actual.execution;
});
test('all non-layout references occur in compiled fixtures', () => {
  const used = new Set(models.flatMap(m => m.pieces.map(p => p.ref)));
  const missing = [...registry.values()].filter(spec => spec.category !== 'blank' && !used.has(spec.id));
  assert.deepEqual(missing.map(spec => spec.id), []);
});
test('WebSocket specialized methods preserve one-line bodies and vertical alignment',()=>{
  const code=check(socketModel()).toString(),rows=code.split('\n').filter(line=>line.includes('public void on'));
  assert.equal(rows.length,6);assert(rows.every(line=>line.includes('{try{')&&line.endsWith('}}')));
  for(const token of ['(',') {try{','.on'])assert.equal(new Set(rows.map(line=>line.indexOf(token))).size,1);
  assert.equal(new Set(rows.map(line=>line.indexOf(';}catch'))).size,1);
});
test('WebSocket specialized form rejects unrelated structures, duplicate parameters and free slots',()=>{
  for(const mutate of [m=>m.structure='library',m=>m.pieces.find(p=>p.id==='Event0').slots.sessionName='Payload0',m=>m.pieces.find(p=>p.id==='Event0').slots.code='anything',m=>m.alignment=[],m=>{m.pieces.find(p=>p.id==='ClassBody').slots.boundaries[2]={ref:'java_blank_unit_001',version:'1.0',count:1};}]){const m=socketModel();mutate(m);assert.throws(()=>check(m));}
});
test('definition layout is fixed by category before argument count',()=>{
  const {parameterLayout}=require('./schema.cjs');
  for(const n of [0,1,2,3])assert.equal(parameterLayout('library','selectValue',n),n<2?'inline':'multiline');
  assert.equal(parameterLayout('rest_servlet','doPost',2),'inline');assert.equal(parameterLayout('websocket','modifyHandshake',3),'inline');assert.equal(parameterLayout('filter','doFilter',3),'multiline');
  const m=store();m.pieces.find(p=>p.id==='Regist').slots.parameterLayout='inline';assert.throws(()=>check(m),/Definition argument layout/);
});
test('argument explanations force multiline and are emitted next to the argument',()=>{
  const m=structuredClone(models.find(m=>m.target.path.endsWith('LibImportSample.java')));
  const code=check(m).toString();assert.match(code,/\/\/比較対象\s+1/);m.pieces.find(p=>p.id==='Max').slots.layout='inline';assert.throws(()=>check(m),/Argument comments require multiline/);
});
test('declaration alignment cannot combine different scopes', () => {
  const m=store(), field=m.pieces.find(p=>p.id==='Field'), obtained=m.pieces.find(p=>p.id==='Obtained');
  m.alignment=[{kind:'declarations',ids:[field.id,obtained.id]}];
  assert.throws(()=>check(m),/one block/);
});
test('adjacent declarations align names and equals without changing behavior', () => {
  const m=models.find(m=>m.target.path.endsWith('LibAlignedSample.java'));
  const code=check(m).toString();const lines=code.split('\n').filter(s=>/^\s*(int|long)\s+(a|longAmount)\s*=/.test(s));
  assert.equal(lines.length,2);assert.equal(lines[0].indexOf('='),lines[1].indexOf('='));
});
test('generate and SHA update preserve the base and publish a whole bundle', () => {
  const input = write('base.java.pieces.json', jsonBytes(base)); const before = fs.readFileSync(input);
  const out = run({ command: 'generate', root, model: input, outDir: path.join(work, 'generated') });
  assert.deepEqual(fs.readFileSync(path.join(out.outputPath, path.basename(base.target.path))), out.code);
  const candidate = structuredClone(base), old = base.definitions.find(d => d.id === 'SelectName'), next = candidate.definitions.find(d => d.id === 'SelectName'); next.value += 'Updated';
  const patch = { format: 'java-pieces-update', formatVersion: '1.0', base: { path: rel(input), sha256: sha256(before) }, operations: [{ op: 'replace-definition', id: old.id, beforeSha256: elementSha(old), value: next }], expectedResultSha256: sha256(jsonBytes(candidate)) };
  const patchFile = write('update.json', jsonBytes(patch));
  const updated = run({ command: 'update', root, model: input, update: patchFile, outDir: path.join(work, 'updated') });
  assert.deepEqual(updated.model, candidate); assert(updated.code.toString().includes('selectPositiveAmountTotalUpdated(')); assert.deepEqual(fs.readFileSync(input), before);
  for (const mutate of [p => p.base.sha256 = '0'.repeat(64), p => p.operations[0].beforeSha256 = '0'.repeat(64), p => p.expectedResultSha256 = '0'.repeat(64), p => p.operations.push(p.operations[0])]) { const bad = structuredClone(patch); mutate(bad); assert.throws(() => apply(base, before, bad, input, root)); }
  assert.deepEqual(fs.readFileSync(input), before);
  assert.throws(() => run({ command: 'generate', root, model: input, outDir: out.outputPath }), /already exists/);
  const locked = path.join(work, 'locked'); fs.mkdirSync(locked + '.pending');
  assert.throws(() => run({ command: 'generate', root, model: input, outDir: locked }), /pending output/);
  assert.throws(() => run({ command: 'generate', root, model: input, outDir: '../outside' }), /outside root/);
  assert.throws(() => run({ command: 'generate', root, model: input, outDir: 'src/java-piece-forbidden' }), /Reserved/);
  const failed = path.join(work, 'failed-write');
  const operations = { ...fs, writeFileSync(file, bytes, options) { if (file.endsWith('.java')) throw Error('injected write failure'); return fs.writeFileSync(file, bytes, options); } };
  assert.throws(() => run({ command: 'generate', root, model: input, outDir: failed, operations }), /injected write failure/);
  assert(!fs.existsSync(failed)); assert(fs.existsSync(failed + '.pending')); assert.deepEqual(fs.readFileSync(input), before);
});
test('CLI usage and closed options', () => {
  for (const args of [['--help'], ['--version']]) assert.equal(cp.spawnSync(process.execPath, [path.join(__dirname, 'java-pieces.cjs'), ...args]).status, 0);
  for (const args of [['check'], ['check', '--root', '.', '--root', '.'], ['eval'], ['check', '--root', '.', '--model', 'x', '--out-dir', 'y']]) assert.equal(cp.spawnSync(process.execPath, [path.join(__dirname, 'java-pieces.cjs'), ...args]).status, 2);
});
const report = { format: 'java-piece-tests', version: 1, checkedAt: new Date().toISOString(), node: process.version, java:cp.spawnSync('java',['-version'],{encoding:'utf8',timeout:10000}).stderr, durationMs: performance.now() - started, summary: { pass: results.filter(x => x.pass).length, fail: results.filter(x => !x.pass).length, skipped: 0 }, results, artifacts, generatedFeatureModels: models.length, temporaryWork: rel(work), tool: [...toolInventory(),...['test.cjs','sample-models.cjs'].map(file=>({path:file,sha256:sha256(fs.readFileSync(path.join(__dirname,file)))}))].map(file=>({...file,path:rel(path.resolve(__dirname,file.path))})) };
const flag = process.argv.indexOf('--report'); if (flag >= 0) fs.writeFileSync(resolveInside(root, process.argv[flag + 1]), jsonBytes(report));
console.log(JSON.stringify(report.summary)); for (const row of results.filter(x => !x.pass)) console.error(row.name + '\n' + row.error); process.exitCode = report.summary.fail ? 1 : 0;
