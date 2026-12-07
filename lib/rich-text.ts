import sanitizeHtml from 'sanitize-html';
import {inlineSourcePng} from './inline-source-image';
import {parseDocument,DomUtils,Parser} from 'htmlparser2';
const tags=['h1','h2','h3','h4','h5','h6','p','div','span','strong','em','b','i','u','s','br','ul','ol','li','blockquote','table','thead','tbody','tfoot','tr','td','th','hr','figure','figcaption','a','img'];
function safeUrl(value:string,media=false){
 if(media&&/^\/api\/media\/[a-zA-Z0-9_-]{1,100}$/.test(value))return true;
 if(media&&value.startsWith('data:image/png;base64,')){try{return inlineSourcePng(value)!==null}catch{return false}}
 try{const u=new URL(value),h=u.hostname.toLowerCase();return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash&&h.includes('.')&&!/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)&&!h.endsWith('.local')&&!h.endsWith('.localhost')}catch{return false;}
}
export function sanitizeProductHtml(value:string){
 return sanitizeHtml(value,{allowedTags:tags,allowedAttributes:{a:['href','target','rel'],img:['src','alt','width','height','loading','decoding','referrerpolicy'],td:['colspan','rowspan'],th:['colspan','rowspan']},allowedSchemes:['https'],allowedSchemesByTag:{img:['https','data']},allowProtocolRelative:false,
  transformTags:{a:(_tag,attributes)=>({tagName:'a',attribs:safeUrl(attributes.href??'')?{href:attributes.href,target:'_blank',rel:'noopener noreferrer'}:{} as Record<string,string>}),img:(_tag,attributes)=>{const attribs:Record<string,string>={src:attributes.src??'',alt:(attributes.alt??'').slice(0,500),loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'};for(const key of ['width','height'])if(/^\d{1,4}$/.test(attributes[key]??'')&&Number(attributes[key])>0&&Number(attributes[key])<=4096)attribs[key]=attributes[key];return {tagName:'img',attribs}}},
  exclusiveFilter:frame=>frame.tag==='img'&&!safeUrl(frame.attribs.src??'',true),nestingLimit:40});
}
function nodes(html:string){const document=parseDocument(html),texts:any[]=[],images:any[]=[];const walk=(node:any)=>{if(node.type==='text'&&node.data.trim())texts.push(node);if(node.type==='tag'&&node.name==='img')images.push(node);for(const child of node.children??[])walk(child)};walk(document);return {document,texts,images};}
export function richTextFields(html:string){
 if(html==='')return {};const texts:string[]=[],images:string[]=[];let last=-1;const reset=()=>{last=-1};
 // Match DomHandler's text-node boundaries and entity decoding without retaining
 // a tree. Field order is part of the existing translation source fingerprint.
 new Parser({ontext(data){if(last<0){last=texts.length;texts.push(data)}else texts[last]+=data},onopentag(name,attributes){reset();if(name==='img')images.push(attributes.alt??'')},onclosetag:reset,oncomment:reset,oncommentend:reset,onprocessinginstruction:reset,oncdatastart(){last=texts.length;texts.push('')},oncdataend:reset,onerror(error){throw error}}).end(html);
 const fields:Record<string,string>={};texts.filter(text=>text.trim()).forEach((text,i)=>fields['text.'+i]=text);images.forEach((alt,i)=>fields['image.'+i+'.alt']=alt);return fields;
}
export function overlayRichText(html:string,fields:Record<string,string>){if(html==='')return '';const {document,texts,images}=nodes(html);texts.forEach((node,i)=>{const value=fields['text.'+i];if(value!==undefined)node.data=(node.data.match(/^\s*/)?.[0]??'')+value.trim()+(node.data.match(/\s*$/)?.[0]??'')});images.forEach((node,i)=>{node.attribs.alt=fields['image.'+i+'.alt']??node.attribs.alt});return DomUtils.getInnerHTML(document);}
export function richImages(html:string){return [...new Set(nodes(html).images.map(node=>node.attribs.src).filter(Boolean))] as string[];}
export function replaceRichImages(html:string,mapping:Record<string,string>){const {document,images}=nodes(html);for(const node of images){const target=mapping[node.attribs.src];if(target){if(!/^\/api\/media\/[a-zA-Z0-9_-]{1,100}$/.test(target))throw Error('Invalid migrated image reference');node.attribs.src=target;}}return DomUtils.getInnerHTML(document);}
export function richPlainText(html:string){const {document}=nodes(html);let text='';const walk=(node:any)=>{if(node.type==='text')text+=node.data;else{const block=['p','div','h1','h2','h3','h4','li','tr','br'].includes(node.name);if(block)text+='\n';for(const child of node.children??[])walk(child);if(block)text+='\n'}};walk(document);return text.replace(/\n{3,}/g,'\n\n').trim();}
