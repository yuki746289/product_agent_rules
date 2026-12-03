'use strict';

const path = require('node:path');
const { assert, sha256, parseJson } = require('./io.cjs');

function loadReferences(context, references) {
  assert(references && typeof references.manifestPath === 'string' && /^[a-f0-9]{64}$/.test(references.manifestSha256), 'invalid reference collection');
  const bytes = context.read(references.manifestPath);
  assert(sha256(bytes) === references.manifestSha256, 'manifest SHA mismatch');
  const manifest = parseJson(bytes, 'reference manifest');
  assert(manifest.schemaVersion === 1 && manifest.language === 'javascript' && Array.isArray(manifest.files) && Array.isArray(manifest.definitions), 'unsupported reference manifest');
  const directory = path.dirname(context.resolve(references.manifestPath));
  const documents = new Map();
  for (const file of manifest.files) {
    assert(typeof file.path === 'string' && /^[a-f0-9]{64}$/.test(file.sha256), 'invalid reference file');
    const absolute = context.resolve(path.resolve(directory, file.path));
    assert(!documents.has(absolute), 'duplicate reference file');
    const content = context.read(absolute);
    assert(sha256(content) === file.sha256, 'reference file SHA mismatch: ' + file.path);
    documents.set(absolute, new TextDecoder('utf-8', { fatal: true }).decode(content).replace(/\r\n/g, '\n'));
  }
  const registry = new Map();
  for (const definition of manifest.definitions) {
    assert(typeof definition.id === 'string' && typeof definition.version === 'string' && !registry.has(definition.id), 'duplicate or invalid reference ID');
    const file = context.resolve(path.resolve(directory, definition.file));
    assert(documents.has(file), 'definition file not pinned: ' + definition.id);
    const document = documents.get(file);
    const start = document.indexOf('<a id="' + definition.id + '"></a>');
    assert(start >= 0, 'missing definition anchor: ' + definition.id);
    const end = document.indexOf('<a id="', start + 5);
    const section = document.slice(start, end < 0 ? undefined : end);
    const code = section.match(/```text\n([\s\S]*?)\n```/);
    registry.set(definition.id, { ...definition, ...(code ? { template: code[1] } : {}) });
  }
  return { manifest, registry };
}

module.exports = { loadReferences };
