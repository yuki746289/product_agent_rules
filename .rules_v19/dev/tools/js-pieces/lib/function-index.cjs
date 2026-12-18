'use strict';
const {assert}=require('./io.cjs');
const {functionStructure}=require('./documentation.cjs');
const REF='js_comment_index_auto_001',VERSION='draft-2';
function exact(o,fields){assert(o&&typeof o==='object'&&!Array.isArray(o)&&fields.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>fields.includes(k)),'function index: unknown or missing metadata');}
function indexData(model,registry){
 const rules=model.graph.composition.rules.filter(r=>r.ref===REF);assert(rules.length<=1,'function index: duplicate catalog');if(!rules.length){assert(!registry.has(REF)||functionStructure(model).length===0,'function index: adopted collection requires automatic index');return null;}
 const rule=rules[0],pm=new Map(model.graph.pieces.map(p=>[p.id,p])),dm=new Map(model.graph.defs.map(d=>[d.id,d])),plan=model.spacing.plans['FILE:roots'];
 assert(['draft-1',VERSION].includes(rule.version)&&registry.get(REF)?.version===rule.version,'function index: reference version');
 exact(rule.roles,['scope','sectionPieceIds','entries']);assert(rule.roles.scope===(rule.version==='draft-1'?'all-functions':'file-named-functions'),'function index: invalid scope for reference version');
 assert(rule.ids.length===2&&new Set(rule.ids).size===2,'function index: two anchors required');
 const start=plan.entities.findIndex(e=>e.id===rule.ids[0]),end=plan.entities.findIndex(e=>e.id===rule.ids[1]);assert(start>=0&&end===start+1&&plan.entities.slice(start,end+1).every(e=>e.comment),'function index: compact comment region required');
 assert(plan.boundaries[end+1]?.ref==='js_blank_007'&&plan.boundaries[end+1]?.count===2,'function index: header/body boundary requires 2 ordinary blank lines');
 if(start>0){let at=start-1;const empty=id=>{const p=pm.get(id);return p?.ref==='js_comment_empty_001'||p?.ref==='js_comment_note_001'&&dm.get(p.slots.designMeaningRef)?.value==='';};while(at>=0&&empty(plan.entities[at].id))at--;assert(start-at-1===2&&plan.boundaries.slice(at+1,start+1).every(b=>b.count===0),'function index: first heading requires 2 empty comments without extra blanks');}
 assert(!plan.entities.slice(0,start).some(e=>!e.comment),'function index: header must precede executable code');
 assert(pm.get(rule.ids[1])?.ref==='js_comment_divider_003','function index: final divider required');
 assert(Array.isArray(rule.roles.sectionPieceIds)&&new Set(rule.roles.sectionPieceIds).size===rule.roles.sectionPieceIds.length&&rule.roles.sectionPieceIds.length>0,'function index: duplicate or empty sections');
 assert(rule.roles.sectionPieceIds[0]===rule.ids[0],'function index: first anchor must be first section');
 const sections=rule.roles.sectionPieceIds.map(id=>{const p=pm.get(id);assert(p?.ref==='js_comment_index_section_001','function index: unsupported section');assert(dm.get(p.slots.sectionMeaningRef)?.role==='meaning','function index: section meaning required');return{id,label:dm.get(p.slots.sectionMeaningRef).value};});
 const entries=new Map();assert(Array.isArray(rule.roles.entries),'function index: entries required');
 for(const e of rule.roles.entries){exact(e,['pieceId','sectionPieceId','descriptionMeaningRef']);assert(!entries.has(e.pieceId),'function index: duplicate entry');assert(sections.some(s=>s.id===e.sectionPieceId),'function index: unknown section');const d=dm.get(e.descriptionMeaningRef);assert(d?.role==='meaning'&&typeof d.value==='string'&&d.value.trim()&&!/[\r\n\u2028\u2029]/.test(d.value),'function index: missing description');entries.set(e.pieceId,e);}
 const functions=functionStructure(model),selected=rule.roles.scope==='file-named-functions'?functions.filter(f=>f.name&&f.ownerPieceId===null):functions,ids=new Set(selected.map(f=>f.pieceId));
 const rows=selected.map(f=>{const e=entries.get(f.pieceId);assert(e,'function index: missing classification '+f.pieceId);return{...f,sectionPieceId:e.sectionPieceId,description:dm.get(e.descriptionMeaningRef).value};});
 return{rule,sections,rows,functions,start,end,unusedDesignEntries:[...entries.keys()].filter(id=>!ids.has(id))};
}
function renderIndex(model,registry,render){
 const data=indexData(model,registry);if(!data)return null;
 const byId=new Map(data.rows.map(r=>[r.pieceId,r])),pm=new Map(model.graph.pieces.map(p=>[p.id,p])),dm=new Map(model.graph.defs.map(d=>[d.id,d])),out=[];
 function ownerName(row){const owner=byId.get(row.ownerPieceId);if(owner)return owner.name??'無名関数（'+owner.description+'）';const p=pm.get(row.ownerPieceId);return dm.get(p?.slots.classDefinitionRef)?.value??row.ownerPieceId;}
 for(const section of data.sections){
  const rows=data.rows.filter(r=>r.sectionPieceId===section.id);if(!rows.length)continue;if(out.length)out.push('//','//');
  out.push(render(section.id));out.push('//');
  rows.forEach((row,index)=>{
   if(index)out.push('//');
   out.push((data.rule.version==='draft-1'?'// ':'//      ')+'@piece '+REF+'@'+data.rule.version+' use='+row.pieceId);
   out.push('//      '+row.description);
   const parameters=row.parameters.map(p=>render(p.pieceId));
   if(row.name){if(parameters.length<=1)out.push('//      '+row.name+'('+parameters.join(', ')+');');else out.push('//      '+row.name+'(','//          '+parameters[0],...parameters.slice(1).map(p=>'//        , '+p),'//      );');}
   else{out.push('//        関数 : 無名コールバック');out.push('//        引数 : '+(parameters.join(', ')||'なし'));}
   if(row.ownerPieceId)out.push('//        所属 : '+ownerName(row));
  });
 }
 out.push('//',render(data.rule.ids[1]));return{...data,text:out.join('\n')};
}
function auditIndex(model,registry,code){
 const data=indexData(model,registry);if(!data)return null;
 const {sourceFunctions}=require('./function-source.cjs'),parsed=sourceFunctions(code),position=new Map(data.functions.map((r,i)=>[r.pieceId,i])),pm=new Map(model.graph.pieces.map(p=>[p.id,p])),dm=new Map(model.graph.defs.map(d=>[d.id,d]));
 const expected=data.functions.map(r=>({name:r.name,parameters:r.parameters.map(p=>p.name),owner:position.has(r.ownerPieceId)?position.get(r.ownerPieceId):null,ownerClass:r.ownerPieceId&&!position.has(r.ownerPieceId)?dm.get(pm.get(r.ownerPieceId)?.slots.classDefinitionRef)?.value??null:null}));
 assert(JSON.stringify(parsed.rows.map(({parameterTokens,...row})=>row))===JSON.stringify(expected),'function index: generated function definitions differ from pieces');
 const normalized=code.replace(/\r\n/g,'\n'),lines=normalized.split('\n'),marks=[];
 for(let i=0;i<lines.length;i++){const m=new RegExp('^//'+(data.rule.version==='draft-1'?' ':'      ')+'@piece '+REF+'@'+data.rule.version+' use=(\\w+)$').exec(lines[i]);if(m)marks.push({id:m[1],line:i});}
 assert(marks.length===data.rows.length&&new Set(marks.map(m=>m.id)).size===marks.length,'function index: missing or duplicate generated entry');
 const expectedOrder=data.sections.flatMap(s=>data.rows.filter(r=>r.sectionPieceId===s.id).map(r=>r.pieceId));assert(JSON.stringify(marks.map(m=>m.id))===JSON.stringify(expectedOrder),'function index: catalog order mismatch');
 for(const mark of marks){
  const row=data.rows.find(r=>r.pieceId===mark.id),section=data.sections.find(s=>s.id===row.sectionPieceId);let heading=null;
  let following=mark.line+4;
  for(let i=mark.line-1;i>=1;i--)if(/^\/{30,}$/.test(lines[i-1])&&/^\/\/      \S/.test(lines[i])&&/^\/{30,}$/.test(lines[i+1])){heading=lines[i].slice(8);break;}
  assert(heading===section.label,'function index: section mismatch '+row.pieceId);assert(lines[mark.line+1]==='//      '+row.description,'function index: description mismatch');
  if(row.name){
   let text=lines[mark.line+2].replace(/^\/\/\s*/,'');let at=mark.line+2;while(!text.endsWith(');')&&at+1<lines.length)text+='\n'+lines[++at].replace(/^\/\/\s*/,'');
   following=at+1;
   const name=text.slice(0,text.indexOf('(')),args=text.slice(text.indexOf('(')+1,-2),sig=sourceFunctions('function __signature('+args+'){}').rows[0];
   assert(name===row.name&&JSON.stringify(sig.parameters)===JSON.stringify(row.parameters.map(p=>p.name))&&JSON.stringify(sig.parameterTokens)===JSON.stringify(parsed.rows[position.get(row.pieceId)].parameterTokens),'function index: signature mismatch '+row.pieceId);
  }else{assert(lines[mark.line+2]==='//        関数 : 無名コールバック'&&lines[mark.line+3].startsWith('//        引数 : '),'function index: anonymous metadata mismatch');const arg=lines[mark.line+3].slice('//        引数 : '.length),sig=sourceFunctions('function __signature('+(arg==='なし'?'':arg)+'){}').rows[0];assert(JSON.stringify(sig.parameterTokens)===JSON.stringify(parsed.rows[position.get(row.pieceId)].parameterTokens),'function index: anonymous signature mismatch');}
  if(row.ownerPieceId){const owner=data.rows.find(r=>r.pieceId===row.ownerPieceId),label=owner?owner.name??'無名関数（'+owner.description+'）':dm.get(pm.get(row.ownerPieceId)?.slots.classDefinitionRef)?.value??row.ownerPieceId;assert(lines[following]==='//        所属 : '+label,'function index: owner mismatch');}
 }
 return{reference:REF+'@'+data.rule.version,scope:data.rule.roles.scope,total:data.rows.length,named:data.rows.filter(r=>r.name).length,anonymous:data.rows.filter(r=>!r.name).length,nested:data.rows.filter(r=>r.ownerPieceId&&position.has(r.ownerPieceId)).length,verifiedDefinitions:data.functions.length,unusedDesignEntries:data.unusedDesignEntries,parser:parsed.dependency,success:true};
}
module.exports={REF,VERSION,indexData,renderIndex,auditIndex};

