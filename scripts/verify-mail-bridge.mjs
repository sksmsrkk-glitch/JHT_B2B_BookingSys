import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import {createHash,createHmac} from 'node:crypto';
const secret='synthetic-test-secret-for-apps-script-123456',props=new Map([['BRIDGE_SECRET',secret]]);
const requireManifest=await fs.readFile(new URL('../public/mail-bridge/appsscript.json',import.meta.url),'utf8');
let sender='ceo@junghotravel.com',quota=100,sends=0,fail=false,locked=false,passed=0,expectedAttachments=2,expectedReply=null,expectedName='Jung Ho Travel';
const digest=v=>Array.from(createHash('sha256').update(typeof v==='string'?v:Buffer.from(v)).digest());
const context=vm.createContext({Date,JSON,Math,String,Array,Error,
 ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({text:s,setMimeType(){return this}})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})},
 Session:{getEffectiveUser:()=>({getEmail:()=>sender})},
 LockService:{getScriptLock:()=>({tryLock:()=>{locked=true;return true},hasLock:()=>locked,releaseLock:()=>{locked=false}})},
 Utilities:{Charset:{UTF_8:'UTF-8'},DigestAlgorithm:{SHA_256:'sha256'},computeHmacSha256Signature:(s,k)=>Array.from(createHmac('sha256',k).update(s).digest()),computeDigest:(_,s)=>digest(s),base64Decode:s=>Array.from(Buffer.from(s,'base64')),newBlob:(bytes,mimeType,name)=>({bytes,mimeType,name})},
 MailApp:{getRemainingDailyQuota:()=>quota,sendEmail:m=>{sends++;assert.equal(m.attachments.length,expectedAttachments);assert.equal(m.replyTo,expectedReply??sender);assert.equal(m.name,expectedName);if(fail)throw Error('ambiguous provider result')}}
});
vm.runInContext(await fs.readFile(new URL('../public/mail-bridge/Code.gs',import.meta.url),'utf8'),context);
const bytes=Buffer.from('%PDF-1.7\nSynthetic attachment\n%%EOF');
const attachment={filename:'JT-test-invoice.pdf',mimeType:'application/pdf',base64:bytes.toString('base64'),sha256:createHash('sha256').update(bytes).digest('hex')};
const message={action:'send',sender:'ceo@junghotravel.com',deliveryId:'test-delivery-0001',to:'partner@example.test',subject:'Synthetic PDF delivery',body:'Test only',attachments:[attachment,{...attachment,filename:'JT-test-confirmation.pdf'}]};
function call(data,change=e=>e){const e={timestamp:Date.now(),nonce:crypto.randomUUID(),data:JSON.stringify(data)};e.signature=createHmac('sha256',secret).update(e.timestamp+'.'+e.nonce+'.'+e.data).digest('hex');return JSON.parse(context.doPost({postData:{contents:JSON.stringify(change(e))}}).text)}
function check(name,fn){fn();passed++;console.log('PASS '+name)}
check('unsigned and expired messages never reach MailApp',()=>{assert.equal(call(message,e=>({...e,signature:'0'.repeat(64)})).ok,false);assert.equal(call(message,e=>({...e,timestamp:Date.now()-600000})).ok,false);assert.equal(sends,0)});
check('effective sender must be the configured company account',()=>{sender='wrong@example.test';assert.equal(call(message).error,'SENDER_MISMATCH');sender=message.sender;assert.equal(sends,0)});
check('attachment hashes are verified before send',()=>{assert.equal(call({...message,attachments:[{...attachment,sha256:'0'.repeat(64)},attachment]}).ok,false);assert.equal(sends,0)});
check('health checks account and quota without sending',()=>{const r=call({action:'health',sender});assert.equal(r.sender,sender);assert.equal(r.remainingQuota,100);assert.equal(sends,0)});
check('one delivery ID sends once and persists a receipt',()=>{assert.equal(call(message).status,'SENT');assert.equal(call(message).status,'SENT');assert.equal(sends,1);assert.equal(locked,false)});
check('reusing an ID with changed contents is rejected',()=>{assert.equal(call({...message,subject:'Altered'}).error,'DELIVERY_CONTENT_CONFLICT');assert.equal(sends,1)});
check('status lookup never invokes MailApp send',()=>{assert.equal(call({action:'status',sender,deliveryId:message.deliveryId}).status,'SENT');assert.equal(call({action:'status',sender,deliveryId:'unknown-delivery'}).status,'NOT_FOUND');assert.equal(sends,1)});
check('quota exhaustion records known failure and permits same-ID retry',()=>{const m={...message,deliveryId:'test-delivery-quota'};quota=0;assert.equal(call(m).status,'FAILED');assert.equal(sends,1);quota=100;assert.equal(call(m).status,'SENT');assert.equal(sends,2)});
check('ambiguous send result never automatically sends again',()=>{const m={...message,deliveryId:'test-delivery-ambiguous'};fail=true;assert.equal(call(m).status,'UNKNOWN');fail=false;assert.equal(call(m).status,'UNKNOWN');assert.equal(sends,3)});
check('mail scope excludes inbox access',()=>{const m=JSON.parse(requireManifest);assert.deepEqual(m.oauthScopes,['https://www.googleapis.com/auth/script.send_mail','https://www.googleapis.com/auth/userinfo.email'])});
const image=Buffer.from([137,80,78,71,13,10,26,10]),extended={...message,deliveryId:'test-v2-confirmed',messageVersion:2,senderName:'JHT Operations',replyTo:'operations@example.test',subject:'확정 안내 / Confirmation '.repeat(15),attachments:[{...attachment,filename:'予約確認書.pdf'},{filename:'集合場所.png',mimeType:'image/png',base64:image.toString('base64'),sha256:createHash('sha256').update(image).digest('hex')}]};
check('version2 supports reviewed Unicode filenames, custom display name and reply address',()=>{expectedName=extended.senderName;expectedReply=extended.replyTo;assert.equal(call(extended).status,'SENT');assert.equal(call(extended).status,'SENT');assert.equal(sends,4)});
check('version2 binds filenames, MIME and sender settings to the immutable receipt',()=>{for(const change of [{senderName:'Changed name'},{replyTo:'other@example.test'},{attachments:[{...extended.attachments[0],filename:'changed.pdf'},extended.attachments[1]]}])assert.equal(call({...extended,...change}).error,'DELIVERY_CONTENT_CONFLICT');assert.equal(sends,4)});
check('version2 rejects header injection and unregistered attachment types before a simulated send',()=>{for(const change of [{subject:'hello\r\nBcc: nobody@example.test'},{replyTo:'x@example.test\n'},{attachments:[{...attachment,filename:'../unsafe.pdf'}]},{attachments:[{...attachment,mimeType:'text/html'}]},{attachments:[extended.attachments[1]]}])assert.equal(call({...extended,deliveryId:crypto.randomUUID(),...change}).ok,false);assert.equal(sends,4)});
check('version2 attachment hash tampering cannot invoke a simulated send',()=>{assert.equal(call({...extended,deliveryId:crypto.randomUUID(),attachments:[{...attachment,sha256:'0'.repeat(64)}]}).ok,false);assert.equal(sends,4)});
check('version2 single-PDF requests use the same immutable retry behavior',()=>{expectedAttachments=1;const m={...extended,deliveryId:'test-v2-request',attachments:[attachment]};quota=0;assert.equal(call(m).status,'FAILED');assert.equal(sends,4);quota=100;assert.equal(call(m).status,'SENT');assert.equal(call(m).status,'SENT');assert.equal(sends,5)});
check('version2 unknown send results stay unresolved without duplicate simulated delivery',()=>{fail=true;const m={...extended,deliveryId:'test-v2-ambiguous',attachments:[attachment]};assert.equal(call(m).status,'UNKNOWN');fail=false;assert.equal(call(m).status,'UNKNOWN');assert.equal(sends,6)});
console.log(JSON.stringify({passed,simulatedSends:sends,scope:'Actual Code.gs in VM with mocked Google services. No real email sent.'}));
