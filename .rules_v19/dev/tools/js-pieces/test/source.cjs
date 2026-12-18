'use strict';

// 取り込み先の .rules 配下から実行。製品や過去の開発案件を必要としない。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createContext } = require('../lib/io.cjs');
const { loadReferences } = require('../lib/references.cjs');
const { assembleFrame, checkProductFrame, checkLoadHeading, framePrefix, LINE } =
  require('../lib/main/source-header.cjs');
const { fileKind } = require('../lib/collection.cjs');
const { collections } = require('../data/capabilities.json');
const root = path.resolve(__dirname, '../../../../..');
let tested = 0;
function test(check) {
  check();
  tested++;
}

function localOnly(file) {
  if (path.relative(root, file).split(path.sep)[0] !== '.rules')
    throw Object.assign(Error('no project documents'), { code: 'ENOENT' });
  return fs.readFileSync(file);
}
const manifests = Object.entries(collections);
let registry;
for (const [manifestPath, manifestSha256] of manifests) {
  test(() => {
    const { registry: definitions, manifest } = loadReferences(createContext(root, localOnly),
      { manifestPath, manifestSha256 });
    assert.equal(definitions.size, manifest.definitions.length);
    if (manifestPath.includes('/1.27/')) registry = definitions;
  });
}

const manifestPath = '.rules/dev/reference/js/1.27/reference_manifest_source_1.27.json';
const refs = { manifestPath, manifestSha256: collections[manifestPath] };
test(() => {
  const bad = createContext(root, file => file.endsWith('ref_js_comment_index_section.md')
    ? Buffer.from('unexpected change') : localOnly(file));
  assert.throws(() => loadReferences(bad, refs), /SHA mismatch/);
});
test(() => {
  const bad = createContext(root, file => file.endsWith('参照_一覧見出し.md')
    ? Buffer.from('incorrect original') : localOnly(file));
  assert.throws(() => loadReferences(bad, refs), /SHA mismatch/);
});
test(() => {
  const frame = assembleFrame(registry, 'a', 'z', ends => {
    assert.deepEqual(ends, ['a', 'z']);
    return [{ id: 'title' }, { id: 'last', ref: 'js_comment_empty_001' }];
  });
  assert.deepEqual(frame.map(p => p.id), ['a', 'title', 'last', 'z']);
});
test(() => assert.throws(() => assembleFrame(registry, 'a', 'a', () => []), /endpoints/));
test(() => assert.throws(() => assembleFrame(registry, 'a', 'z', () => []), /empty comment/));
const bar = '  ' + '/'.repeat(69);
const top = [LINE, '//  example.js', '//      メソッド一覧', '//'];
const body = [bar, '  //', '  //  load', '  //', bar];
function check(end, gap) {
  const source = [...top, end, ...gap, ...body].join('\n');
  const frame = checkProductFrame(source, 'WebContent/sample.js', true);
  checkLoadHeading(source, frame.end);
}
test(() => check(LINE, ['', '']));
for (const end of ['', LINE.slice(1), '  ' + LINE])
  test(() => assert.throws(() => check(end, ['', '']), /closing divider/));
for (const gap of [[], [''], ['', '', ''], [' ', '']])
  test(() => assert.throws(() => check(LINE, gap), /load:/));
test(() => {
  const items = ['js_comment_divider_003', 'js_comment_function_001', 'js_comment_empty_001',
    'js_comment_divider_003'].map((ref, id) => [id, {ref}]);
  assert.throws(() => framePrefix([0, 1, 2, 3], new Map(items)), /body in header/);
});
test(() => assert.equal(fileKind({graph:{roots:['r'], pieces:[{id:'r',ref:'js_file_screen_001'}]}}),
  'js_file_screen_001'));
console.log(JSON.stringify({pass:tested, manifests:manifests.length, fail:0}));
