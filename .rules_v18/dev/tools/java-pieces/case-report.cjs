'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { run, toolInventory, VERSION } = require('./core.cjs');
const { assert, parseJson, jsonBytes, sha256, createContext, saveBundle } = require('../js-pieces/lib/io.cjs');
const { functionCatalog, catalogMd, changeCatalog, changesMd, cell, exact } = require('./documentation.cjs');

const SHA = /^[a-f0-9]{64}$/;
const stable = value => JSON.stringify(value, (key, item) => item && !Array.isArray(item) && typeof item === 'object' ? Object.fromEntries(Object.keys(item).sort().map(name => [name, item[name]])) : item);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const criterionSha256 = (requirement, targets) => sha256(Buffer.from(stable({ id: requirement.id, kind: requirement.kind, description: requirement.description,
  targets: requirement.targets.map(id => ({ id, functionScope: targets.find(target => target.id === id)?.functionScope })) }), 'utf8'));

function caseReport(options) {
  const started = performance.now();
  const context = createContext(options.root);
  const cache = new Map();
  const read = input => {
    const file = context.resolve(input);
    if (!cache.has(file)) cache.set(file, context.read(file));
    return cache.get(file);
  };
  const relative = file => path.relative(context.root, context.resolve(file)).replaceAll('\\', '/');
  function descriptor(item) {
    exact(item, ['path', 'sha256']);
    assert(nonempty(item.path) && SHA.test(item.sha256), 'invalid file descriptor');
    return { path: relative(item.path), sha256: item.sha256 };
  }
  const destination = relative(options.outDir);
  assert(!/^(?:src|WebContent|\.git|\.rules\/dev\/reference)(?:\/|$)/i.test(destination), 'Reserved output path');
  const planBytes = read(options.plan);
  const plan = parseJson(planBytes, 'case plan');
  exact(plan, ['format', 'version', 'name', 'conditions', 'context', 'targets', 'preserve', 'requirements']);
  assert(plan.format === 'java-piece-case-plan' && plan.version === 1 && nonempty(plan.name), 'unsupported case plan');
  assert(plan.conditions && !Array.isArray(plan.conditions) && typeof plan.conditions === 'object' && Object.keys(plan.conditions).length > 0 && Object.values(plan.conditions).every(nonempty), 'case conditions must be nonempty strings');
  for (const key of ['context', 'targets', 'preserve', 'requirements']) assert(Array.isArray(plan[key]), 'case ' + key + ' must be an array');
  assert(plan.context.length > 0 && plan.targets.length > 0, 'case specification context and targets are required');
  const rows = [];
  const targets = [];
  const functions = [];
  const changes = [];
  const idSet = new Set();
  const targetPaths = new Set();
  const specifications = plan.context.map(descriptor);
  assert(new Set(specifications.map(item => item.path)).size === specifications.length, 'duplicate context path');
  const row = (id, kind, status, description, extra = {}) => { rows.push({ id, kind, status, description, ...extra }); };
  const subjects = new Map();
  let activeSubjects = null;
  const targetSubjects = new Map();
  function subject(file) {
    const name = relative(file);
    const digest = sha256(read(name));
    subjects.set(name, digest);
    if (activeSubjects) activeSubjects.set(name, digest);
    return { path: name, sha256: digest };
  }
  for (const item of specifications) {
    const current = subject(item.path);
    row('context:' + item.path, 'context', current.sha256 === item.sha256 ? 'pass' : 'stale', '仕様・前提の固定版', { expectedSha256: item.sha256, actualSha256: current.sha256 });
  }
  const inventory = toolInventory();
  const toolRoot = __dirname;
  for (const item of inventory) subject(path.join(toolRoot, item.path));
  const commonSubjects = new Map(subjects);

  function conversion(target, modelBytes, model) {
    if (target.conversion !== null) {
      const source = descriptor(target.conversion);
      const bytes = read(source.path);
      assert(sha256(bytes) === source.sha256, 'conversion record SHA mismatch');
      const report = parseJson(bytes, 'conversion record');
      assert(report.format === 'java-piece-conversion-result' && report.success === true && ['generate', 'update'].includes(report.command), 'conversion record is not a successful saved generation');
      assert(report.tool.version === VERSION && stable(report.tool.files) === stable(inventory), 'conversion tool changed; regenerate before reusing');
      assert((report.documentationSha256??null)===(target.documentation?.sha256??null), 'conversion documentation changed');
      assert(report.modelSha256 === sha256(modelBytes) && stable(report.target) === stable(model.target) && stable(report.references) === stable(model.references), 'conversion model or reference mismatch');
      assert(Array.isArray(report.readInputs) && report.readInputs.length > 0 && Array.isArray(report.outputs), 'conversion record lacks inputs or outputs');
      for (const input of report.readInputs) {
        const item = descriptor(input);
        assert(sha256(read(item.path)) === item.sha256, 'conversion input changed: ' + item.path);
        subject(item.path);
      }
      const outputNames = new Set();
      const outputs = new Map();
      for (const item of report.outputs) {
        assert(nonempty(item.name) && path.basename(item.name) === item.name && !outputNames.has(item.name) && SHA.test(item.sha256), 'invalid conversion output');
        outputNames.add(item.name);
        const bytes = read(path.join(path.dirname(source.path), item.name));
        assert(sha256(bytes) === item.sha256, 'conversion output changed: ' + item.name);
        outputs.set(item.name, item.sha256);
      }
      const basename = path.basename(model.target.path);
      for(const name of ['functions.json','functions.md','changes.json','changes.md'])assert(outputs.has(name),'conversion bundle lacks generated catalogs');
      assert(outputs.get(basename) === report.codeSha256 && outputs.get(basename + '.pieces.json') === report.modelSha256 && outputs.get(basename + '.pieces.md') === report.mdSha256, 'conversion bundle is incomplete');
      assert(report.readInputs.some(item => item.path === model.references.manifestPath && item.sha256 === model.references.manifestSha256), 'conversion lacks adopted manifest');
      return { report, method: 'reused', source };
    }
    const result = run({ command: 'check', root: context.root, model: target.model, documentation:target.documentation?.path, java:options.java, readFile: read });
    for (const item of result.report.readInputs) subject(item.path);
    return { report: result.report, catalog: result.catalog, method: 'executed', source: null };
  }

  for (const target of plan.targets) {
    exact(target, ['id', 'model', 'conversion', 'appliedPath'], ['base', 'functionScope', 'documentation']);
    for(const key of ['base','functionScope','documentation']) if(Object.hasOwn(target,key)) {
      assert(key==='documentation'&&target[key]===null || target[key]!==null&&typeof target[key]==='object'&&!Array.isArray(target[key]), 'invalid optional target '+key);
    }
    assert(nonempty(target.id) && !idSet.has(target.id), 'duplicate target ID');
    idSet.add(target.id);
    activeSubjects = new Map();
    const modelBytes = read(target.model);
    const model = parseJson(modelBytes, 'target model');
    const targetPath=relative(model.target.path);
    assert(!targetPaths.has(targetPath.toLowerCase()), 'duplicate output target');
    targetPaths.add(targetPath.toLowerCase());
    subject(target.model);
    let metadata=null;
    if(target.documentation){const item=descriptor(target.documentation);const bytes=read(item.path);assert(sha256(bytes)===item.sha256,'documentation descriptor SHA mismatch');metadata=parseJson(bytes,'Java documentation');subject(item.path);}
    let result;
    try { result = conversion(target, modelBytes, model); }
    catch (error) {
      if (target.conversion === null) throw error;
      result = { report: null, method: 'invalidated', source: target.conversion, error: error.message };
    }
    const catalog = result.catalog || functionCatalog(model,metadata,modelBytes);
    catalog.modelSha256 = sha256(modelBytes);
    functions.push(catalog);
    const functionScope = target.functionScope || { pieceIds: catalog.functions.map(item => item.pieceId), reason: '範囲未指定のため全関数を対象' };
    exact(functionScope, ['pieceIds', 'reason']);
    assert(Array.isArray(functionScope.pieceIds) && new Set(functionScope.pieceIds).size === functionScope.pieceIds.length && nonempty(functionScope.reason) && functionScope.pieceIds.every(id => catalog.functions.some(item => item.pieceId === id)), 'invalid function scope');
    const scoped = catalog.functions.filter(item => functionScope.pieceIds.includes(item.pieceId));
    let base = null;
    if (target.base) {
      const item = descriptor(target.base);
      const bytes = read(item.path);
      assert(sha256(bytes) === item.sha256, 'change baseline SHA mismatch');
      base = parseJson(bytes, 'change baseline');
    }
    changes.push(changeCatalog(base, model));
    row(target.id + ':conversion', 'conversion', result.report ? 'pass' : 'stale', 'モデル・参照・構文・生成物', { method: result.method, source: result.source, error: result.error ?? null, modelSha256: result.report?.modelSha256 ?? null, codeSha256: result.report?.codeSha256 ?? null });
    row(target.id + ':documentation', 'documentation', scoped.every(item => item.documentationStatus === 'complete') ? 'pass' : 'unknown', '確認対象関数の情報充足（意味と範囲の妥当性は設計結果を参照）', { counts: { ...catalog.summary, required: scoped.length, requiredUnknown: scoped.filter(item => item.documentationStatus === 'unknown').length }, functionScope });
    if (target.appliedPath === null) row(target.id + ':application', 'application', 'unknown', '製品への反映先未指定');
    else {
      assert(relative(target.appliedPath).toLowerCase() === targetPath.toLowerCase(), 'application path must equal model target');
      const file = context.resolve(target.appliedPath);
      if (!fs.existsSync(file)) row(target.id + ':application', 'application', 'unknown', '反映コードが存在しない');
      else {
        const current = subject(target.appliedPath);
        row(target.id + ':application', 'application', !result.report ? 'unknown' : current.sha256 === result.report.codeSha256 ? 'pass' : 'fail', '生成物と反映コードのバイト一致', { expectedSha256: result.report?.codeSha256 ?? null, actualSha256: current.sha256 });
      }
    }
    targetSubjects.set(target.id, activeSubjects);
    activeSubjects = null;
    targets.push({ id: target.id, path: model.target.path, model: relative(target.model), modelSha256: sha256(modelBytes), codeSha256: result.report?.codeSha256 ?? null, conversion: result.method, functionScope });
  }
  const preserveSet = new Set();
  for (const input of plan.preserve) {
    const item = descriptor(input);
    assert(!preserveSet.has(item.path.toLowerCase()) && !targetPaths.has(item.path.toLowerCase()), 'duplicate or overlapping preservation target');
    preserveSet.add(item.path.toLowerCase());
    const file = context.resolve(item.path);
    if (!fs.existsSync(file)) row('preserve:' + item.path, 'preservation', 'fail', '保持対象が存在しない');
    else {
      const digest = sha256(read(item.path));
      row('preserve:' + item.path, 'preservation', digest === item.sha256 ? 'pass' : 'fail', '対象外の保持', { expectedSha256: item.sha256, actualSha256: digest });
    }
  }

  const evidenceCache = new Map();
  const requiredSubjects = [...subjects].map(([path, sha256]) => ({ path, sha256 }));
  function evidence(reference) {
    exact(reference, ['path', 'sha256', 'resultId']);
    const file = descriptor({ path: reference.path, sha256: reference.sha256 });
    const key = file.path + '@' + file.sha256;
    if (evidenceCache.has(key)) return evidenceCache.get(key);
    const bytes = read(file.path);
    assert(sha256(bytes) === file.sha256, 'evidence SHA mismatch');
    const result = parseJson(bytes, 'check results');
    exact(result, ['format', 'version', 'kind', 'executedAt', 'executor', 'command', 'exitCode', 'conditions', 'subjects', 'artifacts', 'results']);
    assert(result.format === 'java-piece-check-results' && result.version === 1 && ['design', 'test', 'approval', 'management'].includes(result.kind), 'unsupported check result format or kind');
    assert(nonempty(result.executedAt) && Number.isFinite(Date.parse(result.executedAt)) && nonempty(result.executor) && nonempty(result.command) && Number.isInteger(result.exitCode), 'missing check execution provenance');
    assert(Array.isArray(result.subjects) && Array.isArray(result.artifacts) && result.artifacts.length > 0 && Array.isArray(result.results) && result.results.length > 0, 'missing direct evidence or results');
    const found = new Map();
    let stale = stable(result.conditions) !== stable(plan.conditions);
    for (const input of result.subjects) {
      const item = descriptor(input);
      assert(!found.has(item.path), 'duplicate evidence subject');
      found.set(item.path, item.sha256);
      if (!fs.existsSync(context.resolve(item.path)) || sha256(read(item.path)) !== item.sha256) stale = true;
    }
    for (const input of result.artifacts) {
      const item = descriptor(input);
      if (!fs.existsSync(context.resolve(item.path)) || sha256(read(item.path)) !== item.sha256) stale = true;
    }
    const results = new Map();
    for (const item of result.results) {
      exact(item, ['id', 'status', 'expected', 'actual', 'criterionSha256']);
      assert(nonempty(item.id) && !results.has(item.id) && ['pass', 'fail', 'skip', 'unknown'].includes(item.status) && nonempty(item.expected) && nonempty(item.actual) && SHA.test(item.criterionSha256), 'invalid or duplicate check result item');
      results.set(item.id, item);
    }
    const output = { result, results, stale, subjects: found };
    evidenceCache.set(key, output);
    return output;
  }
  const requirementIds = new Set();
  const coverage = new Map(targets.map(target => [target.id, new Set()]));
  for (const requirement of plan.requirements) {
    exact(requirement, ['id', 'kind', 'description', 'targets', 'evidence']);
    assert(nonempty(requirement.id) && !requirementIds.has(requirement.id) && !rows.some(row => row.id === requirement.id), 'duplicate requirement ID');
    requirementIds.add(requirement.id);
    assert(['design', 'test', 'approval', 'management'].includes(requirement.kind) && nonempty(requirement.description) && Array.isArray(requirement.targets) && requirement.targets.length > 0 && new Set(requirement.targets).size === requirement.targets.length && requirement.targets.every(id => coverage.has(id)), 'invalid requirement scope');
    requirement.targets.forEach(id => coverage.get(id).add(requirement.kind));
    if (requirement.evidence === null) { row(requirement.id, requirement.kind, 'unknown', requirement.description, { targets: requirement.targets }); continue; }
    const found = evidence(requirement.evidence);
    assert(found.result.kind === requirement.kind, 'evidence kind mismatch');
    const item = found.results.get(requirement.evidence.resultId);
    const expected = new Map(commonSubjects);
    for (const id of requirement.targets) for (const [file, digest] of targetSubjects.get(id)) expected.set(file, digest);
    const scopeStale = [...expected].some(([file, digest]) => found.subjects.get(file) !== digest);
    const criteriaChanged = item && item.criterionSha256 !== criterionSha256(requirement, targets);
    const status = found.stale || scopeStale || criteriaChanged ? 'stale' : !item ? 'unknown' : found.result.exitCode !== 0 || item.status === 'fail' ? 'fail' : item.status === 'pass' ? 'pass' : 'unknown';
    row(requirement.id, requirement.kind, status, requirement.description, { targets: requirement.targets, evidence: requirement.evidence, execution: { executedAt: found.result.executedAt, executor: found.result.executor, command: found.result.command, exitCode: found.result.exitCode }, result: item ?? null, method: 'imported' });
  }
  for (const [id, kinds] of coverage) for (const kind of ['design', 'test']) if (!kinds.has(kind)) row(id + ':missing-' + kind, kind, 'unknown', '必須の設計判断または動作試験の結果が計画にない');
  const counts = Object.fromEntries(['pass', 'fail', 'unknown', 'stale'].map(status => [status, rows.filter(row => row.status === status).length]));
  const complete = counts.fail === 0 && counts.unknown === 0 && counts.stale === 0;
  const requiredSubjectsByTarget = Object.fromEntries([...targetSubjects].map(([id, files]) => [id, [...new Map([...commonSubjects, ...files])].map(([path, sha256]) => ({ path, sha256 }))]));
  const payload = { format: 'java-piece-case-report', version: 1, name: plan.name, plan: { path: relative(options.plan), sha256: sha256(planBytes) }, conditions: plan.conditions, targets, requiredSubjects, requiredSubjectsByTarget,
    checks: rows, summary: { ...counts, complete, total: rows.length, conversionExecuted: targets.filter(t => t.conversion === 'executed').length, conversionReused: targets.filter(t => t.conversion === 'reused').length },
    limitations: ['外部試験・設計判断そのものは実行しない。直接証拠と対象・条件の有効性を照合して集約する。', '計画の要件網羅性・意味・承認範囲は設計時に確定する。資料生成成功は案件の合格ではない。', 'requiredSubjectsは現在の入力一覧であり、過去の試験へ後付けして実施済みとするための一覧ではない。'] };
  const label = { pass: '合格', fail: '不合格', unknown: '未確認', stale: '失効' };
  const table = '|項目ID|種別|内容|判定|結果・証拠|\n|---|---|---|---|---|\n' + rows.map(item => '|' + [item.id, item.kind, item.description, label[item.status], item.evidence ? JSON.stringify({ expected: item.result?.expected, actual: item.result?.actual, evidence: item.evidence }) : JSON.stringify({ method: item.method, error: item.error, expectedSha256: item.expectedSha256, actualSha256: item.actualSha256, counts: item.counts })].map(cell).join('|') + '|').join('\n') + '\n';
  const final = '# 最終集約\n\n案件：' + cell(plan.name) + '\n\n完了判定：' + (complete ? '合格' : '未完了') + '\n\n' + table + '\n各結果への参照を集約したもの。検査を今回再実行したとは数えない。\n';
  const files = { 'case-report.json': jsonBytes(payload), 'checks.md': Buffer.from('# 確認結果\n\n' + table, 'utf8'), 'final.md': Buffer.from(final, 'utf8'),
    'functions.json': jsonBytes(functions), 'functions.md': Buffer.from(functions.map(catalogMd).join('\n'), 'utf8'),
    'changes.json': jsonBytes(changes), 'changes.md': Buffer.from(changes.map(changesMd).join('\n'), 'utf8') };
  const report = { format: 'java-piece-case-report-run', version: 1, success: true, command: 'case-report', checkedAt: new Date().toISOString(), tool: { version: VERSION, files: inventory }, summary: payload.summary,
    phases: [], durationMs: performance.now() - started, readInputs: context.reads };
  const outputPath = saveBundle(context.root, options.outDir, files, report);
  return { report, payload, outputPath };
}

module.exports = { caseReport, criterionSha256 };
