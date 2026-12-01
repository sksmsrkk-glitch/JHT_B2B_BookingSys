export type PublicReadPhase='parameters'|'viewer'|'source'|'catalog'|'projection'|'authorization'|'response';
type Span={phase:PublicReadPhase;ms:number};
const duration=(start:number)=>Math.min(86400000,Math.max(0,Date.now()-start));

/** Request-local timings only. No identity, URL, SQL, arguments or error text is logged. */
export class PublicReadTrace{
 readonly id=crypto.randomUUID();
 readonly startedAt=Date.now();
 phase:PublicReadPhase='parameters';
 private spans:Span[]=[];
 async step<T>(phase:PublicReadPhase,work:()=>Promise<T>):Promise<T>{
  this.phase=phase;const start=Date.now();
  try{return await work();}finally{this.spans.push({phase,ms:duration(start)});}
 }
 sync<T>(phase:PublicReadPhase,work:()=>T):T{
  this.phase=phase;const start=Date.now();
  try{return work();}finally{this.spans.push({phase,ms:duration(start)});}
 }
 headers(base:Record<string,string>){
  return {...base,'X-JHT-Read-Id':this.id,'Server-Timing':[...this.spans.map(s=>s.phase+';dur='+s.ms),'total;dur='+duration(this.startedAt)].join(', ')};
 }
 failure(error:unknown,status:number){
  if(status<500)return;
  // A provider error can contain SQL/PII/credentials. Read it only to choose a
  // fixed category, and never attach the exception or its cause to the event.
  let category='unknown';
  try{
   let current:any=error;
   for(let depth=0;current&&depth<3;depth++,current=current.cause){
    const message=typeof current.message==='string'?current.message.slice(0,4096):'';
    if(/D1_|SQLITE_|database is (?:locked|busy)|database connection/i.test(message)){
     category=/timeout|timed out|overload|busy|locked/i.test(message)?'database-timeout':'database';break;
    }
    if(/fetch failed|network|connection reset/i.test(message))category='upstream';
   }
  }catch{}
  try{console.error(JSON.stringify({event:'JHT_PUBLIC_READ_FAILURE',operation:'site-content',reference:this.id,phase:this.phase,status,category,elapsedMs:duration(this.startedAt)}));}catch{}
 }
}

export const publicReadStep=<T>(trace:PublicReadTrace|undefined,phase:PublicReadPhase,work:()=>Promise<T>)=>trace?trace.step(phase,work):work();
