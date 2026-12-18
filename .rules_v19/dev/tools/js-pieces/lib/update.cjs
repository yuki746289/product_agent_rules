'use strict';

const path = require('node:path');
const { assert, sha256, jsonBytes } = require('./io.cjs');

const SECTIONS = new Set(['target', 'references', 'graph.name', 'graph.roots', 'graph.composition', 'graph.inlineParameters', 'graph.branchConnections', 'graph.alignment', 'comments', 'spacing', 'documentation']);
const elementSha = value => sha256(Buffer.from(JSON.stringify(value), 'utf8'));

function exactKeys(object, required, optional = []) {
  assert(object && typeof object === 'object' && !Array.isArray(object), 'expected update object');
  assert(required.every(key => Object.hasOwn(object, key)) && Object.keys(object).every(key => [...required, ...optional].includes(key)), 'unknown or missing update field');
}

function applyUpdate(model, baseBytes, update, modelPath, root) {
  exactKeys(update, ['format', 'formatVersion', 'base', 'operations', 'expectedResultSha256']);
  exactKeys(update.base, ['path', 'sha256']);
  assert(update.format === 'js-pieces-update' && update.formatVersion === '1.0', 'unsupported update format');
  assert(path.resolve(root, update.base.path) === path.resolve(root, modelPath), 'update base path mismatch');
  assert(update.base.sha256 === sha256(baseBytes), 'update base SHA mismatch');
  assert(/^[a-f0-9]{64}$/.test(update.expectedResultSha256) && Array.isArray(update.operations), 'invalid update result or operations');
  const output = structuredClone(model);
  const touched = new Set();
  for (const operation of update.operations) {
    assert(operation && typeof operation.op === 'string', 'invalid update operation');
    if (operation.op === 'replace-section') {
      exactKeys(operation, ['op', 'section', 'beforeSha256', 'value']);
      assert(SECTIONS.has(operation.section), 'unknown update section');
      const key = 'section:' + operation.section;
      assert(!touched.has(key), 'duplicate update target');
      touched.add(key);
      const parts = operation.section.split('.');
      const owner = parts.length === 2 ? output[parts[0]] : output;
      const field = parts.at(-1);
      assert(elementSha(operation.section === 'documentation' && owner[field] === undefined ? null : owner[field]) === operation.beforeSha256, 'section before SHA mismatch');
      owner[field] = structuredClone(operation.value);
      continue;
    }
    const match = operation.op.match(/^(add|replace|remove)-(definition|piece)$/);
    assert(match, 'unknown update operation: ' + operation.op);
    const [, action, kind] = match;
    exactKeys(operation, action === 'add' ? ['op', 'value'] : action === 'replace' ? ['op', 'id', 'beforeSha256', 'value'] : ['op', 'id', 'beforeSha256'], action === 'add' ? ['beforeId'] : []);
    const list = kind === 'definition' ? output.graph.defs : output.graph.pieces;
    const id = action === 'add' ? operation.value?.id : operation.id;
    assert(typeof id === 'string' && !touched.has(kind + ':' + id), 'duplicate or invalid update target');
    touched.add(kind + ':' + id);
    const index = list.findIndex(item => item.id === id);
    if (action === 'add') {
      assert(index < 0, 'add ID already exists');
      let beforeIndex = list.length;
      if (operation.beforeId !== undefined) {
        beforeIndex = list.findIndex(item => item.id === operation.beforeId);
        assert(beforeIndex >= 0, 'add position ID missing');
      }
      list.splice(beforeIndex, 0, structuredClone(operation.value));
    } else {
      assert(index >= 0 && elementSha(list[index]) === operation.beforeSha256, 'element missing or before SHA mismatch');
      if (action === 'remove') list.splice(index, 1);
      else {
        assert(operation.value?.id === id, 'replacement ID changed');
        list[index] = structuredClone(operation.value);
      }
    }
  }
  const bytes = jsonBytes(output);
  assert(sha256(bytes) === update.expectedResultSha256, 'updated model SHA mismatch');
  return { model: output, bytes, operations: update.operations.length };
}

module.exports = { applyUpdate, elementSha };
