import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// A missing third argument silently picks Korean. Check its lexical origin as
// well as its presence, including components that alias locale to uiLocale.
const isFunction=n=>ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isArrowFunction(n)||ts.isMethodDeclaration(n);
const files=[];
function collect(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())collect(file);else if(file.endsWith('.tsx'))files.push(file);}}
collect('app');collect('components');
let calls=0,components=0;
for(const file of files){
 const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),imports=new Set(),i18n=new Set();
 for(const statement of source.statements){
  if(!ts.isImportDeclaration(statement)||!ts.isStringLiteral(statement.moduleSpecifier))continue;
  for(const item of statement.importClause?.namedBindings?.elements??[]){
   if(statement.moduleSpecifier.text.endsWith('lib/client')&&(item.propertyName?.text??item.name.text)==='money')imports.add(item.name.text);
   if(statement.moduleSpecifier.text.endsWith('/i18n')&&(item.propertyName?.text??item.name.text)==='useI18n')i18n.add(item.name.text);
  }
 }
 let count=0;
 function locales(fn){const names=new Set();function visit(node){if(node!==fn&&isFunction(node))return;if(ts.isVariableDeclaration(node)&&ts.isObjectBindingPattern(node.name)&&node.initializer&&ts.isCallExpression(node.initializer)&&ts.isIdentifier(node.initializer.expression)&&i18n.has(node.initializer.expression.text))for(const element of node.name.elements)if((element.propertyName?.text??element.name.getText(source))==='locale'&&ts.isIdentifier(element.name))names.add(element.name.text);ts.forEachChild(node,visit);}visit(fn);return names;}
 function visit(node){
  if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&imports.has(node.expression.text)){
   const location=file+':'+(source.getLineAndCharacterOfPosition(node.getStart()).line+1);
   assert.equal(node.arguments.length,3,location+' must explicitly select the display locale');
   assert.ok(ts.isIdentifier(node.arguments[2]),location+' must use the active locale binding');
   let resolved=false;for(let parent=node.parent;parent;parent=parent.parent)if(isFunction(parent)){const names=locales(parent);if(names.size){resolved=names.has(node.arguments[2].text);break;}}
   assert.ok(resolved,location+' locale must originate in the nearest useI18n hook');calls++;count++;
  }
  ts.forEachChild(node,visit);
 }
 visit(source);if(count)components++;
}
assert.ok(calls>0&&components>0,'money call audit must inspect live application code');
console.log(JSON.stringify({passed:calls,uiFiles:components,scope:'All direct UI money imports require the active lexical useI18n locale; actual React currency/phrase tests are in verify-catalog-search-client and verify-operations-locale.'}));
