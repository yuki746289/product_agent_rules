'use strict';

// 案件71: 履歴検証用。元コードは作成時だけの入力で、展開時には参照しない。
const { assert, sha256 } = require('./io.cjs');
const { parser } = require('./function-source.cjs');
const FRAME_WIDTHS = new Set([62, 63, 67, 68, 69, 78, 79, 80, 82]);
const WS = { s: ' ', t: '\t', r: '\r', n: '\n', z: '　', a: '*' };

// [T101] 空白を文字種と件数へ分解する。
// [T101][I001][O001] 空白を文字種と件数へ変換
function packWhitespace(text) {
  const runs = [];
  let previous = null;
  for (const ch of text) {
    let kind = null;
    for (const key of Object.keys(WS)) if (WS[key] === ch) kind = key;
    assert(kind !== null, 'source format: non-whitespace input');
    if (previous && previous[0] === kind) previous[1]++;
    else { previous = [kind, 1]; runs.push(previous); }
  }
  return runs;
}

// [T102] 許可された空白だけを復元する。
// [T102][I002][O002] 許可した空白だけを復元
function unpackWhitespace(runs) {
  assert(Array.isArray(runs) && runs.length <= 200000, 'source format: whitespace list');
  let text = '', previous = null;
  for (const run of runs) {
    assert(Array.isArray(run) && run.length === 2 && Object.hasOwn(WS, run[0]), 'source format: whitespace kind');
    assert(Number.isSafeInteger(run[1]) && run[1] > 0 && run[1] <= 200000 && previous !== run[0], 'source format: whitespace count');
    text += WS[run[0]].repeat(run[1]); previous = run[0];
    assert(text.length <= 200000, 'source format: whitespace limit');
  }
  return text;
}

// [T103] 正規表現・templateを未対応として黙認せず、字句と範囲を取得する。
// [T103][I003][O003] 固定した解析器で字句と位置を取得
function scanTokens(text) {
  const { ts } = parser();
  const sf = ts.createSourceFile('historical.js', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  assert(sf.parseDiagnostics.length === 0, 'source format: syntax error');
  const regexStarts = new Set(), stack = [sf];
  while (stack.length) {
    const node = stack.pop();
    assert(!ts.isTemplateExpression(node) && !ts.isNoSubstitutionTemplateLiteral(node), 'source format: template layout unsupported');
    if (ts.isRegularExpressionLiteral(node)) regexStarts.add(node.getStart(sf));
    for (const child of node.getChildren(sf)) stack.push(child);
  }
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
  const tokens = [];
  for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
    if (regexStarts.has(scanner.getTokenPos())) kind = scanner.reScanSlashToken();
    if (kind === ts.SyntaxKind.WhitespaceTrivia || kind === ts.SyntaxKind.NewLineTrivia) continue;
    const start = scanner.getTokenPos(), end = scanner.getTextPos();
    tokens.push({ kind, start, end, text: text.slice(start, end),
      comment: kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia });
  }
  return tokens;
}

// 区画行（記号だけの行）にある記号列だけを枠として扱い、本文中の記号列は対象にしない。
function frameMatches(text) {
  const matches = [];
  for (const m of text.matchAll(/\/\*{3,}|\*{3,}\/|\/{3,}/g)) {
    const lineStart = text.lastIndexOf('\n', m.index - 1) + 1;
    const found = text.indexOf('\n', m.index), lineEnd = found < 0 ? text.length : found;
    if (!/^[\/*]+$/.test(text.slice(lineStart, lineEnd).trim())) continue;
    matches.push(m);
  }
  return matches;
}

// [T104] コメントの区画記号だけを登録済みの幅へ変更する。
// [T104][I004][I005][O004] 登録済み区画幅だけを変換
function transformFrame(text, frames) {
  assert(Array.isArray(frames), 'source format: frame list');
  const matches = frameMatches(text);
  assert(frames.length === matches.length, 'source format: frame coverage');
  let result = '', position = 0;
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i], count = frames[i];
    assert(FRAME_WIDTHS.has(count), 'source format: unregistered frame width');
    result += text.slice(position, m.index);
    result += m[0].startsWith('/*') ? '/' + '*'.repeat(count)
      : m[0].endsWith('*/') ? '*'.repeat(count) + '/' : '/'.repeat(count);
    position = m.index + m[0].length;
  }
  return result + text.slice(position);
}

// [T105] コメントの意味文字は維持し、空白の位置だけを取り出す。
// [T105][I006][O005] コメントの非空白部分と配置を分離
function commentCore(text) {
  let core = '', whitespace = '', at = 0;
  const gaps = [], chars = [...text];
  let lineHead = true;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    // 行頭の単独の * は、ブロックコメントの行区切りとして空白と同じに扱う。
    const loneStar = ch === '*' && lineHead &&
      (i + 1 >= chars.length || chars[i + 1] === ' ' || chars[i + 1] === '\t' ||
        chars[i + 1] === '\r' || chars[i + 1] === '\n');
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '　' || loneStar) {
      whitespace += ch;
      if (ch === '\n') lineHead = true;
    } else {
      if (whitespace) { gaps.push({ at, runs: packWhitespace(whitespace) }); whitespace = ''; }
      core += ch; at++;
      lineHead = false;
    }
  }
  if (whitespace) gaps.push({ at, runs: packWhitespace(whitespace) });
  return { core, gaps };
}

// コメント内の数値リテラルだけを読み取る。値は数として比べ、表記は保持対象にする。
function numericLiteralAt(text, at) {
  const m = /^(?:0[xX][0-9a-fA-F]+|\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(at));
  if (!m) return null;
  if (m[0].includes('.') && m[0].endsWith('.')) return null;
  return { text: m[0], value: Number(m[0]) };
}

// 意味が同じ数値表記の差だけを、標準形側の位置で記録する。
function numericSpellings(canonicalCore, originalCore) {
  const literalsOf = core => {
    const found = [];
    const re = /(?:0[xX][0-9a-fA-F]+|\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\d+)?/g;
    let m;
    while ((m = re.exec(core))) {
      const end = m.index + m[0].length;
      if ((m.index > 0 && /[\w$]/.test(core[m.index - 1])) || (end < core.length && /[\w$]/.test(core[end]))) continue;
      found.push({ at: m.index, text: m[0], value: Number(m[0]) });
    }
    return found;
  };
  const normalized = (core, found) => {
    let out = '', position = 0;
    for (const literal of found) { out += core.slice(position, literal.at) + '\u0001' + String(literal.value) + '\u0002'; position = literal.at + literal.text.length; }
    return out + core.slice(position);
  };
  const a = literalsOf(canonicalCore), b = literalsOf(originalCore);
  if (a.length !== b.length || normalized(canonicalCore, a) !== normalized(originalCore, b)) return null;
  const spellings = [];
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i].value, b[i].value)) return null;
    if (a[i].text !== b[i].text) spellings.push({ at: a[i].at, length: a[i].text.length, text: b[i].text });
  }
  return spellings;
}

// [T106] 意味文字の間へ型付き空白を配置する。
// [T106][I007][I008][O006] コメントの意味を変えず空白を再配置
function hydrateComment(text, style, legacy = false) {
  assert(style && ['frames,gaps,kind', 'frames,gaps,kind,spellings'].includes(Object.keys(style).sort().join(',')) && style.kind === 'comment', 'source format: comment style keys');
  const framed = transformFrame(text, style.frames);
  let core = legacy ? framed.replace(/[ \t\r\n　]/g,'') : commentCore(framed).core;
  if (style.spellings) {
    assert(Array.isArray(style.spellings), 'source format: comment spellings');
    let prior = -1, shifted = 0;
    for (const spelling of style.spellings) {
      assert(spelling && Object.keys(spelling).sort().join(',') === 'at,length,text' &&
        Number.isSafeInteger(spelling.at) && spelling.at > prior && Number.isSafeInteger(spelling.length) && spelling.length > 0 &&
        typeof spelling.text === 'string', 'source format: comment spelling shape');
      const segment = core.slice(spelling.at + shifted, spelling.at + shifted + spelling.length);
      const a = numericLiteralAt(segment, 0), b = numericLiteralAt(spelling.text, 0);
      assert(a && a.text === segment && b && b.text === spelling.text && Object.is(a.value, b.value), 'source format: comment spelling value');
      core = core.slice(0, spelling.at + shifted) + spelling.text + core.slice(spelling.at + shifted + spelling.length);
      shifted += spelling.text.length - spelling.length; prior = spelling.at;
    }
  }
  const chars = [...core];
  assert(Array.isArray(style.gaps), 'source format: comment gaps');
  let output = '', position = 0, prior = -1;
  for (const gap of style.gaps) {
    assert(gap && Object.keys(gap).sort().join(',') === 'at,runs' &&
      Number.isSafeInteger(gap.at) && gap.at >= 0 && gap.at <= chars.length && gap.at > prior, 'source format: comment gap position');
    output += chars.slice(position, gap.at).join('') + unpackWhitespace(gap.runs);
    position = gap.at; prior = gap.at;
  }
  output += chars.slice(position).join('');
  // 空白で // や /* の区切り自体を壊さない。
  const tokens = scanTokens(output + '\n');
  assert(tokens.length === 1 && tokens[0].comment && tokens[0].text === output, 'source format: comment delimiter changed');
  return output;
}

// [T107] 字句の意味を保つ許可済み表記だけを選ぶ。
// [T107][I009][I010][O007] 数値表記・区画幅・空白の許可範囲を検査
function styleToken(token, style, legacy = false) {
  if (style === null) return token.text;
  assert(style && typeof style === 'object' && !Array.isArray(style), 'source format: token style');
  if (style.kind === 'comment') { assert(token.comment, 'source format: comment style on code'); return hydrateComment(token.text, style, legacy); }
  assert(Object.keys(style).sort().join(',') === 'kind,text' && ['number', 'string'].includes(style.kind), 'source format: unsupported style');
  const { ts } = parser();
  if (style.kind === 'string') {
    assert(token.kind === ts.SyntaxKind.StringLiteral && typeof style.text === 'string', 'source format: string spelling');
    const valueOf = text => {
      const sf = ts.createSourceFile('s.js', 'let x=' + text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
      assert(sf.parseDiagnostics.length === 0, 'source format: string spelling parse');
      const literal = sf.statements[0].declarationList.declarations[0].initializer;
      assert(ts.isStringLiteral(literal) && literal.getText(sf) === text, 'source format: string spelling shape');
      return literal.text;
    };
    assert(valueOf(style.text) === valueOf(token.text), 'source format: string value changed');
    return style.text;
  }
  assert(token.kind === ts.SyntaxKind.NumericLiteral && typeof style.text === 'string' &&
    /^(?:(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|0[xX][0-9a-fA-F]+)$/.test(style.text), 'source format: numeric spelling');
  assert(Number.isFinite(Number(style.text)) && Object.is(Number(style.text), Number(token.text)), 'source format: numeric value changed');
  return style.text;
}

// [T108] 区切り・括弧・連結記号・文末と隣接コメントの境界だけを移す。コード同士の順序は変えない。
// [T108][I062][I063][O034] カンマと隣接コメントの移動だけを検証し、コード順序変更を拒否
function orderTokens(tokens, order) {
  assert(Array.isArray(order) && order.length === tokens.length && new Set(order).size === tokens.length,
    'source format: token order coverage');
  const remaining = tokens.map((token, index) => index), result = [], { ts } = parser();
  const CROSSABLE = new Set([ts.SyntaxKind.CommaToken, ts.SyntaxKind.OpenParenToken, ts.SyntaxKind.OpenBraceToken,
    ts.SyntaxKind.PlusToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.AmpersandAmpersandToken,
    ts.SyntaxKind.CloseBraceToken, ts.SyntaxKind.CloseParenToken, ts.SyntaxKind.SemicolonToken]);
  for (const index of order) {
    assert(Number.isSafeInteger(index) && index >= 0 && index < tokens.length, 'source format: token index');
    const at = remaining.indexOf(index), token = tokens[index];
    for (let i = 0; i < at; i++) {
      const other = tokens[remaining[i]];
      assert((token.comment && (other.comment || CROSSABLE.has(other.kind))) ||
        (other.comment && (token.comment || CROSSABLE.has(token.kind))), 'source format: forbidden token reorder');
    }
    remaining.splice(at, 1); result.push(token);
  }
  return result;
}

// [F101] 作成時だけ元コードを解析し、本文を含まない書式定義を作る。
// [F101][I011][I012][I013][I014][O008] 元コードと構文生成結果から書式定義を作る
function createFormat(model, source, canonical, annotations, sourcePath) {
  assert(typeof sourcePath === 'string' && sourcePath.length > 0, 'source format: source path required');
  const original = Buffer.isBuffer(source) ? source.toString('utf8') : source;
  const before = scanTokens(canonical), after = scanTokens(original);
  assert(before.length === after.length, 'source format: token count differs');
  const order = before.map((token, index) => index), { ts } = parser();
  const commentMatches = (a, b) => {
    if (!a.comment || !b.comment) return false;
    try {
      const frames = [];
      for (const m of frameMatches(b.text))
        frames.push(m[0].startsWith('/*') || m[0].endsWith('*/') ? m[0].length - 1 : m[0].length);
      return numericSpellings(commentCore(transformFrame(a.text, frames)).core, commentCore(b.text).core) !== null;
    } catch { return false; }
  };
  const CROSSABLE = new Set([ts.SyntaxKind.CommaToken, ts.SyntaxKind.OpenParenToken, ts.SyntaxKind.OpenBraceToken,
    ts.SyntaxKind.PlusToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.AmpersandAmpersandToken,
    ts.SyntaxKind.CloseBraceToken, ts.SyntaxKind.CloseParenToken, ts.SyntaxKind.SemicolonToken]);
  for (let i = 0; i < order.length; i++) {
    // コメント同士の順序が入れ替わる場合は、越えられる字句の範囲で内容が合うものを組にする。
    if (before[order[i]].comment && after[i].comment && !commentMatches(before[order[i]], after[i])) {
      let end = i + 1;
      while (end < order.length && !commentMatches(before[order[end]], after[i]) &&
        (before[order[end]].comment || CROSSABLE.has(before[order[end]].kind))) end++;
      assert(end < order.length && commentMatches(before[order[end]], after[i]),
        'source format: comment meaning differs at ' + i);
      order.splice(i, 0, order.splice(end, 1)[0]);
      continue;
    }
    if (before[order[i]].kind === after[i].kind) continue;
    const matchesAt = end => after[i].comment ? commentMatches(before[order[end]], after[i])
      : before[order[end]].kind === after[i].kind;
    let end = i;
    while (end < order.length && !matchesAt(end) &&
      (before[order[end]].comment || CROSSABLE.has(before[order[end]].kind))) end++;
    assert(end < order.length && matchesAt(end), 'source format: token kind differs at ' + i);
    order.splice(i, 0, order.splice(end, 1)[0]);
  }
  const ordered = orderTokens(before, order), tokens = [];
  let position = 0;
  for (let i = 0; i < before.length; i++) {
    const a = ordered[i], b = after[i];
    assert(a.kind === b.kind, 'source format: token kind differs at ' + i);
    let style = null;
    if (a.comment) {
      const frames = [];
      for (const m of frameMatches(b.text))
        frames.push(m[0].startsWith('/*') || m[0].endsWith('*/') ? m[0].length - 1 : m[0].length);
      const adjusted = transformFrame(a.text, frames), item = commentCore(b.text);
      const spellings = numericSpellings(commentCore(adjusted).core, item.core);
      assert(spellings !== null, 'source format: comment meaning differs at ' + i);
      style = { kind: 'comment', frames, gaps: item.gaps };
      if (spellings.length) style.spellings = spellings;
    } else if (a.text !== b.text) style = { kind: a.kind === ts.SyntaxKind.StringLiteral ? 'string' : 'number', text: b.text };
    assert(styleToken(a, style) === b.text, 'source format: spelling differs at ' + i);
    tokens.push({ index: order[i], kind: a.kind, sha256: sha256(a.text), gap: packWhitespace(original.slice(position, b.start)), style });
    position = b.end;
  }
  return { selection: 'historical-source-format', sourceCommit: model.graph.composition.rules.find(r => r.ref === 'js_layout_source_format_001').roles.sourceCommit,
    sourcePath, sourceSha256: sha256(Buffer.from(original)),
    canonicalSha256: sha256(canonical), parserSha256: parser().dependency.sha256,
    tokens, tail: packWhitespace(original.slice(position)), uncommentedConditions: [], annotations };
}

// [F102] 履歴専用・型・位置・解析器・明示的例外の契約を確認する。
// [F102][I015][O009] 履歴再現専用の書式契約を検証
function verifyFormat(model) {
  const rules = [];
  for (const rule of model.graph.composition.rules) if (rule.ref === 'js_layout_source_format_001') rules.push(rule);
  if (!rules.length) return null;
  assert(rules.length === 1, 'source format: duplicate layout');
  const rule = rules[0], q = rule.roles;
  assert(rule.version === 'draft-1' && rule.ids.length === 1 && rule.ids[0] === model.graph.roots[0], 'source format: owner');
  assert(q && ['annotations,canonicalSha256,parserSha256,selection,sourceCommit,sourcePath,sourceSha256,tail,tokens,uncommentedConditions',
    'annotations,canonicalSha256,parserSha256,selection,sourceCommit,sourceCorrections,sourcePath,sourceSha256,tail,tokens,uncommentedConditions']
    .includes(Object.keys(q).sort().join(',')), 'source format: roles keys');
  if (q.sourceCorrections !== undefined) {
    assert(Array.isArray(q.sourceCorrections) && q.sourceCorrections.length > 0, 'source format: source corrections');
    let priorLine = 0;
    for (const correction of q.sourceCorrections) {
      assert(correction && Object.keys(correction).sort().join(',') === 'after,before,line' &&
        Number.isSafeInteger(correction.line) && correction.line > priorLine &&
        typeof correction.before === 'string' && typeof correction.after === 'string' &&
        !/[\r\n]/.test(correction.before) && !/[\r\n]/.test(correction.after) &&
        correction.before !== correction.after, 'source format: source correction shape');
      priorLine = correction.line;
    }
  }
  assert(q.selection === 'historical-source-format' && /^[a-f0-9]{40}$/.test(q.sourceCommit), 'source format: provenance');
  assert(typeof q.sourcePath === 'string' && !q.sourcePath.startsWith('/') && !q.sourcePath.split(/[\\/]/).includes('..'), 'source format: source path');
  for (const name of ['sourceSha256', 'canonicalSha256', 'parserSha256']) assert(/^[a-f0-9]{64}$/.test(q[name]), 'source format: SHA');
  assert(model.target.path.includes('/検証/03_recode/') || model.target.path.startsWith('WebContent/'),
    'source format: code target required');
  assert(q.parserSha256 === parser().dependency.sha256, 'source format: parser changed');
  assert(Array.isArray(q.tokens) && q.tokens.length <= 20000, 'source format: tokens');
  for (const token of q.tokens) {
    assert(Object.keys(token).sort().join(',') === 'gap,index,kind,sha256,style' && Number.isSafeInteger(token.index) && Number.isInteger(token.kind) &&
      /^[a-f0-9]{64}$/.test(token.sha256), 'source format: token proof');
    unpackWhitespace(token.gap);
  }
  unpackWhitespace(q.tail);
  assert(Array.isArray(q.uncommentedConditions) && new Set(q.uncommentedConditions).size === q.uncommentedConditions.length, 'source format: condition exceptions');
  const pm = new Map();
  for (const p of model.graph.pieces) pm.set(p.id, p);
  for (const id of q.uncommentedConditions) {
    const p = pm.get(id);
    assert(p && ['js_if_007', 'js_if_008', 'js_if_009', 'js_if_010'].includes(p.ref), 'source format: condition exception owner');
    for (const comment of model.comments.leading[id] || [])
      assert(pm.get(comment).ref !== 'js_comment_condition_001', 'source format: unnecessary condition exception');
  }
  assert(Array.isArray(q.annotations), 'source format: annotations');
  let prior = 0;
  for (const mark of q.annotations) {
    assert(Object.keys(mark).sort().join(',') === 'ids,line' && Number.isSafeInteger(mark.line) && mark.line > prior, 'source format: annotation order');
    assert(Array.isArray(mark.ids) && mark.ids.length > 0 && new Set(mark.ids).size === mark.ids.length, 'source format: annotation IDs');
    for (const id of mark.ids) assert(pm.has(id), 'source format: annotation owner missing');
    prior = mark.line;
  }
  return q;
}

// [F103] 通常の構文展開へ書式だけを適用する。元コードへの読み取りはない。
// [F103][I016][I017][I018][O010] 生成結果へ書式を適用し元SHAと照合
function renderSourceFormat(model, canonical, options = {}) {
  const q = verifyFormat(model);
  assert(q && sha256(canonical) === q.canonicalSha256, 'source format: stale canonical syntax');
  const legacyStars = legacyFormat(model, q) &&
    !q.tokens.some(t => t.style?.gaps?.some(g => g.runs.some(run => run[0] === 'a')));
  const tokens = orderTokens(scanTokens(canonical), q.tokens.map(token => token.index));
  assert(tokens.length === q.tokens.length, 'source format: changed token count');
  let output = '';
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i], layout = q.tokens[i];
    assert(token.kind === layout.kind && sha256(token.text) === layout.sha256, 'source format: changed token');
    output += unpackWhitespace(layout.gap) + styleToken(token, layout.style, legacyStars);
  }
  output += unpackWhitespace(q.tail);
  assert(sha256(output) === q.sourceSha256, 'source format: output SHA differs');
  scanTokens(output);
  return options.annotate === false ? output : annotateSource(model, output, options.receipt);
}

// [F104] 安全な独立行へ注釈を挿入し、実バイト範囲を出力に結び付ける。
// [F104][I019][I020][I021][O011] 安全な行へ注釈を挿入し実バイト範囲を返す
function annotateSource(model, plain, onTrace) {
  const q = verifyFormat(model), pm = new Map(), byLine = new Map();
  for (const p of model.graph.pieces) pm.set(p.id, p);
  for (const mark of q.annotations) byLine.set(mark.line, mark.ids);
  const rows = plain.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g) || [];
  if (rows.length && rows[rows.length - 1] === '') rows.pop();
  const receipt = { format: 'source-annotation-receipt', version: 1, generatedSha256: '', annotations: [] };
  let output = '', line = 0, bytePosition = 0, characterPosition = 0;
  const lexical = scanTokens(plain);
  for (const row of rows) {
    line++;
    const ids = byLine.get(line);
    if (ids) {
      const lineStart = characterPosition;
      const indent = row.match(/^[ \t]*/)[0], codeStart = lineStart + indent.length;
      let safe = false;
      for (const token of lexical) if (token.start === codeStart && !token.comment) safe = true;
      assert(safe, 'source format: unsafe annotation position');
      const newline = row.endsWith('\r\n') ? '\r\n' : row.endsWith('\r') ? '\r' : '\n';
      for (const id of ids) {
        const p = pm.get(id), text = indent + '// @piece ' + p.ref + '@' + p.version + ' use=' + id + newline;
        const length = Buffer.byteLength(text);
        receipt.annotations.push({ start: bytePosition, end: bytePosition + length, sha256: sha256(text), ids: [id] });
        output += text; bytePosition += length;
      }
    }
    output += row; bytePosition += Buffer.byteLength(row); characterPosition += row.length;
  }
  for (const mark of q.annotations) assert(mark.line <= line, 'source format: annotation line outside output');
  receipt.generatedSha256 = sha256(output);
  if (typeof onTrace === 'function') onTrace(receipt);
  else if (onTrace && typeof onTrace === 'object') Object.assign(onTrace, receipt);
  return output;
}

// 記録済みのタイポ直しだけを、行単位で元テキストへ適用する。
function applySourceCorrections(text, corrections) {
  assert(Array.isArray(corrections), 'source format: corrections list');
  if (!corrections.length) return text;
  const rows = text.split(/(?<=\n)/);
  for (const correction of corrections) {
    const row = rows[correction.line - 1];
    assert(typeof row === 'string', 'source format: correction line missing');
    const ending = row.endsWith('\r\n') ? '\r\n' : row.endsWith('\n') ? '\n' : row.endsWith('\r') ? '\r' : '';
    assert(row.slice(0, row.length - ending.length) === correction.before, 'source format: correction target differs');
    rows[correction.line - 1] = correction.after + ending;
  }
  return rows.join('');
}

// [F741] 原本の旧形式だけに当時のコメント保存規則を適用する。
function legacyFormat(model, q) {
  return q?.sourceCommit === 'b8b538c80fc821ad2bdebc75a20c7f2dfbea4bcb' &&
    model.target.path.includes('/検証/03_recode/') &&
    /\/1\.2[34]\//.test(model.references.manifestPath);
}

module.exports = { legacyFormat, packWhitespace, unpackWhitespace, scanTokens, transformFrame, commentCore, hydrateComment,
  styleToken, orderTokens, createFormat, verifyFormat, renderSourceFormat, annotateSource, applySourceCorrections };
