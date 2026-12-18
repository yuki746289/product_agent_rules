'use strict';

const { assert } = require('../io.cjs');

const DIVIDER = 'js_comment_divider_003';
const LINE = '/'.repeat(82);

// [T732] 上下の線を先に確定する。項目の供給側には両端を書き換えさせない。
function assembleFrame(registry, openId, closeId, readItems) {
  const version = registry.get(DIVIDER).version;
  assert(openId && closeId && openId !== closeId, 'frame: invalid endpoints');
  const frame = [openId, closeId].map(id => ({ id, ref: DIVIDER, version, slots: {} }));
  const items = readItems(Object.freeze(frame.map(piece => piece.id)));
  assert(items.length && items.at(-1).ref === 'js_comment_empty_001', 'frame: missing empty comment');
  frame.splice(1, 0, ...items);
  return frame;
}

// [T734] 同じ行コメント形式でも、実行文の見出しは先頭情報に含めない。
function framePrefix(ids, pieces) {
  const refs = ids.map(id => pieces.get(id)?.ref);
  const open = refs.indexOf(DIVIDER);
  const close = refs.lastIndexOf(DIVIDER);
  assert(open >= 0 && close > open && refs[close - 1] === 'js_comment_empty_001',
    'frame: missing closing divider');
  assert(!refs.slice(close + 1).some(ref =>
    ref === 'js_comment_index_001' || ref === 'js_comment_signature_001' || ref === 'js_comment_empty_001'),
    'frame: index continues beyond divider');
  assert(!refs.slice(open, close).includes('js_comment_function_001'), 'frame: body in header');
  return ids.slice(0, close + 1);
}

// [T737] 本文や生成注釈を候補から外す。先頭の更新記録は枠より前に保持する。
function checkProductFrame(source, label, screen) {
  const lines = source.toString().split(/\r?\n/);
  const open = lines.findIndex(line => /^\s*\/{10,}\s*$/.test(line));
  assert(open >= 0 && lines[open] === LINE, 'frame: opening divider in ' + label);
  let end = open + 1;
  while (end < lines.length && (!lines[end].trim() ||
      (lines[end].startsWith('//') && !lines[end].startsWith('// @piece ')))) end++;
  while (end > open && !lines[end - 1].trim()) end--;
  assert(lines[end - 1] === LINE && end > open + 2 && (!screen || lines[end - 2] === '//'),
    'frame: closing divider in ' + label);
  const title = lines.findIndex(line => /^\/\/\s+メソッド一覧\s*$/.test(line));
  assert(title > open && title < end - 1,
    'frame: missing index in ' + label);
  return { open, end };
}

// [F742] 画面先頭のイベントに属する見出しを、索引の区画から分離する。
function selectLoadHeading(graph, plan, pieces, registry, lines) {
  const { entities, boundaries } = plan;
  const first = entities.findIndex(e => !e.comment);
  const owner = entities[first].id;
  const screen = graph.pieces.find(p => p.ref === 'js_file_screen_001');
  const event = lines.findIndex(line => /^  window\.addEventListener\(['"]load['"]/.test(line));
  assert(screen?.slots.loadEventPiece === owner && event > 0, 'load: screen event required');
  const note = pieces.get(entities[first - 1].id);
  let title = pieces.get(entities[first - 2].id);
  const meaning = id => graph.defs.find(d => d.id === id && d.role === 'meaning');
  if (title.ref === 'js_comment_function_001') {
    assert(meaning(title.slots.functionDescriptionRef)?.value === 'load', 'load: unexpected description');
    return 0;
  }
  const desc = meaning(note.slots.designMeaningRef);
  assert(note.ref === 'js_comment_note_001' && desc?.value === 'load' &&
    lines[event - 1] === '  //load', 'load: ambiguous note');
  const bar = '  ' + '/'.repeat(69);
  const missing = title.ref === DIVIDER;
  const start = first - (missing ? 1 : 2);
  const close = entities[start - 1].id;
  assert(pieces.get(close).ref === DIVIDER, 'load: closing divider required');
  const ref = 'js_comment_function_001', version = registry.get(ref).version;
  if (missing) {
    let serial = graph.pieces.length, id;
    do { id = 'S_P' + String(++serial).padStart(6, '0'); } while (pieces.has(id));
    title = { id, ref, version, slots: { functionDescriptionRef: desc.id } };
    graph.pieces.push(title);
    pieces.set(id, title);
    entities.splice(start, 0, { id, comment: true });
    boundaries.splice(start, 0, {});
  } else {
    assert(title.ref === 'js_comment_index_section_001' &&
      meaning(title.slots.sectionMeaningRef)?.value === 'load' &&
      lines.slice(event - 4, event - 1).join('\n') === [bar, '  //      load', bar].join('\n'),
      'load: ambiguous section');
    const divider = pieces.get(title.slots.dividerPiece);
    assert(divider && divider !== pieces.get(close), 'load: invalid section divider');
    Object.assign(title, { ref, version, slots: { functionDescriptionRef: title.slots.sectionMeaningRef } });
    graph.pieces.splice(graph.pieces.indexOf(divider), 1);
    pieces.delete(divider.id);
  }
  for (const i of [start, start + 1]) {
    boundaries[i] = { before: entities[i - 1].id, after: entities[i].id,
      ref: 'js_blank_007', version: registry.get('js_blank_007').version, count: i === start ? 2 : 0 };
  }
  const attachment = graph.composition.rules.find(r => r.ref === 'js_comment_attach_001' && r.ids[0] === owner);
  attachment.roles.leading = [title.id, note.id];
  const remove = missing ? 0 : 3;
  lines.splice(event - 1 - remove, remove, bar, '  //', '  //  load', '  //', bar);
  return 5 - remove;
}

// [V742] 既に枠を確定した製品では書式適用後の行も照合する。
function checkLoadHeading(source, end) {
  const bar = '  ' + '/'.repeat(69);
  const rows = source.toString().split(/\r?\n/);
  assert(['', '', bar, '  //', '  //  load', '  //', bar].every((line, i) => rows[end + i] === line),
    'load: expected two blank lines and a function heading');
}


// [F746] 元の大区画を前後の空行と一緒に取得する。見出しが重複する場合は推定しない。
function majorSections(lines) {
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const split = lines[i] === '  ' + LINE && lines[i + 1] === '  //' &&
      lines[i + 2] === '  //' && lines[i + 4] === '  //' && lines[i + 5] === '  //' &&
      lines[i + 6] === lines[i] && /^  \/\/  \S/.test(lines[i + 3]);
    if (!split && !/^  \/\*{15,}$/.test(lines[i])) continue;
    let end = i + 6, left = i;
    if (!split) while (end < lines.length && !lines[end].endsWith('*/')) end++;
    assert(end < lines.length, 'major: unterminated frame');
    let right = end;
    while (lines[left - 1] === '') left--;
    while (lines[right + 1] === '') right++;
    result.push({ title: lines[i + 3].replace(/^\s*(?:\*|\/\/)\s*/, ''), split,
      left, right, before: i - left, after: right - end, rows: lines.slice(i, end + 1) });
    i = end;
  }
  return result;
}

const MAJOR = 'js_comment_major_001';
const DECLARATIONS = 'class and variable';

// 先に外枠を用意し、空の区画にだけ固定の見出しを入れる。
function emptySection(title) {
  const frame = ['  /' + '*'.repeat(68), '  ' + '*'.repeat(68) + '/'];
  frame.splice(1, 0, '  *', '  *', '  *  ' + title, '  *', '  *');
  return frame;
}

function rebuildSections(model, registry, layout) {
  const { graph, spacing } = model;
  const page = require('../collection.cjs').fileKind(model) === 'js_file_screen_001';
  const lines = layout.source.split('\n');
  const byId = new Map(graph.pieces.map(p => [p.id, p]));
  const defs = new Map(graph.defs.map(d => [d.id, d]));
  const discarded = new Set(), candidates = new Set();
  const root = spacing.plans['FILE:roots'];
  const start = root.entities.findIndex(e => !e.comment) + 1;
  const pieceAt = (plan, i) => byId.get(plan.entities[i]?.id);
  const marks = layout.annotations.map(mark => ({ ...mark }));
  let changed = false;
  function replace(left, right, replacement) {
    const delta = replacement.length - (right - left + 1);
    for (const mark of marks) {
      assert(mark.line <= left || mark.line > right + 1, 'major: annotated code within section');
      if (mark.line > right + 1) mark.line += delta;
    }
    lines.splice(left, right - left + 1, ...replacement);
    changed = true;
  }
  function allocate(map, prefix) {
    let n = map.size, id;
    do { id = prefix + String(++n).padStart(6, '0'); } while (map.has(id));
    return id;
  }
  function definition(role, value) {
    const d = { id: allocate(defs, 'S_D'), role, value, scope: graph.name };
    defs.set(d.id, d);
    graph.defs.push(d);
    return d.id;
  }
  function style(kind) {
    return graph.defs.find(d => d.role === 'comment-style' && d.value.kind === kind &&
      d.value.value === 'wide')?.id || definition('comment-style', { kind, value: 'wide' });
  }
  function retire(piece) {
    discarded.add(piece.id);
    for (const value of Object.values(piece.slots)) if (defs.has(value)) candidates.add(value);
  }
  function insert(at, remove, title) {
    const replaced = root.entities.slice(at, at + remove);
    // ゼロ行で連結されていた旧7行を後続関数の付属コメントから切り離す。
    for (const rule of graph.composition.rules) {
      const leading = rule.roles?.leading;
      if (!remove || rule.ref !== 'js_comment_attach_001' || leading?.[0] !== replaced[0].id) continue;
      assert(replaced.every((e, i) => e.id === leading[i]) && leading.length > remove,
        'major: ambiguous function attachment');
      rule.roles.leading = leading.slice(remove);
    }
    for (const e of replaced) retire(byId.get(e.id));
    const id = allocate(byId, 'S_P');
    const p = { id, ref: MAJOR, version: registry.get(MAJOR).version, slots: {
      blockOpenStyleRef: style('block-open'), blockCloseStyleRef: style('block-close'),
      sectionMeaningRef: definition('meaning', title), blockContentPieceList: [] } };
    graph.pieces.push(p);
    byId.set(id, p);
    root.entities.splice(at, remove, { id, comment: true });
    const gap = (i, count) => ({ before: root.entities[i - 1].id, after: root.entities[i].id,
      ref: 'js_blank_006', version: registry.get('js_blank_006').version, count });
    root.boundaries.splice(at, remove + 1, gap(at, 4), gap(at + 1, 2));
    changed = true;
  }
  if (page) {
    for (let i = start; i + 6 < root.entities.length; i++) {
      const seq = root.entities.slice(i, i + 7).map(e => byId.get(e.id));
      if (seq.map(p => p.ref).join() !== [DIVIDER, 'js_comment_empty_001', 'js_comment_empty_001',
          'js_comment_note_001', 'js_comment_empty_001', 'js_comment_empty_001', DIVIDER].join()) continue;
      const title = defs.get(seq[3].slots.designMeaningRef).value.trim();
      assert(lines.includes('  //  ' + title), 'major: ambiguous line title');
      insert(i, 7, title);
    }
    const first = pieceAt(root, start);
    if (first.ref === 'js_comment_note_001') {
      const note = defs.get(first.slots.designMeaningRef).value;
      const i = lines.findIndex(s => s === '  //' + note);
      let j = i;
      while (lines[j - 1] === '') j--;
      assert(note.startsWith('class ->') && lines[j - 1] === '  });', 'major: ambiguous declaration start');
      insert(start, 0, DECLARATIONS);
      replace(j, i - 1, ['', '', '', '', ...emptySection(DECLARATIONS), '', '']);
    }
  }

  const sections = majorSections(lines);
  const owners = [];
  for (const plan of Object.values(spacing.plans)) {
    plan.entities.forEach((e, i) => {
      const piece = byId.get(e.id);
      if (piece.ref === MAJOR) owners.push({ piece, plan, i });
    });
  }
  assert(owners.length === sections.length, 'major: unbound section');
  for (let n = sections.length - 1; n >= 0; n--) {
    const section = sections[n], { piece, plan, i } = owners[n];
    const slots = piece.slots;
    let title = defs.get(slots.sectionMeaningRef).value;
    assert(title === section.title, 'major: wrong section order');
    // 次の大分類まで本文も説明もない見出しは、空の区画を作らない。
    if (!slots.blockContentPieceList.length && pieceAt(plan, i + 1)?.ref === MAJOR) {
      assert(section.rows.length === 7 && plan.boundaries[i].count === 4, 'major: empty frame');
      retire(piece);
      plan.entities.splice(i, 1);
      plan.boundaries.splice(i + 1, 1);
      plan.boundaries[i].after = plan.entities[i].id;
      replace(section.left, section.right, Array(plan.boundaries[i].count).fill(''));
      continue;
    }
    if (page && i === start && plan === root && title === 'variable') {
      candidates.add(slots.sectionMeaningRef);
      title = DECLARATIONS;
      slots.sectionMeaningRef = definition('meaning', title);
      changed = true;
    }
    const children = slots.blockContentPieceList.map(id => byId.get(id));
    const decoration = children.length === 3 && children[0].ref === 'js_comment_empty_001' &&
      children[1].ref === 'js_comment_empty_001' && children[2].ref === 'js_comment_content_001';
    if (decoration) {
      const note = byId.get(children[2].slots.registeredCommentContentPiece);
      assert(note.ref === 'js_comment_note_001' && /^\*{15,}$/.test(defs.get(note.slots.designMeaningRef).value)
        && section.rows.slice(4, -1).every(s => /^ *\* *(?:\*+)?$/.test(s)), 'major: preserve non-decoration');
      for (const child of [...children, note]) retire(child);
      slots.blockContentPieceList = [];
      changed = true;
    }
    if (slots.blockContentPieceList.length || (!page && !decoration)) continue;
    const rows = emptySection(title);
    const before = plan.boundaries[i].count;
    const after = plan.boundaries[i + 1].count;
    const output = [...Array(before).fill(''), ...rows, ...Array(after).fill('')];
    if (output.join('\n') !== lines.slice(section.left, section.right + 1).join('\n'))
      replace(section.left, section.right, output);
  }
  if (!changed) return layout;
  graph.pieces = graph.pieces.filter(p => !discarded.has(p.id));
  // 共有の定義を残し、今回参照を外したものに限って整理する。
  const refs = new Set();
  const rules = graph.composition.rules.filter(rule => rule.ref !== 'js_layout_source_format_001');
  const composition = { ...graph.composition, rules };
  JSON.stringify({ ...model, graph: { ...graph, composition, defs: [] } }, (key, value) => {
    if (typeof value === 'string') refs.add(value);
    return value;
  });
  for (const id of discarded) assert(!refs.has(id), 'major: shared piece ' + id);
  graph.defs = graph.defs.filter(d => !candidates.has(d.id) || refs.has(d.id));
  return { history: layout.history, original: layout.original, source: lines.join('\n'), annotations: marks, changed };
}

// [V746] 書式の復元で大区画が壊れていないことを最終出力から検査する。
function checkSections(model, output) {
  const sections = majorSections(output.toString().split(/\r?\n/));
  const pieces = new Map(model.graph.pieces.map(p => [p.id, p]));
  const defs = new Map(model.graph.defs.map(d => [d.id, d.value]));
  if (require('../collection.cjs').fileKind(model) === 'js_file_class_001') {
    const lines = output.toString().split(/\r?\n/);
    const at = lines.findIndex(line => /^class \w+ .*{$/.test(line));
    const plan = Object.entries(model.spacing.plans).find(([key]) => key.endsWith(':classMemberPieceList'))?.[1];
    const item = pieces.get(plan?.entities[0]?.id);
    if (at >= 0 && item) {
      assert(lines[at + 3]?.trim() !== LINE && pieces.get(item.slots.dividerPiece)?.ref !== DIVIDER,
        'class: header divider left inside class');
      const title = defs.get(item.slots.functionDescriptionRef);
      if (item.ref === 'js_comment_function_001' && /^(?:private *)?変数$/.test(title)) {
        const bar = '  ' + '/'.repeat(80);
        const expected = ['', '', bar, '  //', '  //  ' + title, '  //', bar];
        assert(expected.every((s, i) => lines[at + 1 + i] === s), 'class: split variable heading');
      }
      const header = model.graph.composition.rules.find(r => r.ref === 'js_comment_header_002');
      const last = pieces.get(header?.ids.at(-1));
      if (last?.ref === 'js_comment_index_section_001') {
        const note = '//      ' + defs.get(last.slots.sectionMeaningRef);
        const close = lines.lastIndexOf(LINE, at);
        assert(lines[close - 2] === LINE && lines[close - 1] === note &&
          lines.filter(s => s === note).length === 1, 'class: misplaced class description');
      }
    }
  }
  const owners = Object.values(model.spacing.plans).flatMap(plan =>
    plan.entities.map(e => pieces.get(e.id)).filter(p => p.ref === MAJOR));
  assert(owners.length === sections.length, 'major: section count mismatch');
  const page = require('../collection.cjs').fileKind(model) === 'js_file_screen_001';
  if (page) {
    const roots = model.spacing.plans['FILE:roots'].entities;
    const item = roots[roots.findIndex(e => !e.comment) + 1];
    assert(item?.id === owners[0]?.id && sections[0]?.title === DECLARATIONS &&
      sections[0].before === 4 && sections[0].after === 2, 'major: declaration section required');
  }
  for (const [i, section] of sections.entries()) {
    const { sectionMeaningRef, blockContentPieceList } = owners[i].slots;
    assert(!section.split && section.title === defs.get(sectionMeaningRef), 'major: unexpected title');
    assert(!section.rows.some(row => /^ *\* \*{15,}$/.test(row)), 'major: nested divider');
    if (page && blockContentPieceList.length === 0)
      assert(section.rows.join('\n') === emptySection(section.title).join('\n'), 'major: screen frame');
  }
}

// [F756] 旧正本でクラス内に残った終了線と設計IDを、先頭枠の末尾に戻す。
function restoreClassHeading(model, registry) {
  const { graph, spacing, comments } = model;
  const plans = Object.entries(spacing.plans).filter(([key]) => key.endsWith(':classMemberPieceList'));
  if (!plans.length) return;
  const pm = new Map(graph.pieces.map(p => [p.id, p]));
  const dm = new Map(graph.defs.map(d => [d.id, d]));
  for (const [key, plan] of plans) {
    const [section, upper, note, lower, end] = plan.entities.slice(0, 5).map(e => pm.get(e.id));
    if (section?.ref !== 'js_comment_section_001' || pm.get(section.slots.dividerPiece)?.ref !== DIVIDER) continue;
    const description = dm.get(section.slots.sectionMeaningRef)?.value;
    if (!/^\[[LF]\d+\] .+クラス$/.test(description)) continue;
    const title = dm.get(note?.slots.designMeaningRef);
    assert(upper?.ref === 'js_comment_empty_001' && lower?.ref === upper.ref &&
      note?.ref === 'js_comment_note_001' && title?.value.trim() === 'private 変数' &&
      end?.ref === 'js_comment_divider_002', 'class: incomplete private heading');
    const rules = graph.composition.rules;
    const header = rules.find(r => r.ref === 'js_comment_header_002');
    const close = pm.get(header.ids.at(-1));
    assert(close.ref === DIVIDER, 'class: unexpected header end');
    const layout = rules.find(r => r.ref === 'js_layout_source_format_001');
    const old = layout.roles;
    const fmt = require('../source-format.cjs');
    const render = require('../render-graph.cjs');
    const canonical = () => render(graph, registry, comments, spacing, false);
    const lines = fmt.renderSourceFormat(model, canonical(), { annotate: false }).split('\n');
    const owner = key.split(':')[0];
    const at = old.annotations.find(mark => mark.ids.includes(owner)).line - 1;
    const bar = '  ' + '/'.repeat(80);
    const expected = ['', '', '  ' + LINE, '  //  ' + description, '', '', bar, '',
      '  //', '  //  ' + title.value.trim(), '  //', bar];
    assert(lines[at - 1] === LINE && /^class /.test(lines[at]) &&
      expected.every((s, i) => lines[at + 1 + i] === s), 'class: header boundary mismatch');

    // 末尾のIDを保てば、ファイルの配置計画とクラスへの所属も変わらない。
    close.ref = 'js_comment_index_section_001';
    close.version = registry.get(close.ref).version;
    close.slots = section.slots;
    assert(!graph.pieces.some(p => p !== note && Object.values(p.slots).flat().includes(title.id)),
      'class: shared private heading definition');
    title.value = title.value.trim();
    section.ref = 'js_comment_function_001';
    section.version = registry.get(section.ref).version;
    section.slots = { functionDescriptionRef: title.id };
    const removed = new Set([upper.id, note.id, lower.id, end.id]);
    graph.pieces = graph.pieces.filter(p => !removed.has(p.id));
    plan.entities.splice(1, 4);
    plan.boundaries.splice(1, 4);
    Object.assign(plan.boundaries[0], { ref: 'js_blank_007', version: registry.get('js_blank_007').version, count: 2 });
    plan.boundaries[1].before = section.id;

    const replacement = ['', '', bar, '  //', '  //  ' + title.value, '  //', bar];
    lines.splice(at + 1, expected.length, ...replacement);
    lines.splice(at, 0, '//      ' + description, LINE);
    const shift = replacement.length - expected.length;
    const marks = old.annotations.map(mark => ({ ...mark,
      line: mark.line + (mark.line > at ? 2 : 0) + (mark.line > at + 1 ? shift : 0) }));
    layout.roles = fmt.createFormat(model, lines.join('\n'), canonical(), marks, old.sourcePath);
    layout.roles.sourceCommit = old.sourceCommit;
    layout.roles.uncommentedConditions = old.uncommentedConditions;
  }
}

module.exports = { restoreClassHeading, checkSections, rebuildSections, checkLoadHeading, selectLoadHeading, LINE, assembleFrame, framePrefix, checkProductFrame };
