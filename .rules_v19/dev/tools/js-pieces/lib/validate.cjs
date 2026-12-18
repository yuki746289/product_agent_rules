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
  js_blank_017: [0], js_blank_018: [0, 1, 2], js_blank_108: [0], js_blank_101: [0], js_blank_102: [0],
  js_blank_103: [0], js_blank_104: [0], js_blank_105: [0], js_blank_106: [0], js_blank_107: [0],
  js_blank_source_001: [3], js_blank_source_002: [5], js_blank_source_003: [6]
};

function keys(value, required, optional = [], label = 'object') {
  assert(object(value), label + ': expected object');
  assert(required.every(key => Object.hasOwn(value, key)), label + ': missing field');
  assert(Object.keys(value).every(key => [...required, ...optional].includes(key)), label + ': unknown field');
}

// [F602][L011][I060][I061][O033] 新採用集合と履歴専用契約を検証 [V011] historicalFormat
function validateModel(model, registry) {
  // v18以前の採用集合は当時の入力契約・描画を維持する。
  if (require('./collection.cjs').isPrior(model)) return require('./v18-validate.cjs').validateModel(...arguments);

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
    if(piece.ref==='js_comment_header_001')for(const id of Object.values(piece.slots))assert(!String(definitions.get(id)?.value).includes('*/'),'block header contains a closing delimiter');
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
  for(const heading of graph.pieces.filter(x=>x.ref==='js_comment_function_002')) {
    assert(heading.slots.supplementContentPieceList.length>0,'supplemented function heading requires a supplement');
    for(const id of heading.slots.supplementContentPieceList) {
      const wrapper=pieces.get(id),child=pieces.get(wrapper.slots.registeredCommentContentPiece);
      assert(['js_comment_parameter_001','js_comment_note_001'].includes(child.ref),'function supplement must be a parameter or a note');
      const prefix=child.slots.parameterPrefixStyleRef || child.slots.notePrefixStyleRef;
      assert(definitions.get(prefix)?.value?.value===4,'function supplement requires the information prefix');
    }
  }
  for (const header of graph.pieces.filter(piece => piece.ref === 'js_comment_source_header_001')) {
    assert(header.slots.rowPieceList.length > 0, 'source header requires rows');
    let previous;
    for (const id of header.slots.rowPieceList) {
      const row = pieces.get(id);
      for (const [key, value] of Object.entries(row.slots)) {
        const definition = definitions.get(value);
        if (definition) {
          assert(!definition.value.includes('*/'), 'source header contains a closing delimiter');
          if (key === 'dateRef') assert(/^\d{4}\/\d{2}\/\d{2}$/.test(definition.value), 'source header date format');
        }
      }
      if (row.ref === 'js_comment_source_continuation_001') {
        assert(['js_comment_source_summary_001', 'js_comment_source_continuation_001'].includes(previous), 'source header continuation ownership');
        assert(/^\[S\d+\]/.test(definitions.get(row.slots.meaningRef).value), 'source header continuation design ID');
      }
      previous = row.ref;
    }
  }
  assert(graph.roots.length > 0 && new Set(graph.roots).size === graph.roots.length, 'invalid roots');
  graph.roots.forEach(pieceId);
  graph.inlineParameters.forEach(pieceId);
  const imports = graph.pieces.filter(piece=>piece.ref==='js_import_named_001');
  const exports = graph.pieces.filter(piece=>piece.ref==='js_export_named_001');
  if (imports.length || exports.length) {
    const files = graph.pieces.filter(piece=>piece.ref==='js_file_001');
    assert(files.length===1,'module needs one generic file owner');
    const top = files[0].slots.topLevelStatementPieceList, names = new Set();
    const name = id => definitions.get(id)?.value;
    for (const id of top) {
      const statement=pieces.get(id);
      if(statement?.ref==='js_statement_declare_001') {
        const declaration=pieces.get(statement.slots.declarationPiece);
        for(const item of declaration.slots.declarationItemPieceList)
          names.add(name(pieces.get(item).slots.variableDefinitionRef));
      }
      if(statement?.ref==='js_class_001') names.add(name(statement.slots.classDefinitionRef));
    }
    for (const statement of imports) {
      assert(top.includes(statement.id),'import must be at file top level');
      const moduleName=definitions.get(statement.slots.moduleDataRef)?.value;
      assert(typeof moduleName==='string' && moduleName.length>0 &&
        !/[\r\n\u0000]/.test(moduleName),'invalid module name');
      assert(statement.slots.importSpecifierPieceList.length>0,'named import requires a binding');
      for(const id of statement.slots.importSpecifierPieceList) {
        const binding=pieces.get(id),local=name(binding.ref==='js_import_binding_001'?binding.slots.localNameRef:binding.slots.definitionRef);
        assert(!names.has(local),'duplicate module local name');names.add(local);
      }
    }
    const exported=new Set();
    for (const statement of exports) {
      assert(top.includes(statement.id),'export must be at file top level');
      for(const id of statement.slots.exportNamePieceList) {
        const binding=pieces.get(id),local=name(binding.slots.definitionRef);
        assert(names.has(local),'export references an undeclared local name');
        assert(!exported.has(local),'duplicate module export');exported.add(local);
      }
    }
  }

  keys(model.comments, ['leading', 'inline', 'tails'], [], 'comments');
  const ownerPiece = (owner, allowLegacyBody = false) => {
    const split = owner.indexOf(':');
    const id = split < 0 ? owner : owner.slice(0, split);
    pieceId(id);
    if (split >= 0) {
      const slot = owner.slice(split + 1);
      const body = pieces.get(pieces.get(id).slots.branchPiece);
      const legacyBody = allowLegacyBody && /\/1\.[02]\/reference_manifest\.json$/.test(model.references.manifestPath) && body?.ref === 'js_block_001' && Object.hasOwn(body.slots, slot);
      assert(Object.hasOwn(pieces.get(id).slots, slot) || slot === 'continuation'&&Array.isArray(pieces.get(id).continuation) || slot === 'leading' || legacyBody, 'unknown owner slot: ' + owner);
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
    keys(plan, ['entities', 'boundaries'], ['kind', 'fixed', 'annotationGroups'], 'spacing plan');
    if (plan.kind !== undefined) assert(typeof plan.kind === 'string', 'invalid layout kind');
    if (plan.fixed !== undefined && plan.fixed !== null) assert(['js_blank_008', 'js_blank_107', 'js_blank_108', 'js_blank_101', 'js_blank_011', 'js_blank_010'].includes(plan.fixed) && registry.has(plan.fixed) && plan.boundaries.every(boundary => boundary.count === 0), 'fixed layout count mismatch');
    assert(Array.isArray(plan.entities) && Array.isArray(plan.boundaries) && plan.boundaries.length === plan.entities.length + 1, 'N+1 boundary count: ' + owner);
    if (plan.entities.length === 0 && !owner.endsWith(':leading')) {
      const emptyClass = parent && pieces.get(parent).ref === 'js_class_001' && owner.endsWith(':classMemberPieceList');
      const boundary = plan.boundaries[0];
      if (emptyClass) assert(boundary.ref === 'js_blank_014' && boundary.count === 1, 'empty class must use class closing blank rule');
      else assert(boundary.count === 0, 'empty layout must have zero blank lines');
    }
    assert(new Set(plan.entities.map(entity => entity.id)).size === plan.entities.length, 'duplicate layout entity: ' + owner);
    if (parent && !owner.endsWith(':leading')) {
      const slot=owner.slice(owner.indexOf(':')+1),input=slot==='continuation'?pieces.get(parent).continuation:pieces.get(parent).slots[slot];
      assert(Array.isArray(input) && JSON.stringify(input) === JSON.stringify(plan.entities.filter(entity => !entity.comment).map(entity => entity.id)), 'layout/input order mismatch: ' + owner);
    }
    if(['typed-list-boundaries','continuation-boundaries'].includes(plan.kind)){const ref=plan.kind==='typed-list-boundaries'?'js_blank_016':'js_blank_009';assert(plan.boundaries.every(b=>b.ref===ref&&b.count===0),'fixed internal connection rule mismatch');}
    for (const entity of plan.entities) {
      keys(entity, ['id', 'comment'], ['leading'], 'layout entity');
      pieceId(entity.id);
      assert(typeof entity.comment === 'boolean' && (entity.leading === undefined || typeof entity.leading === 'boolean'), 'invalid layout flags');
      if (entity.comment) commentId(entity.id);
      if (parent) edges.get(parent).add(entity.id);
    }
    if (plan.annotationGroups !== undefined) {
      assert(!owner.endsWith(':leading'), 'annotation group cannot own a comment-only plan');
      assert(Array.isArray(plan.annotationGroups), 'invalid annotation groups');
      const grouped = new Set();
      for (const group of plan.annotationGroups) {
        keys(group, ['purpose', 'ids'], [], 'annotation group');
        assert(typeof group.purpose === 'string' && group.purpose.trim().length > 0 && !/[\r\n]/.test(group.purpose), 'annotation group needs a design purpose');
        assert(Array.isArray(group.ids) && group.ids.length >= 2, 'annotation group needs at least two statements');
        const first = plan.entities.findIndex(entity => entity.id === group.ids[0]);
        assert(first >= 0, 'annotation group is outside its block');
        for (let offset = 0; offset < group.ids.length; offset++) {
          const id = group.ids[offset], entity = plan.entities[first + offset];
          assert(pieces.has(id), 'annotation group contains an unknown statement');
          assert(entity && entity.id === id && !entity.comment, 'annotation group must use consecutive statements in order');
          assert(!grouped.has(id), 'overlapping annotation groups');
          const root = pieces.get(id), guard = root.ref === 'js_if_007';
          assert(/^js_statement_(?:declare|expr)_/.test(root.ref) || root.ref === 'js_field_001' || guard, 'annotation group requires statements, fields or guard ifs');
          if (guard) assert(!root.continuation?.length && /^(?:js_return_|js_break_|js_continue_)/.test(pieces.get(root.slots.statementPiece)?.ref), 'annotation group requires an exit-only guard if');
          if (root.ref === 'js_field_001') assert(group.ids.every(value => pieces.get(value)?.ref === 'js_field_001'), 'annotation group cannot mix fields and statements');
          if (guard) assert(group.ids.every(value => pieces.get(value)?.ref === 'js_if_007'), 'annotation group cannot mix guards and other statements');
          const leading = model.comments.leading[id] || [];
          const groupExplanation = !guard && offset === 0 && leading.every(value => ['js_comment_process_001', 'js_comment_call_001'].includes(pieces.get(value)?.ref));
          assert(!leading.length || guard && leading.every(value => pieces.get(value)?.ref === 'js_comment_condition_001') || groupExplanation, 'annotation group cannot cross a leading comment');
          assert(!Object.entries(model.comments.tails).some(([key, values]) => key.startsWith(id + ':') && values.length), 'annotation group cannot cross a tail comment');
          if (offset) assert(plan.boundaries[first + offset].count === 0, 'annotation group cannot cross blank lines');
          for (const rule of graph.composition.rules) if (rule.ref === 'js_promise_executor_001') {
    assert(rule.ids.length === 1, 'Promise executor requires exactly one function');
    const fn = pieces.get(rule.ids[0]), call = pieces.get(rule.roles?.constructor);
    const constructor = call && pieces.get(call.slots.constructorPiece);
    assert(call?.ref === 'js_expr_new_001' && call.slots.argumentPieceList.length === 1 && call.slots.argumentPieceList[0] === fn.id && constructor?.ref === 'js_expr_identifier_001' && definitions.get(constructor.slots.definitionRef)?.value === 'Promise', 'Promise executor must belong to its Promise constructor');
    assert(/^js_function_00[134]$/.test(fn.ref) && graph.inlineParameters.includes(fn.id), 'Promise executor parameters must be inline');
  }
  const visited = new Set();
          const visit = (current, parentId = null) => {
            if (visited.has(current)) return;
            visited.add(current);
            const piece = pieces.get(current);
            const parent = pieces.get(parentId);
            const inlineDelegate = root.ref === 'js_statement_expr_001' && piece.ref === 'js_function_005' && parent?.ref === 'js_expr_call_002' && parent.slots.argumentPieceList.includes(current);
            assert(current === id && guard || inlineDelegate || !/^(?:js_function_|js_method_|js_constructor_|js_class_|js_if_|js_loop_|js_try_)/.test(piece.ref), 'annotation group cannot cross a nested executable scope');
            for (const value of Object.values(piece.slots)) for (const child of Array.isArray(value) ? value : [value]) if (pieces.has(child)) visit(child, current);
          };
          visit(id);
          grouped.add(id);
        }
      }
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
  // [F602][L011] 通常モデルの検査を維持し、登録済み履歴契約だけを識別する。
  const historicalFormat = require('./source-format.cjs').verifyFormat(model);
  const sourceLayouts = graph.composition.rules.filter(rule => rule.ref === 'js_layout_source_001');
  assert(sourceLayouts.length <= 1, 'duplicate source layout');
  for (const rule of sourceLayouts) {
    keys(rule.roles, ['selection', 'sourceCommit', 'sourceSha256', 'entityIndents'], [], 'source layout roles');
    assert(rule.roles.selection === 'source-file-layout' && rule.ids.length === 1 && rule.ids[0] === graph.roots[0], 'source layout owner');
    assert(/^[a-f0-9]{8,40}$/.test(rule.roles.sourceCommit) && /^[a-f0-9]{64}$/.test(rule.roles.sourceSha256), 'source layout provenance');
    const entities = model.spacing.plans['FILE:roots'].entities;
    assert(Array.isArray(rule.roles.entityIndents) && rule.roles.entityIndents.length === entities.length, 'source layout indent coverage');
    rule.roles.entityIndents.forEach((item, index) => {
      keys(item, ['id', 'indent'], [], 'source entity indent');
      assert(item.id === entities[index].id && [0, 2].includes(item.indent), 'source layout entity indent');
    });
    assert(!graph.composition.rules.some(other => other.ref === 'js_comment_header_002'), 'source header conflicts with line header selection');
  }
  for (const rule of graph.composition.rules) {
    keys(rule, ['ref', 'version', 'ids'], ['roles'], 'composition rule');
    requireReference(rule.ref, rule.version);
    assert(Array.isArray(rule.ids), 'invalid composition IDs');
    rule.ids.forEach(pieceId);
    if(rule.ref==='js_layout_source_end_001'){
      keys(rule.roles,['selection','endPiece'],[],'source statement end');
      const statement=pieces.get(rule.ids[0]),end=pieces.get(rule.roles.endPiece);
      assert((sourceLayouts.length===1||historicalFormat!==null)&&rule.ids.length===1&&rule.roles.selection==='source-statement-end'&&['js_statement_expr_001','js_return_001','js_return_002'].includes(statement?.ref)&&end?.ref==='js_end_002','source statement end composition');
      assert(graph.composition.rules.filter(r=>r.ref==='js_layout_source_end_001'&&r.ids[0]===statement.id).length===1,'duplicate source statement end');
      edges.get(statement.id).add(end.id);
    }

    if(rule.roles?.selection==='headed-branch-chain'){
      assert(rule.ref==='js_if_012'&&rule.ids.length===1,'headed branch composition mismatch');
      const r=rule.roles;keys(r,['selection','parentHeading','branches','parentPlan'],[],'headed branch roles');
      assert(Array.isArray(r.branches)&&r.branches.length>=2&&r.branches[0].id===rule.ids[0],'headed branch list mismatch');
      assert(pieces.get(r.parentHeading)?.ref==='js_comment_section_001','headed parent must be a section');
      const plan=model.spacing.plans[r.parentPlan];assert(plan,'headed branch parent plan missing');
      const at=plan.entities.findIndex(entity=>entity.id===r.parentHeading);
      assert(at>=0&&plan.entities[at+1]?.id===rule.ids[0],'headed parent and first branch must be adjacent');
      const matchesHeading = (ids, heading) => ids.length === 1 && ids[0] === heading ||
        ids.length === 2 && ids[0] === heading && pieces.get(ids[1])?.ref === 'js_comment_condition_001';
      assert(matchesHeading(model.comments.leading[rule.ids[0]] || [], r.branches[0].heading), 'first branch heading ownership mismatch');
      const seen=new Set();
      for(let i=0;i<r.branches.length;i++){
        const branch=r.branches[i];keys(branch,['id','heading'],[],'headed branch');
        assert(!seen.has(branch.id),'duplicate headed branch');seen.add(branch.id);
        const p=pieces.get(branch.id);assert(p?.ref===(i===0?'js_if_009':i===r.branches.length-1&&p?.ref==='js_if_011'?'js_if_011':'js_if_010'),'headed branch kind mismatch');
        assert(pieces.get(branch.heading)?.ref==='js_comment_section_001','branch heading must be a section');
        assert(JSON.stringify(p.continuation||[])===JSON.stringify(i+1<r.branches.length?[r.branches[i+1].id]:[]),'headed branch continuation mismatch');
        if(i){const connection=graph.branchConnections.find(row=>row.previous===r.branches[i-1].id&&row.next===branch.id);
          assert(connection&&matchesHeading(connection.comments,branch.heading)&&connection.headingOwner===branch.id&&connection.space===1,'headed continuation ownership mismatch');}
      }
      const outer=pieces.get(r.parentPlan.split(':')[0]),declaration=[...pieces.values()].find(piece=>piece.ref==='js_declaration_item_001'&&piece.slots.initializerPiece===outer?.id),name=definitions.get(declaration?.slots.variableDefinitionRef)?.value;
      const contextRef=plan.fixed==='js_blank_108'?'js_blank_108':name==='setEvent'?'js_blank_010':/^(?:js_if_009|js_block_001|js_loop_|js_try_)/.test(outer?.ref||'')?'js_blank_008':'js_blank_018',zero=contextRef!=='js_blank_018';
      for(const [boundary,count]of [[plan.boundaries[at],zero?0:2],[plan.boundaries[at+1],zero?0:1]])
        assert(boundary.ref===contextRef&&boundary.count===count,'headed parent spacing mismatch');
    }

    if (rule.roles?.selection === 'syntax-fragment') {
      assert(rule.ids.length === 1, 'syntax fragment needs one owner');
      const owner = pieces.get(rule.ids[0]), q = owner.slots, r = rule.roles;
      const forms = {
        js_value_ref_001: ['definition','definition'],
        js_expr_private_001: ['private-declaration-token','definition'],
        js_call_001: ['call','callee','arguments'],
        js_condition_equal_001: ['equality','left','right'],
        js_condition_flag_001: ['boolean-reference','definition'],
        js_condition_not_001: ['boolean-negation','value'],
        js_expr_subtract_001: ['numeric-subtraction','left','right'],
        js_op_and_001: ['short-circuit-and','conditions'],
        js_block_001: ['braced-body','statements'],
        js_catch_001: ['catch-clause','parameter','statements'],
        js_end_002: ['empty-method-terminator']
      };
      const form = forms[rule.ref];
      assert(form && r.form === form[0], 'unsupported syntax fragment form');
      keys(r, ['selection','form',...form.slice(1)], [], 'syntax fragment roles');
      const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
      if (['js_value_ref_001','js_condition_flag_001'].includes(rule.ref)) {
        assert(owner.ref === 'js_expr_identifier_001' && r.definition === q.definitionRef,
          'reference fragment does not match its identifier');
        if (rule.ref === 'js_condition_flag_001')
          assert(definitions.get(r.definition)?.type === 'boolean', 'flag fragment requires a boolean contract');
      }
      if (rule.ref === 'js_expr_private_001')
        assert(['js_field_001','js_field_002'].includes(owner.ref) &&
          r.definition === q.privateDefinitionRef && definitions.get(r.definition)?.role === 'private',
          'private fragment must name its declared private field');
      if (rule.ref === 'js_call_001') {
        const callee = pieces.get(q.calleePiece);
        assert(owner.ref === 'js_expr_call_002' && r.callee === q.calleePiece &&
          equal(r.arguments,q.argumentPieceList) &&
          (callee?.ref === 'js_expr_identifier_001' || callee?.ref === 'js_expr_member_001' &&
            ['js_expr_identifier_001','js_expr_this_001'].includes(pieces.get(callee.slots.receiverPiece)?.ref)),
          'call fragment must match a direct call');
        assert(r.arguments.every(id=>!/^js_function_|js_expr_(?:object|array)/.test(pieces.get(id)?.ref||'')),
          'direct call fragment cannot absorb multiline argument forms');
      }
      if (['js_condition_equal_001','js_expr_subtract_001'].includes(rule.ref)) {
        assert(owner.ref === 'js_expr_binary_001' && r.left === q.leftPiece && r.right === q.rightPiece &&
          pieces.get(q.operatorPiece)?.ref === (rule.ref === 'js_condition_equal_001'?'js_op_equal_001':'js_op_subtract_001'),
          'binary fragment operator or operands mismatch');
        if (rule.ref === 'js_expr_subtract_001') {
          const numeric = id => {
            const p=pieces.get(id);
            return p?.ref==='js_value_literal_001' && typeof definitions.get(p.slots.literalDataRef)?.value==='number' ||
              p?.ref==='js_expr_identifier_001' && definitions.get(p.slots.definitionRef)?.type==='number';
          };
          assert(numeric(r.left)&&numeric(r.right),'subtraction requires numeric contracts');
        }
      }
      if (rule.ref === 'js_condition_not_001') {
        const operand=pieces.get(r.value);
        assert(owner.ref==='js_expr_not_002' && r.value===(q.expressionPiece||q.operandPiece) &&
          operand?.ref==='js_expr_identifier_001' && definitions.get(operand.slots.definitionRef)?.type==='boolean',
          'negated flag fragment requires its boolean operand');
      }
      if (rule.ref==='js_op_and_001')
        assert(/^js_condition_and_/.test(owner.ref) &&
          equal(r.conditions,q.comparisonPieceList||q.conditionPieceList) && r.conditions.length>=2,
          'AND fragment must match the short-circuit condition list');
      if (rule.ref==='js_block_001')
        assert(owner.ref==='js_if_009' && equal(r.statements,q.statementPieceList),
          'block fragment must match a braced if body');
      if (rule.ref==='js_catch_001')
        assert(/^js_try_00[12]$/.test(owner.ref) && r.parameter===q.catchParameterPiece &&
          equal(r.statements,q.catchStatementPieceList),'catch fragment must match its try owner');
      if (rule.ref==='js_end_002')
        assert(['js_method_001','js_method_async_001','js_constructor_001'].includes(owner.ref),
          'empty terminator belongs only to class methods or constructors');
    }
    if (rule.roles?.selection === 'same-purpose-alignment') {
      assert(rule.ref === 'js_align_assign_001', 'alignment purpose uses the wrong rule');
      keys(rule.roles, ['selection','purpose','bindingStarts','sourceRange','owner'], [], 'alignment design roles');
      assert(typeof rule.roles.purpose === 'string' && rule.roles.purpose.trim() &&
        !/[\r\n]/.test(rule.roles.purpose), 'alignment purpose missing');
      assert(rule.ids.length >= 2 && new Set(rule.ids).size === rule.ids.length, 'invalid alignment design members');
      assert(Array.isArray(rule.roles.bindingStarts) && rule.roles.bindingStarts.length === rule.ids.length &&
        rule.roles.bindingStarts.every(value => Number.isSafeInteger(value) && value >= 0) &&
        new Set(rule.roles.bindingStarts).size === rule.ids.length, 'invalid alignment source bindings');
      keys(rule.roles.sourceRange, ['start','end','sha256'], [], 'alignment source range');
      const range = rule.roles.sourceRange;
      assert(Number.isSafeInteger(range.start) && Number.isSafeInteger(range.end) &&
        range.start >= 0 && range.end > range.start && /^[a-f0-9]{64}$/.test(range.sha256), 'invalid alignment source identity');
      assert(rule.roles.bindingStarts.every(value => range.start <= value && value < range.end),
        'alignment binding is outside its source range');
      const matches = graph.alignment.groups.filter(group => group.ref === rule.ref &&
        JSON.stringify(group.ids) === JSON.stringify(rule.ids) &&
        (group.owner || 'FILE') === rule.roles.owner);
      assert(matches.length === 1, 'alignment purpose does not match an actual group');
    }
  }

  // Semantic checks for list-based specialized forms, independent of annotation presence.
  const bodyIds = p => p.slots.statementPieceList || pieces.get(p.slots.branchPiece)?.slots.statementPieceList ||
    (p.slots.statementPiece ? [p.slots.statementPiece] : p.slots.branchPiece ? [p.slots.branchPiece] : []);
  const groupedGuardIds = new Set();
  for (const rule of graph.composition.rules.filter(rule => rule.ref === 'js_if_guard_group_001')) {
    keys(rule.roles, ['purpose','guards','prefixComments'], [], 'guard condition group roles');
    const ids=rule.roles.guards;
    assert(rule.ids.length===1 && Array.isArray(ids) && ids.length>=2 && new Set(ids).size===ids.length && rule.ids[0]===ids[0], 'invalid guard condition group');
    assert(typeof rule.roles.purpose==='string' && rule.roles.purpose.trim() && !/[\r\n]/.test(rule.roles.purpose), 'guard group needs a design purpose');
    const plan=Object.values(model.spacing.plans).find(plan=>(plan.annotationGroups||[]).some(group=>group.purpose===rule.roles.purpose && JSON.stringify(group.ids)===JSON.stringify(ids)));
    assert(plan, 'guard condition group needs a matching same-purpose annotation group');
    const at=plan.entities.findIndex(entity=>entity.id===ids[0]);
    const comments=[];
    ids.forEach((id,index)=>{
      assert(!groupedGuardIds.has(id), 'overlapping guard condition groups');groupedGuardIds.add(id);
      const p=pieces.get(id),entity=plan.entities[at+index],owned=model.comments.leading[id]||[];
      assert(p?.ref==='js_if_007' && !p.continuation?.length && /^(?:js_return_|js_break_|js_continue_)/.test(pieces.get(p.slots.statementPiece)?.ref), 'guard condition group requires independent exit-only ifs');
      assert(entity?.id===id && !entity.comment && entity.leading!==false && (!index||plan.boundaries[at+index].count===0), 'guard group must stay consecutive inside one block');
      assert(owned.length===1 && pieces.get(owned[0])?.ref==='js_comment_condition_001', 'guard group requires one owned condition per if');comments.push(owned[0]);
    });
    assert(Array.isArray(rule.roles.prefixComments) && new Set(comments).size===ids.length && JSON.stringify(rule.roles.prefixComments)===JSON.stringify(comments), 'guard condition ownership/order mismatch');
  }
  const appliedRepeated = new Set();
  for (const rule of graph.composition.rules) {
    if (['js_if_003','js_if_004'].includes(rule.ref) && rule.version === 'draft-2') {
      assert(rule.ids.length === 1, 'branch list requires one first clause');
      const ids = rule.roles?.branches;
      assert(Array.isArray(ids) && ids.length >= 2 && new Set(ids).size === ids.length && ids[0] === rule.ids[0], 'invalid branch list');
      ids.forEach((id,index) => {
        pieceId(id);
        const branch = pieces.get(id);
        assert(branch.ref === (index === 0 ? 'js_if_009' : branch.ref === 'js_if_011' ? 'js_if_011' : 'js_if_010'), 'invalid branch kind');
        assert(branch.ref !== 'js_if_011' || index === ids.length-1, 'else must be final');
        assert(JSON.stringify(branch.continuation || []) === JSON.stringify(index < ids.length-1 ? [ids[index+1]] : []), 'branch list order or completeness mismatch');
        const body = bodyIds(branch);
        if (rule.ref === 'js_if_003') {
          assert(body.length === 1 && pieces.get(body[0])?.ref === 'js_statement_expr_001', 'compact branch requires one expression statement');
          const expression = pieces.get(pieces.get(body[0]).slots.expressionPiece);
          assert(['js_assign_003','js_assign_add_001','js_expr_call_002'].includes(expression?.ref), 'unsupported compact branch expression');
        } else assert(body.length >= 2, 'multiline specialized branch requires multiple statements');
      });
    }
    if (['js_init_group_001','js_assign_002'].includes(rule.ref) && (rule.ref === 'js_init_group_001' || rule.version === 'draft-2')) {
      assert(rule.ids.length >= 2 && new Set(rule.ids).size === rule.ids.length && typeof rule.roles?.purpose === 'string' && rule.roles.purpose.trim(), 'invalid repeated statement group');
      const plan = Object.values(model.spacing.plans).find(plan => {
        const at = plan.entities.findIndex(e => e.id === rule.ids[0]);
        return at >= 0 && rule.ids.every((id,i) => plan.entities[at+i]?.id === id && !plan.entities[at+i].comment &&
          (i === 0 || plan.boundaries[at+i].count === 0 && !(model.comments.leading[id] || []).length));
      });
      assert(plan, 'repeated group must be consecutive in one block');
      rule.ids.forEach(id => {
        assert(!appliedRepeated.has(id), 'overlapping repeated groups'); appliedRepeated.add(id); pieceId(id);
        const p = pieces.get(id);
        if (rule.ref === 'js_init_group_001') {
          assert(p.ref === 'js_statement_declare_001', 'initialization group requires declaration statements');
          const d = pieces.get(p.slots.declarationPiece);
          assert(['js_declare_001','js_declare_002'].includes(d?.ref) && d.slots.declarationItemPieceList.length === 1, 'initialization group requires initialized let declarations');
        } else assert(p.ref === 'js_statement_expr_001' && pieces.get(p.slots.expressionPiece)?.ref === 'js_assign_003', 'assignment group requires simple assignments');
      });
    }
  }

  for (const decomposition of graph.composition.decompositions) {
    keys(decomposition, ['id', 'roots', 'roles'], [], 'decomposition');
    pieceId(decomposition.id);
    assert(['js_comment_attach_001', 'js_if_012', 'js_event_load_001', 'js_if_003'].includes(pieces.get(decomposition.id).ref), 'unsupported decomposition kind');
    assert(Array.isArray(decomposition.roots) && decomposition.roots.length > 0, 'invalid decomposition roots');
    decomposition.roots.forEach(pieceId);
    for (const root of decomposition.roots) edges.get(decomposition.id).add(root);
  }

  for(const rule of graph.composition.rules){
    const owner=pieces.get(rule.ids[0]),s=rule.roles;
    if(s?.selection==='typed-list'||s?.selection==='typed-list-tail'){
      assert(rule.ids.length===1&&['parameterPieceList','argumentPieceList','elementPieceList','propertyPieceList'].includes(s.slot),'invalid typed list owner');
      assert(Array.isArray(owner.slots[s.slot])&&owner.slots[s.slot].length>=2&&JSON.stringify(owner.slots[s.slot])===JSON.stringify(s.items),'typed list item order mismatch');
      if(s.selection==='typed-list'){
        assert(rule.ref===({inline:'js_list_001','trailing-comma':'js_list_002','leading-comma':'js_list_003'}[s.layout])&&typeof s.trailingComma==='boolean','typed list layout mismatch');
        if(s.trailingComma)assert(graph.composition.rules.some(t=>t.ref==='js_list_tail_001'&&t.ids[0]===owner.id&&t.roles.slot===s.slot),'typed list tail missing');
      }else assert(rule.ref==='js_list_tail_001'&&graph.composition.rules.some(t=>/^js_list_00[123]$/.test(t.ref)&&t.ids[0]===owner.id&&t.roles.slot===s.slot&&t.roles.trailingComma),'orphan typed list tail');
    }
    if(s?.selection==='single-assignment'){
      const assignment=pieces.get(s.assignment),target=pieces.get(assignment?.slots.targetPiece);
      assert(rule.ref==='js_assign_001'&&owner.ref==='js_statement_expr_001'&&owner.slots.expressionPiece===assignment?.id&&assignment.ref==='js_assign_003'&&target?.ref==='js_expr_identifier_001'&&target.slots.definitionRef===s.targetDefinition&&assignment.slots.valuePiece===s.value&&pieces.get(s.purposeComment)?.ref==='js_comment_process_001','single assignment purpose contract mismatch');
    }
    if(s?.selection==='equality-and-if'){
      const condition=pieces.get(s.condition),comment=pieces.get(s.comment);
      assert(rule.ref==='js_if_006'&&owner.ref==='js_if_009'&&!owner.continuation?.length&&owner.slots.conditionPiece===condition?.id&&condition.ref==='js_condition_and_001'&&comment?.ref==='js_comment_condition_001'&&comment.slots.conditionMeaningRef===s.meaning&&JSON.stringify(owner.slots.statementPieceList)===JSON.stringify(s.body),'AND if purpose contract mismatch');
    }
  }


  const valueOf=id=>{const p=pieces.get(id);return definitions.get(p?.slots.literalDataRef||p?.slots.stringDataRef||p?.slots.definitionRef)?.value;};
  const domChain=(id,seen=new Set())=>{if(seen.has(id))return false;seen.add(id);const call=pieces.get(id);if(call?.ref!=='js_expr_call_002')return false;const callee=pieces.get(call.slots.calleePiece);return callee?.ref==='js_expr_identifier_001'&&valueOf(callee.id)==='$'||callee?.ref==='js_expr_member_001'&&['children','eq','css','prop','val','html','find','on','remove'].includes(definitions.get(callee.slots.memberDefinitionRef)?.value)&&domChain(callee.slots.receiverPiece,seen);};
  for(const rule of graph.composition.rules){
    const s=rule.roles,p=pieces.get(rule.ids[0]);
    if(s?.selection==='registered-dom-chain'){
      const member=pieces.get(p.slots.calleePiece);
      assert(rule.ref==='js_event_dom_001'&&p.ref==='js_expr_call_002'&&domChain(p.id)&&member.ref==='js_expr_member_001'&&member.slots.receiverPiece===s.receiver&&definitions.get(member.slots.memberDefinitionRef)?.value===s.method&&JSON.stringify(p.slots.argumentPieceList)===JSON.stringify(s.arguments),'DOM chain contract mismatch');
    }
    if(s?.selection==='article-json-request'){
      const callee=pieces.get(p.slots.calleePiece),receiver=pieces.get(callee?.slots.receiverPiece),object=pieces.get(s.settings),props=object?.slots.propertyPieceList.map(id=>pieces.get(id))||[];
      assert(rule.ref==='js_event_ajax_001'&&p.ref==='js_expr_call_002'&&callee?.ref==='js_expr_member_001'&&valueOf(receiver?.id)==='$'&&definitions.get(callee.slots.memberDefinitionRef)?.value==='ajax'&&p.slots.argumentPieceList.length===1&&p.slots.argumentPieceList[0]===object?.id,'ajax receiver mismatch');
      const names=props.map(prop=>definitions.get(prop.slots.keyDefinitionOrStringRef)?.value);
      assert(JSON.stringify(names)===JSON.stringify(['type','url','async','dataType','timeout','success','error'])&&JSON.stringify(names)===JSON.stringify(s.keys)&&JSON.stringify(props.map(prop=>prop.slots.valuePiece))===JSON.stringify(s.values),'ajax fixed key order mismatch');
      assert(valueOf(s.values[0])==='GET'&&valueOf(s.values[2])===true&&valueOf(s.values[3])==='json'&&typeof valueOf(s.values[4])==='number'&&Number.isFinite(valueOf(s.values[4]))&&['js_expr_identifier_001','js_value_ref_001'].includes(pieces.get(s.values[5])?.ref)&&pieces.get(s.values[6])?.ref==='js_function_001','ajax fixed values mismatch');
    }
    if(s?.selection==='this-temp-function-binding'){
      const target=pieces.get(s.target),call=pieces.get(s.call),member=pieces.get(call?.slots.calleePiece),object=pieces.get(s.context),props=object?.slots.propertyPieceList.map(id=>pieces.get(id))||[];
      assert(rule.ref==='js_event_bind_001'&&p.ref==='js_assign_003'&&p.slots.targetPiece===target?.id&&p.slots.valuePiece===call?.id&&member?.ref==='js_expr_member_001'&&definitions.get(member.slots.memberDefinitionRef)?.value==='bind'&&valueOf(member.slots.receiverPiece)===valueOf(target.id)&&call.slots.argumentPieceList.length===1&&call.slots.argumentPieceList[0]===object?.id&&props.length===1&&definitions.get(props[0].slots.keyDefinitionOrStringRef)?.value==='thisTemp'&&pieces.get(props[0].slots.valuePiece)?.ref==='js_expr_this_001'&&pieces.get(s.function)?.ref==='js_function_001','thisTemp binding contract mismatch');
    }
    if(s?.selection==='promise-text-file-read'){
      const executor=pieces.get(s.executor),reader=pieces.get(s.reader),readerNew=pieces.get(reader?.slots.initializerPiece),assignment=pieces.get(s.onloadAssignment),onload=pieces.get(assignment?.slots.targetPiece),read=pieces.get(s.readCall),method=pieces.get(read?.slots.calleePiece);
      const body=executor?.slots.statementPieceList||[],first=pieces.get(body[0]),declare=pieces.get(first?.slots.declarationPiece);
      assert(rule.ref==='js_event_file_read_001'&&p.ref==='js_expr_new_001'&&valueOf(p.slots.constructorPiece)==='Promise'&&p.slots.argumentPieceList.length===1&&p.slots.argumentPieceList[0]===executor?.id&&executor.ref==='js_function_001'&&executor.slots.parameterPieceList.length===2&&body.length===3,'FileReader executor mismatch');
      assert(declare?.slots.declarationItemPieceList.length===1&&declare.slots.declarationItemPieceList[0]===reader?.id&&readerNew?.ref==='js_expr_new_001'&&valueOf(readerNew.slots.constructorPiece)==='FileReader'&&pieces.get(body[1])?.slots.expressionPiece===assignment?.id&&pieces.get(body[2])?.slots.expressionPiece===read?.id,'FileReader statement order mismatch');
      assert(assignment.ref==='js_assign_003'&&onload?.ref==='js_expr_member_001'&&definitions.get(onload.slots.memberDefinitionRef)?.value==='onload'&&pieces.get(assignment.slots.valuePiece)?.ref==='js_function_001'&&method?.ref==='js_expr_member_001'&&definitions.get(method.slots.memberDefinitionRef)?.value==='readAsText'&&valueOf(onload.slots.receiverPiece)===definitions.get(reader.slots.variableDefinitionRef)?.value&&valueOf(method.slots.receiverPiece)===definitions.get(reader.slots.variableDefinitionRef)?.value&&read.slots.argumentPieceList.length===1&&read.slots.argumentPieceList[0]===s.file,'FileReader receiver contract mismatch');
    }
  }

  for(const p of graph.pieces){if(p.ref==='js_comment_divider_004')assert(['クラス','変数'].includes(definitions.get(p.slots.dividerLabelRef)?.value),'unregistered divider label');if(p.ref==='js_comment_continuation_001')assert(pieces.get(p.slots.previousItemPiece)?.ref==='js_comment_field_001','continuation field ownership mismatch');}

  for(const rule of graph.composition.rules){
    const s=rule.roles;
    if(s?.selection==='owned-comment-attachment'){
      assert(rule.ref==='js_comment_attach_001'&&rule.ids.length===1,'comment attachment owner mismatch');
      const owner=rule.ids[0];let actual=model.comments.leading[owner]||[];
      if(!actual.length)for(const plan of Object.values(model.spacing.plans)){let at=plan.entities.findIndex(e=>e.id===owner);if(at<0)continue;const ids=[];while(at>0&&plan.entities[at-1].comment&&plan.boundaries[at].count===0)ids.unshift(plan.entities[--at].id);if(ids.length){actual=ids;break;}}
      assert(JSON.stringify(actual)===JSON.stringify(s.leading)&&JSON.stringify(model.comments.inline[owner]||[])===JSON.stringify(s.inline)&&s.leading.length+s.inline.length>0,'comment attachment sequence mismatch');
    }
    if(s?.selection==='line-file-header'){
      const comments = [];
      for (const entity of model.spacing.plans['FILE:roots'].entities) {
        if (!entity.comment) break;
        comments.push(entity.id);
      }
      // 旧モデルは先頭の連続コメント全体を登録していた。分離後は終了線までを照合する。
      const prefix = !s.frame && rule.ids.length === comments.length ? comments :
        require('./main/source-header.cjs').framePrefix(comments, pieces);
      if (s.frame) {
        const first = prefix.find(id => pieces.get(id)?.ref === 'js_comment_divider_003');
        assert(s.frame.open === first && s.frame.close === prefix.at(-1) &&
          s.frame.open !== s.frame.close, 'frame: endpoint mismatch');
      }
      assert(rule.ref==='js_comment_header_002'&&JSON.stringify(prefix)===JSON.stringify(rule.ids)&&JSON.stringify(prefix)===JSON.stringify(s.headerAndIndex)&&prefix.length>0&&prefix.every(id=>/^js_comment_/.test(pieces.get(id)?.ref)&&!['js_comment_header_001','js_comment_major_001'].includes(pieces.get(id)?.ref)),'line header scope mismatch');
    }
    if(s?.selection==='contract-call-description'){
      const comment=pieces.get(rule.ids[0]),call=pieces.get(s.call),callee=pieces.get(s.callee),definition=definitions.get(s.functionDefinition);
      assert(rule.ref==='js_comment_call_001'&&rule.ids.length===1&&comment.ref==='js_comment_call_001'&&call?.ref==='js_expr_call_002'&&call.slots.calleePiece===callee?.id&&(callee.slots.memberDefinitionRef||callee.slots.definitionRef)===definition?.id&&comment.slots.functionDescriptionRef===definition.id&&definition.description===s.description&&typeof s.description==='string'&&s.description.trim(),'call description contract mismatch');
    }
  }

  // 元レイアウトを使わないモデルは、先頭の行コメント登録を必須とする。
  if (!require('./source-format.cjs').legacyFormat(model, historicalFormat) &&
      !graph.composition.rules.some(rule => rule.ref === 'js_layout_source_001'))
    assert(graph.composition.rules.filter(rule => rule.roles?.selection === 'line-file-header').length === 1,
      'line header registration required');


  const named=id=>{const p=pieces.get(id);return definitions.get(p?.slots.definitionRef||p?.slots.variableDefinitionRef||p?.slots.parameterDefinitionRef||p?.slots.methodDefinitionRef||p?.slots.memberDefinitionRef)?.value;};
  const privateElement=id=>{const p=pieces.get(id);return p?.ref==='js_field_001'||Object.values(p?.slots||{}).some(value=>{const d=definitions.get(value);return d&&(d.role==='private'||typeof d.value==='string'&&d.value.startsWith('#'));});};
  for(const rule of graph.composition.rules){
    const s=rule.roles;if(s?.selection==='class-member-order'){
      const cls=pieces.get(s.class),constructor=pieces.get(s.constructor),root=pieces.get(rule.ids[0]),order=[...s.fields,s.constructor,...s.public,...s.internal];
      assert(rule.ids.length===1&&root?.ref==='js_file_class_001'&&root.slots.classPiece===cls?.id&&cls.ref==='js_class_001'&&constructor?.ref==='js_constructor_001'&&JSON.stringify(cls.slots.classMemberPieceList)===JSON.stringify(order)&&JSON.stringify(order)===JSON.stringify(s.order),'class member order contract mismatch');
      assert(s.fields.every(id=>/^js_field_/.test(pieces.get(id)?.ref))&&s.public.every(id=>!privateElement(id))&&s.internal.every(privateElement),'class member role mismatch');
      const base={library:'js_structure_library_001',server:'js_structure_server_001','server-method':'js_structure_server_method_001',transport:'js_structure_transport_001'};
      assert(s.kind==='main'?['js_structure_main_001','js_structure_main_002','js_structure_main_003','js_structure_main_004','js_structure_main_005'].includes(rule.ref):base[s.kind]===rule.ref,'class responsibility kind mismatch');
      if(rule.ref==='js_structure_main_002'||rule.ref==='js_structure_main_004'){
        assert(Array.isArray(s.children)&&s.children.length>=(rule.ref.endsWith('004')?2:1),'child construction count mismatch');
        const statements=constructor.slots.statementPieceList;
        assert(s.children.every((id,index)=>pieces.get(statements[statements.length-s.children.length+index])?.slots.expressionPiece===id),'children must be constructed last');
        for(const id of s.children){const assignment=pieces.get(id),target=pieces.get(assignment?.slots.targetPiece),created=pieces.get(assignment?.slots.valuePiece);
          assert(assignment?.ref==='js_assign_003'&&target?.ref==='js_expr_member_001'&&created?.ref==='js_expr_new_001','child construction shape mismatch');
          const privateTarget=definitions.get(target.slots.memberDefinitionRef)?.role==='private'||String(definitions.get(target.slots.memberDefinitionRef)?.value).startsWith('#');
          assert(privateTarget===rule.ref.endsWith('004'),'child visibility mismatch');
          if(rule.ref.endsWith('004'))assert(!created.slots.argumentPieceList.some(id=>pieces.get(id)?.ref==='js_expr_this_001'),'facade cannot pass parent instance');
        }
        if(rule.ref.endsWith('004')){
          const method=pieces.get(s.selectionMethod);assert(s.public.includes(method?.id)&&method.slots.statementPieceList.some(id=>/^js_if_/.test(pieces.get(id)?.ref))&&s.delegations.length>=2,'facade selection method missing');
          for(const id of s.delegations){const call=pieces.get(id),member=pieces.get(call?.slots.calleePiece);assert(call?.ref==='js_expr_call_002'&&member?.ref==='js_expr_member_001'&&s.public.some(methodId=>named(methodId)===definitions.get(member.slots.memberDefinitionRef)?.value),'facade delegation name mismatch');}
        }
      }
      if(rule.ref==='js_structure_main_003'){
        const first=pieces.get(constructor.slots.statementPieceList[0]),retention=pieces.get(s.parentRetention),target=pieces.get(retention?.slots.targetPiece);
        assert(constructor.slots.parameterPieceList.length===4&&constructor.slots.parameterPieceList[3]===s.parentParameter&&first?.slots.expressionPiece===retention?.id&&retention.ref==='js_assign_003'&&target?.ref==='js_expr_member_001'&&privateElement(target.id)&&named(retention.slots.valuePiece)===named(s.parentParameter),'parent retention contract mismatch');
      }
      if(rule.ref==='js_structure_main_005')assert(constructor.slots.parameterPieceList.length===4&&constructor.slots.parameterPieceList[3]===s.commonFunctions&&named(s.commonFunctions)==='mapCommonFunction','common function dependency mismatch');
    }
    if(s?.selection==='direct-api-return'){
      const method=pieces.get(rule.ids[0]),returned=pieces.get(s.return),call=pieces.get(s.call),transport=pieces.get(s.transport),url=pieces.get(s.url);
      assert(method?.ref==='js_method_001'&&method.slots.statementPieceList.length===1&&method.slots.statementPieceList[0]===returned?.id&&returned.ref==='js_return_001'&&returned.slots.expressionPiece===call?.id&&call.ref==='js_expr_call_002'&&call.slots.calleePiece===transport?.id&&transport.ref==='js_expr_member_001'&&definitions.get(transport.slots.memberDefinitionRef)?.value===s.transportName&&call.slots.argumentPieceList.length===5&&JSON.stringify(call.slots.argumentPieceList)===JSON.stringify(s.arguments),'direct API return contract mismatch');
      assert(rule.ref===({ajaxPost:'js_structure_server_002',ajaxUpload:'js_structure_server_003',ajaxDownload:'js_structure_server_004'}[s.transportName])&&method.slots.parameterPieceList.length===3&&JSON.stringify(method.slots.parameterPieceList)===JSON.stringify(s.parameters)&&s.parameters.every((id,index)=>named(id)===named(s.arguments[index+2])),'API delegate parameter order mismatch');
      assert(call.slots.argumentPieceList[0]===url?.id&&url.ref==='js_expr_binary_001'&&pieces.get(url.slots.operatorPiece)?.ref==='js_op_add_001','API URL expression mismatch');
      if(rule.ref==='js_structure_server_004')assert(definitions.get(pieces.get(s.arguments[1])?.slots.literalDataRef)?.value===true,'download async flag mismatch');
    }
  }


  const statementValue=id=>{const statement=pieces.get(id);if(statement?.ref==='js_statement_declare_001'){const declaration=pieces.get(statement.slots.declarationPiece);if(declaration?.slots.declarationItemPieceList.length!==1)return null;const item=pieces.get(declaration.slots.declarationItemPieceList[0]);return {name:definitions.get(item.slots.variableDefinitionRef)?.value,value:item.slots.initializerPiece};}
    const assignment=pieces.get(statement?.slots.expressionPiece);if(assignment?.ref==='js_assign_003')return {name:named(assignment.slots.targetPiece),value:assignment.slots.valuePiece};return null;};
  for(const rule of graph.composition.rules){
    const s=rule.roles;
    if(s?.selection==='page-section-order'){
      const root=pieces.get(rule.ids[0]),order=[s.load,...s.declarations,...s.functions.map(row=>row.id)],actual=model.spacing.plans['FILE:roots'].entities.filter(e=>!e.comment).map(e=>e.id);
      assert(rule.ref==='js_structure_page_001'&&rule.ids.length===1&&root?.ref==='js_file_screen_001'&&root.slots.loadEventPiece===s.load&&(pieces.get(s.load)?.ref==='js_event_load_001'||graph.composition.decompositions.some(macro=>pieces.get(macro.id)?.ref==='js_event_load_001'&&macro.roots.includes(s.load)))&&JSON.stringify(order)===JSON.stringify(s.order)&&JSON.stringify(order)===JSON.stringify(actual),'page section order mismatch');
      assert(JSON.stringify(root.slots.declarationPieceList)===JSON.stringify(s.declarations)&&JSON.stringify(root.slots.functionDeclarationStatementPieceList)===JSON.stringify(s.functions.map(row=>row.id))&&s.functions[0]?.name==='setEvent'&&s.functions.some(row=>row.name==='init'),'page function contract mismatch');
      for(const row of s.functions){const item=statementValue(row.id),fn=pieces.get(item?.value);assert(item?.name===row.name&&/^js_function_/.test(fn?.ref),'page function identity mismatch');}
    }
    if(s?.selection==='page-dependency-order'){
      const fn=pieces.get(rule.ids[0]),body=fn?.slots.statementPieceList;
      assert(rule.ref==='js_structure_page_002'&&fn?.ref==='js_function_001'&&Array.isArray(body)&&s.steps.length>=3,'page dependency owner mismatch');
      const indices=s.steps.map(step=>body.indexOf(step.statement));
      assert(indices.every((index,i)=>index>=0&&(!i||index===indices[i-1]+1)),'page dependency creation order mismatch');
      for(const step of s.steps){const value=statementValue(step.statement);assert(value?.value===step.operation&&value.name===step.name,'page construction identity mismatch');}
      const libraries=s.steps.filter(step=>step.role==='library'),map=s.steps.find(step=>step.role==='map'),server=s.steps.find(step=>step.role==='server'),method=s.steps.find(step=>step.role==='server-method'),features=s.steps.filter(step=>step.role==='feature');
      assert(map&&server&&method&&JSON.stringify(s.steps.map(step=>step.role))===JSON.stringify([...libraries.map(()=>'library'),'map','server','server-method',...features.map(()=>'feature')]),'page dependency phases mismatch');
      const object=pieces.get(map.operation),properties=object?.slots.propertyPieceList?.map(id=>pieces.get(id));
      assert(object?.ref==='js_expr_object_001'&&map.name===s.mapName&&JSON.stringify(libraries.map(step=>step.name))===JSON.stringify(s.libraryBindings)&&JSON.stringify(properties.map(prop=>definitions.get(prop.slots.keyDefinitionOrStringRef)?.value))===JSON.stringify(s.libraryBindings)&&JSON.stringify(properties.map(prop=>named(prop.slots.valuePiece)))===JSON.stringify(s.libraryBindings),'library map identity mismatch');
      for(const step of [...libraries,server,method,...features])assert(pieces.get(step.operation)?.ref==='js_expr_new_001','dependency creation must use new');
      assert(libraries.every(step=>/^ClassLib/.test(named(pieces.get(step.operation).slots.constructorPiece)))&&named(pieces.get(server.operation).slots.constructorPiece)==='ClassServer'&&named(pieces.get(method.operation).slots.constructorPiece)==='ClassServerMethod','dependency constructor type mismatch');
      const args=step=>pieces.get(step.operation).slots.argumentPieceList.map(named);
      assert(JSON.stringify(args(server))===JSON.stringify([map.name])&&JSON.stringify(args(method))===JSON.stringify([map.name,server.name])&&features.every(step=>JSON.stringify(args(step).slice(0,3))===JSON.stringify([map.name,server.name,method.name])),'dependency instance reference mismatch');
    }
  }


  const alignmentText=(id,seen=new Set())=>{assert(!seen.has(id),'cyclic alignment expression');seen.add(id);const p=pieces.get(id);assert(p,'alignment expression missing');let text;
    if(['js_expr_identifier_001','js_value_ref_001','js_expr_private_001'].includes(p.ref))text=String(definitions.get(p.slots.definitionRef||p.slots.valueDefinitionRef||p.slots.privateDefinitionRef)?.value);
    else if(p.ref==='js_expr_string_single_001'){const value=definitions.get(p.slots.stringDataRef)?.value;assert(typeof value==='string','alignment string type mismatch');text="'"+JSON.stringify(value).slice(1,-1).replace(/\\"/g,'"').replace(/'/g,"\\'")+"'";}
    else if(p.ref==='js_expr_this_001')text='this';
    else if(p.ref==='js_value_literal_001')text=JSON.stringify(definitions.get(p.slots.literalDataRef)?.value);
    else if(p.ref==='js_expr_member_001')text=alignmentText(p.slots.receiverPiece,seen)+'.'+String(definitions.get(p.slots.memberDefinitionRef)?.value);
    else assert(false,'unsupported inline alignment expression');
    seen.delete(id);return text;
  };
  for(const group of graph.alignment.groups)if(group.ref==='js_align_object_001'){
    const owner=pieces.get(group.owner);assert(owner?.ref==='js_expr_object_001'&&group.ids.length>=2&&JSON.stringify(group.ids)===JSON.stringify(owner.slots.propertyPieceList),'object alignment owner mismatch');
    const width=Math.max(...group.ids.map(id=>{const d=definitions.get(pieces.get(id).slots.keyDefinitionOrStringRef);return(d.role==='literal'?JSON.stringify(d.value):String(d.value)).length;}));assert(group.width===width,'object key width mismatch');
  }
  for(const rule of graph.composition.rules)if(rule.roles?.selection==='internal-alignment'){
    const s=rule.roles,ref={arguments:'js_align_arguments_001',callee:'js_align_call_001',receiver:'js_align_member_001',index:'js_align_subscript_001'}[s.relation],group=graph.alignment.groups.find(g=>g.ref===ref&&JSON.stringify(g.ids)===JSON.stringify(rule.ids));
    assert(ref===rule.ref&&group&&s.purpose?.trim()&&s.members.length===rule.ids.length&&rule.ids.length>=2,'internal alignment contract missing');
    assert(Number.isSafeInteger(s.sourceRange.start)&&Number.isSafeInteger(s.sourceRange.end)&&s.sourceRange.end>s.sourceRange.start&&/^[a-f0-9]{64}$/.test(s.sourceRange.sha256),'alignment source identity invalid');
    const expected={arguments:'js_expr_call_002',callee:'js_expr_new_001',receiver:'js_expr_member_001',index:'js_expr_element_001'}[s.relation];assert(rule.ids.every(id=>pieces.get(id)?.ref===expected),'alignment operand kind mismatch');
    if(s.relation==='arguments'){
      const rows=rule.ids.map(id=>pieces.get(id).slots.argumentPieceList.map(id=>alignmentText(id)));
      assert(rows[0].length>0&&rows.every(row=>row.length===rows[0].length),'argument alignment arity mismatch');const widths=rows[0].map((_,i)=>Math.max(...rows.map(row=>row[i].length)));
      assert(JSON.stringify(widths)===JSON.stringify(s.widths)&&JSON.stringify(widths)===JSON.stringify(group.widths)&&rule.ids.every(id=>JSON.stringify(graph.alignment.argument[id]?.widths)===JSON.stringify(widths)),'argument width mismatch');
    }else{
      const slot={callee:'constructorPiece',receiver:'receiverPiece',index:'indexPiece'}[s.relation],width=Math.max(...rule.ids.map(id=>alignmentText(pieces.get(id).slots[slot]).length));
      assert(width===s.width&&width===group.width,'internal alignment width mismatch');
      if(s.relation==='callee')assert(rule.ids.every(id=>graph.alignment.call[id]?.calleeWidth===width),'callee alignment width missing');
      if(s.relation==='index')assert(rule.ids.every(id=>graph.alignment.subscript[id]?.indexWidth===width),'subscript alignment width missing');
    }
  }


  const callPath=(id,seen=new Set())=>{if(seen.has(id))return '';seen.add(id);const p=pieces.get(id);if(!p)return '';if(p.ref==='js_expr_identifier_001'||p.ref==='js_value_ref_001')return named(id);if(p.ref==='js_expr_this_001')return 'this';if(p.ref==='js_expr_member_001')return callPath(p.slots.receiverPiece,seen)+'.'+definitions.get(p.slots.memberDefinitionRef)?.value;return '';};
  const statementCall=id=>{const p=pieces.get(id);return p?.ref==='js_statement_expr_001'?pieces.get(p.slots.expressionPiece):null;};
  const literal=id=>definitions.get(pieces.get(id)?.slots.literalDataRef||pieces.get(id)?.slots.stringDataRef)?.value;
  const assertCall=(id,path,args)=>{const p=pieces.get(id);assert(p?.ref==='js_expr_call_002'&&callPath(p.slots.calleePiece)===path&&p.slots.argumentPieceList.length===args.length&&args.every((value,i)=>value===null||value===named(p.slots.argumentPieceList[i])||value===literal(p.slots.argumentPieceList[i])),'script loading call contract mismatch');};
  const assertAssignment=(statement,path,value)=>{const p=statementCall(statement);assert(p?.ref==='js_assign_003'&&callPath(p.slots.targetPiece)===path&&(typeof value==='boolean'?value===literal(p.slots.valuePiece):value===p.slots.valuePiece),'script loading assignment contract mismatch');};
  for(const rule of graph.composition.rules){
    const s=rule.roles;
    if(s?.selection==='loader-file-order'){
      const actual=model.spacing.plans['FILE:roots'].entities.filter(e=>!e.comment).map(e=>e.id),expected=[s.base,s.common,s.page,...(s.startup?[s.startup]:[])];
      assert(rule.ref==='js_structure_loader_001'&&rule.ids.length===1&&pieces.get(rule.ids[0])?.ref==='js_file_001'&&JSON.stringify(actual)===JSON.stringify(expected)&&JSON.stringify(expected)===JSON.stringify(s.order),'loader file order mismatch');
      assert(graph.composition.rules.some(child=>child.ref==='js_structure_loader_002'&&child.ids[0]===statementValue(s.common)?.value)&&graph.composition.rules.some(child=>child.ref==='js_structure_loader_003'&&child.ids[0]===statementValue(s.page)?.value),'loader algorithm composition missing');
      assert(statementValue(s.base)?.name==='urlImportJsRoot'&&statementValue(s.common)?.name==='importJs'&&statementValue(s.page)?.name==='importJsInfoMain','loader declaration roles mismatch');if(s.startup)assertCall(statementCall(s.startup)?.id,'importJsInfoMain',[]);
    }
    if(s?.selection==='ordered-script-loading'){
      const fn=pieces.get(rule.ids[0]),loop=pieces.get(s.loop),paths=pieces.get(s.paths),onload=pieces.get(s.onloadFunction);
      assert(rule.ref==='js_structure_loader_002'&&fn?.ref==='js_function_001'&&fn.slots.parameterPieceList.length===1&&named(fn.slots.parameterPieceList[0])===s.callbackName&&JSON.stringify(fn.slots.statementPieceList)===JSON.stringify(s.body)&&s.body.length===3&&loop?.ref==='js_loop_of_001'&&s.body[2]===loop.id&&JSON.stringify(loop.slots.statementPieceList)===JSON.stringify(s.loopBody)&&s.loopBody.length===6,'common loader body order mismatch');
      assert(statementValue(s.body[0])?.value===s.paths&&statementValue(s.body[0])?.name===s.pathsName&&['js_expr_array_001','js_expr_array_rows_001'].includes(paths?.ref)&&named(loop.slots.iterablePiece)===s.pathsName&&statementValue(s.body[1])?.name===s.counterName&&literal(statementValue(s.body[1])?.value)===0,'loader paths and counter mismatch');
      const values=paths.slots.elementPieceList.map(literal),rank=v=>/^plugin\//.test(v)?0:/\/lib\//.test(v)?1:/\/ClassServer\.js$/.test(v)?2:/\/ClassServerMethod\.js$/.test(v)?3:4;
      assert(values.length>0&&values.every(v=>typeof v==='string'&&v.endsWith('.js'))&&new Set(values).size===values.length&&values.every((v,i)=>!i||rank(v)>=rank(values[i-1]))&&values.every((v,i)=>!v.includes('/ClassArticle/')||values.findIndex(p=>p.endsWith('/ClassArticle.js'))>=0&&values.findIndex(p=>p.endsWith('/ClassArticle.js'))<i),'loader dependency path order mismatch');
      const created=statementValue(s.loopBody[0]),url=statementValue(s.loopBody[1]);assert(created?.name===s.scriptName,'script definition mismatch');assertCall(created.value,'document.createElement',['script']);
      const source=pieces.get(url?.value),sourceUrl=pieces.get(source?.slots.receiverPiece),loopDecl=pieces.get(loop.slots.declarationPiece),iterator=pieces.get(loopDecl?.slots.declarationItemPieceList[0]);
      assert(source?.ref==='js_expr_member_001'&&definitions.get(source.slots.memberDefinitionRef)?.value==='href'&&sourceUrl?.ref==='js_expr_new_001'&&named(sourceUrl.slots.constructorPiece)==='URL'&&sourceUrl.slots.argumentPieceList.length===2&&named(sourceUrl.slots.argumentPieceList[0])===definitions.get(iterator?.slots.variableDefinitionRef)?.value&&named(sourceUrl.slots.argumentPieceList[1])===s.baseName,'script source URL identity mismatch');
      assertCall(statementCall(s.loopBody[2])?.id,s.scriptName+'.setAttribute',['src',url.name]);assertAssignment(s.loopBody[3],s.scriptName+'.async',false);assertAssignment(s.loopBody[4],s.scriptName+'.onload',s.onloadFunction);assertCall(statementCall(s.loopBody[5])?.id,'document.head.appendChild',[s.scriptName]);
      assert(onload?.ref==='js_function_001'&&JSON.stringify(onload.slots.statementPieceList)===JSON.stringify(s.completionBody)&&s.completionBody.length===2,'onload completion body mismatch');
      const increment=statementCall(s.completionBody[0]),guard=pieces.get(s.completionBody[1]),condition=pieces.get(guard?.slots.conditionPiece),callback=pieces.get(s.callback);
      assert(increment?.ref==='js_expr_increment_001'&&named(increment.slots.targetPiece)===s.counterName&&['js_if_007','js_if_009'].includes(guard?.ref)&&!guard.continuation?.length&&condition?.ref==='js_expr_binary_001'&&pieces.get(condition.slots.operatorPiece)?.ref==='js_op_equal_001'&&named(condition.slots.leftPiece)===s.counterName&&callPath(condition.slots.rightPiece)===s.pathsName+'.length'&&(guard.ref==='js_if_007'?statementCall(guard.slots.statementPiece)?.id===callback?.id:guard.slots.statementPieceList.length===1&&statementCall(guard.slots.statementPieceList[0])?.id===callback?.id),'onload completion counter and guard mismatch');assertCall(s.callback,s.callbackName,[]);
    }
    if(s?.selection==='page-script-loading'){
      const fn=pieces.get(rule.ids[0]),map=pieces.get(s.map),guard=pieces.get(s.guard);
      assert(rule.ref==='js_structure_loader_003'&&fn?.ref==='js_function_001'&&fn.slots.parameterPieceList.length===0&&JSON.stringify(fn.slots.statementPieceList)===JSON.stringify(s.body)&&s.body.length===9&&s.body[4]===s.guard&&map?.ref==='js_expr_object_001'&&statementValue(s.body[2])?.value===map.id&&statementValue(s.body[2])?.name===s.mapName,'page loader body and map order mismatch');
      const properties=map.slots.propertyPieceList.map(id=>pieces.get(id));assert(properties.length>0&&properties.every(prop=>String(definitions.get(prop.slots.keyDefinitionOrStringRef)?.value).endsWith('.html')&&typeof literal(prop.slots.valuePiece)==='string'&&literal(prop.slots.valuePiece).endsWith('.js')),'page script map contract mismatch');
      const path=statementValue(s.body[3]),lookup=pieces.get(path?.value),condition=pieces.get(guard?.slots.conditionPiece);
      assert(path?.name===s.pathName&&lookup?.ref==='js_expr_element_001'&&named(lookup.slots.receiverPiece)===s.mapName&&['js_if_005','js_if_007'].includes(guard.ref)&&condition?.ref==='js_expr_binary_001'&&named(condition.slots.leftPiece)===s.pathName&&literal(condition.slots.rightPiece)===null&&pieces.get(condition.slots.operatorPiece)?.ref==='js_op_equal_001','page lookup guard mismatch');
      const script=statementValue(s.body[5]);assert(script?.name===s.scriptName,'page script definition mismatch');assertCall(script.value,'document.createElement',['script']);assertCall(statementCall(s.body[6])?.id,s.scriptName+'.setAttribute',['src',s.pathName]);assertAssignment(s.body[7],s.scriptName+'.async',false);assertCall(statementCall(s.body[8])?.id,'document.head.appendChild',[s.scriptName]);
    }
  }


  for(const rule of graph.composition.rules)if(rule.roles?.selection==='preparation-function-reason'){
    const s=rule.roles,fn=pieces.get(s.function),value=statementValue(s.ownerStatement),heading=pieces.get(s.heading),reason=pieces.get(s.reason),dependencies=pieces.get(s.dependencies);
    assert(rule.ref==='js_comment_function_reason_001'&&fn?.ref==='js_function_001'&&value?.value===fn.id&&value.name===s.functionName&&heading?.ref==='js_comment_function_001'&&reason?.ref==='js_comment_note_001'&&dependencies?.ref==='js_comment_note_001'&&JSON.stringify(rule.ids)===JSON.stringify([fn.id,heading.id,reason.id,dependencies.id]),'preparation function ownership mismatch');
    assert(typeof s.normalInitializationName==='string'&&/^[A-Za-z_$][\w$]*$/.test(s.normalInitializationName)&&s.timing?.trim()&&s.reasonText?.trim()&&s.dependencyText?.trim(),'preparation timing contract missing');
    for(const [comment,text]of[[reason,s.reasonText],[dependencies,s.dependencyText]])assert(definitions.get(comment.slots.designMeaningRef)?.value===text&&definitions.get(comment.slots.notePrefixStyleRef)?.value?.value===2,'preparation explanation format mismatch');

    assert(Array.isArray(s.stateNames)&&s.stateNames.length>0&&typeof s.initialState==='string'&&Array.isArray(s.allowedCallPrefixes)&&s.allowedCallPrefixes.every(prefix=>['window.','document.','Date.','performance.','console.'].includes(prefix)),'preparation dependency contract invalid');
    let effect=false;const seen=new Set();
    function inspect(id,nested=false){if(seen.has(id))return;seen.add(id);const p=pieces.get(id);if(!p)return;nested=nested||id!==fn.id&&/^js_function_/.test(p.ref);
      if(!nested&&p.ref==='js_assign_003'&&s.stateNames.includes(named(p.slots.targetPiece))&&literal(p.slots.valuePiece)===s.initialState)effect=true;
      if(!nested&&p.ref==='js_if_001'&&s.stateNames.includes(definitions.get(p.slots.targetRef)?.value)&&literal(p.slots.valuePiece)===s.initialState)effect=true;
      if(p.ref==='js_expr_call_002')assert(s.allowedCallPrefixes.some(prefix=>callPath(p.slots.calleePiece).startsWith(prefix)),'uninitialized dependency used in preparation');
      if(p.ref==='js_expr_new_001')assert(['Date','URL','Promise'].includes(named(p.slots.constructorPiece)),'nonstandard constructor used in preparation');
      for(const value of Object.values(p.slots).flat())if(pieces.has(value))inspect(value,nested);for(const next of p.continuation||[])inspect(next,nested);
    }inspect(fn.id);assert(effect,'preparation state effect missing');

    let comments=model.comments.leading[s.ownerStatement]||[];if(!comments.length)for(const plan of Object.values(model.spacing.plans)){let at=plan.entities.findIndex(e=>e.id===s.ownerStatement);if(at<0)continue;const ids=[];while(at>0&&plan.entities[at-1].comment&&plan.boundaries[at].count===0)ids.unshift(plan.entities[--at].id);if(ids.length){comments=ids;break;}}
    assert(comments.includes(s.heading)&&comments.indexOf(s.heading)<comments.indexOf(s.reason)&&comments.indexOf(s.reason)<comments.indexOf(s.dependencies),'preparation explanation order mismatch');
  }


  for(const rule of graph.composition.rules)if(rule.roles?.selection==='preparation-page-order'){
    const s=rule.roles,root=pieces.get(rule.ids[0]),order=model.spacing.plans['FILE:roots'].entities.filter(e=>!e.comment).map(e=>e.id),prep=pieces.get(s.preparation),value=statementValue(s.preparationStatement),reason=graph.composition.rules.find(r=>r.ref==='js_comment_function_reason_001'&&r.roles?.function===prep?.id&&r.roles.ownerStatement===s.preparationStatement);
    assert(rule.ref==='js_structure_page_003'&&root?.ref==='js_file_001'&&JSON.stringify(order)===JSON.stringify(s.order)&&value?.value===prep?.id&&value.name===s.preparationName&&prep.ref==='js_function_001'&&reason,'preparation page function contract mismatch');
    assert(order.indexOf(s.preparationStatement)<order.indexOf(s.load)&&s.receipt.length>0&&s.receipt.every(id=>order.indexOf(id)>=0&&order.indexOf(id)<order.indexOf(s.preparationStatement)),'preparation declaration timing mismatch');
    let stateDeclared=false;for(const id of s.receipt){const statement=pieces.get(id),declaration=pieces.get(statement?.slots.declarationPiece);assert(statement?.ref==='js_statement_declare_001'&&declaration?.slots.declarationItemPieceList.every(id=>!pieces.get(id)?.slots.initializerPiece),'receipt state must be declared without initialization');if(declaration.slots.declarationItemPieceList.some(id=>definitions.get(pieces.get(id).slots.variableDefinitionRef)?.value===s.stateName))stateDeclared=true;}assert(stateDeclared,'receipt state definition missing');
    const guarded=pieces.get(prep.slots.statementPieceList[0]),condition=pieces.get(guarded?.slots.conditionPiece);
    assert(prep.slots.statementPieceList.length===1&&!guarded.continuation?.length&&condition?.ref==='js_expr_binary_001'&&pieces.get(condition.slots.operatorPiece)?.ref==='js_op_strict_equal_001'&&named(condition.slots.leftPiece)===s.stateName&&named(condition.slots.rightPiece)==='undefined','preparation idempotence guard missing');
    let assignment;if(guarded.ref==='js_if_001')assert(definitions.get(guarded.slots.targetRef)?.value===s.stateName&&literal(guarded.slots.valuePiece)===s.initialState,'preparation state transition mismatch');else{const body=guarded.slots.statementPieceList||pieces.get(guarded.slots.statementPiece)?.slots.statementPieceList||[];assert(body.length===1,'preparation guard must contain one state assignment');assignment=statementCall(body[0]);assert(assignment?.ref==='js_assign_003'&&named(assignment.slots.targetPiece)===s.stateName&&literal(assignment.slots.valuePiece)===s.initialState,'preparation state transition mismatch');}
    assert(s.early.length===1&&(pieces.get(s.load)?.ref==='js_event_load_001'||graph.composition.decompositions.some(m=>pieces.get(m.id)?.ref==='js_event_load_001'&&m.roots.includes(s.load))),'normal load contract missing');
    const early=s.early[0],event=statementCall(early.statement),callback=pieces.get(early.callback),call=pieces.get(early.call);
    assertCall(event?.id,'document.addEventListener',['readystatechange',null]);assert(event.slots.argumentPieceList[1]===callback?.id&&['js_function_003','js_function_004'].includes(callback.ref)&&callback.slots.parameterPieceList.length===0,'early event callback mismatch');assertCall(call?.id,s.preparationName,[]);
    assert(callback.ref==='js_function_004'?callback.slots.expressionPiece===call.id:callback.slots.statementPieceList.length===1&&statementCall(callback.slots.statementPieceList[0])?.id===call.id,'early event preparation call order mismatch');
  }


  for(const rule of graph.composition.rules){
    const s=rule.roles;
    if(!['json-service-pipeline','conditional-request-correction','raw-transfer-result'].includes(s?.selection))continue;
    const method=pieces.get(rule.ids[0]),body=method?.slots.statementPieceList;
    assert(rule.ids.length===1&&method?.ref==='js_method_001'&&JSON.stringify(body)===JSON.stringify(s.body),'service method body order mismatch');
    if(s.selection==='conditional-request-correction'){
      assert(rule.ref==='js_structure_server_method_003'&&s.corrections.length>0&&s.operations.length>0,'request correction stage missing');
      const request=body.findIndex(id=>statementValue(id)?.value===s.request),call=body.indexOf(s.serverStatement);
      assert(request>=0&&call>request&&pieces.get(s.request)?.ref==='js_expr_object_001','request must be created before corrections');
      for(const id of s.corrections)assert(/^js_if_/.test(pieces.get(id)?.ref)&&body.indexOf(id)>request&&body.indexOf(id)<call,'request correction ordering mismatch');
      const root=id=>{const piece=pieces.get(id);return piece?.ref==='js_expr_member_001'||piece?.ref==='js_expr_element_001'?root(piece.slots.receiverPiece):named(id);};
      const reachable=(id,target,seen=new Set())=>{if(id===target)return true;if(seen.has(id))return false;seen.add(id);const item=pieces.get(id);return Object.values(item?.slots||{}).flatMap(v=>Array.isArray(v)?v:[v]).some(child=>pieces.has(child)&&reachable(child,target,seen));};
      for(const id of s.operations){const p=pieces.get(id),target=p?.slots.targetPiece||p?.slots.propertyReferencePiece;assert(['js_assign_003','js_expr_delete_001'].includes(p?.ref)&&root(target)===s.requestName&&s.corrections.some(owner=>reachable(owner,id)),'correction operation must change the owned request');}
      continue;
    }
    const call=pieces.get(s.serverCall),member=pieces.get(call?.slots.calleePiece),responseIndex=body.findIndex(id=>statementValue(id)?.value===call?.id);
    assert(call?.ref==='js_expr_call_002'&&member?.ref==='js_expr_member_001'&&callPath(member.slots.receiverPiece)==='this.#classServer'&&definitions.get(member.slots.memberDefinitionRef)?.value===named(method.id)&&responseIndex>=0&&statementValue(body[responseIndex]).name===s.responseName,'service API/result identity mismatch');
    if(s.request){assert(pieces.get(s.request)?.ref==='js_expr_object_001'&&body.slice(0,responseIndex).some(id=>statementValue(id)?.name===s.requestName&&statementValue(id)?.value===s.request)&&named(call.slots.argumentPieceList[0])===s.requestName,'service request identity mismatch');}
    if(s.selection==='raw-transfer-result'){
      const returned=pieces.get(s.returned),value=pieces.get(returned?.slots.expressionPiece);
      const key=value?.ref==='js_expr_element_001'?valueOf(value.slots.indexPiece):definitions.get(value?.slots.memberDefinitionRef)?.value;
      const keys=pieces.get(s.request).slots.propertyPieceList.map(id=>definitions.get(pieces.get(id).slots.keyDefinitionOrStringRef)?.value);
      assert(rule.ref==='js_structure_server_method_004'&&named(method.id)==='downloadFile'&&body.length===3&&responseIndex===1&&body[2]===returned?.id&&returned.ref==='js_return_001'&&key==='bl'&&key===s.resultKey&&named(value.slots.receiverPiece)===s.responseName&&JSON.stringify(keys)===JSON.stringify(['fileName','fileType','filePath']),'raw transfer response contract mismatch');
      continue;
    }
    const refresh=pieces.get(s.refresh),failure=pieces.get(s.failure),condition=pieces.get(failure?.slots.conditionPiece);
    assert(rule.ref==='js_structure_server_method_002'&&body[responseIndex+1]&&pieces.get(body[responseIndex+1]).slots.expressionPiece===refresh?.id&&refresh.ref==='js_expr_call_002'&&callPath(refresh.slots.calleePiece)==='this.#refreshParamServer'&&refresh.slots.argumentPieceList.length===1&&named(refresh.slots.argumentPieceList[0])===s.responseName,'service state update order/response mismatch');
    assert(body[responseIndex+2]===failure?.id&&['js_if_005','js_if_007','js_if_009'].includes(failure?.ref),'service failure guard missing');
    assert(condition.ref==='js_expr_not_002'&&callPath(condition.slots.expressionPiece)==='this.blSuccess','failure state identity mismatch');
    const returns=failure.ref==='js_if_009'?failure.slots.statementPieceList:failure.ref==='js_if_007'?[failure.slots.statementPiece]:[];
    if(s.failedReturn)assert(returns.includes(s.failedReturn)&&pieces.get(s.failedReturn)?.ref==='js_return_001','failure return ownership mismatch');
    if(s.returned)assert(body[responseIndex+3]===s.returned&&pieces.get(s.returned)?.ref==='js_return_001'&&body.length===responseIndex+4,'service result return order mismatch');
    else assert(body.length===responseIndex+3,'unexpected service trailing stage');
  }


  for(const rule of graph.composition.rules){
    const s=rule.roles;if(s?.selection!=='transport-stage-contract')continue;
    const orders={
      js_structure_transport_002:['cache-read-or-delete','this-binding','data-type','result','request-default','request-conversion','debug','ajax','cache-write','return'],
      js_structure_transport_003:['file','chunk-size','total-bytes','file-name','chunk-count','read-offset','chunk-number','temporary-name','reader-function','first-read'],
      js_structure_transport_004:['file-name','file-type','file-path','route','compatibility-result','return'],
      js_structure_transport_005:['result','form-data','append-request','this-binding','ajax','return'],
      js_structure_transport_006:['result','request-default','xhr','open','header','handler','conversion','send','return']
    },method=pieces.get(rule.ids[0]),body=method?.slots.statementPieceList,b=s.bindings;
    assert(rule.ids.length===1&&method?.ref==='js_method_001'&&rule.ref===s.kind&&JSON.stringify(body)===JSON.stringify(s.body)&&JSON.stringify(s.stages)===JSON.stringify(orders[rule.ref]),'transport stage order mismatch');
    const reachable=(id,target,seen=new Set())=>{if(id===target)return true;if(seen.has(id))return false;seen.add(id);return [...Object.values(pieces.get(id)?.slots||{}).flatMap(v=>Array.isArray(v)?v:[v]),...(pieces.get(id)?.continuation||[])].some(child=>pieces.has(child)&&reachable(child,target,seen));};
    for(const row of s.calls){const call=pieces.get(row.id);assert(call?.ref==='js_expr_call_002'&&callPath(call.slots.calleePiece)===row.callee&&JSON.stringify(call.slots.argumentPieceList)===JSON.stringify(row.arguments)&&reachable(method.id,row.id),'transport call identity/ownership mismatch '+JSON.stringify({row,ref:call?.ref,actual:callPath(call?.slots.calleePiece),actualArgs:call?.slots.argumentPieceList,owned:reachable(method.id,row.id)}));}
    const stageCall=(index,path)=>{const statement=pieces.get(body[index]),id=statement?.slots.expressionPiece||statementValue(body[index])?.value;const row=s.calls.find(row=>row.id===id&&row.callee===path);assert(row,'transport stage call missing '+path);return pieces.get(row.id);};
    const returned=pieces.get(body.at(-1));
    if(rule.ref!=='js_structure_transport_003')assert(returned?.ref==='js_return_001'&&named(returned.slots.expressionPiece)===b.response,'transport result binding mismatch');
    if(rule.ref==='js_structure_transport_006'){
      assert(named(method.id)==='xhrPost'&&statementValue(body[0])?.name===b.response&&statementValue(body[2])?.name===b.xhr&&named(pieces.get(statementValue(body[2])?.value)?.slots.constructorPiece)==='XMLHttpRequest','XHR local binding mismatch');
      const open=stageCall(3,b.xhr+'.open'),header=stageCall(4,b.xhr+'.setRequestHeader'),conversion=stageCall(6,'this.#localTransArrayToUrlParam'),send=stageCall(7,b.xhr+'.send');
      assert(valueOf(open.slots.argumentPieceList[0])==='POST'&&named(open.slots.argumentPieceList[1])==='url'&&named(open.slots.argumentPieceList[2])==='blAsync'&&valueOf(header.slots.argumentPieceList[0])==='content-type'&&valueOf(header.slots.argumentPieceList[1])==='application/x-www-form-urlencoded;charset=UTF-8'&&named(conversion.slots.argumentPieceList[0])==='request'&&statementValue(body[6])?.name===b.param&&named(send.slots.argumentPieceList[0])===b.param,'XHR HTTP/data contract mismatch');
    }
    if(rule.ref==='js_structure_transport_004'){
      assert(named(method.id)==='ajaxDownload'&&b.blMeaning==='compatibility-constant-not-completion','download completion meaning mismatch');
      for(const[index,key]of ['fileName','fileType','filePath'].entries()){const row=statementValue(body[index]),value=pieces.get(row?.value);assert(row?.name===b[key]&&value?.ref==='js_expr_element_001'&&named(value.slots.receiverPiece)==='request'&&valueOf(value.slots.indexPiece)===key,'download request key mismatch');}
      assert(s.calls.length===2&&s.calls[0].callee==='this.#localAjaxDownloadBlob'&&s.calls[1].callee==='this.#localAjaxDownloadText'&&s.calls.every(row=>reachable(body[3],row.id)&&JSON.stringify(row.arguments.map(id=>callPath(id)))===JSON.stringify([b.fileName,'url','blAsync','request'])),'download branch transfer mismatch');
      const object=pieces.get(statementValue(body[4])?.value),props=object?.slots.propertyPieceList?.map(id=>pieces.get(id));assert(props?.length===1&&definitions.get(props[0].slots.keyDefinitionOrStringRef)?.value==='bl'&&valueOf(props[0].slots.valuePiece)===true,'download compatibility constant mismatch');
    }
    if(rule.ref==='js_structure_transport_002'||rule.ref==='js_structure_transport_005'){
      const form=rule.ref.endsWith('005'),ajax=stageCall(form?4:7,'$.ajax'),settings=pieces.get(ajax.slots.argumentPieceList[0]),properties=new Map(settings?.slots.propertyPieceList?.map(id=>{const p=pieces.get(id);return[definitions.get(p.slots.keyDefinitionOrStringRef)?.value,p.slots.valuePiece];})||[]);
      assert(ajax.slots.argumentPieceList.length===1&&settings?.ref==='js_expr_object_001'&&valueOf(properties.get('type'))==='POST'&&named(properties.get('url'))==='url'&&named(properties.get('async'))==='blAsync'&&/^js_function_/.test(pieces.get(properties.get('success'))?.ref)&&/^js_function_/.test(pieces.get(properties.get('error'))?.ref),'ajax fixed settings mismatch');
      assert(named(properties.get('data'))===(form?b.form:'request'),'ajax request identity mismatch');
      if(form){assert(named(method.id)==='ajaxUploadTemp'&&['cache','contentType','processData'].every(key=>valueOf(properties.get(key))===false)&&valueOf(properties.get('dataType'))==='html'&&named(pieces.get(statementValue(body[1])?.value)?.slots.constructorPiece)==='FormData','FormData settings mismatch');}
      else assert(named(method.id)==='ajaxPost'&&named(properties.get('dataType'))===b.dataType&&s.calls.some(row=>row.callee==='sessionStorage.getItem'&&reachable(body[0],row.id))&&s.calls.some(row=>row.callee==='sessionStorage.removeItem'&&reachable(body[0],row.id))&&s.calls.some(row=>row.callee==='sessionStorage.setItem'&&reachable(body[8],row.id)),'cache storage stage mismatch');
    }
    if(rule.ref==='js_structure_transport_003'){
      assert(named(method.id)==='ajaxUpload'&&b.callbackMeaning==='file-read-not-http-completion'&&statementValue(body[8])?.name===b.upload&&/^js_function_/.test(pieces.get(statementValue(body[8])?.value)?.ref),'chunk reader binding mismatch');
      const first=stageCall(9,b.upload);assert(pieces.get(first.slots.argumentPieceList[0])?.ref==='js_expr_this_001'&&s.calls.some(row=>row.callee===b.receiver+'.#localUploadChunkFile'&&row.arguments.length===6&&reachable(body[8],row.id))&&s.calls.some(row=>row.callee==='progress'&&row.arguments.length===2&&reachable(body[8],row.id)),'chunk send/progress sequence missing');
    }
  }

  for(const rule of graph.composition.rules){const r=rule.roles;if(r?.selection!=='designed-conditional-call')continue;const owner=pieces.get(rule.ids[0]),call=pieces.get(owner?.slots.callPiece);
    assert(rule.ref==='js_if_002'&&rule.ids.length===1&&owner?.ref==='js_if_002'&&call?.ref==='js_expr_call_002'&&callPath(call.slots.calleePiece)===r.callee&&owner.slots.functionDescriptionRef===r.descriptionRef&&definitions.get(r.descriptionRef)?.role==='meaning'&&r.returnType==='string'&&r.effects?.trim(),'conditional call description contract mismatch');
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
    if (group.ref === 'js_comment_inline_001') {
      assert(group.ids.length >= 2 && new Set(group.ids).size === group.ids.length, 'inline alignment requires distinct owners');
      const plan = Object.values(model.spacing.plans).find(plan => {
        const at = plan.entities.findIndex(entity => entity.id === group.ids[0]);
        return at >= 0 && group.ids.every((id, offset) => plan.entities[at + offset]?.id === id &&
          !plan.entities[at + offset].comment && (!offset || plan.boundaries[at + offset].count === 0));
      });
      assert(plan && group.ids.filter(id => (model.comments.inline[id] || []).length).length >= 2,
        'inline alignment requires consecutive code owners with inline comments');
    }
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
  if (registry.has('js_blank_108')) {
    const headedBranches=new Set(graph.composition.rules.filter(rule=>rule.ref==='js_if_012'&&rule.roles?.selection==='headed-branch-chain').flatMap(rule=>rule.roles.branches.map(branch=>branch.id)));
    const scopes = new Set();
    function inspect(id, insideFunction) {
      const p = pieces.get(id);
      if (!p || p.ref.startsWith('js_comment_')) return;
      const key = id + ':' + insideFunction;
      if (scopes.has(key)) return;
      scopes.add(key);
      const fn = /^(?:js_function_|js_method_|js_constructor_)/.test(p.ref);
      if (fn && insideFunction && p.slots.statementPieceList) {
        const plan = model.spacing.plans[id + ':statementPieceList'];
        assert(plan && plan.fixed === 'js_blank_108' && plan.boundaries.every(b => b.ref === 'js_blank_108' && b.count === 0), 'internal function body must use zero blank lines');
      }
      if (!headedBranches.has(id) && (p.ref === 'js_if_007' || p.ref === 'js_if_008' || p.ref === 'js_if_009')) {
        const leading = model.comments.leading[id] || [];
        assert(pieces.get(leading.at(-1))?.ref === 'js_comment_condition_001' ||
          historicalFormat?.uncommentedConditions.includes(id), 'if requires an owned condition comment directly before it');
      }
      if (p.ref === 'js_if_008') {
        const ids = p.slots.statementPieceList;
        assert(ids.length >= 1, 'single-line if needs a statement');
        assert(!p.continuation?.length, 'single-line if cannot have a continuation');
        const plan = model.spacing.plans[id + ':statementPieceList'];
        assert(plan && plan.entities.length === ids.length && plan.entities.every(entity => !entity.comment) &&
          plan.boundaries.every(boundary => boundary.count === 0), 'single-line if body layout must be uninterrupted');
        const hasComments = (childId, seen = new Set()) => {
          if (seen.has(childId)) return false;
          seen.add(childId);
          const child = pieces.get(childId);
          return (model.comments.leading[childId] || []).length || (model.comments.inline[childId] || []).length ||
            Object.entries(model.comments.tails).some(([key, values]) => key.startsWith(childId + ':') && values.length) ||
            Object.values(child.slots).flat().some(value => pieces.has(value) && hasComments(value, seen));
        };
        assert(!ids.some(child => hasComments(child)), 'single-line if cannot hide owned body comments');
        if (ids.length > 1) {
          const first = pieces.get(ids[0]), last = pieces.get(ids[1]);
          const call = first?.ref === 'js_statement_expr_001' && pieces.get(first.slots.expressionPiece);
          const rules = graph.composition.rules.filter(rule => rule.ref === 'js_if_008' && rule.ids.includes(id));
          assert(ids.length === 2 && call?.ref === 'js_expr_call_002' && /^js_return_00[12]$/.test(last?.ref || ''),
            'single-line multiple statements require a message call followed by return');
          assert(rules.length === 1 && rules[0].ids.length === 1 && rules[0].roles.selection === 'message-then-return' &&
            rules[0].roles.display === ids[0] && rules[0].roles.exit === ids[1] &&
            rules[0].roles.messageCallee === call.slots.calleePiece, 'single-line message design mismatch');
        }
      }
      if (!headedBranches.has(id) && (p.ref === 'js_if_010' || p.ref === 'js_if_011')) {
        const connection = graph.branchConnections.find(c => c.next === id);
        const previous=pieces.get(connection?.previous),body=pieces.get(previous?.slots.branchPiece||previous?.slots.statementPiece||connection?.previous);
        const owned=previous?.ref==='js_if_009'||body?.ref==='js_block_001' ? pieces.get(connection?.comments.at(-1))?.ref==='js_comment_condition_001'&&connection.headingOwner===id&&connection.headingOutput?.position==='beforeClosingBrace' : pieces.get(model.comments.leading[id]?.at(-1))?.ref==='js_comment_condition_001'&&!connection?.headingOutput;
        const exempt = p.ref === 'js_if_011' ? Boolean(connection) : historicalFormat?.uncommentedConditions.includes(id);
        assert(connection && (owned || exempt),'continuation requires its own condition comment');
      }
      if (p.ref === 'js_expr_array_rows_001') assert(p.slots.elementPieceList.length >= 20, 'array rows require at least 20 elements');
      if (p.ref === 'js_expr_new_001') {
        const constructor = pieces.get(p.slots.constructorPiece), arg = pieces.get(p.slots.argumentPieceList[0]);
        if (constructor?.ref === 'js_expr_identifier_001' && definitions.get(constructor.slots.definitionRef)?.value === 'Promise' && arg && /^js_function_00[134]$/.test(arg.ref))
          assert(graph.composition.rules.some(r => r.ref === 'js_promise_executor_001' && r.ids.includes(arg.id) && r.roles?.constructor === id), 'Promise executor dedicated form is missing');
      }
      for (const value of Object.values(p.slots).flat()) if (pieces.has(value)) inspect(value, insideFunction || fn);
      for (const next of p.continuation || []) inspect(next, insideFunction);
    }
    graph.roots.forEach(id => inspect(id, false));
  }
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
  require('./path-array.cjs').validatePathArrays(model, registry, pieces, definitions, edges);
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
  require('./function-index.cjs').indexData(model,registry);
  return { pieces: pieces.size, definitions: definitions.size, roots: graph.roots.length };
}

module.exports = { validateModel, keys };
