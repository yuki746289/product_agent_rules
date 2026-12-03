'use strict';

const { assert, jsonBytes, sha256 } = require('./io.cjs');

const FUNCTION = /^js_(?:method(?:_async)?|constructor|function)_\d+$/;
const cell = value => String(value ?? '未確認').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '&#124;').replace(/\[/g, '&#91;').replace(/\]/g, '&#93;').replace(/\r?\n/g, '<br>');
const text = value => typeof value === 'string' && value.trim().length > 0;

function exact(object, required, optional = []) {
  assert(object && typeof object === 'object' && !Array.isArray(object), 'documentation: expected object');
  assert(required.every(key => Object.hasOwn(object, key)) && Object.keys(object).every(key => [...required, ...optional].includes(key)), 'documentation: unknown or missing field');
}

// Walk implementation connections only. Comment examples and decomposition records are not executable roots.
function functionStructure(model) {
  const pieces = new Map(model.graph.pieces.map(piece => [piece.id, piece]));
  const defs = new Map(model.graph.defs.map(definition => [definition.id, definition]));
  const declarations = new Map();
  for (const piece of pieces.values()) {
    if (piece.ref === 'js_declaration_item_001' && piece.slots.initializerPiece) declarations.set(piece.slots.initializerPiece, piece.slots.variableDefinitionRef);
  }
  const visited = new Set();
  const rows = [];
  function visit(id, owner = null) {
    const piece = pieces.get(id);
    if (!piece || visited.has(id) || piece.ref.startsWith('js_comment_')) return;
    visited.add(id);
    if (FUNCTION.test(piece.ref)) {
      const definition = defs.get(piece.slots.methodDefinitionRef || declarations.get(id));
      const parameters = piece.slots.parameterPieceList || (piece.slots.parameterPiece ? [piece.slots.parameterPiece] : []);
      rows.push({
        pieceId: id, reference: piece.ref + '@' + piece.version, ownerPieceId: owner,
        name: piece.ref.startsWith('js_constructor_') ? 'constructor' : definition?.value ?? null,
        parameters: parameters.map(parameterId => {
          const parameter = pieces.get(parameterId);
          const definitionId = parameter.slots.parameterDefinitionRef;
          return { pieceId: parameterId, definitionId, name: defs.get(definitionId).value, defaultValuePiece: parameter.slots.defaultValuePiece ?? null };
        })
      });
      owner = id;
    } else if (piece.ref.startsWith('js_class_')) owner = id;
    for (const value of Object.values(piece.slots)) for (const child of Array.isArray(value) ? value : [value]) if (pieces.has(child)) visit(child, owner);
    for (const child of piece.continuation || []) visit(child, owner);
  }
  for (const entity of model.spacing.plans['FILE:roots'].entities) if (!entity.comment) visit(entity.id);
  return rows;
}

function validateDocumentation(model) {
  if (model.documentation === undefined) return;
  exact(model.documentation, ['functions']);
  assert(Array.isArray(model.documentation.functions), 'documentation: functions must be an array');
  const functions = new Map(functionStructure(model).map(row => [row.pieceId, row]));
  const used = new Set();
  const designIds = new Set();
  for (const entry of model.documentation.functions) {
    exact(entry, ['pieceId', 'designIds', 'description', 'parameters', 'returns']);
    const row = functions.get(entry.pieceId);
    assert(row && !used.has(entry.pieceId), 'documentation: missing, commented or duplicate function ' + entry.pieceId);
    used.add(entry.pieceId);
    assert(Array.isArray(entry.designIds) && entry.designIds.length > 0 && entry.designIds.every(id => /^\[(?:F|T)\d+\]$/.test(id) && !designIds.has(id)), 'documentation: invalid or duplicate design ID');
    assert(new Set(entry.designIds).size === entry.designIds.length, 'documentation: repeated design ID');
    entry.designIds.forEach(id => designIds.add(id));
    assert(text(entry.description), 'documentation: missing function description');
    assert(Array.isArray(entry.parameters) && entry.parameters.length === row.parameters.length, 'documentation: parameter count mismatch');
    for (let index = 0; index < row.parameters.length; index++) {
      const parameter = entry.parameters[index];
      exact(parameter, ['definitionId', 'type', 'description']);
      assert(parameter.definitionId === row.parameters[index].definitionId && text(parameter.type) && text(parameter.description), 'documentation: parameter order, type or description mismatch');
    }
    exact(entry.returns, ['kind', 'type', 'description']);
    assert(['value', 'void', 'constructor'].includes(entry.returns.kind) && text(entry.returns.type) && text(entry.returns.description), 'documentation: invalid return contract');
    assert((row.name === 'constructor') === (entry.returns.kind === 'constructor'), 'documentation: constructor return contract mismatch');
  }
}

function functionCatalog(model) {
  validateDocumentation(model);
  const metadata = new Map((model.documentation?.functions || []).map(entry => [entry.pieceId, entry]));
  const rows = functionStructure(model).map(row => {
    const entry = metadata.get(row.pieceId);
    return { ...row, designIds: entry?.designIds ?? [], description: entry?.description ?? null,
      parameters: row.parameters.map((parameter, index) => ({ ...parameter, type: entry?.parameters[index].type ?? null, description: entry?.parameters[index].description ?? null })),
      returns: entry?.returns ?? null, documentationStatus: entry ? 'complete' : 'unknown' };
  });
  return { format: 'js-piece-function-catalog', version: 1, target: model.target.path, modelSha256: sha256(jsonBytes(model)), functions: rows,
    summary: { total: rows.length, complete: rows.filter(row => row.documentationStatus === 'complete').length, unknown: rows.filter(row => row.documentationStatus === 'unknown').length } };
}

function catalogMd(catalog) {
  return '# 関数一覧\n\n対象：' + cell(catalog.target) + '\n\n|使用箇所ID|関数名|所属|設計ID|引数（名前・型・説明）|戻り値契約|処理概要|情報状態|\n|---|---|---|---|---|---|---|---|\n' + catalog.functions.map(row =>
    '|' + [row.pieceId, row.name ?? '（無名関数）', row.ownerPieceId ?? 'ファイル', row.designIds.join(', ') || null,
      row.parameters.map(p => p.name + ' : ' + (p.type ?? '未確認') + ' : ' + (p.description ?? '未確認')).join('\n') || '引数なし',
      row.returns ? row.returns.kind + ' / ' + row.returns.type + ' / ' + row.returns.description : null, row.description, row.documentationStatus === 'complete' ? '定義あり（意味の合格は別確認）' : '未確認'].map(cell).join('|') + '|').join('\n') + '\n';
}

function changeCatalog(before, after) {
  const changes = [];
  function compare(label, oldList, newList) {
    const oldMap = new Map(oldList.map((item, index) => [item.id ?? item.pieceId, { item, index }]));
    const newMap = new Map(newList.map((item, index) => [item.id ?? item.pieceId, { item, index }]));
    for (const [id, previous] of oldMap) {
      const current = newMap.get(id);
      if (!current) changes.push({ category: label, id, change: 'DEL', beforeSha256: sha256(jsonBytes(previous.item)), afterSha256: null });
      else if (JSON.stringify(previous.item) !== JSON.stringify(current.item)) changes.push({ category: label, id, change: 'MOD', beforeSha256: sha256(jsonBytes(previous.item)), afterSha256: sha256(jsonBytes(current.item)) });
    }
    for (const [id, current] of newMap) if (!oldMap.has(id)) changes.push({ category: label, id, change: 'ADD', beforeSha256: null, afterSha256: sha256(jsonBytes(current.item)) });
    // Report ordering once, without misclassifying every later element as a move after an insertion.
    const oldOrder = oldList.map(item => item.id ?? item.pieceId).filter(id => newMap.has(id));
    const newOrder = newList.map(item => item.id ?? item.pieceId).filter(id => oldMap.has(id));
    if (JSON.stringify(oldOrder) !== JSON.stringify(newOrder)) changes.push({ category: label, id: '(order)', change: 'MOVE', before: oldOrder, after: newOrder });
  }
  if (before) {
    compare('definition', before.graph.defs, after.graph.defs);
    compare('piece', before.graph.pieces, after.graph.pieces);
    compare('documentation', before.documentation?.functions || [], after.documentation?.functions || []);
    for (const key of ['target', 'references', 'comments', 'spacing']) if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) changes.push({ category: key, id: key, change: 'MOD' });
    for (const key of ['name', 'roots', 'composition', 'inlineParameters', 'branchConnections', 'alignment']) if (JSON.stringify(before.graph[key]) !== JSON.stringify(after.graph[key])) changes.push({ category: 'graph', id: key, change: key === 'roots' ? 'ORDER' : 'MOD' });
  }
  return { format: 'js-piece-change-catalog', version: 1, target: after.target.path, comparison: before ? 'base-to-result' : 'not-provided', changes,
    note: before ? '実データの差分。仕様上のADD/MOD/DEL/KEEPの判断を代行しない。' : '比較元未指定。変更なしという判定ではない。' };
}

function changesMd(catalog) {
  return '# 変更一覧\n\n' + cell(catalog.note) + '\n\n|分類|ID|変更|\n|---|---|---|\n' + catalog.changes.map(row => '|' + [row.category, row.id, row.change].map(cell).join('|') + '|').join('\n') + '\n';
}

module.exports = { functionStructure, validateDocumentation, functionCatalog, catalogMd, changeCatalog, changesMd, cell, exact };
