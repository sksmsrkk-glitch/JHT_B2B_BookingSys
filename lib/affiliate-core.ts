import {currencyDigits,convertCost} from './procurement-types';
import type {AffiliateSettings,AffiliateProfile,AffiliateReceivingAccount,AffiliateRule,AffiliateGroup,AffiliateDocument,AffiliateBinding,AffiliateOffer,AffiliateBookingPosition,AffiliateReview,AffiliatePayment} from './affiliate-types';

const MAX=1000000000000;
const fail=(message='Check the affiliate settings.'):never=>{throw Error(message)};
function object(v:any,keys:string[]){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();}
function text(v:any,max:number,required=false,multiline=false){if(typeof v!=='string'||v.length>max||(multiline?/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/:/[\u0000-\u001f\u007f]/).test(v))fail();const value=v.trim();if(required&&!value)fail();return value;}
export function affiliateId(v:any){const id=text(v,80,true);if(!/^[a-zA-Z0-9_-]+$/.test(id))fail();return id;}
export function affiliateSubject(v:any){const id=text(v,200,true);if(id!==v)fail();return id;}
export function affiliateCode(v:any){if(typeof v!=='string'||!/^[A-Za-z0-9]{8}$/.test(v))fail('Affiliate codes require eight case-sensitive letters or numbers.');return v;}
function integer(v:any,min=0,max=MAX){if(!Number.isSafeInteger(v)||v<min||v>max)fail();return v as number;}
function status(v:any):'ACTIVE'|'DISABLED'{if(!['ACTIVE','DISABLED'].includes(v))fail();return v;}
function currency(v:any){if(typeof v!=='string'||!Object.hasOwn(currencyDigits,v))fail('Check the affiliate currency.');return v;}
function bool(v:any){if(typeof v!=='boolean')fail();return v as boolean;}
const unique=(ids:string[])=>{if(new Set(ids).size!==ids.length)fail('Duplicate affiliate reference.');};
const half=(a:bigint,b:bigint)=>{const result=(a+b/BigInt(2))/b;if(result>BigInt(MAX))fail('Affiliate amount exceeds the supported limit.');return Number(result);};
export const defaultAffiliateDocument=():AffiliateDocument=>({settings:{enabled:false,validityDays:1},groups:[],profiles:[]});
export function affiliateSettings(v:any):AffiliateSettings{object(v,['enabled','validityDays']);return {enabled:bool(v.enabled),validityDays:integer(v.validityDays,1,365)};}
export function affiliateRule(v:any):AffiliateRule{
 if(v?.kind==='PERCENT'){object(v,['kind','basisPoints']);return {kind:'PERCENT',basisPoints:integer(v.basisPoints,0,10000)};}
 object(v,['kind','currency','amountMinor']);if(v.kind!=='AMOUNT')fail();return {kind:'AMOUNT',currency:currency(v.currency),amountMinor:integer(v.amountMinor)};
}
export function affiliateGroup(v:any):AffiliateGroup{object(v,['id','name','status','rule']);return {id:affiliateId(v.id),name:text(v.name,120,true),status:status(v.status),rule:affiliateRule(v.rule)};}
function receivingAccount(v:any):AffiliateReceivingAccount{
 object(v,['id','type','bankName','number','isDefault']);if(!['BANK','ALIPAY','WECHAT'].includes(v.type))fail();
 const bankName=text(v.bankName,120,v.type==='BANK'),number=text(v.number,160,true);if(v.type!=='BANK'&&bankName||/[*•]/.test(number))fail('Enter the original receiving account, not a masked value.');
 return {id:affiliateId(v.id),type:v.type,bankName,number,isDefault:bool(v.isDefault)};
}
export function affiliateProfile(v:any):AffiliateProfile{
 object(v,['id','kind','code','loginName','name','email','phonePrefix','phone','memo','currency','status','groupId','staffUserId','receivingAccounts']);
 if(!['EXTERNAL','INTERNAL'].includes(v.kind))fail();const external=v.kind==='EXTERNAL',loginName=text(v.loginName,60),email=text(v.email,160,external).toLowerCase(),phonePrefix=text(v.phonePrefix,5),phone=text(v.phone,40,external);
 if(external?!/^[A-Za-z][A-Za-z0-9_]{5,59}$/.test(loginName):loginName!=='')fail('Check the external affiliate account name.');
 if(email&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email))fail('Check the affiliate contact email.');
 if(phonePrefix&&!/^\+[1-9][0-9]{0,3}$/.test(phonePrefix)||phone&&!/^[0-9 ()+.-]{3,40}$/.test(phone))fail('Check the affiliate phone number.');
 if(!Array.isArray(v.receivingAccounts)||v.receivingAccounts.length>10)fail();const accounts:AffiliateReceivingAccount[]=v.receivingAccounts.map(receivingAccount);unique(accounts.map(a=>a.id));if(accounts.length&&accounts.filter(a=>a.isDefault).length!==1||!external&&accounts.length)fail('Choose one default receiving account for external affiliates.');
 if(external&&v.staffUserId!==null||!external&&!v.staffUserId)fail('Internal affiliates must reference an active staff account.');
 return {id:affiliateId(v.id),kind:v.kind,code:affiliateCode(v.code),loginName,name:text(v.name,120,true),email,phonePrefix,phone,memo:text(v.memo,500,false,true),currency:currency(v.currency),status:status(v.status),groupId:v.groupId===null?null:affiliateId(v.groupId),staffUserId:external?null:affiliateSubject(v.staffUserId),receivingAccounts:accounts};
}
export function affiliateDocument(v:any):AffiliateDocument{
 object(v,['settings','groups','profiles']);if(!Array.isArray(v.groups)||v.groups.length>200||!Array.isArray(v.profiles)||v.profiles.length>1000)fail('Affiliate configuration exceeds its supported limit.');
 const groups:AffiliateGroup[]=v.groups.map(affiliateGroup),profiles:AffiliateProfile[]=v.profiles.map(affiliateProfile);groups.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);profiles.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 unique(groups.map(g=>g.id));unique(groups.map(g=>g.name.toLowerCase()));unique(profiles.map(p=>p.id));unique(profiles.map(p=>p.code));unique(profiles.filter(p=>p.kind==='EXTERNAL').map(p=>p.loginName.toLowerCase()));unique(profiles.filter(p=>p.kind==='EXTERNAL').map(p=>p.email));unique(profiles.filter(p=>p.kind==='INTERNAL').map(p=>p.staffUserId!));
 if(profiles.some(p=>p.groupId&&!groups.some(g=>g.id===p.groupId)))fail('Affiliate group reference does not exist.');
 return {settings:affiliateSettings(v.settings),groups,profiles};
}
export function assertAffiliateEdit(before:AffiliateProfile,after:AffiliateProfile,hasIdentity=false){
 for(const key of ['id','kind','code','loginName','staffUserId'] as const)if(before[key]!==after[key])fail('Saved affiliate identity and promotion code cannot be changed.');
 if(hasIdentity&&before.email!==after.email)fail('A linked affiliate contact email cannot be changed.');
}
export function assignAffiliateMembers(document:AffiliateDocument,groupId:string,memberIds:string[]):AffiliateDocument{
 affiliateId(groupId);if(!document.groups.some(g=>g.id===groupId)||!Array.isArray(memberIds)||memberIds.length>1000)fail('Check the commission group members.');
 memberIds.forEach(affiliateId);unique(memberIds);if(memberIds.some(id=>!document.profiles.some(p=>p.id===id)))fail('Commission group member does not exist.');
 return affiliateDocument({...document,profiles:document.profiles.map(p=>({...p,groupId:memberIds.includes(p.id)?groupId:p.groupId===groupId?null:p.groupId}))});
}
/** For authorized configuration readers, never an anonymous/public projection. */
export function affiliateProfileView(p:AffiliateProfile,financial=false){
 return {...p,receivingAccounts:p.receivingAccounts.map(a=>({...a,number:financial?a.number:'••••'+a.number.slice(-4)}))};
}
export function affiliateBinding(previous:AffiliateBinding|null,affiliateIdValue:string,settings:AffiliateSettings,now:number):AffiliateBinding{
 integer(now,0,Number.MAX_SAFE_INTEGER);affiliateId(affiliateIdValue);affiliateSettings(settings);if(!settings.enabled)fail('Affiliate referrals are not enabled.');
 if(previous){object(previous,['affiliateId','revision','expiresAt']);affiliateId(previous.affiliateId);integer(previous.revision,1);integer(previous.expiresAt,0,Number.MAX_SAFE_INTEGER);}
 // An explicit valid visit replaces the prior referrer. Ordinary page views do not extend it.
 return {affiliateId:affiliateIdValue,revision:integer((previous?.revision??0)+1,1),expiresAt:integer(now+settings.validityDays*86400000,0,Number.MAX_SAFE_INTEGER)};
}
export function activeAffiliate(document:AffiliateDocument,binding:AffiliateBinding|null,owner:{userId:string;email:string},linkedUserId:string|null,now:number){
 if(!document.settings.enabled||!binding||binding.expiresAt<=now)return null;const profile=document.profiles.find(p=>p.id===binding.affiliateId);
 if(!profile||profile.status!=='ACTIVE'||!profile.groupId||profile.email&&profile.email===owner.email.trim().toLowerCase()||linkedUserId===owner.userId||profile.staffUserId===owner.userId)return null;
 const group=document.groups.find(g=>g.id===profile.groupId&&g.status==='ACTIVE');return group?{profile,group}:null;
}
function fx(currencyValue:string,rates:Record<string,number>){const value=currencyValue==='KRW'?1000000:rates[currencyValue];integer(value,1);if(currencyValue==='KRW'&&rates.KRW!==undefined&&rates.KRW!==1000000)fail('KRW exchange rate must be one.');return value;}
function fromKrw(krw:number,c:string,rates:Record<string,number>){return half(BigInt(krw)*BigInt(10)**BigInt(currencyDigits[c])*BigInt(1000000),BigInt(fx(c,rates)));}
export function estimateAffiliate(ruleInput:AffiliateRule,settlementCurrency:string,ratesInput:Record<string,number>,basisKrw:number,units:number){
 const rule=affiliateRule(ruleInput),c=currency(settlementCurrency);integer(basisKrw);integer(units,1,100000);if(!ratesInput||typeof ratesInput!=='object'||Array.isArray(ratesInput))fail();
 const rates:Record<string,number>={KRW:1000000,[c]:fx(c,ratesInput)};
 let estimatedMinor:number,estimatedKrw:number;
 if(rule.kind==='PERCENT'){estimatedKrw=half(BigInt(basisKrw)*BigInt(rule.basisPoints),BigInt(10000));estimatedMinor=fromKrw(estimatedKrw,c,rates);}
 else{rates[rule.currency]=fx(rule.currency,ratesInput);const source=integer(rule.amountMinor*units);estimatedKrw=convertCost(source,rule.currency,rates[rule.currency]);estimatedMinor=rule.currency===c?source:fromKrw(estimatedKrw,c,rates);}
 const settlementKrw=convertCost(estimatedMinor,c,rates[c]);
 return {rule,currency:c,rates,basisKrw,units,estimatedMinor,estimatedKrw,settlementKrw,conversionDifferenceKrw:settlementKrw-estimatedKrw,exceedsRevenue:estimatedKrw>basisKrw};
}
export function affiliateOffer(profile:AffiliateProfile,group:AffiliateGroup,rates:Record<string,number>,basisKrw:number,units:number):AffiliateOffer{
 profile=affiliateProfile(profile);group=affiliateGroup(group);
 if(profile.status!=='ACTIVE'||group.status!=='ACTIVE'||profile.groupId!==group.id)fail('An active commission group is required.');
 return {contract:'JHT_AFFILIATE_V1',basis:'AFTER_COUPON_KRW',affiliateId:profile.id,code:profile.code,groupId:group.id,...estimateAffiliate(group.rule,profile.currency,rates,basisKrw,units)};
}
export const affiliateCanonical=(v:any):any=>Array.isArray(v)?v.map(affiliateCanonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,affiliateCanonical(v[k])])):v;
export function assertAffiliateOffer(v:AffiliateOffer){
 object(v,['contract','basis','affiliateId','code','groupId','currency','rule','rates','basisKrw','units','estimatedMinor','estimatedKrw','settlementKrw','conversionDifferenceKrw','exceedsRevenue']);if(v.contract!=='JHT_AFFILIATE_V1'||v.basis!=='AFTER_COUPON_KRW')fail();
 const expected:AffiliateOffer={contract:v.contract,basis:v.basis,affiliateId:affiliateId(v.affiliateId),code:affiliateCode(v.code),groupId:affiliateId(v.groupId),...estimateAffiliate(v.rule,v.currency,v.rates,v.basisKrw,v.units)};
 if(JSON.stringify(affiliateCanonical(v))!==JSON.stringify(affiliateCanonical(expected)))fail('Affiliate estimate does not reconcile.');return expected;
}
function position(v:AffiliateBookingPosition){object(v,['status','version','totalKrw','units']);if(!['REQUESTED','CONFIRMED','REJECTED','CANCELLED'].includes(v.status))fail();return {status:v.status,version:integer(v.version),totalKrw:integer(v.totalKrw),units:integer(v.units,1,100000)};}
export function affiliatePosition(offer:AffiliateOffer,currentInput:AffiliateBookingPosition,review:AffiliateReview|null,payments:AffiliatePayment[]){
 const current=position(currentInput);offer=assertAffiliateOffer(offer);
 if(!Array.isArray(payments)||payments.length>10000)fail();unique(payments.map(p=>affiliateId(p.id)));let netPaid=BigInt(0);
 for(const p of payments){if(!['PAYMENT','RETURN'].includes(p.type)||p.currency!==offer.currency||typeof p.voided!=='boolean')fail();integer(p.amountMinor,1);if(!p.voided)netPaid+=(p.type==='PAYMENT'?BigInt(1):BigInt(-1))*BigInt(p.amountMinor);}
 if(netPaid<BigInt(0)||netPaid>BigInt(MAX))fail('Affiliate payment ledger does not reconcile.');
 return affiliatePositionBalance(offer,current,review,Number(netPaid));
}
/** Reporting uses an exact, validated SQL cash sum; transaction paths still verify every payment. */
export function affiliatePositionBalance(offer:AffiliateOffer,currentInput:AffiliateBookingPosition,review:AffiliateReview|null,netPaidMinor:number){
 const current=position(currentInput);offer=assertAffiliateOffer(offer);integer(netPaidMinor);
 const recalculated=estimateAffiliate(offer.rule,offer.currency,offer.rates,current.totalKrw,current.units),eligible=current.status==='CONFIRMED',expectedMinor=eligible?recalculated.estimatedMinor:0;
 let reviewed=false,lastApprovedMinor:number|null=null;
 if(review){affiliateId(review.id);if(review.currency!==offer.currency)fail('Affiliate review currency does not match its frozen attribution.');const prior=position(review.position);lastApprovedMinor=integer(review.approvedMinor);if(prior.status!=='CONFIRMED'&&lastApprovedMinor!==0)fail('Only confirmed bookings can approve a positive affiliate commission.');text(review.reason,1000,true,true);reviewed=JSON.stringify(prior)===JSON.stringify(current)&&current.status!=='REQUESTED';}
 const paid=netPaidMinor,approved=reviewed?lastApprovedMinor:null;
 return {current,expectedMinor,estimatedKrw:eligible?recalculated.estimatedKrw:0,settlementKrw:eligible?recalculated.settlementKrw:0,conversionDifferenceKrw:eligible?recalculated.conversionDifferenceKrw:0,exceedsRevenue:eligible&&recalculated.exceedsRevenue,reviewed,reviewRequired:!reviewed,lastApprovedMinor,approvedMinor:approved,netPaidMinor:paid,dueMinor:approved===null?0:Math.max(0,approved-paid),returnDueMinor:approved===null?0:Math.max(0,paid-approved),potentialReturnMinor:Math.max(0,paid-expectedMinor),canPay:reviewed&&eligible&&approved!==null&&approved>paid};
}
