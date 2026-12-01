'use client';
import {useEffect,useRef,useState} from 'react';
import {request} from '@/lib/client';
type Intent={path:string;body:any;subject:string;scope:string};
// A rejected policy validation is definitive. A generic post-write error may
// follow a committed transaction, so its exact intent remains locked for replay.
const rejected=(e:any)=>e.status>=400&&e.status<500&&/^CPO_(INPUT|REVIEW|SOURCE|EXPIRED|FINANCE|OVERRIDE|NOT_FOUND|SIZE|SESSION|KEY)$/.test(e.message);
export function useWorkflowMutation(subject:string,scope:string){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[uncertain,setUncertain]=useState<Intent|null>(null),locked=useRef(false),alive=useRef(false),epoch=useRef(0),current=useRef({subject,scope}),last=useRef<{signature:string;key:string}|null>(null);current.current={subject,scope};
 useEffect(()=>{alive.current=true;epoch.current++;locked.current=false;last.current=null;setBusy(false);setError('');setUncertain(null);return()=>{alive.current=false;epoch.current++;};},[subject,scope]);
 async function run(path:string,body:any,onResult:(data:any)=>void,frozen?:Intent){
  if(locked.current||!subject||uncertain&&!frozen)return;
  const who=subject,target=scope,n=epoch.current;let intent=frozen;
  if(!intent){const {requestKey:ignored,...content}=body,signature=JSON.stringify({path,content,who,target});if(last.current?.signature!==signature)last.current={signature,key:crypto.randomUUID()};intent={path,body:JSON.parse(JSON.stringify({...content,requestKey:last.current!.key})),subject:who,scope:target};}
  if(intent.subject!==who||intent.scope!==target)return;
  locked.current=true;setBusy(true);setError('');
  const valid=()=>alive.current&&epoch.current===n&&current.current.subject===who&&current.current.scope===target;
  try{const data=await request(intent.path,intent.body,undefined,intent.subject);if(!valid())return;if(data.viewerSubject!==who)throw Error('CPO_SESSION');onResult(data);setUncertain(null);last.current=null;}
  catch(e:any){if(valid()){setError(e.message);setUncertain(rejected(e)?null:intent);}}
  finally{if(valid()){locked.current=false;setBusy(false);}}
 }
 return {busy,error,uncertain,blocked:busy||!!uncertain,clearError:()=>setError(''),execute:(path:string,body:any,onResult:(data:any)=>void)=>run(path,body,onResult),retry:(onResult:(data:any)=>void)=>uncertain?run(uncertain.path,uncertain.body,onResult,uncertain):Promise.resolve()};
}
