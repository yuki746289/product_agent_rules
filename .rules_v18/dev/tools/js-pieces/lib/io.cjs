'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { TextDecoder } = require('node:util');
const { performance } = require('node:perf_hooks');

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// JSON.parse alone accepts duplicate keys. Scan the same grammar before parsing.
function parseJson(bytes, label = 'JSON') {
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error(label + ': invalid UTF-8');
  }
  assert(!text.startsWith('\ufeff'), label + ': BOM is not supported');
  let position = 0;
  const whitespace = () => { while (/[\t\n\r ]/.test(text[position] || '\u0000')) position++; };
  function string() {
    const start = position++;
    while (position < text.length) {
      const char = text[position++];
      if (char === '\\') position++;
      else if (char === '"') return JSON.parse(text.slice(start, position));
    }
    throw new Error(label + ': unterminated string');
  }
  function value(depth) {
    assert(depth < 256, label + ': JSON nesting limit');
    whitespace();
    const char = text[position];
    if (char === '"') return void string();
    if (char === '{') {
      position++;
      whitespace();
      const keys = new Set();
      if (text[position] === '}') { position++; return; }
      while (position < text.length) {
        whitespace();
        assert(text[position] === '"', label + ': expected object key');
        const key = string();
        assert(!keys.has(key), label + ': duplicate JSON key ' + key);
        keys.add(key);
        whitespace();
        assert(text[position++] === ':', label + ': expected colon');
        value(depth + 1);
        whitespace();
        const end = text[position++];
        if (end === '}') return;
        assert(end === ',', label + ': expected object separator');
      }
    } else if (char === '[') {
      position++;
      whitespace();
      if (text[position] === ']') { position++; return; }
      while (position < text.length) {
        value(depth + 1);
        whitespace();
        const end = text[position++];
        if (end === ']') return;
        assert(end === ',', label + ': expected array separator');
      }
    } else {
      const token = text.slice(position).match(/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
      assert(token, label + ': invalid JSON value');
      position += token[0].length;
      return;
    }
    throw new Error(label + ': incomplete JSON');
  }
  value(0);
  whitespace();
  assert(position === text.length, label + ': trailing JSON data');
  const parsed = JSON.parse(text);
  function finite(item) {
    if (typeof item === 'number') assert(Number.isFinite(item), label + ': non-finite number');
    if (item && typeof item === 'object') for (const child of Object.values(item)) finite(child);
  }
  finite(parsed);
  return parsed;
}

function jsonBytes(value) {
  return Buffer.from(JSON.stringify(value, null, 2) + '\n', 'utf8');
}

function resolveInside(root, input, allowRoot = false) {
  assert(typeof input === 'string' && input.length > 0 && !input.includes('\0'), 'invalid path');
  const absolute = path.resolve(root, input);
  const relative = path.relative(root, absolute);
  assert((allowRoot || relative !== '') && !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep), 'path outside root: ' + input);
  let current = root;
  for (const part of relative.split(path.sep).filter(Boolean)) {
    assert(!/[<>:"|?*\x00-\x1f]/.test(part) && !/[. ]$/.test(part) && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part), 'noncanonical or reserved path component: ' + part);
    current = path.join(current, part);
    if (fs.existsSync(current)) assert(!fs.lstatSync(current).isSymbolicLink(), 'symbolic link or junction: ' + current);
  }
  return absolute;
}

function createContext(root, readFile = file => fs.readFileSync(file)) {
  const canonicalRoot = fs.realpathSync(root);
  const reads = [];
  return {
    root: canonicalRoot,
    reads,
    resolve: input => resolveInside(canonicalRoot, input),
    read(input) {
      const file = resolveInside(canonicalRoot, input);
      const bytes = Buffer.from(readFile(file));
      reads.push({ path: path.relative(canonicalRoot, file).replaceAll('\\', '/'), sha256: sha256(bytes) });
      return bytes;
    }
  };
}

// A pending directory is also the per-destination lock. It is never auto-deleted.
function saveBundle(root, destination, files, report, operations = fs) {
  const absolute = resolveInside(root, destination);
  const relative = path.relative(root, absolute).replaceAll('\\', '/');
  assert(!/^(?:WebContent|\.git)(?:\/|$)/i.test(relative), 'reserved output directory');
  assert(!operations.existsSync(absolute), 'output already exists: ' + absolute);
  const pending = absolute + '.pending';
  resolveInside(root, pending);
  assert(!operations.existsSync(pending), 'pending output already exists: ' + pending);
  const names = Object.keys(files);
  assert(names.length > 0 && !names.includes('result.json'), 'invalid bundle');
  for (const name of names) {
    assert(path.basename(name) === name && !['.', '..'].includes(name), 'invalid bundle filename');
    resolveInside(root, path.join(pending, name));
  }
  operations.mkdirSync(path.dirname(absolute), { recursive: true });
  operations.mkdirSync(pending);
  try {
    const writeStarted = performance.now();
    for (const [name, bytes] of Object.entries(files)) operations.writeFileSync(path.join(pending, name), bytes, { flag: 'wx' });
    report.outputs = Object.entries(files).map(([name, bytes]) => ({ name, sha256: sha256(bytes), bytes: bytes.length }));
    const writeDuration = performance.now() - writeStarted;
    report.phases.push({ name: 'write-payload', durationMs: writeDuration });
    report.durationMs += writeDuration;
    report.timingScope = '生成と出力本体の書込みまで。結果JSON自身の書込みと公開renameを除く';
    operations.writeFileSync(path.join(pending, 'result.json'), jsonBytes(report), { flag: 'wx' });
    assert(!operations.existsSync(absolute), 'output appeared during generation');
    operations.renameSync(pending, absolute);
  } catch (error) {
    error.message += '; incomplete output retained: ' + pending;
    throw error;
  }
  return absolute;
}

module.exports = { sha256, assert, parseJson, jsonBytes, resolveInside, createContext, saveBundle };
