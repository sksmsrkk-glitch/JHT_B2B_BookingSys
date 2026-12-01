// Jung Ho Travel Partner Desk mail bridge v1.
// Deploy as ceo@junghotravel.com. Store BRIDGE_SECRET in Script Properties.
// This project requires send-mail permission only; it never reads the inbox.
function doGet() { return json_({service:'Jung Ho Travel mail bridge',version:1,method:'POST required'}); }
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function hex_(bytes) { return bytes.map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join(''); }
function equal_(a,b) { if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;var d=0;for(var i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0; }
function doPost(e) {
 var lock;
 try {
  if(!e||!e.postData||e.postData.contents.length>24000000)return json_({ok:false,error:'INVALID_REQUEST'});
  var properties=PropertiesService.getScriptProperties(),secret=properties.getProperty('BRIDGE_SECRET');
  if(!secret||secret.length<32)return json_({ok:false,error:'SETUP_REQUIRED'});
  var envelope=JSON.parse(e.postData.contents);
  if(typeof envelope.timestamp!=='number'||Math.abs(Date.now()-envelope.timestamp)>300000||typeof envelope.nonce!=='string'||envelope.nonce.length>100||typeof envelope.data!=='string')return json_({ok:false,error:'INVALID_SIGNATURE'});
  var signature=hex_(Utilities.computeHmacSha256Signature(envelope.timestamp+'.'+envelope.nonce+'.'+envelope.data,secret,Utilities.Charset.UTF_8));
  if(!equal_(signature,envelope.signature))return json_({ok:false,error:'INVALID_SIGNATURE'});
  var data=JSON.parse(envelope.data),expected=properties.getProperty('EXPECTED_SENDER')||'ceo@junghotravel.com',actual=Session.getEffectiveUser().getEmail();
  if(!actual||actual.toLowerCase()!==expected.toLowerCase()||data.sender.toLowerCase()!==expected.toLowerCase())return json_({ok:false,error:'SENDER_MISMATCH'});
  if(data.action==='health')return json_({ok:true,sender:actual,remainingQuota:MailApp.getRemainingDailyQuota()});
  if(!/^[a-zA-Z0-9-]{8,80}$/.test(data.deliveryId||''))return json_({ok:false,error:'INVALID_DELIVERY'});
  lock=LockService.getScriptLock();if(!lock.tryLock(15000))return json_({ok:false,error:'BUSY_CHECK_STATUS'});
  var propertyKey='delivery:'+data.deliveryId,previousText=properties.getProperty(propertyKey),previous=previousText?JSON.parse(previousText):null;
  if(data.action==='status')return json_({ok:true,deliveryId:data.deliveryId,status:previous?previous.status:'NOT_FOUND',sentAt:previous?previous.sentAt:0,receipt:previous?previous.receipt:''});
  if(data.action!=='send'||typeof data.to!=='string'||!(/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/).test(data.to)||/[\r\n]/.test(data.to)||typeof data.subject!=='string'||data.subject.length>(data.messageVersion===2?800:250)||/[\r\n]/.test(data.subject)||typeof data.body!=='string'||data.body.length>20000||!Array.isArray(data.attachments)||(data.messageVersion===2?(data.attachments.length<1||data.attachments.length>7):data.attachments.length!==2))return json_({ok:false,error:'INVALID_MESSAGE'});
  if(data.messageVersion!==undefined&&data.messageVersion!==2)return json_({ok:false,error:'INVALID_MESSAGE'});
  if(data.messageVersion===2&&(typeof data.senderName!=='string'||data.senderName.length>100||/[\r\n]/.test(data.senderName)||typeof data.replyTo!=='string'||data.replyTo.length>160||data.replyTo&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(data.replyTo)))return json_({ok:false,error:'INVALID_MESSAGE'});
  var blobs=[],hashes=[],manifest=[],totalBytes=0;
  data.attachments.forEach(function(a,index){
   var extended=data.messageVersion===2,allowed=['application/pdf','image/png','image/jpeg','application/msword','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/zip','application/x-7z-compressed'];
   if(typeof a.filename!=='string'||(extended?(a.filename.length<1||a.filename.length>160||/[\r\n\\/]/.test(a.filename)):!(/^[a-zA-Z0-9_-]+\.pdf$/).test(a.filename))||typeof a.base64!=='string'||a.base64.length>6000000||(!extended&&a.mimeType!=='application/pdf')||(extended&&allowed.indexOf(a.mimeType)<0))throw new Error('Invalid attachment');
   var bytes=Utilities.base64Decode(a.base64);totalBytes+=bytes.length;if(bytes.length<5||totalBytes>14000000||index===0&&a.mimeType!=='application/pdf')throw new Error('Invalid attachment');
   if(a.mimeType==='application/pdf'&&String.fromCharCode.apply(null,bytes.slice(0,5))!=='%PDF-')throw new Error('Invalid PDF');
   var hash=hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes));if(!equal_(hash,a.sha256))throw new Error('Invalid hash');hashes.push(hash);manifest.push({filename:a.filename,mimeType:a.mimeType,sha256:hash});blobs.push(Utilities.newBlob(bytes,a.mimeType,a.filename));
  });
  var messageFingerprint=data.messageVersion===2?{messageVersion:2,to:data.to,subject:data.subject,body:data.body,senderName:data.senderName,replyTo:data.replyTo,attachments:manifest}:{to:data.to,subject:data.subject,body:data.body,hashes:hashes};
  var fingerprint=hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(messageFingerprint),Utilities.Charset.UTF_8));
  if(previous&&previous.fingerprint!==fingerprint)return json_({ok:false,error:'DELIVERY_CONTENT_CONFLICT'});
  if(previous&&['SENT','SENDING','UNKNOWN'].indexOf(previous.status)>=0)return json_({ok:true,deliveryId:data.deliveryId,status:previous.status,sentAt:previous.sentAt||0,receipt:previous.receipt||'',replayed:true});
  if(MailApp.getRemainingDailyQuota()<1){properties.setProperty(propertyKey,JSON.stringify({status:'FAILED',fingerprint:fingerprint,sentAt:0,receipt:''}));return json_({ok:true,deliveryId:data.deliveryId,status:'FAILED'});}
  var record={status:'SENDING',fingerprint:fingerprint,startedAt:Date.now(),sentAt:0,receipt:''};properties.setProperty(propertyKey,JSON.stringify(record));
  try { MailApp.sendEmail({to:data.to,subject:data.subject,body:data.body,attachments:blobs,name:data.messageVersion===2?data.senderName:'Jung Ho Travel',replyTo:data.messageVersion===2&&data.replyTo?data.replyTo:actual});record.status='SENT';record.sentAt=Date.now();record.receipt=data.deliveryId;properties.setProperty(propertyKey,JSON.stringify(record));return json_({ok:true,deliveryId:data.deliveryId,status:'SENT',sentAt:record.sentAt,receipt:record.receipt,replayed:false}); }
  catch(error) {record.status='UNKNOWN';properties.setProperty(propertyKey,JSON.stringify(record));return json_({ok:true,deliveryId:data.deliveryId,status:'UNKNOWN'});}
 } catch(error) { return json_({ok:false,error:'REQUEST_REJECTED_OR_CHECK_REQUIRED'}); }
 finally { if(lock&&lock.hasLock())lock.releaseLock(); }
}
