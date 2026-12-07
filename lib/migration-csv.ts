import {fareCsvFields,requiredFareCsvFields} from './fare-csv-fields';
// Shared by the browser mapping preview and the server. No network or database access.
// Explicit source IDs and coordinate declarations. No projection or axis order is inferred.
const names=['nameKo','nameEn','nameZhCN','nameJa','nameId','nameEs'] as const;
export const serviceAreaCsvFields={
 service_cities:['externalId',...names,'countryCode','timezone','crs','coordinateOrder','longitude','latitude','status'],
 service_areas:['externalId','cityExternalId',...names,'crs','coordinateOrder','geometryJson','status'],
 service_airports:['externalId','cityExternalId',...names,'iata','crs','coordinateOrder','longitude','latitude','areaExternalIds','status'],
 service_routes:['externalId',...names,'fromKind','fromExternalIds','toKind','toExternalIds','direction','priority','feeMode','feeCurrency','feeMinor','basisPoints','status'],
 service_area_bindings:['productExternalId','optionExternalId','routeExternalIds'],
} as const;
export const requiredServiceAreaCsvFields={
 service_cities:serviceAreaCsvFields.service_cities,
 service_areas:serviceAreaCsvFields.service_areas,
 service_airports:serviceAreaCsvFields.service_airports,
 service_routes:['externalId',...names,'fromKind','fromExternalIds','toKind','toExternalIds','direction','priority','feeMode','status'],
 service_area_bindings:['productExternalId','routeExternalIds'],
} as const;

export const migrationFields = {
 ...fareCsvFields,
 ...serviceAreaCsvFields,
 transfer_rules:['externalId','name','status','serviceMode','serviceStart','serviceEnd','businessMode','businessStart','businessEnd','advanceMinutes','nightMode','nightStart','nightEnd','nightCurrency','nightValue','cancellationMode','cancellationMinutes','driverLanguages','schedulingLanguages','childSeatMode','childSeatMax','childSeatCurrency','childSeatPrice','placardMode','placardMax','placardCurrency','placardPrice'],
 transfer_bindings:['productExternalId','optionExternalId','ruleExternalId'],
 tag_groups:['externalId','name','sort','public','status'],
 tags:['externalId','groupExternalId','parentExternalId','name','sort','status'],
 tag_links:['productExternalId','packageExternalId','tagExternalId'],
 products:['sortOrder','externalId','title','subtitle','region','category','unit','currency','price','maxPeople','maxLuggage','duration','description','includes','excludes','policy','meetingPoint','videoUrl','country','city','poi','itinerary','instructions','bookingInfo','timezone','contentJson','bookingRulesJson','bookingRequirementsJson','productType','sourceOperator','sourceLocale','inclusionsHtml','exclusionsHtml','instructionHtml','bookingInstructionsHtml','bookingRestrictionHtml','importantNotificationsHtml','sourceContentJson'],
 pools:['productExternalId','externalId','name','scope','unit','unitLabel','countInfants'],
 slots:['productExternalId','poolExternalId','externalId','name','start','end','enabled'],
 packages:['productExternalId','externalId','name','description','enabled','operationsJson','serviceLanguage','durationValue','durationUnit','serviceRange','pickupHotelRequired','dropoffHotelRequired','samePickupDropoffAddress','defaultPickupTime'],
 options:['productExternalId','packageExternalId','externalId','name','description','poolExternalId','slotExternalIds','pricingMode','adultPrice','childPrice','infantPrice','unitPrice','unitsPerBooking','minAdults','minPax','maxPax','childMinAge','childMaxAge','language','pickup','enabled','bookingRulesJson','bookingRequirementsJson','priceConfigured'],
 product_calendar:['productExternalId','date','price','capacity','blackout','note'],
 pool_calendar:['productExternalId','poolExternalId','date','capacity','blackout','note'],
 option_calendar:['productExternalId','optionExternalId','slotExternalId','date','adultPrice','childPrice','infantPrice','unitPrice','quota','blackout','note'],
 media:['productExternalId','externalId','kind','url','name','alt','sort','placement'],
 addons:['productExternalId','externalId','name','description','enabled','packageExternalIds','limitToBookingQuantity','maxQuantity','applyAgencyPricing','unitPrice','inventory','poolExternalId','supplierId','resourceId','cost','costCurrency','translationsJson'],
 addon_calendar:['productExternalId','addonExternalId','date','unitPrice','capacity','blackout'],
 translations:['productExternalId','locale','fieldsJson']
} as const;
export type MigrationEntity=keyof typeof migrationFields;
export type MigrationFile={entity:MigrationEntity;name:string;text:string;delimiter?:string;mapping?:Record<string,string>};
export const requiredMigrationFields:Record<MigrationEntity,readonly string[]>={
 ...requiredFareCsvFields,
 ...requiredServiceAreaCsvFields,
 transfer_rules:['externalId','name','status','serviceMode','businessMode','advanceMinutes','nightMode','cancellationMode','driverLanguages','childSeatMode','placardMode'],transfer_bindings:['productExternalId','ruleExternalId'],
 addons:['productExternalId','externalId','name','unitPrice','inventory'],addon_calendar:['productExternalId','addonExternalId','date'],
 tag_groups:['externalId','name'],tags:['externalId','groupExternalId','name'],tag_links:['productExternalId','tagExternalId'],
 products:['externalId','title','region','unit','currency','description','policy'],pools:['productExternalId','externalId','name','scope','unit'],slots:['productExternalId','poolExternalId','externalId','name','start','end'],packages:['productExternalId','externalId','name'],options:['productExternalId','packageExternalId','externalId','name','poolExternalId','slotExternalIds','pricingMode'],product_calendar:['productExternalId','date','capacity'],pool_calendar:['productExternalId','poolExternalId','date','capacity'],option_calendar:['productExternalId','optionExternalId','slotExternalId','date'],media:['productExternalId','externalId','kind','url'],translations:['productExternalId','locale','fieldsJson']
};
const aliases:Record<string,string[]>={fareExternalId:['Fare ID','요금 분류 ID'],optionExternalId:['Option ID','옵션 ID'],poolSlotExternalId:['Physical Stock Slot ID','물리 재고 시간대 ID'],minAgeValue:['Minimum Age'],minAgeUnit:['Minimum Age Unit'],maxAgeValue:['Maximum Age'],maxAgeUnit:['Maximum Age Unit'],pickupHotelRequired:['Pick-up Hotel Required'],dropoffHotelRequired:['Drop-off Hotel Required'],samePickupDropoffAddress:['Same Pick-up and Drop-off Address'],defaultPickupTime:['Default Pick-up Time'],serviceLanguage:['Service Language','서비스 언어','服务语言'],durationValue:['Duration','Duration Value','이용 시간','时长'],durationUnit:['Duration Unit','시간 단위','时长单位'],serviceRange:['Service Range','서비스 범위','服务范围'],inclusionsHtml:['Inclusions','포함 사항','包含项目'],exclusionsHtml:['Exclusions','불포함 사항','不含项目'],instructionHtml:['Instruction','이용 안내','使用说明'],bookingInstructionsHtml:['Booking Instructions','예약 안내','预订须知'],bookingRestrictionHtml:['Booking Restriction','Booking Restrictions','예약 제한','预订限制'],importantNotificationsHtml:['Important Notifications','Important Notices','중요 알림','重要通知'],sourceLocale:['Original Language','Source Language','원문 언어','原文语言'],externalId:['Product ID','Product Code','상품ID','상품 ID','상품코드','源ID'],title:['Product Name','Product Title','상품명','产品名称'],description:['Description','상품 설명','상품설명'],region:['Location','지역'],currency:['Currency','통화'],policy:['Cancellation Policy','취소 정책','취소정책'],price:['Price','가격','기본요금'],category:['Category','상품분류'],productExternalId:['Product ID','상품 ID','상품ID'],name:['Name','이름'],date:['Date','서비스일','날짜'],capacity:['Inventory','Stock','재고','수량'],blackout:['Black-out','Blackout','판매중지'],sortOrder:['Sort','Sort Order','정렬','표시 순서']};
const canonical=(s:string)=>s.toLowerCase().replace(/[\s_-]/g,'');
export function suggestedMapping(entity:MigrationEntity,headers:string[]){return Object.fromEntries(migrationFields[entity].map(field=>[field,headers.find(h=>[field,...(aliases[field]??[])].some(a=>canonical(a)===canonical(h)))??'']));}
export function parseCsv(text:string,delimiter=','):{headers:string[];rows:string[][]}{
 if(![',',';','\t'].includes(delimiter))throw Error('CSV 구분자를 확인해 주세요.');
 if(typeof text!=='string'||text.includes('\0'))throw Error('CSV 텍스트 인코딩을 확인해 주세요.');
 text=text.replace(/^\uFEFF/,'');const records:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 const cell=()=>{if(field.length>100000)throw Error('CSV 셀은 최대 100,000자입니다.');row.push(field);field='';closed=false;if(row.length>100)throw Error('CSV 열은 최대 100개입니다.');};
 const record=()=>{cell();if(row.some(v=>v!==''))records.push(row);row=[];if(records.length>10001)throw Error('CSV 파일은 최대 10,000개 데이터 행입니다.');};
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else {quoted=false;closed=true;}}else field+=ch;continue;}
  if(ch===delimiter){cell();continue;}if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;record();continue;}
  if(ch==='"'){if(field||closed)throw Error('CSV 따옴표 위치가 올바르지 않습니다.');quoted=true;continue;}
  if(closed)throw Error('닫는 따옴표 뒤에는 구분자나 줄바꿈이 필요합니다.');field+=ch;
 }
 if(quoted)throw Error('CSV의 닫히지 않은 따옴표를 확인해 주세요.');if(field||row.length||closed)record();
 if(!records.length)throw Error('CSV 헤더가 없습니다.');const headers=records.shift()!.map(h=>h.trim());
 if(headers.some(h=>!h||h.length>200)||new Set(headers).size!==headers.length)throw Error('CSV 헤더가 비어 있거나 중복됩니다.');
 for(let i=0;i<records.length;i++)if(records[i].length!==headers.length)throw Error(`CSV ${i+2}번째 레코드의 열 수가 헤더와 다릅니다.`);
 return {headers,rows:records};
}
export function encodeCsv(rows:unknown[][]){return '\uFEFF'+rows.map(row=>row.map(v=>{let s=v==null?'':String(v);if(typeof v!=='number'&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n')+'\r\n';}
export function mappedCsv(file:MigrationFile){
 if(!Object.hasOwn(migrationFields,file.entity))throw Error('지원하지 않는 CSV 유형입니다.');const parsed=parseCsv(file.text,file.delimiter),fields=migrationFields[file.entity] as readonly string[],mapping=file.mapping??suggestedMapping(file.entity,parsed.headers);
 for(const key of Object.keys(mapping))if(!fields.includes(key))throw Error('지원하지 않는 매핑 필드입니다: '+key);
 const selected=fields.map(field=>({field,column:mapping[field]||'',index:parsed.headers.indexOf(mapping[field]||'')}));
 for(const field of requiredMigrationFields[file.entity])if(!selected.some(s=>s.field===field&&s.index>=0))throw Error('필수 열 매핑이 필요합니다: '+field);
 const used=selected.filter(s=>s.index>=0).map(s=>s.index);if(new Set(used).size!==used.length)throw Error('같은 원본 열을 여러 필드에 매핑할 수 없습니다.');
 return {headers:parsed.headers,unmapped:parsed.headers.filter((_,i)=>!used.includes(i)),rows:parsed.rows.map((r,i)=>({record:i+2,values:Object.fromEntries(selected.map(s=>[s.field,s.index>=0?r[s.index]:'']))}))};
}
