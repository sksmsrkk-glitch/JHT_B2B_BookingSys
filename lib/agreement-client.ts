import type {AgreementBundle,AgreementRequirement,AgreementLocale,AgreementPublicDocument,AgreementScope} from './agreement-types';
export type AgreementTransport=(path:string,body?:unknown,key?:string,subject?:string)=>Promise<any>;
export type AgreementList={requirements:AgreementBundle;locale:AgreementLocale;documents:(AgreementRequirement&{name:string})[]};
type Receipt={id:string;readAt:number;expiresAt:number};
const problem=(code:string)=>Object.assign(new Error(code),{status:409});
const equal=(a:AgreementBundle,b:AgreementBundle)=>a.scope===b.scope&&a.revision===b.revision&&a.documents.length===b.documents.length&&a.documents.every(item=>b.documents.some(other=>item.id===other.id&&item.edition===other.edition&&item.hash===other.hash&&item.forcedRead===other.forcedRead));
/** A single quote/application and language own these explicit choices. Nothing is persisted in browser storage. */
export class AgreementConsentSession{
 private epoch=0;private closed=false;private readKeys=new Map<string,string>();private opened=new Set<string>();
 list:AgreementList|null=null;subject='';checked=new Set<string>();receipts=new Map<string,Receipt>();
 constructor(readonly scope:AgreementScope,readonly contextId:string,readonly locale:AgreementLocale,readonly expectedSubject:string|undefined,private transport:AgreementTransport,private frozen?:AgreementBundle,private clock=()=>Date.now()){}
 private current(epoch:number){if(this.closed||epoch!==this.epoch)throw problem('AGREEMENT_CHANGED');}
 private observe(user:any){const id=user?.id;if(!id||this.expectedSubject&&id!==this.expectedSubject||this.subject&&id!==this.subject){this.clear();throw problem('AGREEMENT_SIGN_IN_REQUIRED');}return id as string;}
 clear(){this.epoch++;this.list=null;this.subject='';this.checked.clear();this.receipts.clear();this.readKeys.clear();this.opened.clear();}
 close(){this.closed=true;this.clear();}
 async initialize(){this.closed=false;const epoch=++this.epoch;this.list=null;this.checked.clear();this.receipts.clear();this.opened.clear();this.readKeys.clear();
  const query=new URLSearchParams({scope:this.scope,locale:this.locale,...(this.frozen?{revision:String(this.frozen.revision)}:{})}),[session,list]=await Promise.all([this.transport('/api/session'),this.transport('/api/agreements?'+query)]);this.current(epoch);const subject=this.observe(session.user);
  if(list.locale!==this.locale||list.requirements?.scope!==this.scope||!Array.isArray(list.documents)||!Array.isArray(list.requirements?.documents)||this.frozen&&!equal(this.frozen,list.requirements)||list.documents.length!==list.requirements.documents.length||list.documents.some((item:any)=>typeof item.name!=='string'||!item.name.trim()||!list.requirements.documents.some((r:any)=>r.id===item.id&&r.edition===item.edition&&r.hash===item.hash&&r.forcedRead===item.forcedRead)))throw problem('AGREEMENT_CHANGED');
  this.subject=subject;this.list=list;return list;
 }
 async verifyIdentity(){const epoch=this.epoch;let session;try{session=await this.transport('/api/session',undefined,undefined,this.subject||this.expectedSubject);}catch(error){this.current(epoch);if([401,403].includes((error as any).status))this.clear();throw error;}this.current(epoch);return this.observe(session.user);}
 ready(now=this.clock()){return !!this.list&&this.list.documents.every(item=>this.checked.has(item.id)&&(!item.forcedRead||(this.receipts.get(item.id)?.expiresAt??0)>now));}
 setAccepted(id:string,accepted:boolean){const item=this.list?.documents.find(item=>item.id===id);if(!item)throw problem('AGREEMENT_CHANGED');if(accepted&&item.forcedRead&&(this.receipts.get(id)?.expiresAt??0)<=this.clock())throw problem('AGREEMENT_READING_REQUIRED');if(accepted)this.checked.add(id);else this.checked.delete(id);}
 async open(id:string){const epoch=this.epoch,item=this.list?.documents.find(item=>item.id===id);if(!item)throw problem('AGREEMENT_CHANGED');const query=new URLSearchParams({scope:this.scope,id,edition:String(item.edition),locale:this.locale}),document=await this.transport('/api/agreements?'+query);this.current(epoch);
  if(document.id!==id||document.edition!==item.edition||document.hash!==item.hash||document.locale!==this.locale||!Array.isArray(document.blocks))throw problem('AGREEMENT_CHANGED');this.opened.add(id);return document as AgreementPublicDocument;
 }
 async acknowledge(id:string,reviewed:boolean){const epoch=this.epoch,item=this.list?.documents.find(item=>item.id===id);if(!item||!this.opened.has(id)||reviewed!==true)throw problem('AGREEMENT_READING_REQUIRED');await this.verifyIdentity();this.current(epoch);
  if((this.receipts.get(id)?.expiresAt??Infinity)<=this.clock()){this.receipts.delete(id);this.checked.delete(id);this.readKeys.delete(id);}if(!this.readKeys.has(id))this.readKeys.set(id,crypto.randomUUID());
  let receipt:Receipt;try{receipt=await this.transport('/api/agreements/read',{scope:this.scope,contextId:this.contextId,revision:this.list!.requirements.revision,id:item.id,edition:item.edition,hash:item.hash,locale:this.locale,reviewed:true,requestKey:this.readKeys.get(id)},undefined,this.subject);}catch(error){this.current(epoch);if((error as Error).message==='AGREEMENT_READING_EXPIRED')this.readKeys.delete(id);throw error;}
  this.current(epoch);if(!receipt.id||!Number.isSafeInteger(receipt.expiresAt)||receipt.expiresAt<=this.clock())throw problem('AGREEMENT_READING_EXPIRED');this.receipts.set(id,receipt);return receipt;
 }
 async prepare(){const epoch=this.epoch;if(!this.ready())throw problem(this.list?.documents.some(item=>item.forcedRead&&(this.receipts.get(item.id)?.expiresAt??0)<=this.clock())?'AGREEMENT_READING_REQUIRED':'AGREEMENT_CONSENT_REQUIRED');const subject=await this.verifyIdentity();this.current(epoch);if(!this.ready())throw problem('AGREEMENT_READING_EXPIRED');
  const list=this.list!,items=list.requirements.documents.map(item=>{const receipt=this.receipts.get(item.id);return {id:item.id,edition:item.edition,hash:item.hash,accepted:true,...(receipt&&receipt.expiresAt>this.clock()?{readReceiptId:receipt.id}:{})};});
  return {subject,body:items.length?{agreementAcceptance:{scope:this.scope,revision:list.requirements.revision,locale:this.locale,items}}:{}};
 }
}
