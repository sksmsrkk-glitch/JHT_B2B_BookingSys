import sanitizeHtml from 'sanitize-html';
export const agreementHref=(value:string)=>{
 if(/^\/(?:catalog|partner|settlements|my-bookings)(?:[?#][^\s]*)?$/.test(value))return value;
 try{const u=new URL(value),host=u.hostname.toLowerCase().replace(/\.$/,'');if(u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&host.includes('.')&&!/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)&&!host.endsWith('.local')&&!host.endsWith('.localhost'))return u.href;}catch{}
 return null;
};
/** Images are separate immutable asset references. Pasted HTML cannot load remote media. */
export function sanitizeAgreementHtml(value:string){return sanitizeHtml(value,{
 allowedTags:['h2','h3','h4','p','div','span','strong','em','b','i','u','s','br','ul','ol','li','blockquote','table','thead','tbody','tfoot','tr','td','th','hr','a'],
 allowedAttributes:{'*':['style'],a:['href','target','rel'],td:['colspan','rowspan'],th:['colspan','rowspan']},
 allowedStyles:{'*':{color:[/^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/],'text-align':[/^(left|right|center|justify)$/]}},
 allowedSchemes:['https'],allowProtocolRelative:false,nestingLimit:30,
 transformTags:{a:(_tag,attrs)=>{const href=agreementHref(attrs.href??''),attribs:Record<string,string>=href?{href,target:href.startsWith('/')?'_self':'_blank',rel:'noopener noreferrer'}:{};return {tagName:'a',attribs};}}
 });}
