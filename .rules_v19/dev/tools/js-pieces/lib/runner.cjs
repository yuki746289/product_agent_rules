'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { assert, sha256, parseJson, jsonBytes, createContext, resolveInside, saveBundle } = require('./io.cjs');
const { loadReferences } = require('./references.cjs');
const { validateModel } = require('./validate.cjs');
const { applyUpdate } = require('./update.cjs');
const { generateJs } = require('./generate-js.cjs');
const generateMd = require('./generate-md.cjs');
const { functionCatalog, catalogMd, changeCatalog, changesMd } = require('./documentation.cjs');

const VERSION = '1.3.0';
const TOOL_ROOT = path.resolve(__dirname, '..');

function toolInventory() {
  const names = ['js-pieces.cjs', 'data/capabilities.json', ...fs.readdirSync(__dirname, { recursive: true }).map(name => name.replaceAll('\\', '/')).filter(name => name.endsWith('.cjs')).map(name => 'lib/' + name)].sort();
  return names.map(name => ({ path: name, sha256: sha256(fs.readFileSync(path.join(TOOL_ROOT, name))) }));
}

function run(options) {
  const started = performance.now();
  const context = createContext(options.root, options.readFile);
  const phases = [];
  function measure(name, action) {
    const start = performance.now();
    try {
      const result = action();
      phases.push({ name, durationMs: performance.now() - start });
      return result;
    } catch (error) {
      phases.push({ name, durationMs: performance.now() - start, success: false });
      throw error;
    }
  }
  try {
  assert(['check', 'update', 'generate', 'rebuild'].includes(options.command), 'unknown command');
  const modelPath = context.resolve(options.model);
  assert(modelPath.endsWith('.js.pieces.json'), 'model filename must end in .js.pieces.json');
  const inputBytes = measure('read-model', () => context.read(modelPath));
  let model = measure('parse-model', () => parseJson(inputBytes, 'piece model'));
  const baseModel = model;
  let references = measure('load-references', () => loadReferences(context, model.references));
  if (options.command === 'update') measure('validate-base-model', () => validateModel(model, references.registry));
  let modelBytes = inputBytes;
  let updateSha;
  let operationCount = 0;
  if (options.command === 'update') {
    assert(typeof options.update === 'string', 'missing update file');
    const updateBytes = context.read(options.update);
    updateSha = sha256(updateBytes);
    const updated = measure('apply-update', () => applyUpdate(model, inputBytes, parseJson(updateBytes, 'piece update'), modelPath, context.root));
    model = updated.model;
    modelBytes = updated.bytes;
    operationCount = updated.operations;
    references = measure('load-updated-references', () => loadReferences(context, model.references));
  }
  if (options.command === 'rebuild') {
    model = measure('rebuild-product', () => require('./main/source-product.cjs').rebuildProduct(model, references.registry));
    modelBytes = jsonBytes(model);
  }
  const counts = measure('validate-model', () => validateModel(model, references.registry));
  resolveInside(context.root, model.target.path);
  const jsonName = path.basename(model.target.path) + '.pieces.json';
  const mdName = path.basename(model.target.path) + '.pieces.md';
  const codeName = path.basename(model.target.path);
  const mdDirectory = options.command === 'check' ? path.dirname(modelPath) : context.resolve(options.outDir);
  const mdPath = path.join(mdDirectory, mdName);
  let functionIndex;
  const code = measure('generate-js-and-syntax', () => generateJs(model, references.registry,{onIndexAudit:result=>{functionIndex=result;}}));
  const productAudit = require('./collection.cjs').isProduct(model)
    ? measure('product-audit', () => require('./main/source-product.cjs').verifyProduct(model, references.registry, code))
    : null;
  const md = measure('generate-md', () => Buffer.from(generateMd(model, context.root, mdPath, references.manifest), 'utf8'));
  const catalog = measure('function-catalog', () => functionCatalog(model));
  catalog.modelSha256 = sha256(modelBytes);
  const changes = changeCatalog(['rebuild', 'update'].includes(options.command) ? baseModel : null, model);
  const report = {
    format: 'js-piece-conversion-result', version: 1, success: true,
    command: options.command, checkedAt: new Date().toISOString(),
    tool: { version: VERSION, files: toolInventory() },
    input: { path: path.relative(context.root, modelPath).replaceAll('\\', '/'), sha256: sha256(inputBytes), ...(updateSha ? { updateSha256: updateSha, operations: operationCount } : {}) },
    target: model.target, references: model.references, counts,
    ...(productAudit ? { productAudit } : {}),
    ...(functionIndex ? {functionIndex} : {}),
    modelSha256: sha256(modelBytes), codeSha256: sha256(code), mdSha256: sha256(md),
    documentation: catalog.summary,
    phases, durationMs: performance.now() - started,
    readInputs: context.reads,
    limitations: ['変換・構文検証は、仕様判断・必要な製品動作試験の合格を示さない', '未登録の言語・構文・入力形・参照集合は対象外であり、使用時は拒否する']
  };
  let outputPath;
  if (options.command !== 'check') {
    assert(typeof options.outDir === 'string', 'missing output directory');
    const files = { [jsonName]: modelBytes, [codeName]: code, [mdName]: md,
      'functions.json': jsonBytes(catalog), 'functions.md': Buffer.from(catalogMd(catalog), 'utf8'),
      'changes.json': jsonBytes(changes), 'changes.md': Buffer.from(changesMd(changes), 'utf8') };
    outputPath = saveBundle(context.root, options.outDir, files, report, options.operations);
  }
  return { model, modelBytes, code, md, catalog, changes, report, outputPath };
  } catch (error) {
    error.conversionReport = {
      format: 'js-piece-conversion-result', version: 1, success: false,
      command: options.command, checkedAt: new Date().toISOString(),
      tool: { version: VERSION, files: toolInventory() },
      input: { model: options.model, ...(options.update ? { update: options.update } : {}) },
      phases, durationMs: performance.now() - started, readInputs: context.reads, error: error.message
    };
    throw error;
  }
}

module.exports = { run, VERSION, toolInventory };
