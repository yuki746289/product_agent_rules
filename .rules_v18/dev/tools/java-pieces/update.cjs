'use strict';

const path = require('node:path');
const { assert, sha256, jsonBytes } = require('../js-pieces/lib/io.cjs');
const elementSha = value => sha256(Buffer.from(JSON.stringify(value), 'utf8'));
function exact(value, keys, optional = []) {
  assert(value && typeof value === 'object' && !Array.isArray(value) && keys.every(k => Object.hasOwn(value, k)) && Object.keys(value).every(k => [...keys, ...optional].includes(k)), 'Unknown/missing update field');
}
function apply(base, bytes, patch, modelPath, root) {
  exact(patch, ['format', 'formatVersion', 'base', 'operations', 'expectedResultSha256']);
  assert(patch.format === 'java-pieces-update' && patch.formatVersion === '1.0', 'Unsupported update format');
  exact(patch.base, ['path', 'sha256']);
  assert(typeof patch.base.path === 'string' && path.resolve(root, patch.base.path) === modelPath && patch.base.sha256 === sha256(bytes), 'Base path/SHA mismatch');
  assert(Array.isArray(patch.operations) && patch.operations.length > 0, 'Empty/invalid operations');
  const model = structuredClone(base), touched = new Set();
  for (const op of patch.operations) {
    assert(op && typeof op.op === 'string', 'Invalid operation');
    if (op.op === 'replace-section') {
      exact(op, ['op', 'section', 'beforeSha256', 'value']);
      assert(['structure', 'target', 'references', 'root', 'comments', 'alignment'].includes(op.section), 'Unknown section');
      assert(!touched.has('section:' + op.section), 'Repeated operation'); touched.add('section:' + op.section);
      assert(elementSha(model[op.section]) === op.beforeSha256, 'Section before SHA mismatch'); model[op.section] = structuredClone(op.value);
    } else {
      const match = op.op.match(/^(add|replace|remove)-(definition|piece)$/); assert(match, 'Unknown update operation');
      const [_, action, entity] = match, list = model[entity === 'piece' ? 'pieces' : 'definitions'];
      if (action === 'add') exact(op, ['op', 'value'], ['beforeId']);
      else exact(op, ['op', 'id', 'beforeSha256'], action === 'replace' ? ['value'] : []);
      if (action === 'replace') assert(Object.hasOwn(op, 'value'), 'Replacement value missing');
      const id = action === 'add' ? op.value?.id : op.id;
      assert(typeof id === 'string' && !touched.has(entity + ':' + id), 'Repeated/invalid operation ID'); touched.add(entity + ':' + id);
      const index = list.findIndex(item => item.id === id);
      if (action === 'add') {
        assert(index < 0, 'Added ID already exists');
        const before = op.beforeId === undefined ? list.length : list.findIndex(item => item.id === op.beforeId);
        assert(before >= 0, 'Missing beforeId'); list.splice(before, 0, structuredClone(op.value));
      } else {
        assert(index >= 0 && elementSha(list[index]) === op.beforeSha256, 'Element before SHA mismatch');
        if (action === 'remove') list.splice(index, 1);
        else { assert(op.value?.id === id, 'Replacement must retain ID'); list[index] = structuredClone(op.value); }
      }
    }
  }
  const updatedBytes = jsonBytes(model);
  assert(patch.expectedResultSha256 === sha256(updatedBytes), 'Expected result SHA mismatch');
  return { model, bytes: updatedBytes, operations: patch.operations.length };
}
module.exports = { apply, elementSha };
