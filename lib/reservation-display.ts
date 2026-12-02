// Read-only presentation. These values are never inputs to prices, stock,
// consents, documents or persisted booking/cart snapshots.
export type ReservationDisplay={locale:string;status:'REVIEWED'|'ORIGINAL'|'MISSING'|'STALE'|'UNAVAILABLE';sourceKey:string;partial?:boolean;text:Record<string,{source:string;value:string}>};
const equal=(a:unknown,b:unknown)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const groups=(s:any)=>[s?.stock,...(s?.fareStocks??[])].filter(Boolean);
function sourceKey(s:any){const v=s?.selection;return JSON.stringify([s?.product?.id,s?.product?.sourceLocale,v&&[v.packageId,v.optionId,v.slotId,v.start,v.end,v.pricingMode,v.serviceDetails,v.pickupSettings,(v.fares??[]).map((f:any)=>[f.id,f.kind,f.age,(f.returnTimes??[]).map((r:any)=>r.time)])],groups(s).map((g:any)=>[g.poolId,g.scope,g.unit,g.slotId,g.startMinute,g.endMinute,g.fareIds]),(s?.bookingRequirements?.branches??[]).map((b:any)=>b.id)]);}
export function projectReservationDisplay(snapshot:any,source:any,translated:any,locale:string,status:ReservationDisplay['status']):ReservationDisplay{
 const display:ReservationDisplay={locale,status,sourceKey:sourceKey(snapshot),text:{}};
 if(source&&snapshot?.product?.sourceLocale&&snapshot.product.sourceLocale!==(source.sourceLocale??'ko'))return {...display,status:'STALE'};
 if(status!=='REVIEWED'||!source||!translated||snapshot?.product?.id!==source.id||source.id!==translated.id)return display;
 const put=(key:string,frozen:any,original:any,value:any)=>{if(typeof frozen!=='string')return;if(frozen&&frozen!==original)display.partial=true;if(typeof original==='string'&&typeof value==='string'&&frozen===original&&value!==frozen)display.text[key]={source:frozen,value};};
 for(const key of ['title','subtitle','region','category','duration','description','policy','meetingPoint','tag'])put('product.'+key,snapshot.product[key],source[key],translated[key]);
 for(const key of ['includes','excludes'])for(const [i,value]of (snapshot.product[key]??[]).entries())put('product.'+key+'.'+i,value,source[key]?.[i],translated[key]?.[i]);
 const selection=snapshot.selection,pkg=source.sellingModel?.packages?.find((p:any)=>p.id===selection?.packageId),shown=translated.sellingModel?.packages?.find((p:any)=>p.id===pkg?.id),option=pkg?.options.find((o:any)=>o.id===selection?.optionId),shownOption=shown?.options.find((o:any)=>o.id===option?.id);
 if(!selection)return display;if(!pkg||!shown||!option||!shownOption)return {...display,partial:true};
 const pool=source.sellingModel?.pools?.find((p:any)=>p.id===option.poolId),slot=pool?.slots.find((s:any)=>s.id===selection.slotId),shownSlot=translated.sellingModel?.pools?.find((p:any)=>p.id===pool?.id)?.slots.find((s:any)=>s.id===slot?.id);
 // Re-used identities with different passenger rules or service clocks must
 // never borrow text from a different booking configuration.
 if(!slot||selection.start!==slot.start||selection.end!==slot.end||selection.pricingMode!==option.pricingMode)return {...display,partial:true};
 put('selection.packageName',selection.packageName,pkg.name,shown.name);put('selection.optionName',selection.optionName,option.name,shownOption.name);put('selection.slotName',selection.slotName,slot.name,shownSlot?.name);
 for(const key of ['language','pickup'])put('selection.'+key,selection[key],option[key],shownOption[key]);
 for(const fare of selection.fares??[]){const original=option.fareCategories?.find((f:any)=>f.id===fare.id),value=shownOption.fareCategories?.find((f:any)=>f.id===fare.id),allocation=groups(snapshot).find((g:any)=>g.fareIds?.includes(fare.id)),poolId=original?.inventory?.poolId??option.poolId,slotId=original?.inventory?original.inventory.slots.find((m:any)=>m.slotId===selection.slotId)?.poolSlotId:selection.slotId;if(!original||!value||original.kind!==fare.kind||value.kind!==fare.kind||!equal(original.age,fare.age)||allocation&&(allocation.poolId!==poolId||allocation.slotId!==slotId)){display.partial=true;continue;}
  for(const key of ['name','remarks'])put('fare.'+fare.id+'.'+key,fare[key],original[key],value[key]);
  // Return-time identities are clocks, never array positions.
  for(const r of fare.returnTimes??[])put('fare.'+fare.id+'.return.'+r.time,r.description,original.returnTimes?.find((x:any)=>x.time===r.time)?.description,value.returnTimes?.find((x:any)=>x.time===r.time)?.description);
 }
 for(const stock of groups(snapshot)){const original=source.sellingModel?.pools?.find((p:any)=>p.id===stock.poolId),value=translated.sellingModel?.pools?.find((p:any)=>p.id===stock.poolId),stockSlot=original?.slots.find((s:any)=>s.id===stock.slotId);if(!original||!value||stock.scope!==original.scope||stock.unit!==original.unit){display.partial=true;continue;}
  if(stock.scope==='TIME'&&(!stockSlot||stockSlot.start!==selection.start||stockSlot.end!==selection.end)){display.partial=true;continue;}
  for(const key of ['poolName','unitLabel'])put('stock.'+stock.poolId+'.'+key,stock[key],original[key==='poolName'?'name':key],value[key==='poolName'?'name':key]);
 }
 for(const branch of snapshot.bookingRequirements?.branches??[]){const originals=option.bookingRequirements?.branches??source.bookingRequirements?.branches??[],values=shownOption.bookingRequirements?.branches??translated.bookingRequirements?.branches??[];put('branch.'+branch.id,branch.name,originals.find((b:any)=>b.id===branch.id)?.name,values.find((b:any)=>b.id===branch.id)?.name);}
 if(snapshot.operations)put('operations.transferInstructions',snapshot.operations.transferInstructions,pkg.operations?.transferInstructions,shown.operations?.transferInstructions);
 return display;
}
export function reservationDisplaySnapshot(snapshot:any,locale:string){
 const display=snapshot?.displayText as ReservationDisplay|undefined;if(!display||display.locale!==locale||display.status!=='REVIEWED'||display.sourceKey!==sourceKey(snapshot))return snapshot;
 const text=(key:string,source:any)=>{const entry=display.text[key];return entry&&entry.source===source?entry.value:source;},product={...snapshot.product};
 for(const key of ['title','subtitle','region','category','duration','description','policy','meetingPoint','tag'])product[key]=text('product.'+key,product[key]);
 for(const key of ['includes','excludes'])if(product[key])product[key]=product[key].map((v:string,i:number)=>text('product.'+key+'.'+i,v));
 const selection=snapshot.selection?{...snapshot.selection}:undefined;
 if(selection){for(const key of ['packageName','optionName','slotName','language','pickup'])selection[key]=text('selection.'+key,selection[key]);if(selection.fares)selection.fares=selection.fares.map((fare:any)=>({...fare,name:text('fare.'+fare.id+'.name',fare.name),remarks:text('fare.'+fare.id+'.remarks',fare.remarks),...(fare.returnTimes?{returnTimes:fare.returnTimes.map((r:any)=>({...r,description:text('fare.'+fare.id+'.return.'+r.time,r.description)}))}:{})}));}
 const stock=(s:any)=>s?{...s,poolName:text('stock.'+s.poolId+'.poolName',s.poolName),unitLabel:text('stock.'+s.poolId+'.unitLabel',s.unitLabel)}:s;
 return {...snapshot,product,...(selection?{selection}:{}),...(snapshot.stock?{stock:stock(snapshot.stock)}:{}),...(snapshot.fareStocks?{fareStocks:snapshot.fareStocks.map(stock)}:{}),...(snapshot.bookingRequirements?.branches?{bookingRequirements:{...snapshot.bookingRequirements,branches:snapshot.bookingRequirements.branches.map((b:any)=>({...b,name:text('branch.'+b.id,b.name)}))}}:{}),...(snapshot.operations?{operations:{...snapshot.operations,transferInstructions:text('operations.transferInstructions',snapshot.operations.transferInstructions)}}:{})};
}
export function carryReservationDisplay(next:any,previous:any){return next&&!next.displayText&&next.product?.id&&previous?.product?.id===next.product.id&&previous?.displayText?{...next,displayText:previous.displayText}:next;}
export function reservationStockGroups(snapshot:any){return groups(snapshot);}
export function reservationDisplayNeedsNotice(snapshot:any,locale:string){const d=snapshot?.displayText as ReservationDisplay|undefined;if(!d)return false;if(d.locale!==locale||d.sourceKey!==sourceKey(snapshot))return snapshot.product?.sourceLocale!==locale;return !!d.partial||!['ORIGINAL','REVIEWED'].includes(d.status);}
