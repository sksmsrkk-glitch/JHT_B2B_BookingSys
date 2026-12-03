// Fare and add-on names are reviewed/sourced business text. Only the four
// legacy calculation types define interface copy, regardless of their label.
const legacyLineCopy:Record<string,string>={ADULT:'성인',CHILD:'아동',INFANT:'유아',UNIT:'예약 수량'};
export function quoteLineText(line:{type?:string;label?:string;fareId?:string;addonId?:string},translate:(copy:string)=>string){
 const literal=typeof line.label==='string'?line.label:'';
 if(line.fareId||line.addonId||line.type==='FARE'||line.type==='ADDON')return literal;
 return line.type&&Object.hasOwn(legacyLineCopy,line.type)?translate(legacyLineCopy[line.type]):literal;
}
