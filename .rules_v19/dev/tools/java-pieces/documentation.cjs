'use strict';

const { assert, jsonBytes, sha256 } = require('../js-pieces/lib/io.cjs');
const { cell, exact, changesMd } = require('../js-pieces/lib/documentation.cjs');
const { websocketProfiles, specs } = require('./schema.cjs');
const text = value => typeof value === 'string' && value.trim().length > 0;

function structure(model) {
  const pieces = new Map(model.pieces.map(p => [p.id, p]));
  const defs = new Map(model.definitions.map(d => [d.id, d]));
  const rows = [], visited = new Set();
  function type(id) {
    const p = pieces.get(id), s = p.slots;
    switch(p.ref) {
      case 'java_type_name_001': return defs.get(s.name).value;
      case 'java_type_generic_001': return type(s.base) + '<' + s.arguments.map(type).join(', ') + '>';
      case 'java_type_diamond_001': return type(s.base) + '<>';
      case 'java_type_array_001': return type(s.element) + '[]';
      case 'java_type_wildcard_001': return '?' + (s.direction === 'none' ? '' : ' ' + s.direction + ' ' + type(s.bound));
      case 'java_type_union_001': return s.alternatives.map(type).join(' | ');
      default: throw Error('Unsupported catalog type: ' + p.ref);
    }
  }
  function visit(id, owner = null, ownerName = null) {
    const p = pieces.get(id);
    if (!p || visited.has(id) || p.ref.startsWith('java_comment_')) return;
    visited.add(id);
    const s = p.slots;
    if (p.ref === 'java_class_001') {
      owner = id; ownerName = (ownerName ? ownerName + '.' : '') + defs.get(s.name).value;
    } else if (['java_method_001', 'java_constructor_001', 'java_websocket_delegate_001'].includes(p.ref)) {
      const delegate = p.ref === 'java_websocket_delegate_001';
      const constructor = p.ref === 'java_constructor_001';
      const profile = delegate ? websocketProfiles[s.event] : null;
      const parameters = delegate ? [
        {pieceId:id,slot:'sessionName',definitionId:s.sessionName,name:defs.get(s.sessionName).value,type:'Session'},
        {pieceId:id,slot:'payloadName',definitionId:s.payloadName,name:defs.get(s.payloadName).value,type:profile[2]}
      ] : s.parameters.map(parameterId => {
        const parameter = pieces.get(parameterId).slots;
        return {pieceId:parameterId,definitionId:parameter.name,name:defs.get(parameter.name).value,type:type(parameter.type)+(parameter.varargs?'...':'')};
      });
      const returns = constructor ? {kind:'constructor',type:ownerName} : {kind:delegate || type(s.returns)==='void'?'void':'value',type:delegate?'void':type(s.returns)};
      rows.push({pieceId:id,reference:p.ref+'@'+p.version,ownerPieceId:owner,ownerName,
        name:delegate?profile[1]:defs.get(s.name).value,parameters,returns});
    } else if (p.ref === 'java_new_001' && s.anonymousBody) {
      visit(s.anonymousBody,id,(ownerName?ownerName+'.':'')+'<anonymous:'+id+'>');
    }
    for (const [key,contract] of Object.entries(specs[p.ref].slots)) {
      if(p.ref==='java_new_001' && key==='anonymousBody')continue;
      if(!/^(node|list):/.test(contract))continue;
      const value=s[key];
      for(const child of Array.isArray(value)?value:[value]) if(typeof child==='string')visit(child,owner,ownerName);
    }
  }
  visit(model.root);
  return rows;
}

function functionCatalog(model, metadata = null, modelBytes = jsonBytes(model)) {
  const rows = structure(model), entries = new Map(), designIds = new Set();
  if(metadata!==null) {
    exact(metadata,['format','version','modelSha256','functions']);
    assert(metadata.format==='java-piece-documentation'&&metadata.version===1&&metadata.modelSha256===sha256(modelBytes),'Java documentation model SHA mismatch/format');
    assert(Array.isArray(metadata.functions),'Java documentation functions must be an array');
    for(const entry of metadata.functions) {
      exact(entry,['pieceId','designIds','description','parameters','returns']);
      const row=rows.find(r=>r.pieceId===entry.pieceId);
      assert(row&&!entries.has(entry.pieceId),'Unknown or duplicate documented Java function');
      assert(Array.isArray(entry.designIds)&&entry.designIds.length>0&&new Set(entry.designIds).size===entry.designIds.length&&entry.designIds.every(id=>/^\[(F|T)\d+\]$/.test(id)&&!designIds.has(id)),'Invalid/duplicate Java design IDs');
      entry.designIds.forEach(id=>designIds.add(id));
      assert(text(entry.description)&&Array.isArray(entry.parameters)&&entry.parameters.length===row.parameters.length,'Missing Java description/parameter count');
      entry.parameters.forEach((parameter,index)=>{exact(parameter,['definitionId','description']);assert(parameter.definitionId===row.parameters[index].definitionId&&text(parameter.description),'Java documentation parameter order/description mismatch');});
      exact(entry.returns,['kind','description']);
      assert(entry.returns.kind===row.returns.kind&&text(entry.returns.description),'Java return contract mismatch');
      entries.set(entry.pieceId,entry);
    }
  }
  const functions=rows.map(row=>{
    const entry=entries.get(row.pieceId);
    return {...row,designIds:entry?.designIds||[],description:entry?.description??null,
      parameters:row.parameters.map((p,i)=>({...p,description:entry?.parameters[i].description??null})),
      returns:{...row.returns,description:entry?.returns.description??null},documentationStatus:entry?'complete':'unknown'};
  });
  return {format:'java-piece-function-catalog',version:1,target:model.target.path,modelSha256:sha256(modelBytes),functions,
    summary:{total:functions.length,complete:functions.filter(f=>f.documentationStatus==='complete').length,unknown:functions.filter(f=>f.documentationStatus==='unknown').length}};
}

function catalogMd(catalog) {
  return '# Java関数一覧\n\n対象：'+cell(catalog.target)+'\n\n|使用箇所ID|関数名|所属|設計ID|引数（名前・型・説明）|戻り値|処理概要|情報状態|\n|---|---|---|---|---|---|---|---|\n'+catalog.functions.map(row=>'|'+[
    row.pieceId,row.name,row.ownerName,row.designIds.join(', ')||null,
    row.parameters.map(p=>p.name+' : '+p.type+' : '+(p.description??'未確認')).join('\n')||'引数なし',
    row.returns.kind+' / '+row.returns.type+' / '+(row.returns.description??'未確認'),row.description,
    row.documentationStatus==='complete'?'定義あり（意味の合格は別確認）':'未確認'
  ].map(cell).join('|')+'|').join('\n')+'\n';
}

function changeCatalog(before, after) {
  const changes=[];
  function compare(category,oldList,newList) {
    const old=new Map(oldList.map(v=>[v.id,v])),current=new Map(newList.map(v=>[v.id,v]));
    for(const [id,value] of old) {const next=current.get(id);if(!next)changes.push({category,id,change:'DEL'});else if(JSON.stringify(value)!==JSON.stringify(next))changes.push({category,id,change:'MOD'});}
    for(const id of current.keys())if(!old.has(id))changes.push({category,id,change:'ADD'});
    const oldOrder=[...old.keys()].filter(id=>current.has(id)),newOrder=[...current.keys()].filter(id=>old.has(id));
    if(JSON.stringify(oldOrder)!==JSON.stringify(newOrder))changes.push({category,id:'(order)',change:'MOVE',before:oldOrder,after:newOrder});
  }
  if(before) {
    compare('definition',before.definitions,after.definitions);compare('piece',before.pieces,after.pieces);
    for(const key of ['structure','target','references','root','comments','alignment'])if(JSON.stringify(before[key])!==JSON.stringify(after[key]))changes.push({category:key,id:key,change:key==='root'?'ORDER':'MOD'});
  }
  return {format:'java-piece-change-catalog',version:1,target:after.target.path,comparison:before?'base-to-result':'not-provided',changes,
    note:before?'実データ差分。仕様上のADD/MOD/DEL/KEEPは設計で判断する。':'比較元未指定。変更なしという判定ではない。'};
}

module.exports={structure,functionCatalog,catalogMd,changeCatalog,changesMd,cell,exact};
