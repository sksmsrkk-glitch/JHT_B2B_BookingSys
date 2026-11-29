export type SupplierDemand={id:string;quantity:number;candidates:string[]};
// Capacitated matching: an earlier flexible service must not consume the only
// code that another service can use. Candidate order preserves FEFO preference.
export function matchSupplierItems(demands:SupplierDemand[]){
 const owners=new Map<string,string>(),assigned=new Map(demands.map(d=>[d.id,new Set<string>()])),byId=new Map(demands.map(d=>[d.id,d]));
 function augment(id:string,seen:Set<string>):boolean{if(seen.has(id))return false;seen.add(id);for(const item of byId.get(id)!.candidates){const owner=owners.get(item);if(owner===id)continue;if(owner===undefined||augment(owner,seen)){if(owner!==undefined)assigned.get(owner)!.delete(item);owners.set(item,id);assigned.get(id)!.add(item);return true}}return false}
 for(const d of [...demands].sort((a,b)=>a.candidates.length-b.candidates.length||a.id.localeCompare(b.id)))while(assigned.get(d.id)!.size<d.quantity&&augment(d.id,new Set())){}
 return {assigned,complete:demands.every(d=>assigned.get(d.id)!.size===d.quantity)};
}
