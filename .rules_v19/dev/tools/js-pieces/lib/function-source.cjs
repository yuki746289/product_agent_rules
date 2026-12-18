'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{assert}=require('./io.cjs');
let cached;
function parser(){
 if(cached)return cached;
 const candidates=process.env.JS_PIECES_TYPESCRIPT?[process.env.JS_PIECES_TYPESCRIPT]:[];
 if(!process.env.JS_PIECES_TYPESCRIPT){try{candidates.push(require.resolve('typescript'));}catch{}candidates.push(path.resolve(path.dirname(process.execPath),'../../extensions/node_modules/typescript/lib/typescript.js'));}
 const file=candidates.filter(Boolean).find(f=>fs.existsSync(f));assert(file,'function index: TypeScript parser unavailable; install typescript or set JS_PIECES_TYPESCRIPT');
 const ts=require(file);cached={ts,dependency:{path:file,version:ts.version,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}};return cached;
}
function sourceFunctions(code){
 const {ts,dependency}=parser(),sf=ts.createSourceFile('generated.js',code,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);assert(sf.parseDiagnostics.length===0,'function index: generated source parse failed');
 const rows=[],isFunction=n=>ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isArrowFunction(n)||ts.isMethodDeclaration(n)||ts.isConstructorDeclaration(n);
 const tokens=text=>{const scanner=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,text),result=[];for(let kind=scanner.scan();kind!==ts.SyntaxKind.EndOfFileToken;kind=scanner.scan())result.push(scanner.getTokenText());return result;};
 function walk(n,owner=null,className=null){
  if(ts.isClassDeclaration(n)||ts.isClassExpression(n)){ts.forEachChild(n,c=>walk(c,null,n.name?.text??null));return;}
  if(isFunction(n)){
   const name=ts.isConstructorDeclaration(n)?'constructor':n.name?.getText(sf)??(ts.isVariableDeclaration(n.parent)?n.parent.name.getText(sf):null),index=rows.length;
   rows.push({name,parameters:n.parameters.map(p=>p.name.getText(sf)),parameterTokens:n.parameters.map(p=>tokens(p.getText(sf))),owner,ownerClass:owner===null?className:null});
   ts.forEachChild(n,c=>walk(c,index,className));
  }else ts.forEachChild(n,c=>walk(c,owner,className));
 }
 walk(sf);return{rows,dependency};
}
module.exports={sourceFunctions,parser};

