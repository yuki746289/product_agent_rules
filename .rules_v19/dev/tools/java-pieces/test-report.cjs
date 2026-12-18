'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {run,load,validate,toolInventory}=require('./core.cjs');
const {functionCatalog,changeCatalog}=require('./documentation.cjs');
const {caseReport,criterionSha256}=require('./case-report.cjs');
const {amount,store,builder}=require('./sample-models.cjs');
const {jsonBytes,sha256,resolveInside}=require('../js-pieces/lib/io.cjs');
const root=path.resolve(__dirname,'../../../..'),work=resolveInside(root,'.tmp/java-piece-report-'+randomUUID()),started=performance.now();
fs.mkdirSync(work);const results=[],rel=p=>path.relative(root,p).replaceAll('\\','/');
const write=(name,value)=>{const f=path.join(work,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.isBuffer(value)||typeof value==='string'?value:jsonBytes(value));return rel(f);};
const read=file=>JSON.parse(fs.readFileSync(path.resolve(root,file),'utf8'));
const descriptor=file=>({path:file,sha256:sha256(fs.readFileSync(path.resolve(root,file)))});
function test(name,fn){const start=performance.now();try{fn();results.push({name,pass:true,durationMs:performance.now()-start});}catch(e){results.push({name,pass:false,error:e.stack,durationMs:performance.now()-start});}}
const model=amount();model.target.path=rel(path.join(work,'applied/LibAmountSample.java'));
const modelPath=write('LibAmountSample.java.pieces.json',model),bytes=fs.readFileSync(path.resolve(root,modelPath));
const metadata=read('.rules/dev/examples/pieces-java/LibAmountSample.java.documentation.json');metadata.modelSha256=sha256(bytes);
const metadataPath=write('documentation.json',metadata);
test('Java catalog extracts implementation types/names and explicit semantic contracts',()=>{
 const original=store(),contract=read('.rules/dev/examples/pieces-java/LibStoreSample.java.documentation.json'),catalog=functionCatalog(original,contract);
 assert.equal(catalog.summary.complete,3);assert.deepEqual(catalog.functions.map(f=>f.name),['LibStoreSample','registAmount','selectAmount']);
 assert.equal(catalog.functions[0].returns.kind,'constructor');assert.equal(catalog.functions[1].returns.kind,'void');
 assert.deepEqual(catalog.functions[1].parameters.map(p=>[p.name,p.type]),[['key','String'],['amount','int']]);
});
test('missing semantic contracts remain unknown',()=>{const c=functionCatalog(model);assert.equal(c.summary.unknown,1);assert.equal(c.functions[0].returns.type,'int');assert.equal(c.functions[0].parameters[0].type,'int[]');});
test('stale model SHA, incorrect return kind, argument order and duplicate design IDs rejected',()=>{
 const original=store(),valid=read('.rules/dev/examples/pieces-java/LibStoreSample.java.documentation.json');
 for(const mutate of [m=>m.modelSha256='0'.repeat(64),m=>m.functions[0].returns.kind='value',m=>m.functions[1].parameters.reverse(),m=>m.functions[1].designIds=m.functions[0].designIds,m=>m.functions.push(m.functions[0])]){const m=structuredClone(valid);mutate(m);assert.throws(()=>functionCatalog(original,m));}
});
test('nested classes and comment text do not confuse executable function ownership',()=>{
 const b=builder('Nested'),type=b.type('TInt','int'),value=b.value('Zero','integer',0);
 const outer=b.method('Outer','selectOuter',type,[],b.block('OuterBody',[b.p('OuterReturn','java_return_001',{value})]));
 const inner=b.method('Inner','selectInner',type,[],b.block('InnerBody',[b.p('InnerReturn','java_return_001',{value})]));
 const nested=b.p('NestedClass','java_class_001',{name:b.def('NestedName','identifier','Child'),modifiers:['static'],annotations:[],typeParameters:[],extends:null,implements:[],body:b.block('NestedBody',[inner])});
 const m=b.finish([b.comment('Comment','public void phantom() {}'),outer,nested]);const refs=load(root,m);validate(m,refs.registry);
 const rows=functionCatalog(m).functions;assert.equal(rows.length,2);assert.equal(rows[1].ownerName,'Nested.Child');
});
test('specialized WebSocket catalog uses registered names and typed parameter slots',()=>{
 const b=builder('SocketCatalog','websocket'),receiver=b.ref('Receiver',b.def('ReceiverName','identifier','handler'));
 const delegate=b.p('Delegate','java_websocket_delegate_001',{event:'messageBinary',sessionName:b.def('SessionName','identifier','session'),payloadName:b.def('PayloadName','identifier','buffer'),receiver});
 const m=b.finish([delegate]),rows=functionCatalog(m).functions;assert.equal(rows[0].name,'onMessage');assert.deepEqual(rows[0].parameters.map(p=>p.type),['Session','ByteBuffer']);assert.equal(rows[0].returns.kind,'void');
});

test('definition IDs matching piece IDs do not create false executable connections',()=>{
 const b=builder('Collision'),type=b.type('TInt','int'),value=b.value('Zero','integer',0);
 const first=b.method('First','selectFirst',type,[],b.block('FirstBody',[b.p('FirstReturn','java_return_001',{value})]));
 const second=b.method('Second','selectSecond',type,[],b.block('SecondBody',[b.p('SecondReturn','java_return_001',{value})]));
 const m=b.finish([first,second]),klass=m.pieces.find(p=>p.ref==='java_class_001');
 m.definitions.find(d=>d.id===klass.slots.name).id='Second';klass.slots.name='Second';
 validate(m,load(root,m).registry);
 assert.deepEqual(functionCatalog(m).functions.map(f=>f.name),['selectFirst','selectSecond']);
});
test('change catalog does not call missing baselines unchanged or insertions MOVE',()=>{
 assert.equal(changeCatalog(null,model).comparison,'not-provided');const after=structuredClone(model);after.definitions.unshift({id:'Added',kind:'meaning',value:'追加'});
 const rows=changeCatalog(model,after).changes;assert(rows.some(r=>r.change==='ADD'));assert(!rows.some(r=>r.change==='MOVE'));
});
let generated,plan,preview,fullPlanPath;let outputIndex=0;
const report=p=>{const file=write('plan-'+outputIndex+'.json',p);return caseReport({root,plan:file,outDir:rel(path.join(work,'case-'+outputIndex++))});};
test('generate writes catalogs and leaves Java bytes independent of metadata',()=>{
 generated=run({command:'generate',root,model:modelPath,documentation:metadataPath,outDir:rel(path.join(work,'generated'))});
 assert.equal(generated.catalog.summary.complete,1);assert(generated.report.outputs.some(o=>o.name==='functions.md'));assert(generated.report.mdSha256);
 assert.deepEqual(generated.code,run({command:'check',root,model:modelPath}).code);write('applied/LibAmountSample.java',generated.code);
});
test('case plan reuses valid conversion and keeps missing evidence unconfirmed',()=>{
 const context=write('specification.md','Independent test fixture specification; not a real product acceptance result.');
 const preserved=write('preserved.txt','keep');
 plan={format:'java-piece-case-plan',version:1,name:'Java report test fixture',conditions:{environment:'Node24/JDK21; independent fixture'},context:[descriptor(context),descriptor(rel(__filename))],
 targets:[{id:'sample',model:modelPath,documentation:descriptor(metadataPath),conversion:descriptor(rel(path.join(generated.outputPath,'result.json'))),appliedPath:model.target.path}],preserve:[descriptor(preserved)],
 requirements:[{id:'D1',kind:'design',description:'Fixture contract matching',targets:['sample'],evidence:null},{id:'D2',kind:'design',description:'Fixture scope matching',targets:['sample'],evidence:null},{id:'T1',kind:'test',description:'Fixture direct observation',targets:['sample'],evidence:null}]};
 preview=report(plan);assert.equal(preview.payload.summary.complete,false);assert.equal(preview.payload.summary.conversionExecuted,0);assert.equal(preview.payload.summary.conversionReused,1);
});
test('current direct fixture evidence is collected once and completes fixture report',()=>{
 const observation=write('observed.json',{fixture:true,observation:'Catalog names/types matched; saved Java equals model generation',success:true});
 for(const kind of ['design','test']) {
  const requirements=plan.requirements.filter(r=>r.kind===kind);
  const evidence={format:'java-piece-check-results',version:1,kind,executedAt:new Date().toISOString(),executor:'test-report.cjs fixture (not product acceptance)',command:'node .rules/dev/tools/java-pieces/test-report.cjs',exitCode:0,
   conditions:plan.conditions,subjects:preview.payload.requiredSubjects,artifacts:[descriptor(observation)],results:requirements.map(r=>({id:r.id,status:'pass',expected:'Fixture contract',actual:'Independent fixture matched',criterionSha256:criterionSha256(r,preview.payload.targets)}))};
  const file=write(kind+'-results.json',evidence);for(const r of requirements)r.evidence={...descriptor(file),resultId:r.id};
 }
 const result=report(plan);assert.equal(result.payload.summary.complete,true);assert.equal(result.report.readInputs.filter(i=>i.path===plan.requirements[0].evidence.path).length,1);
 fullPlanPath=write('complete-plan.json',plan);
});
test('changed external conditions or criterion invalidate prior evidence',()=>{
 for(const mutate of [p=>p.conditions.environment+=' changed',p=>p.requirements[0].description+=' changed',p=>p.targets[0].functionScope={pieceIds:[],reason:'fixture no function impact'}]){const p=structuredClone(plan);mutate(p);const r=report(p);assert.equal(r.payload.summary.complete,false);assert(r.payload.summary.stale>0);}
});
test('skip and nonzero execution outcomes never pass',()=>{
 const original=read(plan.requirements[2].evidence.path);
 for(const mutate of [e=>e.results[0].status='skip',e=>e.exitCode=1,e=>e.results[0].status='fail']){
  const e=structuredClone(original);mutate(e);const f=write('outcome-'+outputIndex+'.json',e),p=structuredClone(plan);p.requirements[2].evidence={...descriptor(f),resultId:'T1'};assert.equal(report(p).payload.summary.complete,false);
 }
});
test('stale generated output is invalidated without rerunning conversion',()=>{
 const file=path.join(generated.outputPath,'functions.md'),before=fs.readFileSync(file);try{fs.writeFileSync(file,'changed');const r=report(plan);assert.equal(r.payload.targets[0].conversion,'invalidated');assert.equal(r.payload.summary.conversionExecuted,0);assert.equal(r.payload.summary.complete,false);}finally{fs.writeFileSync(file,before);}
});
test('changed applied code and preservation file fail independently',()=>{
 for(const relative of [model.target.path,plan.preserve[0].path]){const file=path.resolve(root,relative),before=fs.readFileSync(file);try{fs.writeFileSync(file,'changed');const r=report(plan);assert(r.payload.summary.fail>0);assert.equal(r.payload.summary.complete,false);}finally{fs.writeFileSync(file,before);}}
});
test('missing semantic documentation stays unknown under valid generation',()=>{
 const plain=run({command:'generate',root,model:modelPath,outDir:rel(path.join(work,'plain'))}),p=structuredClone(plan);delete p.targets[0].documentation;p.targets[0].conversion=descriptor(rel(path.join(plain.outputPath,'result.json')));
 const r=report(p);assert(r.payload.checks.some(r=>r.kind==='documentation'&&r.status==='unknown'));assert.equal(r.payload.summary.complete,false);
});
test('invalid plans and reserved destinations fail closed',()=>{
 for(const mutate of [p=>p.targets.push(p.targets[0]),p=>p.requirements.push(p.requirements[0]),p=>p.targets[0].functionScope={pieceIds:['missing'],reason:'bad'},p=>p.targets[0].documentation=false,p=>p.targets[0].base=false,p=>p.targets[0].functionScope=false,p=>p.preserve.push({...p.preserve[0],path:p.preserve[0].path.toUpperCase()})]){const p=structuredClone(plan);mutate(p);assert.throws(()=>report(p));}
 assert.throws(()=>caseReport({root,plan:fullPlanPath,outDir:'src/java-piece-report'}),/Reserved/);
 assert.throws(()=>caseReport({root,plan:fullPlanPath,outDir:rel(generated.outputPath)}),/already exists/);
});
test('CLI reports completion, incomplete evidence and invalid arguments distinctly',()=>{
 for(const [p,expected] of [[plan,0],[{...plan,requirements:[]},3]]){const file=write('cli-plan-'+outputIndex+'.json',p);const r=cp.spawnSync(process.execPath,[path.join(__dirname,'java-pieces.cjs'),'case-report','--root',root,'--plan',file,'--out-dir',rel(path.join(work,'cli-'+outputIndex++))],{encoding:'utf8',timeout:30000});assert.equal(r.status,expected,r.stderr);}
 assert.equal(cp.spawnSync(process.execPath,[path.join(__dirname,'java-pieces.cjs'),'case-report','--root',root,'--plan',fullPlanPath,'--model',modelPath]).status,2);
});
const result={format:'java-piece-report-tests',version:1,checkedAt:new Date().toISOString(),durationMs:performance.now()-started,summary:{pass:results.filter(r=>r.pass).length,fail:results.filter(r=>!r.pass).length},results,
 temporaryWork:rel(work),tool:toolInventory().map(f=>({...f,path:rel(path.resolve(__dirname,f.path))})),test:{path:rel(__filename),sha256:sha256(fs.readFileSync(__filename))},limitations:['Positive acceptance records are explicit independent test fixtures; no product design/test/approval is claimed.']};
const index=process.argv.indexOf('--report');if(index>=0)fs.writeFileSync(resolveInside(root,process.argv[index+1]),jsonBytes(result));
console.log(JSON.stringify(result.summary));for(const r of results.filter(r=>!r.pass))console.error(r.name+'\n'+r.error);process.exitCode=result.summary.fail?1:0;
