'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { run } = require('../lib/runner.cjs');
const { functionCatalog, changeCatalog, validateDocumentation } = require('../lib/documentation.cjs');
const { caseReport, criterionSha256 } = require('../lib/case-report.cjs');
const { jsonBytes, sha256, resolveInside } = require('../lib/io.cjs');
const { elementSha } = require('../lib/update.cjs');

const root = path.resolve(__dirname, '../../../../..');
const work = resolveInside(root, '.tmp/piece-report-tests-' + randomUUID());
fs.mkdirSync(work, { recursive: true });
const started = performance.now();
const results = [];
let serial = 0;
const rel = file => path.relative(root, file).replaceAll('\\', '/');
const descriptor = file => ({ path: rel(file), sha256: sha256(fs.readFileSync(file)) });
function put(name, value) {
  const file = path.join(work, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' || Buffer.isBuffer(value) ? value : jsonBytes(value));
  return file;
}
function test(name, action) {
  const start = performance.now();
  try { action(); results.push({ name, pass: true, durationMs: performance.now() - start }); }
  catch (error) { results.push({ name, pass: false, error: error.stack, durationMs: performance.now() - start }); }
}
function fixture() {
  const manifestPath = '.rules/dev/reference/js/1.7/reference_manifest.json';
  const boundary = (before, after, ref = 'js_blank_001') => ({ before, after, ref, version: 'draft-1', count: 0 });
  return {
    format: 'js-pieces', formatVersion: '1.0', language: 'javascript',
    target: { path: rel(path.join(work, 'product', 'fixture-' + serial++ + '.js')), encoding: 'utf-8', lineEnding: 'LF', finalNewline: true },
    references: { manifestPath, manifestSha256: sha256(fs.readFileSync(path.join(root, manifestPath))) },
    graph: {
      name: 'Fixture', defs: [{ id: 'DName', role: 'identifier', value: 'selectValue' }, { id: 'DValue', role: 'literal', value: 7 }],
      pieces: [
        { id: 'PValue', ref: 'js_value_literal_001', version: 'draft-1', slots: { literalDataRef: 'DValue' } },
        { id: 'PReturn', ref: 'js_return_001', version: 'draft-2', slots: { expressionPiece: 'PValue' } },
        { id: 'PFunction', ref: 'js_function_001', version: 'draft-3', slots: { parameterPieceList: [], statementPieceList: ['PReturn'] } },
        { id: 'PItem', ref: 'js_declaration_item_001', version: 'draft-2', slots: { variableDefinitionRef: 'DName', initializerPiece: 'PFunction' } },
        { id: 'PDeclare', ref: 'js_declare_001', version: 'draft-2', slots: { declarationItemPieceList: ['PItem'] } },
        { id: 'PEnd', ref: 'js_end_001', version: 'draft-2', slots: {} },
        { id: 'PStatement', ref: 'js_statement_declare_001', version: 'draft-2', slots: { declarationPiece: 'PDeclare', endPiece: 'PEnd' } }
      ], roots: ['PStatement'], composition: { rules: [], decompositions: [] }, inlineParameters: [], branchConnections: [],
      alignment: { groups: [], assignment: {}, call: {}, argument: {}, subscript: {} }
    }, comments: { leading: {}, inline: {}, tails: {} },
    spacing: { plans: {
      'FILE:roots': { entities: [{ id: 'PStatement', comment: false }], boundaries: [boundary(null, 'PStatement'), boundary('PStatement', null)] },
      'PFunction:statementPieceList': { entities: [{ id: 'PReturn', comment: false }], boundaries: [boundary(null, 'PReturn', 'js_blank_101'), boundary('PReturn', null, 'js_blank_013')] }
    } },
    documentation: { functions: [{ pieceId: 'PFunction', designIds: ['[F101]'], description: '値取得', parameters: [], returns: { kind: 'value', type: 'number', description: '固定値7' } }] }
  };
}
function generate(model) {
  const input = put('models/' + serial++ + '.js.pieces.json', model);
  const generated = run({ command: 'generate', root, model: input, outDir: path.join(work, 'generated-' + serial++) });
  return { input, generated };
}
function report(plan) {
  const file = put('plans/' + serial++ + '.json', plan);
  return caseReport({ root, plan: file, outDir: path.join(work, 'report-' + serial++) });
}
function setup(options = {}) {
  const model = fixture();
  if (options.noDocumentation) delete model.documentation;
  const { input, generated } = generate(model);
  put(model.target.path.slice(rel(work).length + 1), generated.code);
  const spec = put('spec-' + serial++ + '.md', '仕様：selectValueは7を返す。');
  const preserved = put('keep-' + serial++ + '.txt', '保持対象');
  const plan = { format: 'js-piece-case-plan', version: 1, name: '自動集約試験', conditions: { environment: 'Node ' + process.version, operation: 'selectValue()' }, context: [descriptor(spec)],
    targets: [{ id: 'T', model: rel(input), conversion: descriptor(path.join(generated.outputPath, 'result.json')), appliedPath: model.target.path }], preserve: [descriptor(preserved)],
    requirements: [{ id: 'D', kind: 'design', description: '仕様と設計の整合', targets: ['T'], evidence: null }, { id: 'B', kind: 'test', description: 'selectValueの実行', targets: ['T'], evidence: null }] };
  if (options.functionScope) plan.targets[0].functionScope = options.functionScope;
  const initial = report(plan);
  const actual = vm.runInNewContext(generated.code.toString('utf8') + '\nselectValue()', {}, { timeout: 1000 });
  const artifact = put('actual-' + serial++ + '.json', { command: 'vm.Script: selectValue()', expected: 7, actual, pass: actual === 7 });
  const design = put('design-' + serial++ + '.md', '試験仕様で定めた戻り値7と、DValue=7およびPReturnの接続を照合した。');
  const envelopes = {};
  for (const requirement of plan.requirements) {
    const envelope = { format: 'js-piece-check-results', version: 1, kind: requirement.kind, executedAt: new Date().toISOString(), executor: 'test/portable.cjs', command: requirement.kind === 'test' ? 'vm.Script: selectValue()' : 'fixture contract assertion', exitCode: 0,
      conditions: plan.conditions, subjects: initial.payload.requiredSubjectsByTarget.T,
      artifacts: [descriptor(requirement.kind === 'test' ? artifact : design)], results: [{ id: requirement.id, status: actual === 7 ? 'pass' : 'fail', expected: requirement.kind === 'test' ? '7' : '固定値7の取得', actual: requirement.kind === 'test' ? String(actual) : '値とreturn接続一致', criterionSha256: criterionSha256(requirement, initial.payload.targets) }] };
    const file = put('evidence-' + serial++ + '.json', envelope);
    requirement.evidence = { ...descriptor(file), resultId: requirement.id };
    envelopes[requirement.id] = { envelope, file };
  }
  return { model, input, generated, plan, initial, spec, preserved, artifact, envelopes };
}
function alterEvidence(setup, id, mutate) {
  const { envelope, file } = setup.envelopes[id];
  mutate(envelope);
  fs.writeFileSync(file, jsonBytes(envelope));
  setup.plan.requirements.find(item => item.id === id).evidence = { ...descriptor(file), resultId: id };
}

test('documentation preserves code and existing reference MD bytes', () => {
  const model = fixture(); const old = structuredClone(model); delete old.documentation;
  const a = generate(old); const input = put('same-location.js.pieces.json', model);
  const b = run({ command: 'check', root, model: input });
  const oldInput = put('same-location.js.pieces.json', old);
  const c = run({ command: 'check', root, model: oldInput });
  assert.deepEqual(b.code, c.code); assert.deepEqual(b.md, c.md); assert.equal(b.catalog.summary.complete, 1); assert.equal(a.generated.catalog.summary.unknown, 1);
});
test('catalog derives names, order and ID instead of duplicating them', () => {
  const model = fixture(); const row = functionCatalog(model).functions[0];
  assert.equal(row.name, 'selectValue'); assert.equal(row.pieceId, 'PFunction'); assert.deepEqual(row.designIds, ['[F101]']);
});
test('missing metadata is unknown, not a guessed description', () => {
  const model = fixture(); delete model.documentation;
  const row = functionCatalog(model).functions[0]; assert.equal(row.description, null); assert.equal(row.returns, null); assert.equal(row.documentationStatus, 'unknown');
});
for (const [name, change] of [
  ['unknown function', m => { m.documentation.functions[0].pieceId = 'Missing'; }],
  ['duplicate function', m => { m.documentation.functions.push(m.documentation.functions[0]); }],
  ['missing description', m => { m.documentation.functions[0].description = ''; }],
  ['wrong parameter count', m => { m.documentation.functions[0].parameters.push({ definitionId: 'DName', type: 'string', description: '誤り' }); }],
  ['unknown metadata field', m => { m.documentation.functions[0].name = 'other'; }],
  ['wrong constructor return', m => { m.documentation.functions[0].returns.kind = 'constructor'; }],
  ['duplicate design ID', m => { m.documentation.functions[0].designIds.push('[F101]'); }]
]) test('rejects ' + name, () => { const model = fixture(); change(model); assert.throws(() => generate(model)); });
test('catalog excludes commented function examples', () => {
  const model = fixture(); delete model.documentation;
  model.spacing.plans['FILE:roots'].entities = [{ id: 'PComment', comment: true }];
  model.graph.pieces.push({ id: 'PComment', ref: 'js_comment_code_001', slots: { codePieceList: ['PStatement'] } });
  assert.equal(functionCatalog(model).functions.length, 0);
});
test('parameter metadata is checked in implementation order', () => {
  const model = fixture();
  for (const name of ['First', 'Second']) {
    model.graph.defs.push({ id: 'D' + name, role: 'identifier', value: name.toLowerCase() });
    model.graph.pieces.push({ id: 'P' + name, ref: 'js_parameter_001', version: 'draft-2', slots: { parameterDefinitionRef: 'D' + name } });
    model.documentation.functions[0].parameters.push({ definitionId: 'D' + name, type: 'number', description: name });
  }
  model.graph.pieces.find(piece => piece.id === 'PFunction').slots.parameterPieceList = ['PFirst', 'PSecond'];
  validateDocumentation(model);
  assert.deepEqual(functionCatalog(model).functions[0].parameters.map(parameter => parameter.name), ['first', 'second']);
  model.documentation.functions[0].parameters.reverse();
  assert.throws(() => validateDocumentation(model), /order/);
});
test('change catalog records ADD MOD DEL and reordering without insertion noise', () => {
  const before = fixture(); const after = structuredClone(before);
  after.graph.defs[0].value = 'selectOther'; after.graph.defs.splice(1, 0, { id: 'DNew', role: 'literal', value: 1 }); after.graph.pieces.shift();
  const changes = changeCatalog(before, after).changes;
  assert(changes.some(item => item.id === 'DName' && item.change === 'MOD'));
  assert(changes.some(item => item.id === 'DNew' && item.change === 'ADD'));
  assert(changes.some(item => item.id === 'PValue' && item.change === 'DEL'));
  assert(!changes.some(item => item.change === 'MOVE'));
  after.graph.defs.reverse(); assert(changeCatalog(before, after).changes.some(item => item.change === 'MOVE'));
});
test('documentation update is guarded by the previous null SHA', () => {
  const candidate = fixture(); const base = structuredClone(candidate); delete base.documentation;
  const input = put('update-base.js.pieces.json', base);
  const update = put('update-doc.json', { format: 'js-pieces-update', formatVersion: '1.0', base: { path: rel(input), sha256: sha256(fs.readFileSync(input)) }, operations: [{ op: 'replace-section', section: 'documentation', beforeSha256: elementSha(null), value: candidate.documentation }], expectedResultSha256: sha256(jsonBytes(candidate)) });
  const result = run({ command: 'update', root, model: input, update, outDir: path.join(work, 'updated-' + serial++) });
  assert.equal(result.catalog.summary.complete, 1); assert(result.changes.changes.some(item => item.category === 'documentation' && item.change === 'ADD'));
});
test('successful real execution and design evidence can complete aggregation', () => {
  const setup1 = setup(); const result = report(setup1.plan);
  assert.equal(result.payload.summary.complete, true); assert.equal(result.payload.summary.conversionExecuted, 0); assert.equal(result.payload.summary.conversionReused, 1);
  assert(result.report.readInputs.every((item, index, all) => all.findIndex(other => other.path === item.path) === index));
});
test('same inputs generate byte-identical tables and case-report payload', () => {
  const s = setup(); const plan = put('fixed-plan.json', s.plan);
  const a = caseReport({ root, plan, outDir: path.join(work, 'repeat-a') }); const b = caseReport({ root, plan, outDir: path.join(work, 'repeat-b') });
  for (const file of ['case-report.json', 'functions.md', 'checks.md', 'final.md']) assert.deepEqual(fs.readFileSync(path.join(a.outputPath, file)), fs.readFileSync(path.join(b.outputPath, file)));
});
test('null conversion executes once without an extra generate pass', () => {
  const s = setup(); s.plan.targets[0].conversion = null; const result = report(s.plan);
  assert.equal(result.payload.summary.conversionExecuted, 1); assert.equal(result.payload.summary.conversionReused, 0);
});
test('unchanged model is validated once during check or generate', () => {
  const result = generate(fixture()).generated;
  assert.equal(result.report.phases.filter(phase => phase.name.startsWith('validate-')).length, 1);
});
for (const [name, change, kind] of [
  ['failed test', e => { e.results[0].status = 'fail'; }, 'fail'],
  ['nonzero exit', e => { e.exitCode = 1; }, 'fail'],
  ['skipped test', e => { e.results[0].status = 'skip'; }, 'unknown'],
  ['unknown test', e => { e.results[0].status = 'unknown'; }, 'unknown'],
  ['different conditions', e => { e.conditions = { environment: 'other' }; }, 'stale'],
  ['missing source binding', e => { e.subjects = []; }, 'stale'],
  ['changed source SHA', e => { e.subjects[0] = { ...e.subjects[0], sha256: '0'.repeat(64) }; }, 'stale']
]) test(name + ' cannot become complete', () => {
  const s = setup(); alterEvidence(s, 'B', change); const output = report(s.plan);
  assert.equal(output.payload.checks.find(row => row.id === 'B').status, kind); assert.equal(output.payload.summary.complete, false);
});
test('missing item is unknown', () => {
  const s = setup(); s.plan.requirements[1].evidence.resultId = 'Missing'; assert.equal(report(s.plan).payload.checks.find(row => row.id === 'B').status, 'unknown');
});
test('empty requirement plan adds missing design and test coverage', () => {
  const s = setup(); s.plan.requirements = []; const result = report(s.plan); assert.equal(result.payload.summary.unknown, 2); assert.equal(result.payload.summary.complete, false);
});
test('changed applied code fails the byte comparison', () => {
  const s = setup(); fs.appendFileSync(path.join(root, s.model.target.path), '\n//changed'); const result = report(s.plan);
  assert.equal(result.payload.checks.find(row => row.kind === 'application').status, 'fail'); assert.equal(result.payload.summary.complete, false);
});
test('not applied cannot become complete', () => {
  const s = setup(); s.plan.targets[0].appliedPath = null; assert.equal(report(s.plan).payload.checks.find(row => row.kind === 'application').status, 'unknown');
});
test('changed preservation target fails', () => {
  const s = setup(); fs.appendFileSync(s.preserved, '変更'); assert.equal(report(s.plan).payload.checks.find(row => row.kind === 'preservation').status, 'fail');
});
test('changed direct evidence invalidates result', () => {
  const s = setup(); fs.appendFileSync(s.artifact, '\n'); assert.equal(report(s.plan).payload.checks.find(row => row.id === 'B').status, 'stale');
});
test('changed specification invalidates fixed context', () => {
  const s = setup(); fs.appendFileSync(s.spec, '仕様変更'); const result = report(s.plan); assert(result.payload.checks.some(row => row.kind === 'context' && row.status === 'stale')); assert.equal(result.payload.summary.complete, false);
});
test('unrelated target changes do not invalidate narrowly scoped evidence', () => {
  const a = setup(); const b = setup();
  const plan = structuredClone(a.plan);
  plan.targets.push({ ...b.plan.targets[0], id: 'Other' });
  plan.preserve.push(...b.plan.preserve);
  plan.requirements.push(...b.plan.requirements.map(item => ({ ...item, id: item.id + '_other', targets: ['Other'], evidence: null })));
  const current = report(plan);
  for (const requirement of plan.requirements) {
    const own = requirement.targets[0] === 'T' ? a : b;
    const actual = vm.runInNewContext(own.generated.code.toString('utf8') + '\nselectValue()', {}, { timeout: 1000 });
    assert.equal(actual, 7);
    const artifact = put('scoped-actual-' + serial++ + '.json', { target: requirement.targets[0], actual, expected: 7, pass: true });
    const envelope = { format: 'js-piece-check-results', version: 1, kind: requirement.kind, executedAt: new Date().toISOString(), executor: 'test/portable.cjs', command: 'scoped fixture assertion', exitCode: 0,
      conditions: plan.conditions, subjects: current.payload.requiredSubjectsByTarget[requirement.targets[0]], artifacts: [descriptor(artifact)], results: [{ id: requirement.id, status: 'pass', expected: '7', actual: String(actual), criterionSha256: criterionSha256(requirement, current.payload.targets) }] };
    const file = put('scoped-evidence-' + serial++ + '.json', envelope);
    requirement.evidence = { ...descriptor(file), resultId: requirement.id };
  }
  assert.equal(report(plan).payload.summary.complete, true);
  fs.appendFileSync(path.join(root, b.model.target.path), '\n// Other changed');
  const result = report(plan);
  assert.equal(result.payload.checks.find(row => row.id === 'B').status, 'pass');
  assert.equal(result.payload.checks.find(row => row.id === 'B_other').status, 'stale');
});
test('changed generated bundle invalidates conversion without regeneration', () => {
  const s = setup(); fs.appendFileSync(path.join(s.generated.outputPath, 'functions.md'), 'changed'); const result = report(s.plan);
  assert.equal(result.payload.checks.find(row => row.kind === 'conversion').status, 'stale'); assert.equal(result.payload.summary.conversionExecuted, 0);
});
test('incomplete bundle cannot be reused', () => {
  const s = setup(); const p = path.join(s.generated.outputPath, 'result.json'); const value = JSON.parse(fs.readFileSync(p)); value.outputs = [];
  fs.writeFileSync(p, jsonBytes(value)); s.plan.targets[0].conversion = descriptor(p); assert.equal(report(s.plan).payload.summary.complete, false);
});
test('changed acceptance criterion invalidates past results', () => {
  const s = setup(); s.plan.requirements.find(item => item.id === 'B').description = '値8を取得する';
  assert.equal(report(s.plan).payload.checks.find(row => row.id === 'B').status, 'stale');
});
test('changed function confirmation scope invalidates past results', () => {
  const s = setup(); s.plan.targets[0].functionScope = { pieceIds: [], reason: 'モジュールのみを変更する計画へ変更' };
  assert.equal(report(s.plan).payload.checks.find(row => row.id === 'B').status, 'stale');
});
test('invalid confirmation function is rejected', () => {
  const s = setup(); s.plan.targets[0].functionScope = { pieceIds: ['NotAFunction'], reason: 'test' };
  assert.throws(() => report(s.plan), /function scope/);
});
test('missing required metadata prevents completion', () => {
  const s = setup({ noDocumentation: true }); const result = report(s.plan);
  assert.equal(result.payload.checks.find(row => row.kind === 'documentation').status, 'unknown'); assert.equal(result.payload.summary.complete, false);
});
test('out-of-scope unknown metadata is listed without forcing a full rewrite', () => {
  const s = setup({ noDocumentation: true, functionScope: { pieceIds: [], reason: '関数内部の変更はなく、ファイル外側を確認する設計' } }); const result = report(s.plan);
  assert.equal(result.payload.summary.complete, true);
  assert.equal(result.payload.checks.find(row => row.kind === 'documentation').counts.unknown, 1);
  assert.equal(result.payload.checks.find(row => row.kind === 'documentation').counts.required, 0);
});
test('evidence kind mismatch is rejected', () => {
  const s = setup(); alterEvidence(s, 'B', e => { e.kind = 'design'; }); assert.throws(() => report(s.plan), /kind mismatch/);
});
test('duplicate requirements and invalid paths are rejected', () => {
  const s = setup(); s.plan.requirements.push(s.plan.requirements[0]); assert.throws(() => report(s.plan), /duplicate requirement/);
  s.plan.requirements.pop(); s.plan.targets[0].model = '../outside.js.pieces.json'; assert.throws(() => report(s.plan), /outside root/);
});
test('existing output is never overwritten', () => {
  const s = setup(); const plan = put('no-overwrite.json', s.plan); const destination = path.join(work, 'fixed-output');
  caseReport({ root, plan, outDir: destination }); const before = fs.readFileSync(path.join(destination, 'case-report.json'));
  assert.throws(() => caseReport({ root, plan, outDir: destination }), /output already exists/); assert.deepEqual(fs.readFileSync(path.join(destination, 'case-report.json')), before);
});
test('CLI incomplete aggregation exits 3 and argument error exits 2', () => {
  const s = setup(); s.plan.requirements[0].evidence = null; const input = put('cli-plan.json', s.plan);
  const cli = path.resolve(__dirname, '../js-pieces.cjs');
  const incomplete = spawnSync(process.execPath, [cli, 'case-report', '--root', root, '--plan', input, '--out-dir', path.join(work, 'cli-output')], { encoding: 'utf8' });
  assert.equal(incomplete.status, 3, incomplete.stderr); assert.equal(JSON.parse(incomplete.stdout).success, true);
  const bad = spawnSync(process.execPath, [cli, 'case-report', '--root', root], { encoding: 'utf8' }); assert.equal(bad.status, 2);
});

const outputArgument = process.argv.indexOf('--report');
const result = { format: 'js-piece-report-tests', version: 1, checkedAt: new Date().toISOString(), node: process.version, durationMs: performance.now() - started,
  test: descriptor(__filename), tests: results, summary: { pass: results.filter(t => t.pass).length, fail: results.filter(t => !t.pass).length, skipped: 0 }, temporaryWork: rel(work) };
if (outputArgument >= 0) fs.writeFileSync(resolveInside(root, process.argv[outputArgument + 1]), jsonBytes(result));
console.log(JSON.stringify({ ...result.summary, temporaryWork: result.temporaryWork }));
for (const item of results.filter(t => !t.pass)) console.error(item.name + '\n' + item.error);
process.exitCode = result.summary.fail ? 1 : 0;
