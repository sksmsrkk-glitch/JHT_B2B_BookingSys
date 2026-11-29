import {AppError} from './booking-logic';

export const welcomeServices=['PICKUP','DROPOFF','ONE_WAY','CHARTER'] as const;
export type WelcomeService=typeof welcomeServices[number];
export const welcomeLanguages=['en-zh','ko','en','zh-CN','ja','id','es'] as const;
export type WelcomeLanguage=typeof welcomeLanguages[number];
export const welcomeFields=['departureTime','bookingNumber','model','travelers','luggage','licensePlate','driver','agent','agentOrderNumber','phone','email','contactPerson','remark','signArea','systemOrderNumber','providerInformation'] as const;
export type WelcomeField=typeof welcomeFields[number];
export type WelcomeTemplate={id:string;name:string;active:boolean;orientation:'LANDSCAPE'|'PORTRAIT';language:WelcomeLanguage;logoMode:'NONE'|'CUSTOM'|'AGENT';logoAssetId:string|null;fields:WelcomeField[];providerText:string};
export type WelcomeDocument={service:WelcomeService;defaultId:string;chooseTemplate:boolean;templates:WelcomeTemplate[];agencyLogos:{agencyId:string;assetId:string}[]};
export function welcomeObject(v:any,keys:string[]){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))throw new AppError('Check the welcome board fields.');}
export function welcomeText(v:unknown,max:number,min=0){if(typeof v!=='string'||v.length>max||v.trim().length<min||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw new AppError('Check the welcome board text.');return v.trim().normalize('NFC');}
export function welcomeId(v:unknown){const id=welcomeText(v,80,1);if(!/^[A-Za-z0-9_-]+$/.test(id))throw new AppError('Check the welcome board identifier.');return id;}
export function welcomeService(v:unknown):WelcomeService{if(!(welcomeServices as readonly unknown[]).includes(v))throw new AppError('Choose a welcome board service.');return v as WelcomeService;}
export function welcomeRevision(v:unknown){if(!Number.isSafeInteger(v)||Number(v)<0||Number(v)>1e10)throw new AppError('Check the welcome board revision.');return Number(v);}
function bool(v:unknown){if(typeof v!=='boolean')throw new AppError('Check the welcome board switches.');return v;}
export function welcomeDefault(service:WelcomeService):WelcomeDocument{return {service,defaultId:'default',chooseTemplate:false,templates:[{id:'default',name:'Default '+service.toLowerCase().replace('_',' ')+' board',active:true,orientation:'LANDSCAPE',language:'en-zh',logoMode:'NONE',logoAssetId:null,fields:['departureTime','model','travelers','luggage','licensePlate','driver','agentOrderNumber','phone','email','contactPerson','remark','signArea'],providerText:''}],agencyLogos:[]};}
export function normalizeWelcomeDocument(v:any):WelcomeDocument{
 welcomeObject(v,['service','defaultId','chooseTemplate','templates','agencyLogos']);const service=welcomeService(v.service),defaultId=welcomeId(v.defaultId),chooseTemplate=bool(v.chooseTemplate);
 if(!Array.isArray(v.templates)||v.templates.length<1||v.templates.length>20||!Array.isArray(v.agencyLogos)||v.agencyLogos.length>100)throw new AppError('Use 1–20 templates and at most 100 agency logos.');
 const templates:WelcomeTemplate[]=v.templates.map((t:any)=>{welcomeObject(t,['id','name','active','orientation','language','logoMode','logoAssetId','fields','providerText']);const id=welcomeId(t.id),name=welcomeText(t.name,100,1),active=bool(t.active);if(!['LANDSCAPE','PORTRAIT'].includes(t.orientation)||!(welcomeLanguages as readonly string[]).includes(t.language)||!['NONE','CUSTOM','AGENT'].includes(t.logoMode)||!Array.isArray(t.fields)||t.fields.some((f:any)=>!(welcomeFields as readonly string[]).includes(f))||new Set(t.fields).size!==t.fields.length)throw new AppError('Check the welcome board layout, language and fields.');const logoAssetId=t.logoAssetId===null?null:welcomeId(t.logoAssetId);if(t.logoMode==='CUSTOM'?!logoAssetId:logoAssetId!==null)throw new AppError('Choose a logo only for a custom-logo template.');return {id,name,active,orientation:t.orientation,language:t.language,logoMode:t.logoMode,logoAssetId,fields:welcomeFields.filter(f=>t.fields.includes(f)),providerText:welcomeText(t.providerText,500)};});
 if(new Set(templates.map(t=>t.id)).size!==templates.length||!templates.some(t=>t.id===defaultId&&t.active))throw new AppError('Choose one active default template with unique identifiers.');
 const agencyLogos=v.agencyLogos.map((a:any)=>{welcomeObject(a,['agencyId','assetId']);return {agencyId:welcomeId(a.agencyId),assetId:welcomeId(a.assetId)};}).sort((a:any,b:any)=>a.agencyId.localeCompare(b.agencyId));if(new Set(agencyLogos.map((a:any)=>a.agencyId)).size!==agencyLogos.length)throw new AppError('Each agency may have only one logo.');
 return {service,defaultId,chooseTemplate,templates,agencyLogos};
}
export function welcomeCanonical(v:any):any{if(Array.isArray(v))return v.map(welcomeCanonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,welcomeCanonical(v[k])]));return v;}
export function welcomeAssetIds(d:WelcomeDocument){return [...new Set([...d.templates.filter(t=>t.logoMode==='CUSTOM').map(t=>t.logoAssetId!),...d.agencyLogos.map(a=>a.assetId)])].sort();}
export function welcomeTemplateChoice(d:WelcomeDocument,id?:string|null){const active=d.templates.filter(t=>t.active);if(!id&&d.chooseTemplate&&active.length>1)throw new AppError('Choose a welcome board template.',409);const t=active.find(t=>t.id===(id||d.defaultId));if(!t)throw new AppError('Welcome board template unavailable.',409);return t;}
