import {AppError} from './booking-logic';
import {readFrozenFares} from './fare-categories';
import {fareKindLabel} from './fare-presentation';
import {minor,currencies} from './commerce-money';
import {minorText} from './procurement-types';
import {exportHeading,exportKind,exportRowMode,projectExport,type ExportTemplate} from './booking-export-core';
import {bookingReportCopy} from './booking-export-report-copy';
import {transactionExportRows} from './booking-export-transaction-rows';

type Cell=string|number;
const aggregate=new Set(['travelers','quantity','adults','children','infants','pax','seniors','youths','students','total','couponDiscount','beforeCoupon','serviceAreaFee','purchaseCost','purchaseCharge','agentCharge','agentNetReceived','agentDue','agentRefundDue']);
const numeric=(value:unknown)=>{if(!Number.isSafeInteger(value)||Number(value)<0)throw new AppError('Stored export quantities require review.',409);return Number(value)};
function fares(row:any,t:ExportTemplate):Record<string,Cell>[] {
 const snapshot=JSON.parse(row.snapshot),sel=snapshot.selection??{},frozen=readFrozenFares(sel,row.travelers);
 const legacy=sel.pricingMode==='UNIT'?[{id:'UNIT',kind:'UNIT',name:'',count:snapshot.quantity}]:['ADULT','CHILD','INFANT'].flatMap((kind,i)=>{const count=sel[['adults','children','infants'][i]];return count>0?[{id:kind,kind,name:'',count}]:[]});
 const selected=frozen??legacy;if(!frozen&&sel.pricingMode==='PAX'&&selected.length&&selected.reduce((n,f)=>n+numeric(f.count),0)!==row.travelers)throw new AppError('Stored passenger quantities require review.',409);
 if(!selected.length)return [{}]; // Old snapshots without SKU identities remain one explicitly blank SKU row.
 return selected.map(f=>{
  const count=numeric(f.count),values:Record<string,Cell>={fareCode:f.id,fareKind:f.kind==='UNIT'?'UNIT':fareKindLabel(f.kind as any,t.locale),fareAlias:f.name,fareQuantity:count};
  if(exportKind(t)==='SUPPLIER'||!t.columns.some(c=>['fareCurrency','fareUnitPrice','fareGross','itemCurrency','itemUnitPrice','itemGross'].includes(c.field)))return values;
  const line=snapshot.pricing?.lines?.find((l:any)=>frozen?l.fareId===f.id:l.type===f.kind);
  if(!line)return values;
  if(line.count!==count||line.type!==f.kind)throw new AppError('Stored fare prices require review.',409);
  const currency=snapshot.pricing.sourceCurrency,unit=minor(line.unitPrice,currency),exact=BigInt(unit)*BigInt(count);
  if(exact>BigInt(Number.MAX_SAFE_INTEGER))throw new AppError('Stored fare amounts require review.',409);
  // Quotes store major(exactMinor). Comparing that same canonical value avoids
  // multiplying a binary decimal back into an erroneously fractional minor unit.
  const gross=Number(exact);
  if(typeof line.total!=='number'||line.total!==gross/10**currencies[currency])throw new AppError('Stored fare amounts require review.',409);
  return {...values,fareCurrency:currency,fareUnitPrice:minorText(unit,currency),fareGross:minorText(gross,currency)};
 });
}
function skuItems(row:any,t:ExportTemplate):Record<string,Cell>[] {
 const copy=bookingReportCopy(t.locale),scope=t.itemScope??'ALL',snapshot=JSON.parse(row.snapshot),parts:Record<string,Cell>[]=[];
 if(scope!=='ADD_ON')for(const f of fares(row,t))parts.push({itemType:copy.baseItem,itemCode:f.fareCode??'',itemName:[f.fareKind,f.fareAlias].filter(Boolean).join(' · '),itemQuantity:f.fareQuantity??'',itemCurrency:f.fareCurrency??'',itemUnitPrice:f.fareUnitPrice??'',itemGross:f.fareGross??''});
 if(scope!=='BASE'){
  const addons=snapshot.addOns??[];if(!Array.isArray(addons)||addons.length>100||new Set(addons.map((a:any)=>a?.id)).size!==addons.length)throw new AppError('Stored add-on quantities require review.',409);
  for(const a of addons){
   if(!a||typeof a.id!=='string'||!a.id||typeof a.name!=='string'||numeric(a.quantity)<1)throw new AppError('Stored add-on quantities require review.',409);
   const itemName=a.names?.[t.locale]??a.name;if(typeof itemName!=='string')throw new AppError('Stored add-on quantities require review.',409);
   const item:Record<string,Cell>={itemType:copy.addonItem,itemCode:a.id,itemName,itemQuantity:a.quantity,itemCurrency:'',itemUnitPrice:'',itemGross:''};
   if(t.columns.some(c=>['itemCurrency','itemUnitPrice','itemGross'].includes(c.field))){
    const currency=snapshot.pricing?.sourceCurrency;if(!Object.hasOwn(currencies,currency))throw new AppError('Stored add-on prices require review.',409);
    const unit=minor(a.unitPrice,currency),amount=BigInt(unit)*BigInt(a.quantity);if(amount>BigInt(Number.MAX_SAFE_INTEGER)||a.total!==Number(amount)/10**currencies[currency])throw new AppError('Stored add-on prices require review.',409);
    const line=snapshot.pricing?.lines?.find((l:any)=>l.type==='ADDON'&&l.addonId===a.id);if(line&&(line.count!==a.quantity||line.unitPrice!==a.unitPrice||line.total!==a.total))throw new AppError('Stored add-on prices require review.',409);
    Object.assign(item,{itemCurrency:currency,itemUnitPrice:minorText(unit,currency),itemGross:minorText(Number(amount),currency)});
   }
   parts.push(item);
  }
 }
 return parts;
}
export function projectExportRows(row:any,t:ExportTemplate,supplier?:Record<string,Cell>):Cell[][]{
 const mode=exportRowMode(t),parts=mode==='FARE'?fares(row,t):mode==='SKU'?skuItems(row,t):[{}],base=projectExport(row,t);
 return parts.map((fare,i)=>t.columns.map((column,j)=>{
  const value=(i||mode==='SKU'&&t.itemScope==='ADD_ON')&&aggregate.has(column.field)?'':fare[column.field as keyof typeof fare]??supplier?.[column.field]??base[j];
  if(typeof value==='number'&&!Number.isSafeInteger(value)||String(value).length>30000)throw new AppError('Export cell exceeds the supported size.',413);
  return value;
 }));
}
/** Check expanded UTF-8 cells incrementally, before allocating the final JSON string. */
export function frozenExportContent(source:{row:any;supplier?:Record<string,Cell>}[],t:ExportTemplate,asOf:number,ids:any[],transactions?:any[]){
 const rows:Cell[][]=[t.columns.map(c=>exportHeading(c,t.locale))],encoder=new TextEncoder(),limit=8*1024*1024;
 let bytes=encoder.encode(JSON.stringify({schema:1,asOf,ids,rows})).length;
 for(const entry of source)for(const row of projectExportRows(entry.row,t,entry.supplier)){
  bytes+=encoder.encode(JSON.stringify(row)).length+1;if(bytes>limit||rows.length>60000)throw new AppError('내보내기 데이터가 너무 큽니다. 조건·필드를 줄여 주세요.',413);rows.push(row);
 }
 if(t.includeTransactions){
  if(!transactions)throw new AppError('보존된 예약 데이터 형식을 확인해 주세요.',503);
  const name=bookingReportCopy(t.locale).transactionSheet;bytes+=encoder.encode(JSON.stringify({schema:2,sheets:[{name,rows:[]}]})).length;
  let count=rows.length-1;
  const financialRows=transactionExportRows(transactions,t.locale,row=>{bytes+=encoder.encode(JSON.stringify(row)).length+1;if(bytes>limit||++count>60001)throw new AppError('내보내기 데이터가 너무 큽니다. 조건·필드를 줄여 주세요.',413);});
  return {schema:2,asOf,ids,rows,sheets:[{name,rows:financialRows}]};
 }
 return {schema:1,asOf,ids,rows};
}
