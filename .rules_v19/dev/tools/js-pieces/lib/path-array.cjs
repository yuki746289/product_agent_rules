'use strict';

const { assert } = require('./io.cjs');
const REF = 'js_layout_array_001';
const VERSION = 'draft-1';
const cleanText = value => typeof value === 'string' && value.length > 0
  && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value);

function validatePathArrays(model, registry, pieces, definitions, edges) {
  const owners = new Set();
  for (const rule of model.graph.composition.rules) {
    if (rule.ref !== REF && rule.roles?.selection !== 'aligned-path-array') continue;
    assert(rule.ref === REF && rule.version === VERSION && registry.get(REF)?.version === VERSION, 'path array reference mismatch');
    assert(rule.ids.length === 1 && !owners.has(rule.ids[0]), 'path array owner must be unique');
    const owner = pieces.get(rule.ids[0]), roles = rule.roles;
    owners.add(owner.id);
    assert(owner.ref === 'js_expr_array_001', 'path array requires an array expression');
    assert(roles && Object.keys(roles).sort().join(',') === 'entries,selection'
      && roles.selection === 'aligned-path-array' && Array.isArray(roles.entries), 'invalid path array roles');
    assert(!(model.comments.tails[owner.id + ':elementPieceList'] || []).length
      && !model.spacing.plans[owner.id + ':elementPieceList'], 'path array owns its internal layout');
    assert(!model.graph.composition.rules.some(other => other !== rule && other.ids.includes(owner.id)
      && (/^js_list_/.test(other.ref) || other.ref === REF)), 'conflicting path array layout');
    const seen = new Set(), enabled = [];
    for (const entry of roles.entries) {
      assert(entry && Object.keys(entry).sort().join(',') === 'enabled,item'
        && typeof entry.enabled === 'boolean' && !seen.has(entry.item), 'invalid or duplicate path array entry');
      seen.add(entry.item);
      const item = pieces.get(entry.item), definition = definitions.get(item?.slots.literalDataRef);
      assert(item?.ref === 'js_value_literal_001' && definition?.role === 'literal'
        && cleanText(definition.value) && definition.value.trim() === definition.value
        && !definition.value.includes('\\'), 'path array requires an unpadded single-line slash path');
      const inline = model.comments.inline[entry.item] || [];
      assert(inline.length === 1, 'path array entry requires one description');
      const comment = pieces.get(inline[0]), prefix = definitions.get(comment?.slots.notePrefixStyleRef);
      assert(comment?.ref === 'js_comment_note_001' && prefix?.role === 'comment-style'
        && prefix.value.kind === 'line-prefix' && prefix.value.value === 0
        && cleanText(definitions.get(comment.slots.designMeaningRef)?.value), 'path array description must be a plain registered note');
      for (const id of model.comments.leading[entry.item] || []) {
        const note = pieces.get(id), style = definitions.get(note?.slots.notePrefixStyleRef);
        assert(note?.ref === 'js_comment_note_001' && style?.value.kind === 'line-prefix'
          && [0, 1].includes(style.value.value) && cleanText(definitions.get(note.slots.designMeaningRef)?.value), 'path array heading must be a plain registered note');
      }
      if (!entry.enabled) {
        assert(!owner.slots.elementPieceList.includes(entry.item), 'disabled path is executable');
        assert(!model.graph.roots.includes(entry.item)
          && !model.graph.pieces.some(piece => Object.values(piece.slots).flat().includes(entry.item))
          && !model.graph.composition.rules.some(other => other !== rule && other.ids.includes(entry.item))
          && !Object.values(model.spacing.plans).some(plan => plan.entities.some(entity => entity.id === entry.item)), 'disabled path is connected outside its layout');
      } else enabled.push(entry.item);
      edges.get(owner.id).add(entry.item);
    }
    assert(JSON.stringify(enabled) === JSON.stringify(owner.slots.elementPieceList), 'path array enabled order mismatch');
  }
}

// Same display-cell policy as the alignment reference: ASCII 1, wide characters 2, combining marks 0.
function displayWidth(text) {
  let width = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    if (/\p{Mark}/u.test(char) || code === 0x200d || code === 0xfe0f) continue;
    width += code >= 0x1100 && (code <= 0x115f || code === 0x2329 || code === 0x232a
      || code >= 0x2e80 && code <= 0xa4cf && code !== 0x303f
      || code >= 0xac00 && code <= 0xd7a3 || code >= 0xf900 && code <= 0xfaff
      || code >= 0xfe10 && code <= 0xfe19 || code >= 0xfe30 && code <= 0xfe6f
      || code >= 0xff01 && code <= 0xff60 || code >= 0xffe0 && code <= 0xffe6
      || code >= 0x1f300 && code <= 0x1faff || code >= 0x20000 && code <= 0x3fffd) ? 2 : 1;
  }
  return width;
}

function createPathArrayLayout(graph, pieces, definitions, comments) {
  const rules = new Map(graph.composition.rules.filter(rule => rule.ref === REF).map(rule => [rule.ids[0], rule]));
  const pending = [], groups = [];
  function render(owner, renderPiece) {
    const rule = rules.get(owner);
    if (!rule) return null;
    const group = [], rows = [];
    let activeCount = 0;
    groups.push(group);
    for (const entry of rule.roles.entries) {
      for (const id of comments.leading[entry.item] || []) rows.push(renderPiece(id, true));
      const piece = pieces.get(entry.item), note = pieces.get(comments.inline[entry.item][0]);
      const description = definitions.get(note.slots.designMeaningRef).value;
      const value = JSON.stringify(definitions.get(piece.slots.literalDataRef).value);
      const row = { enabled: entry.enabled, prefix: entry.enabled ? (activeCount++ ? ', ' : '') : ', ', value, description };
      const index = pending.push(row) - 1;
      group.push(row);
      rows.push('\u0002' + index + '\u0003');
    }
    return rows.join('\n');
  }
  function finish(code) {
    const lines = code.split('\n'), replacements = new Map();
    for (const line of lines) {
      const match = line.match(/^( *)\u0002(\d+)\u0003$/);
      if (!match) continue;
      const row = pending[Number(match[2])];
      assert(row && !replacements.has(row), 'path array layout marker mismatch');
      const indent = match[1].length;
      assert(indent >= 2, 'path array needs its normal two-space element indent');
      const prefix = row.enabled ? match[1] : '//' + ' '.repeat(indent - 2);
      replacements.set(row, prefix + row.prefix + row.value);
    }
    for (const group of groups) {
      if (!group.some(row => replacements.has(row))) continue;
      assert(group.every(row => replacements.has(row)), 'path array layout marker was lost');
      const width = Math.max(0, ...group.map(row => displayWidth(replacements.get(row)))) + 2;
      for (const row of group) {
        const text = replacements.get(row);
        replacements.set(row, text + ' '.repeat(width - displayWidth(text)) + '//' + row.description);
      }
    }
    return lines.map(line => {
      const match = line.match(/^( *)\u0002(\d+)\u0003$/);
      return match ? replacements.get(pending[Number(match[2])]) : line;
    }).join('\n');
  }
  return { render, finish };
}

module.exports = { REF, VERSION, validatePathArrays, createPathArrayLayout, displayWidth };
