import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseDocument} from 'htmlparser2';
import {contentTestEnvironment} from './test-product-content-environment.mjs';
import {packageServiceInput} from './test-package-service.mjs';

let locale='en',e,passed=0;
const useI18n=()=>({locale,t:v=>e.load('lib/i18n-data.ts').translateText(v,locale)});
e=contentTestEnvironment({'./i18n':{useI18n},'@/components/i18n':{useI18n}});
const {load}=e,Legacy=load('components/checkout.tsx').default,Selling=load('components/selling-checkout.tsx').default,Summary=load('components/checkout-inclusions.tsx').default,normalize=load('lib/product-content.ts').normalizeProductContent;
const find=(node,predicate)=>predicate(node)?node:(node.children??[]).map(child=>find(child,predicate)).find(Boolean),text=node=>node?.type==='text'?node.data:(node?.children??[]).map(text).join(''),hasClass=(node,c)=>node.type==='tag'&&(node.attribs.class??'').split(' ').includes(c);
const legacy=['BEFORE admission & <literal>','BEFORE local guide'],cases=[
 {name:'legacy only',content:{},fallback:true},
 {name:'different rich section only',content:{richSections:{exclusions:'<p>Unrelated exclusion</p>'}},fallback:true},
 {name:'ordered rich text',content:{richSections:{inclusions:'<h3>New inclusions</h3><ol><li>AFTER admission</li><li>AFTER guide</li></ol>'}},rich:true,order:['AFTER admission','AFTER guide']},
 {name:'image-only rich content',content:{richSections:{inclusions:'<p><img src="/api/media/owned-inclusion-image" alt="Owned admission diagram"></p>'}},rich:true,image:true},
 {name:'explicitly empty rich content',content:{richSections:{inclusions:''}},empty:true},
 {name:'normalized whitespace rich content',content:{richSections:{inclusions:'   '}},empty:true},
 {name:'reviewed business text matching UI keys',content:{richSections:{inclusions:'<p>도시</p><p>주소</p><strong>예약 정책</strong>'}},rich:true,literal:true},
 {name:'formatted rich text and entities',content:{richSections:{inclusions:'<p><strong>AFTER admission &amp; guide</strong></p><ul><li>AFTER transport</li></ul>'}},rich:true,strong:true}
];
const check=(label,fn)=>{fn();passed++;console.log('PASS '+label)};
for(locale of ['ko','en','zh-CN','ja','id','es'])for(const c of cases)for(const kind of ['legacy','package'])check(locale+' actual '+kind+' checkout: '+c.name,()=>{
 const base={...load('lib/new-product.ts').newProductDraft('ko','FULL_DAY'),id:'owned-inclusion-priority',title:'Owned inclusion priority',region:'Seoul',description:'Owned description',policy:'Owned policy',includes:[...legacy],price:12000,content:normalize(c.content),translation:{status:'REVIEWED',locale}},product=kind==='legacy'?base:{...base,sellingModel:load('lib/selling.ts').normalizeModel(packageServiceInput(),'KRW')},before=JSON.stringify(product),html=renderToStaticMarkup(React.createElement(kind==='legacy'?Legacy:Selling,{product,email:'owned@example.test',subject:'owned',onClose(){},onSuccess(){}})),doc=parseDocument(html),aside=find(doc,n=>hasClass(n,'quote-summary')),shown=find(aside,n=>hasClass(n,'checkout-inclusions'));
 assert.ok(aside);assert.equal(JSON.stringify(product),before);assert.ok(html.includes(load('lib/i18n-data.ts').translateText('담당자 이름',locale)));
 if(c.empty){assert.equal(shown,undefined);for(const value of legacy)assert.ok(!text(aside).includes(value));return;}
 assert.ok(shown);if(c.fallback){const items=shown.children.filter(n=>n.type==='tag'&&n.name==='li');assert.deepEqual(items.map(text),legacy);assert.equal(find(shown,n=>n.type==='tag'&&n.name==='img'),undefined);return;}
 for(const value of legacy)assert.ok(!text(shown).includes(value));const publicSection=find(doc,n=>n.type==='tag'&&n.name==='section'&&n.attribs['data-product-section']==='inclusions');assert.ok(publicSection);assert.equal(text(shown),text(publicSection).replace(load('lib/product-section-messages.ts').productSectionText(locale,'inclusions'),''));
 if(c.order)assert.deepEqual(find(shown,n=>n.type==='tag'&&n.name==='ol').children.filter(n=>n.type==='tag'&&n.name==='li').map(text),c.order);
 if(c.image){const img=find(shown,n=>n.type==='tag'&&n.name==='img');assert.equal(img.attribs.src,'/api/media/owned-inclusion-image');assert.equal(img.attribs.alt,'Owned admission diagram');}
 if(c.literal)for(const value of ['도시','주소','예약 정책'])assert.ok(text(shown).includes(value));
 if(c.strong){assert.ok(find(shown,n=>n.type==='tag'&&n.name==='strong'));assert.ok(text(shown).includes('AFTER admission & guide'));}
});
check('no inclusions means no empty summary list',()=>assert.equal(renderToStaticMarkup(React.createElement(Summary,{product:{includes:[]}})),''));
check('the normalized rich source is not mutated by standalone summary rendering',()=>{const product={includes:[...legacy],content:normalize({richSections:{inclusions:'<p>AFTER source</p>'}})},before=JSON.stringify(product);assert.ok(renderToStaticMarkup(React.createElement(Summary,{product})).includes('AFTER source'));assert.equal(JSON.stringify(product),before)});
assert.equal(e.counts.providerCalls,0);e.close();
console.log(JSON.stringify({passed,scope:'Actual React SSR of both full checkout components in six UI locales, ordinary hooks and real dictionaries. Rich/missing/empty precedence, images, formatting, list order, literal source values and escaped legacy text; public detail equality and immutable inputs. CSS/native actions, storage, documents and full regression are separate.'}));
