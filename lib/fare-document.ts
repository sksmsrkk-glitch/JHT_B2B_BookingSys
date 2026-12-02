import {AppError} from './booking-logic';
import {readFrozenFares,type FareSelection} from './fare-categories';
import {fareKindLabel,fareLabel} from './fare-presentation';
import {fareCountMetrics} from './fare-statistics';

const keys=['title','code','kind','quantity','age','minimum','maximum','unlimited','month','year','remarks','returns','summary','details','data'] as const;
type Copy=Record<typeof keys[number],string>;
const rows:Record<string,string[]>={
 en:['Passenger fare','Fare code','Category','Passengers','Age range','Minimum','Maximum','No limit','months','years','Remarks','Return time information','Fare summary','Fare details','Frozen fare data'],
 'zh-CN':['乘客票价','票价代码','分类','人数','年龄范围','最低','最高','无限制','个月','岁','备注','返程时间说明','票价分类汇总','票价分类详情','预订时固定的票价数据'],
 'zh-TW':['旅客票價','票價代碼','分類','人數','年齡範圍','最低','最高','無限制','個月','歲','備註','回程時間說明','票價分類彙總','票價分類詳情','預訂時固定的票價資料'],
 ja:['旅客料金','料金コード','区分','人数','年齢範囲','下限','上限','制限なし','か月','歳','備考','帰着時刻のご案内','料金区分の概要','料金区分の詳細','予約時に固定した料金データ'],
 th:['ประเภทค่าโดยสาร','รหัสค่าโดยสาร','ประเภท','จำนวนผู้เดินทาง','ช่วงอายุ','ขั้นต่ำ','สูงสุด','ไม่จำกัด','เดือน','ปี','หมายเหตุ','ข้อมูลเวลากลับ','สรุปประเภทค่าโดยสาร','รายละเอียดประเภทค่าโดยสาร','ข้อมูลค่าโดยสารที่บันทึกเมื่อจอง'],
 vi:['Giá theo hành khách','Mã giá','Loại','Số hành khách','Độ tuổi','Tối thiểu','Tối đa','Không giới hạn','tháng','tuổi','Ghi chú','Thông tin giờ về','Tóm tắt loại giá','Chi tiết loại giá','Dữ liệu giá được lưu khi đặt'],
 id:['Tarif penumpang','Kode tarif','Kategori','Penumpang','Rentang usia','Minimum','Maksimum','Tanpa batas','bulan','tahun','Catatan','Informasi waktu kembali','Ringkasan tarif','Rincian tarif','Data tarif tersimpan saat reservasi'],
 es:['Tarifa de pasajero','Código de tarifa','Categoría','Pasajeros','Rango de edad','Mínimo','Máximo','Sin límite','meses','años','Observaciones','Información de regreso','Resumen de tarifas','Detalles de tarifas','Datos de tarifas guardados al reservar'],
 ko:['승객 요금','요금 코드','분류','인원','연령 범위','최소','최대','제한 없음','개월','세','비고','귀환 시간 안내','요금 분류 요약','요금 분류 상세','예약 당시 요금 분류 데이터'],
 it:['Tariffa passeggero','Codice tariffa','Categoria','Passeggeri','Fascia di età','Minimo','Massimo','Nessun limite','mesi','anni','Note','Informazioni sul rientro','Riepilogo tariffe','Dettagli tariffe','Dati tariffari salvati alla prenotazione'],
 fr:['Tarif passager','Code tarifaire','Catégorie','Passagers',"Tranche d’âge",'Minimum','Maximum','Sans limite','mois','ans','Remarques','Informations sur le retour','Résumé des tarifs','Détails des tarifs','Données tarifaires enregistrées à la réservation'],
 pt:['Tarifa de passageiro','Código da tarifa','Categoria','Passageiros','Faixa etária','Mínimo','Máximo','Sem limite','meses','anos','Observações','Informações de regresso','Resumo das tarifas','Detalhes das tarifas','Dados tarifários guardados na reserva'],
 ms:['Tambang penumpang','Kod tambang','Kategori','Penumpang','Julat umur','Minimum','Maksimum','Tiada had','bulan','tahun','Catatan','Maklumat waktu pulang','Ringkasan tambang','Butiran tambang','Data tambang disimpan ketika tempahan']
};
export function fareDocumentCopy(locale:string):Copy{const row=rows[locale]??rows.en;return Object.fromEntries(keys.map((key,i)=>[key,locale==='en-zh'?rows.en[i]+' / '+rows['zh-CN'][i]:row[i]])) as Copy;}
function ageUnit(locale:string,unit:'MONTH'|'YEAR',value:number):string{if(locale==='en-zh')return ageUnit('en',unit,value)+' / '+ageUnit('zh-CN',unit,value);const key=unit==='MONTH'?'month':'year',singular:Record<string,[string,string]>={en:['month','year'],es:['mes','año'],it:['mese','anno'],fr:['mois','an'],pt:['mês','ano']};return value===1&&singular[locale]?singular[locale][unit==='MONTH'?0:1]:fareDocumentCopy(locale)[key];}
export function fareDocumentName(fare:FareSelection,locale:string){const label=fareLabel(fare,locale);return label+(fare.name.trim()?' ('+fareKindLabel(fare.kind,locale)+')':'')+' ['+fare.id+']';}
export function fareDocumentFacts(snapshot:any,travelers:number,locale='en'){
 const fares=readFrozenFares(snapshot.selection,travelers);if(!fares)return [];
 const c=fareDocumentCopy(locale);return fares.map(fare=>{const value=[c.code+': '+fare.id,c.kind+': '+fareKindLabel(fare.kind,locale),c.quantity+': '+fare.count];
  if(fare.age){const bound=(key:'min'|'max')=>{const b=fare.age![key];return b?b.value+' '+ageUnit(locale,b.unit,b.value):c.unlimited};value.push(c.age+': '+c.minimum+' '+bound('min')+'; '+c.maximum+' '+bound('max'));}
  if(fare.remarks)value.push(c.remarks+': '+fare.remarks);if(fare.returnTimes?.length)value.push(c.returns+':\n'+fare.returnTimes.map(r=>r.time+(r.description?' '+r.description:'')).join('\n'));
  return {label:c.title+' - '+fareDocumentName(fare,locale)+' × '+fare.count,value:value.join('\n')};
 });
}
export function fareDocumentSummary(snapshot:any,travelers:number,locale='en'){const fares=readFrozenFares(snapshot.selection,travelers);return fares?[...fares.map(f=>fareDocumentName(f,locale)+' × '+f.count),fareDocumentCopy(locale).quantity+': '+travelers].join('\n'):undefined;}
export function farePriceLineLabel(line:any,snapshot:any,travelers:number,locale='en'){
 if(line.fareId===undefined)return line.label;const fare=readFrozenFares(snapshot.selection,travelers)?.find(f=>f.id===line.fareId);if(!fare||fare.kind!==line.type||fare.count!==line.count)throw new AppError('Stored passenger fare quantities require operational review.',409);return fareDocumentName(fare,locale);
}
export function fareExportHeading(key:string,locale:string){const c=fareDocumentCopy(locale),kind=({pax:'PAX',seniors:'SENIOR',youths:'YOUTH',students:'STUDENT'} as const)[key as 'pax'];return kind?fareKindLabel(kind,locale):({fareSummary:c.summary,fareDetails:c.details,fareSelections:c.data+' (JSON)'} as Record<string,string>)[key];}
export function fareExportValues(snapshot:any,travelers:number,locale:string){
 const fares=readFrozenFares(snapshot.selection,travelers),summary=fareDocumentSummary(snapshot,travelers,locale),facts=fareDocumentFacts(snapshot,travelers,locale);
 return {pax:fares?fares.filter(f=>f.kind===fareCountMetrics.pax).reduce((n,f)=>n+f.count,0):'',seniors:fares?fares.filter(f=>f.kind===fareCountMetrics.seniors).reduce((n,f)=>n+f.count,0):'',youths:fares?fares.filter(f=>f.kind===fareCountMetrics.youths).reduce((n,f)=>n+f.count,0):'',students:fares?fares.filter(f=>f.kind===fareCountMetrics.students).reduce((n,f)=>n+f.count,0):'',fareSummary:summary??'',fareDetails:facts.map(f=>f.label+'\n'+f.value).join('\n\n'),fareSelections:fares?JSON.stringify(fares):''};
}
