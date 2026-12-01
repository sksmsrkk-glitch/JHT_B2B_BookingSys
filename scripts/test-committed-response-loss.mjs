import {createServer} from 'node:http';
export async function loseCommittedResponse(route,payload,subject,commit){
 if(!['/api/admin/bookings/status','/api/admin/orders/status'].includes(route)||payload.targetStatus!=='CANCELLED'||typeof subject!=='string')throw Error('Owned local cancellation fixture required');
 let accepted=null;
 const proxy=createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const body=JSON.parse(Buffer.concat(chunks).toString());if(req.method!=='POST'||req.url!==route||JSON.stringify(body)!==JSON.stringify(payload)||req.headers['x-jht-subject']!==subject){res.writeHead(400);return res.end();}accepted=await commit();res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Synthetic response lost after upstream completed'}));}catch{res.writeHead(502);res.end();}});
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+proxy.address().port;
 try{const dropped=await fetch(base+route,{method:'POST',headers:{'X-JHT-Subject':subject,'Content-Type':'application/json',Origin:base},body:JSON.stringify(payload)});await dropped.text();return {status:dropped.status,accepted};}
 finally{const closed=new Promise(r=>proxy.close(r));proxy.closeAllConnections();await closed;}
}
