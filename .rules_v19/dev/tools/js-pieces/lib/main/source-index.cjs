'use strict';

// 案件74　本文の配置計画と構文からメソッド一覧を作り直す。旧一覧は書式と補足のためだけに参照。
const assert = require('node:assert/strict');
const { parser } = require('../function-source.cjs');
const { assembleFrame, LINE } = require('./source-header.cjs');
const { createFormat, renderSourceFormat } = require('../source-format.cjs');
const render = require('../render-graph.cjs');

function rebuildIndex(model, registry) {
  const { graph, spacing, comments } = model;
  const rules = graph.composition.rules;
  const header = rules.find(r => r.ref === 'js_comment_header_002');
  const layout = rules.find(r => r.ref === 'js_layout_source_format_001');
  const old = layout.roles;
  const canonical = () => render(graph, registry, comments, spacing, false);
  const source = renderSourceFormat(model, canonical(), { annotate: false });
  const file = model.target.path;
  const pm = new Map(graph.pieces.map(p => [p.id, p]));
  const dm = new Map(graph.defs.map(d => [d.id, d.value]));
  const lines = source.split('\n');
  const start = lines.findIndex(t => /^\/\/ +メソッド一覧\s*$/.test(t));
  const end = lines.findIndex((s, i) => i > start && s.trim() && !s.startsWith('//'));
  const close = lines.lastIndexOf(LINE, end - 1);
  const ids = header.ids;
  const kind = id => pm.get(id)?.ref;
  const titleAt = ids.findIndex(id => label(pm.get(id)) === 'メソッド一覧');
  const openId = ids.find(id => kind(id) === 'js_comment_divider_003');
  const last = ids.findLastIndex(id => kind(id) === 'js_comment_divider_003' || kind(id) === 'js_comment_index_section_001');
  const closeId = kind(ids[last]) === 'js_comment_divider_003' ? ids[last] : pm.get(ids[last]).slots.dividerPiece;
  assert(start > 0 && close > start && titleAt >= 0 && last > titleAt, file + ' header');

  // STEP 1: 確定した枠の中にだけ追加する。既存の区画名と一体の終了線も保持。
  function label(piece) {
    if (!piece) return '';
    const s = piece.slots;
    if (s.commentContentPiece || s.registeredCommentContentPiece) return label(pm.get(s.commentContentPiece || s.registeredCommentContentPiece));
    return String(dm.get(s.processLabelRef || s.functionDescriptionRef || s.designMeaningRef || s.sectionMeaningRef) || '').trim();
  }
  const plan = model.spacing.plans;
  const head = lines.slice(start + 1, close);
  const generated = [], definitions = [], text = [];
  let top, auxStart, first, stop;
  const frame = assembleFrame(registry, openId, closeId, () => {
    const items = [];
    const { ts } = parser();
    const issues = [];

    // STEP 2: 本文の構文と正本の配置計画を突き合わせる。
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    assert.equal(sf.parseDiagnostics.length, 0);
    const nodes = [];
    for (const st of sf.statements) {
      if (ts.isClassDeclaration(st)) {
        for (const n of st.members) {
          if (ts.isMethodDeclaration(n)) nodes.push([n, n]);
          if (ts.isPropertyDeclaration(n) && n.initializer && (ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer))) nodes.push([n, n.initializer]);
        }
      } else if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations)
          if (d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) nodes.push([d, d.initializer]);
      } else if (ts.isFunctionDeclaration(st)) nodes.push([st, st]);
    }
    const key = Object.keys(plan).find(k => k.endsWith(':classMemberPieceList')) || 'FILE:roots';
    const barIndices = head.map((s, i) => s === LINE && head[i + 2] === LINE ? i : -1).filter(i => i >= 0);
    const sections = [];
    let group, notes = [], pos = 0;
    for (const { id, comment } of plan[key].entities) {
      const p = pm.get(id);
      if (comment) {
        if (p.ref === 'js_comment_major_001') {
          group = { name: label(p), id, methods: [] }; sections.push(group); notes = [];
        } else notes.push(p);
        continue;
      }
      const attached = notes; notes = [];
      const d = pm.get(p.slots.declarationPiece);
      const item = pm.get(d?.slots.declarationItemPieceList?.[0]);
      const f = item ? pm.get(item.slots.initializerPiece) : p;
      if (!f || (!/^js_(method|function|arrow)_/.test(f.ref) && !p.slots.functionPiece)) continue;
      const [n, fn] = nodes[pos++] || [];
      const name = dm.get(item?.slots.variableDefinitionRef || f.slots.methodDefinitionRef || p.slots.privateDefinitionRef);
      assert(n && n.name.getText(sf) === name, 'function mismatch ' + name + ' / ' + n?.name.getText(sf));
      const params = fn.parameters.map(v => v.name.getText(sf));
      const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
      const leading = attached.concat((model.comments.leading[id] || []).map(x => pm.get(x)));
      const field = leading.find(p => p.ref === 'js_comment_function_001');
      const named = leading.find(p => p.ref === 'js_comment_id_001' && dm.get(p.slots.designIdRefList)?.some(t => /^\[F/.test(t)));
      const note = leading.find(p => /^js_comment_(note|process)_/.test(p.ref) && label(p) && !label(p).startsWith('['));
      const design = leading.find(p => p.ref === 'js_comment_id_001' && label(p));
      // 関数見出しの中の最初の説明を優先。分類だけを示す見出しは直下の説明に譲る。
      const framed = leading.find(p => /^js_comment_(?:note|id|process)_/.test(p.ref) && label(p));
      const category = field && ['ユーザ', 'チャット', 'コンボボックス'].includes(label(field));
      const detail = note || named || design;
      const selected = (category && detail) || field || framed || leading.find(p => p.ref === 'js_comment_section_001');
      const description = label(selected);
      if (!description) issues.push('description ' + name);
      if (!group) {
        // 本文の大区画がまだない範囲は、現在の先頭分類を維持する。
        const fallback = barIndices.length ? head[barIndices[0] + 1].slice(2).trim() : null;
        group = { name: fallback || '', id: null, methods: [] }; sections.push(group);
        if (!fallback) issues.push('section ' + name);
      }
      group.methods.push({ name, params, line, description, id, descriptionId: selected?.id, async: !!fn.modifiers?.some(x => x.kind === ts.SyntaxKind.AsyncKeyword) });
    }
    assert.equal(pos, nodes.length, 'methods ' + pos + '/' + nodes.length + ' ' + nodes[pos]?.[0].name?.getText(sf));

    // 掲載済み内部関数は親の直後に配置し、委譲先の一覧は別領域で保持する。
    const aux = head.findIndex((v, i) => v.trim() === '//      コールバック' && head[i - 3] === LINE && head[i + 3] === LINE || /^\/\/ +(?:コールバック関数|親クラス .+|参照|備考)$/.test(v)
      && (head[i - 1] === LINE || head[i - 3] === LINE && head[i + 3] === LINE));
    auxStart = aux < 0 ? head.length : aux - (head[aux - 1] === LINE ? 1 : 3);
    const supplement = head.findIndex(v => v.trim() === '//    補足');
    const headStart = supplement < 0 ? 0 : barIndices[0];
    top = head.slice(0, headStart);
    const catalog = head.slice(headStart, auxStart);
    const signatureName = v => v.match(/^\/\/ +(?:async )?(#?[\w$]+)(?: = function)?\((?:.*;.*)?$/)?.[1];
    const oldNames = new Set(catalog.map(signatureName).filter(Boolean));

    const majorMethods = sections.flatMap(s => s.methods);
    for (const [i, [n, fn]] of nodes.entries()) {
      const parent = majorMethods[i];
      function visit(t) {
        if (ts.isVariableDeclaration(t) && t.initializer && ts.isFunctionExpression(t.initializer)) {
          const name = t.name.getText(sf);
          if (oldNames.has(name) && !majorMethods.some(m => m.name === name)) {
            const statement = t.parent.parent;
            const pre = source.slice(statement.getFullStart(), statement.getStart(sf));
            const line = sf.getLineAndCharacterOfPosition(statement.getStart(sf)).line + 1;
            const id = old.annotations.find(mark => mark.line === line)?.ids.find(x => kind(x) === 'js_statement_declare_001');
            const desc = pre.split('\n').map(x => x.trim()).find(x => x.startsWith('//') && !x.startsWith('// @piece'));
            assert(pm.has(id) && desc, 'local owner ' + name);
            const description = desc.replace(/^\/\/ *(?:\[[^\]]+\] *)*/, '');
            const entry = { name, description, id, parent: parent.id, line: sf.getLineAndCharacterOfPosition(t.getStart(sf)).line + 1, params: t.initializer.parameters.map(x => x.name.getText(sf)) };
            const s = sections.find(s => s.methods.includes(parent));
            s.methods.push(entry); s.methods.sort((a, b) => a.line - b.line);

          }
        }
        ts.forEachChild(t, visit);
      }
      visit(fn);
    }
    const methods = sections.flatMap(s => s.methods);
    const multiline = new Set(catalog.map(v => v.match(/^\/\/ +(?:async )?(#?[\w$]+)\($/)?.[1]).filter(Boolean));
    for (const m of methods) m.multiline = multiline.has(m.name);
    const expected = nodes.map(([n, fn]) => ({ name: n.name.getText(sf), params: fn.parameters.map(p => p.name.getText(sf)) }));
    assert.deepEqual(majorMethods.map(({ name, params }) => ({ name, params })), expected);

    assert.deepEqual(issues, [], file);
    first = top.length ? ids.findIndex((id, i) => i > titleAt && kind(id) === 'js_comment_index_section_001') : titleAt + 1;
    stop = last;
    if (aux >= 0) {
      const caption = head[aux].slice(2).trim();
      stop = ids.findIndex((id, i) => i >= first && (head[aux - 1] === LINE ?
        kind(id) === 'js_comment_index_section_001' && label(pm.get(id)) === caption :
        kind(id) === 'js_comment_divider_003'));
    }
    assert(first > titleAt && stop > first, file + ' index region');

    function def(value, role = 'meaning') {
      const id = 'IXD' + definitions.length;
      definitions.push({ id, role, value, scope: graph.name });
      return id;
    }
    function piece(ref, slots = {}) {
      const id = 'IXP' + generated.length;
      generated.push({ id, ref, version: registry.get(ref).version, slots });
      return id;
    }
    function empty() {
      items.push(piece('js_comment_empty_001'));
      text.push('//');
    }
    function note(line) {
      assert(line.startsWith('//'));
      items.push(piece('js_comment_note_001', { notePrefixStyleRef: def({ value: 0 }, 'comment-style'), designMeaningRef: def(line.slice(2)) }));
      text.push(line);
    }
    // STEP 3: 通常の項目は説明・署名・引数を分ける。複数行と行末注記は既存の注記形式を継承する。
    for (const s of sections.filter(s => s.methods.length)) {
      if (items.length || !top.length) { empty(); empty(); }
      const dividerPiece = piece('js_comment_divider_003');
      items.push(piece('js_comment_index_section_001', { dividerPiece, sectionMeaningRef: def(s.name) }));
      text.push(LINE, '//      ' + s.name, LINE);
      for (const m of s.methods) {
        empty();
        const oldLine = catalog.find(l => signatureName(l) === m.name);
        const extra = oldLine?.match(/;([ \t]+\/\/.*)$/)?.[1] || '';
        const name = (m.async ? 'async ' : '') + m.name + (oldLine?.includes(' = function(') ? ' = function' : '');
        const desc = '//      ' + m.description;
        const signature = '//      ' + name + '(' + m.params.join(', ') + ');' + extra;
        if (!m.multiline && !extra && name === m.name) {
          const parameterPieceList = m.params.map(v => piece('js_parameter_001', { parameterDefinitionRef: def(v, 'identifier') }));
          const functionSignaturePiece = piece('js_comment_signature_001', { functionDefinitionRef: def(m.name, 'identifier'), parameterPieceList });
          items.push(piece('js_comment_index_001', { functionDescriptionRef: def(m.description), functionSignaturePiece }));
          text.push(desc, signature);
        } else {
          note(desc);
          if (!m.multiline || !m.params.length) { note(signature); continue; }
          const annotations = new Map();
          for (const l of catalog.slice(catalog.indexOf(oldLine) + 1)) {
            if (l.trim() === '//      );') break;
            const found = l.match(/^\/\/ +,? *([\w$]+)( +\/\/.*)$/);
            if (found) annotations.set(found[1], found[2]);
          }
          note('//      ' + name + '(');
          m.params.forEach((p, i) => note((i ? '//        , ' : '//          ') + p + (annotations.get(p) || '')));
          note('//      );' + extra);
        }
      }
    }
    empty();
    if (aux >= 0) empty();

    const byId = new Map(generated.map(p => [p.id, p]));
    return items.map(id => byId.get(id));
  });
  const items = frame.slice(1, -1).map(p => p.id);
  const roots = plan['FILE:roots'];
  // STEP 4: 旧一覧にのみ属するピースを置き換え、先頭、末尾、本文は既存のIDを維持。
  const dropped = new Set(), candidateDefs = new Set();
  function visitOld(id) {
    if (dropped.has(id)) return;
    dropped.add(id);
    const p = pm.get(id);
    assert(p && /^js_(comment_|parameter_)/.test(p.ref), file + ' unexpected index piece ' + id);
    for (const child of Object.values(p.slots).flat()) {
      if (pm.has(child)) visitOld(child);
      if (dm.has(child)) candidateDefs.add(child);
    }
  }
  ids.slice(first, stop).forEach(visitOld);
  graph.composition.rules = rules.filter(r => !(r.roles.selection === 'typed-list' && dropped.has(r.ids[0])));
  for (const k of Object.keys(plan)) if (dropped.has(k.split(':')[0])) delete plan[k];
  for (const piece of generated.filter(p => p.ref === 'js_comment_signature_001')) {
    const list = piece.slots.parameterPieceList;
    if (!list.length) continue;
    const ref = 'js_blank_016';
    plan[piece.id + ':parameterPieceList'] = {
      kind: 'typed-list-boundaries',
      entities: list.map(id => ({ id, comment: false })),
      boundaries: [...list, null].map((after, i) => ({ before: list[i - 1] || null, after, ref, version: registry.get(ref).version, count: 0 }))
    };
    if (list.length > 1) graph.composition.rules.push({
      ref: 'js_list_001', version: registry.get('js_list_001').version,
      ids: [piece.id], roles: { selection: 'typed-list', slot: 'parameterPieceList', items: list.slice(), layout: 'inline', trailingComma: false }
    });
  }
  const remaining = graph.pieces.filter(p => !dropped.has(p.id));
  for (const p of remaining) for (const v of Object.values(p.slots).flat()) candidateDefs.delete(v);
  graph.pieces = remaining.concat(generated);
  graph.defs = graph.defs.filter(d => !candidateDefs.has(d.id)).concat(definitions);
  roots.entities.splice(first, stop - first, ...items.map(id => ({ id, comment: true })));
  const ref = 'js_blank_002', version = registry.get(ref).version;
  roots.boundaries.splice(first, stop - first, ...items.map((after, i) => ({
    before: roots.entities[first + i - 1].id, after, ref, version, count: 0
  })));
  const edge = roots.boundaries[first + items.length];
  Object.assign(edge, { before: items.at(-1), ref, version, count: 0 });
  header.ids = [...ids.slice(0, first), ...items, ...ids.slice(stop)];
  header.roles.headerAndIndex = header.ids.slice();
  for (const r of graph.composition.rules) {
    if (r.ref !== 'js_comment_attach_001') continue;
    const leading = r.roles.leading;
    if (!leading?.some(id => dropped.has(id))) continue;
    const at = roots.entities.findIndex(e => e.id === r.ids[0]);
    assert(at > 0);
    let begin = at;
    while (begin && roots.entities[begin - 1].comment && !roots.boundaries[begin].count) begin--;
    r.roles.leading = roots.entities.slice(begin, at).map(e => e.id);
  }
  const filePiece = pm.get(graph.roots[0]);
  if (filePiece.slots.fileHeaderCommentPieceList) filePiece.slots.fileHeaderCommentPieceList = header.ids.slice();
  // 委譲先の一覧と末尾のクラス説明が併存する場合も、どちらも保持する。
  const tailStart = kind(ids[last]) === 'js_comment_index_section_001' ? Math.min(auxStart, head.length - 2) : auxStart;
  const tail = [...head.slice(tailStart), LINE];
  const prefix = [...lines.slice(0, start + 1), ...top, ...text, ...tail];
  const result = [...prefix, ...lines.slice(close + 1)].join('\n');
  const shift = prefix.length - close - 1;
  const annotations = old.annotations.map(m => ({ ...m, line: m.line > close + 1 ? m.line + shift : m.line }));
  const rendered = canonical();
  layout.roles = createFormat(model, result, rendered, annotations, old.sourcePath);
  layout.roles.sourceCommit = old.sourceCommit;
  layout.roles.uncommentedConditions = old.uncommentedConditions;
  assert(renderSourceFormat(model, rendered, { annotate: false }) === result, file + ' header round trip');
}
module.exports = { rebuildIndex };
