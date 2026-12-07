// -1 is an explicit unlimited stock declaration. Zero remains sold out;
// an absent day remains unconfigured. Do not replace unlimited with a large cap.
export const UNLIMITED_STOCK = -1;
export function stockRemaining(capacity:number,used:number):number|null{
 return capacity===UNLIMITED_STOCK?null:Math.max(0,capacity-used);
}
export function stockCanHold(capacity:number,used:number,quantity:number){
 return capacity===UNLIMITED_STOCK||capacity>=used+quantity;
}
const unlimited:Record<string,string>={ko:'무제한 재고',en:'Unlimited stock','zh-CN':'不限库存',ja:'在庫無制限',id:'Stok tanpa batas',es:'Stock ilimitado'};
export const unlimitedStockText=(locale:string)=>unlimited[locale]??unlimited.en;
export const stockCountText=(value:number|null|undefined,locale:string)=>value===null||value===UNLIMITED_STOCK?unlimitedStockText(locale):String(value??0);
