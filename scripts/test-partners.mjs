// Synthetic local fixtures only. Never provision these accounts on a hosted site.
const pending=new Map(),normalized=new WeakSet();
export async function ensureTestPartner(origin,user){
 if(!user||user.id==='qa-admin')return;
 if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Partner fixture provisioning is local only');
 if(!normalized.has(user)){user.email='qa-'+user.id.replace(/[^a-zA-Z0-9-]/g,'').slice(0,70)+'@example.test';normalized.add(user);}
 if(pending.has(user.id))return pending.get(user.id);
 const job=(async()=>{const headers={'oai-authenticated-user-id':user.id,'oai-authenticated-user-email':user.email,Origin:origin,'Content-Type':'application/json'},fetchJson=async(path,h,body)=>{const r=await fetch(origin+path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw Error('Fixture '+path+': '+JSON.stringify(d));return d;};let context=await fetchJson('/api/partner/account',headers);if(context.canBook)return;if(context.kind==='NONE')context=await fetchJson('/api/partner/apply',headers,{companyName:'Synthetic '+user.id,contactName:'Synthetic operator',country:'QA',phone:'000-QA'});if(context.agency.status!=='PENDING')throw Error('Fixture company is not approvable');await fetchJson('/api/admin/partners',{'oai-authenticated-user-id':'qa-admin','oai-authenticated-user-email':'admin@example.test',Origin:origin,'Content-Type':'application/json'},{agencyId:context.agency.id,revision:context.agency.revision,status:'APPROVED',reason:'Synthetic regression fixture'});})();pending.set(user.id,job);return job;
}
