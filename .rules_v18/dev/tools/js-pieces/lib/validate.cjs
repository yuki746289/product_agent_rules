'use strict';

const { assert } = require('./io.cjs');
const capabilities = require('../data/capabilities.json');
const { validateDocumentation } = require('./documentation.cjs');

const object = item => item !== null && typeof item === 'object' && !Array.isArray(item);
const identifier = /^#?[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u;
const roles = new Set(['identifier', 'private', 'literal', 'comment-style', 'date', 'meaning', 'design-ids', 'hex-mask', 'regex-pattern', 'regex-flags', 'style', 'statement-boundary']);
const blankCounts = {
  js_blank_001: [0], js_blank_002: [0], js_blank_003: [0], js_blank_004: [1],
  js_blank_005: [0, 1, 2], js_blank_006: [2, 4], js_blank_007: [0, 2], js_blank_008: [0],
  js_blank_009: [0], js_blank_010: [0], js_blank_011: [0], js_blank_012: [1],
  js_blank_013: [0], js_blank_014: [1], js_blank_015: [1], js_blank_016: [0],
  js_blank_017: [0], js_blank_018: [0, 1, 2], js_blank_101: [0], js_blank_102: [0],
  js_blank_103: [0], js_blank_104: [0], js_blank_105: [0], js_blank_106: [0], js_blank_107: [0]
};

function keys(value, required, optional = [], label = 'object') {
  assert(object(value), label + ': expected object');
  assert(required.every(key => Object.hasOwn(value, key)), label + ': missing field');
  assert(Object.keys(value).every(key => [...required, ...optional].includes(key)), label + ': unknown field');
}

function validateModel(model, registry) {
  keys(model, ['format', 'formatVersion', 'language', 'target', 'references', 'graph', 'comments', 'spacing'], ['documentation'], 'model');
  assert(model.format === 'js-pieces' && model.formatVersion === '1.0' && model.language === 'javascript', 'unsupported model format');
  keys(model.target, ['path', 'encoding', 'lineEnding', 'finalNewline'], [], 'target');
  assert(typeof model.target.path === 'string' && !/^(?:[A-Za-z]:|[\/\\])/.test(model.target.path) && !model.target.path.split(/[\/\\]/).includes('..') && model.target.path.endsWith('.js'), 'invalid target path');
  assert(model.target.encoding === 'utf-8' && ['LF', 'CRLF'].includes(model.target.lineEnding) && typeof model.target.finalNewline === 'boolean', 'unsupported target encoding or newlines');
  keys(model.references, ['manifestPath', 'manifestSha256'], [], 'references');
  assert(capabilities.collections[model.references.manifestPath] === model.references.manifestSha256, 'unsupported reference collection; register and test it first');
  const graph = model.graph;
  keys(graph, ['name', 'defs', 'pieces', 'roots', 'composition', 'inlineParameters', 'branchConnections', 'alignment'], [], 'graph');
  assert(typeof graph.name === 'string' && !/[\r\n]/.test(graph.name), 'invalid graph name');
  for (const field of ['defs', 'pieces', 'roots', 'inlineParameters', 'branchConnections']) assert(Array.isArray(graph[field]), 'invalid graph list ' + field);
  const definitions = new Map();
  for (const definition of graph.defs) {
    keys(definition, ['id', 'role', 'value'], ['type', 'description', 'scope', 'binding', 'namingCase', 'contract'], 'definition');
    assert(typeof definition.id === 'string' && /^[A-Za-z]\w*$/.test(definition.id) && !definitions.has(definition.id), 'duplicate or invalid definition ID');
    assert(roles.has(definition.role), 'unsupported definition role ' + definition.role);
    if (['identifier', 'private'].includes(definition.role)) assert(typeof definition.value === 'string' && identifier.test(definition.value), 'invalid identifier ' + definition.id);
    if (definition.role === 'private') assert(definition.value.startsWith('#'), 'private identifier missing #');
    if (['meaning', 'date', 'style', 'statement-boundary', 'regex-pattern', 'regex-flags'].includes(definition.role)) assert(typeof definition.value === 'string', 'definition must contain text ' + definition.id);
    if (['meaning', 'date'].includes(definition.role)) assert(!/[\r\n\u2028\u2029]/.test(definition.value), 'multiline comment input is not registered: ' + definition.id);
    if (definition.description !== undefined && definition.description !== null) assert(typeof definition.description === 'string' && !/[\r\n\u2028\u2029]/.test(definition.description), 'invalid definition description');
    if (definition.role === 'style') assert(definition.value === '//', 'unsupported style token');
    if (definition.role === 'statement-boundary') assert(definition.value === '', 'unsupported statement boundary');
    if (definition.role === 'regex-flags') assert(/^[dgimsuvy]*$/.test(definition.value) && new Set(definition.value).size === definition.value.length, 'invalid regex flags');
    if (definition.role === 'comment-style') {
      keys(definition.value, ['value'], ['kind'], 'comment style');
      if (['block-open', 'block-close'].includes(definition.value.kind)) assert(['standard', 'wide'].includes(definition.value.value), 'invalid block comment style');
      else assert([undefined, 'line-prefix', 'disabled-prefix', 'note-prefix', 'field-prefix'].includes(definition.value.kind) && Number.isInteger(definition.value.value) && definition.value.value >= 0 && definition.value.value <= 80, 'invalid line comment style');
    }
    if (definition.role === 'design-ids') assert(Array.isArray(definition.value) && definition.value.every(id => typeof id === 'string' && /^\[[A-Za-z]\d+\]$/.test(id)), 'invalid design ID list');
    if (definition.role === 'hex-mask') {
      keys(definition.value, ['value', 'bits'], [], 'hex mask');
      assert(Number.isSafeInteger(definition.value.value) && definition.value.value >= 0 && [8, 16, 32].includes(definition.value.bits) && definition.value.value < 2 ** definition.value.bits, 'invalid hexadecimal mask');
    }
    definitions.set(definition.id, definition);
  }
  const pieces = new Map();
  const requireReference = (ref, version) => {
    assert(registry.has(ref) && registry.get(ref).version === version, 'reference ID/version mismatch: ' + ref + '@' + version);
  };
  for (const piece of graph.pieces) {
    keys(piece, ['id', 'ref', 'version', 'slots'], ['continuation'], 'piece');
    assert(typeof piece.id === 'string' && /^[A-Za-z]\w*$/.test(piece.id) && !pieces.has(piece.id) && !definitions.has(piece.id), 'duplicate or invalid piece ID');
    requireReference(piece.ref, piece.version);
    assert(object(piece.slots), 'invalid slots');
    pieces.set(piece.id, piece);
  }
  const pieceId = id => assert(pieces.has(id), 'missing piece ID: ' + id);
  const commentId = id => { pieceId(id); assert(pieces.get(id).ref.startsWith('js_comment_'), 'not a comment piece: ' + id); };
  const edges = new Map([...pieces.keys()].map(id => [id, new Set()]));
  for (const piece of pieces.values()) {
    const contract = capabilities.contracts[piece.ref + '@' + piece.version];
    const signature = Object.keys(piece.slots).sort().join(',');
    assert(contract && Object.hasOwn(contract.variants, signature), 'unsupported slots: ' + piece.ref + ':' + signature);
    for (const [slot, value] of Object.entries(piece.slots)) {
      const type = contract.variants[signature][slot];
      assert(Array.isArray(value) === type.array, 'slot array type: ' + piece.id + ':' + slot);
      if (Array.isArray(value) && /^js_condition_and_/.test(piece.ref)) assert(value.length >= 2, 'AND requires multiple conditions');
      for (const id of Array.isArray(value) ? value : [value]) {
        if (id === null) assert(type.nullable, 'null not allowed in slot');
        else if (pieces.has(id)) {
          assert(type.pieces.includes(pieces.get(id).ref), 'slot child kind: ' + piece.id + ':' + slot);
          edges.get(piece.id).add(id);
        } else if (definitions.has(id)) assert(type.roles.includes(definitions.get(id).role), 'slot definition role: ' + piece.id + ':' + slot);
        else assert(type.fixed.includes(id), 'unresolved or invalid slot: ' + piece.id + ':' + slot);
      }
    }
    if (piece.ref === 'js_declaration_item_001' && Object.hasOwn(piece.slots, 'initializerPresent')) assert(Boolean(piece.slots.initializerPiece) === Boolean(piece.slots.initializerPresent), 'initializer presence mismatch');
    if (piece.continuation !== undefined) {
      assert(Array.isArray(piece.continuation), 'invalid continuation');
      for (const id of piece.continuation) { pieceId(id); edges.get(piece.id).add(id); }
    }
  }
  assert(graph.roots.length > 0 && new Set(graph.roots).size === graph.roots.length, 'invalid roots');
  graph.roots.forEach(pieceId);
  graph.inlineParameters.forEach(pieceId);
  keys(model.comments, ['leading', 'inline', 'tails'], [], 'comments');
  const ownerPiece = (owner, allowLegacyBody = false) => {
    const split = owner.indexOf(':');
    const id = split < 0 ? owner : owner.slice(0, split);
    pieceId(id);
    if (split >= 0) {
      const slot = owner.slice(split + 1);
      const body = pieces.get(pieces.get(id).slots.branchPiece);
      const legacyBody = allowLegacyBody && /\/1\.[02]\/reference_manifest\.json$/.test(model.references.manifestPath) && body?.ref === 'js_block_001' && Object.hasOwn(body.slots, slot);
      assert(Object.hasOwn(pieces.get(id).slots, slot) || slot === 'leading' || legacyBody, 'unknown owner slot: ' + owner);
    }
    return id;
  };
  for (const table of Object.values(model.comments)) {
    assert(object(table), 'invalid comment ownership table');
    for (const [owner, ids] of Object.entries(table)) {
      const parent = ownerPiece(owner);
      assert(Array.isArray(ids), 'invalid owned comment list');
      for (const id of ids) { commentId(id); edges.get(parent).add(id); }
    }
  }
  keys(model.spacing, ['plans'], [], 'spacing');
  assert(object(model.spacing.plans) && model.spacing.plans['FILE:roots'], 'missing file layout');
  for (const [owner, plan] of Object.entries(model.spacing.plans)) {
    const parent = owner === 'FILE:roots' ? null : ownerPiece(owner);
    keys(plan, ['entities', 'boundaries'], ['kind', 'fixed'], 'spacing plan');
    if (plan.kind !== undefined) assert(typeof plan.kind === 'string', 'invalid layout kind');
    if (plan.fixed !== undefined && plan.fixed !== null) assert(['js_blank_008', 'js_blank_107', 'js_blank_101', 'js_blank_011', 'js_blank_010'].includes(plan.fixed) && registry.has(plan.fixed) && plan.boundaries.every(boundary => boundary.count === 0), 'fixed layout count mismatch');
    assert(Array.isArray(plan.entities) && Array.isArray(plan.boundaries) && plan.boundaries.length === plan.entities.length + 1, 'N+1 boundary count: ' + owner);
    if (plan.entities.length === 0 && !owner.endsWith(':leading')) assert(plan.boundaries[0].count === 0, 'empty layout must have zero blank lines');
    assert(new Set(plan.entities.map(entity => entity.id)).size === plan.entities.length, 'duplicate layout entity: ' + owner);
    if (parent && !owner.endsWith(':leading')) {
      const input = pieces.get(parent).slots[owner.slice(owner.indexOf(':') + 1)];
      assert(Array.isArray(input) && JSON.stringify(input) === JSON.stringify(plan.entities.filter(entity => !entity.comment).map(entity => entity.id)), 'layout/input order mismatch: ' + owner);
    }
    for (const entity of plan.entities) {
      keys(entity, ['id', 'comment'], ['leading'], 'layout entity');
      pieceId(entity.id);
      assert(typeof entity.comment === 'boolean' && (entity.leading === undefined || typeof entity.leading === 'boolean'), 'invalid layout flags');
      if (entity.comment) commentId(entity.id);
      if (parent) edges.get(parent).add(entity.id);
    }
    plan.boundaries.forEach((boundary, index) => {
      keys(boundary, ['before', 'after', 'ref', 'version', 'count'], [], 'boundary');
      const legacy = /\/1\.[02]\/reference_manifest\.json$/.test(model.references.manifestPath);
      const before = legacy && index === 0 && boundary.before === 'START' ? null : boundary.before;
      const after = legacy && index === plan.entities.length && boundary.after === 'END' ? null : boundary.after;
      assert(before === (index ? plan.entities[index - 1].id : null) && after === (index < plan.entities.length ? plan.entities[index].id : null), 'boundary endpoint mismatch: ' + owner);
      requireReference(boundary.ref, boundary.version);
      assert(/^js_blank_/.test(boundary.ref) && Number.isInteger(boundary.count) && boundary.count >= 0 && boundary.count <= 16, 'invalid blank boundary');
      assert(blankCounts[boundary.ref]?.includes(boundary.count), 'blank count outside registered rule: ' + boundary.ref);
    });
  }
  keys(graph.composition, ['rules', 'decompositions'], [], 'composition');
  assert(Array.isArray(graph.composition.rules) && Array.isArray(graph.composition.decompositions), 'invalid composition');
  for (const rule of graph.composition.rules) {
    keys(rule, ['ref', 'version', 'ids'], ['roles'], 'composition rule');
    requireReference(rule.ref, rule.version);
    assert(Array.isArray(rule.ids), 'invalid composition IDs');
    rule.ids.forEach(pieceId);
  }
  for (const decomposition of graph.composition.decompositions) {
    keys(decomposition, ['id', 'roots', 'roles'], [], 'decomposition');
    pieceId(decomposition.id);
    assert(['js_comment_attach_001', 'js_if_012', 'js_event_load_001', 'js_if_003'].includes(pieces.get(decomposition.id).ref), 'unsupported decomposition kind');
    assert(Array.isArray(decomposition.roots) && decomposition.roots.length > 0, 'invalid decomposition roots');
    decomposition.roots.forEach(pieceId);
    for (const root of decomposition.roots) edges.get(decomposition.id).add(root);
  }
  for (const connection of graph.branchConnections) {
    keys(connection, ['previous', 'next', 'comments', 'space'], ['output', 'headingOwner', 'headingOutput'], 'branch connection');
    pieceId(connection.previous);
    pieceId(connection.next);
    const connected = [...pieces.values()].some(owner => {
      const index = (owner.continuation || []).indexOf(connection.next);
      if (index < 0) return false;
      const previous = pieces.get(index ? owner.continuation[index - 1] : owner.id);
      return [previous.id, previous.slots.branchPiece, previous.slots.statementPiece].includes(connection.previous);
    });
    assert(connected, 'branch not connected to previous');
    assert(Array.isArray(connection.comments) && [0, 1].includes(connection.space), 'invalid branch layout');
    connection.comments.forEach(commentId);
    if (connection.output) {
      const unusedLegacyOutput = connection.comments.length === 0 && /\/1\.[02]\/reference_manifest\.json$/.test(model.references.manifestPath) && connection.output === connection.previous + ':statementPieceList';
      if (!unusedLegacyOutput) ownerPiece(connection.output, true);
    }
    if (connection.headingOwner !== undefined || connection.headingOutput !== undefined) {
      assert(connection.headingOwner === connection.next, 'branch heading owner mismatch');
      keys(connection.headingOutput, ['owner', 'slot', 'position'], [], 'heading output');
      assert(connection.headingOutput.owner === connection.previous && connection.headingOutput.slot === 'branchConnection' && connection.headingOutput.position === 'beforeClosingBrace', 'branch heading position mismatch');
    }
  }
  keys(graph.alignment, ['groups', 'assignment', 'call', 'argument', 'subscript'], [], 'alignment');
  assert(Array.isArray(graph.alignment.groups), 'invalid alignment groups');
  for (const group of graph.alignment.groups) {
    keys(group, ['ref', 'ids'], ['version', 'owner', 'width', 'widths'], 'alignment group');
    assert(Array.isArray(group.ids), 'invalid alignment group');
    const legacy = /\/1\.[02]\/reference_manifest\.json$/.test(model.references.manifestPath);
    assert(group.version !== undefined || legacy, 'alignment version missing');
    requireReference(group.ref, group.version || registry.get(group.ref)?.version);
    group.ids.forEach(pieceId);
    if (group.owner && group.owner !== 'FILE') ownerPiece(group.owner, true);
  }
  for (const kind of ['assignment', 'call', 'argument', 'subscript']) {
    assert(object(graph.alignment[kind]), 'invalid alignment map');
    for (const [id, widths] of Object.entries(graph.alignment[kind])) {
      pieceId(id);
      keys(widths, [{ assignment: 'leftWidth', call: 'calleeWidth', argument: 'widths', subscript: 'indexWidth' }[kind]], [], 'alignment widths');
      for (const value of Object.values(widths)) assert((Array.isArray(value) ? value : [value]).every(width => Number.isInteger(width) && width >= 0 && width <= 10000), 'invalid alignment width');
    }
  }
  const visited = new Set();
  const active = new Set();
  function visit(id, depth = 0) {
    assert(!active.has(id), 'piece cycle: ' + id);
    assert(depth < 512, 'piece depth limit');
    if (visited.has(id)) return;
    active.add(id);
    for (const child of edges.get(id)) visit(child, depth + 1);
    active.delete(id);
    visited.add(id);
  }
  for (const id of pieces.keys()) visit(id);
  function reachable(seeds) {
    const found = new Set();
    const queue = [...seeds];
    while (queue.length) {
      const id = queue.pop();
      if (found.has(id)) continue;
      found.add(id);
      for (const child of edges.get(id)) queue.push(child);
    }
    return found;
  }
  const fromRoots = reachable(graph.roots);
  const fileEntities = model.spacing.plans['FILE:roots'].entities;
  for (const entity of fileEntities.filter(entity => !entity.comment)) assert(fromRoots.has(entity.id), 'file output not linked to roots: ' + entity.id);
  const fromOutput = reachable(fileEntities.map(entity => entity.id));
  let changed = true;
  while (changed) {
    changed = false;
    for (const decomposition of graph.composition.decompositions) {
      if (!fromOutput.has(decomposition.id) && decomposition.roots.every(id => fromOutput.has(id))) {
        for (const id of reachable([decomposition.id])) fromOutput.add(id);
        changed = true;
      }
    }
    for (const piece of pieces.values()) {
      if (!piece.ref.startsWith('js_file_') || fromOutput.has(piece.id)) continue;
      const children = [...edges.get(piece.id)];
      if (children.length > 0 && children.every(id => fromOutput.has(id))) { fromOutput.add(piece.id); changed = true; }
    }
  }
  for (const id of graph.roots) assert(fromOutput.has(id), 'root is absent from file output: ' + id);
  for (const piece of pieces.values()) if (/^(?:js_statement_|js_class_|js_constructor_|js_method_|js_field_|js_return_|js_loop_|js_try_|js_throw_|js_if_)/.test(piece.ref)) assert(fromOutput.has(piece.id), 'unconnected executable piece: ' + piece.id);
  validateDocumentation(model);
  return { pieces: pieces.size, definitions: definitions.size, roots: graph.roots.length };
}

module.exports = { validateModel, keys };
