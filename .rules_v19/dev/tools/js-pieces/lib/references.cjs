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
    // 旧一覧が外部の設計資料を指す場合は、同じ版・同じSHAの配布済み定義へ解決する。
    let content;
    try {
      content = context.read(absolute);
    } catch (error) {
      if (error.code !== 'ENOENT' || file.sha256 !== '2d8087196ba29e786857b4e15fb9aaec94b0b57dc88e7a8c4ce750aef91a1c18' ||
          !file.path.endsWith('/参照_一覧見出し.md')) throw error;
      const portable = '../1.16/ref_js_comment_index_section.md';
      content = context.read(path.resolve(directory, portable));
      for (const def of manifest.definitions) if (def.file === file.path) def.file = portable;
      file.path = portable;
    }
    const resolved = context.resolve(path.resolve(directory, file.path));
    assert(!documents.has(resolved), 'duplicate resolved reference');
    assert(sha256(content) === file.sha256, 'reference file SHA mismatch: ' + file.path);
    documents.set(resolved, new TextDecoder('utf-8', { fatal: true }).decode(content).replace(/\r\n/g, '\n'));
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
