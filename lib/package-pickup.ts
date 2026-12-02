import {AppError} from './booking-logic';

export type PackagePickupSettings={pickupHotel:boolean;dropoffHotel:boolean;sameAddress?:boolean;defaultTime?:string};
export type PackagePickupAnswers={pickupHotel?:string;dropoffHotel?:string};
export type PickupIssue={scope:'pickup';field:string;code:'REQUIRED'|'INVALID'|'NOT_COLLECTED'};
export const packagePickupErrors={settings:'Check the package pick-up settings.',time:'Use HH:mm for the default local pick-up time.',answers:'Check the pick-up and drop-off hotel information.'};
const record=(v:unknown):v is Record<string,any>=>!!v&&Object.prototype.toString.call(v)==='[object Object]'&&!Array.isArray(v);
const present=(v:any):boolean=>v!==undefined&&v!==null&&v!==''&&(typeof v!=='object'||Object.values(v).some(present));
export function normalizePackagePickupSettings(value:unknown):PackagePickupSettings|undefined{
 if(value===undefined||value===null)return undefined;
 if(!record(value)||Object.keys(value).some(k=>!['pickupHotel','dropoffHotel','sameAddress','defaultTime'].includes(k)))throw new AppError(packagePickupErrors.settings);
 for(const key of ['pickupHotel','dropoffHotel','sameAddress'])if(value[key]!==undefined&&typeof value[key]!=='boolean')throw new AppError(packagePickupErrors.settings);
 const pickupHotel=value.pickupHotel??false,dropoffHotel=value.dropoffHotel??false;
 if(value.sameAddress===true&&!(pickupHotel&&dropoffHotel))throw new AppError(packagePickupErrors.settings);
 const raw=value.defaultTime;let defaultTime:string|undefined;
 if(raw!==undefined&&raw!==null&&raw!==''){if(typeof raw!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw))throw new AppError(packagePickupErrors.time);defaultTime=raw;}
 if(!pickupHotel&&!dropoffHotel&&!defaultTime)return undefined;
 return {pickupHotel,dropoffHotel,...(pickupHotel&&dropoffHotel?{sameAddress:value.sameAddress??false}:{}),...(defaultTime?{defaultTime}:{})};
}
export function packagePickupField(value:unknown){const pickupSettings=normalizePackagePickupSettings(value);return pickupSettings?{pickupSettings}:{};}
export class PackagePickupValidationError extends AppError{constructor(public issues:PickupIssue[]){super(packagePickupErrors.answers);}}
// Drafts permit missing required hotels. Projection drops fields no longer collected;
// final intake uses the frozen server quote and never trusts a submitted policy.
export function normalizePackagePickupAnswers(value:unknown,configuration:unknown,{partial=false,project=false}={}):PackagePickupAnswers|undefined{
 const settings=normalizePackagePickupSettings(configuration),issues:PickupIssue[]=[],add=(field:string,code:PickupIssue['code'])=>issues.push({scope:'pickup',field,code});
 if(value!==undefined&&value!==null&&!record(value))throw new PackagePickupValidationError([{scope:'pickup',field:'',code:'INVALID'}]);
 const v=(value??{}) as Record<string,any>,out:PackagePickupAnswers={};
 for(const key of Object.keys(v))if(!['pickupHotel','dropoffHotel'].includes(key)&&!project)add(key,'INVALID');
 for(const key of ['pickupHotel','dropoffHotel'] as const){
  const raw=v[key],collected=!!settings?.[key];
  if(!collected){if(!project&&present(raw))add(key,'NOT_COLLECTED');continue;}
  if(key==='dropoffHotel'&&settings?.sameAddress)continue;
  if(raw===undefined||raw===null||raw===''){if(!partial)add(key,'REQUIRED');continue;}
  if(typeof raw!=='string'||raw.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw)){add(key,'INVALID');continue;}
  const text=raw.trim();if(partial)out[key]=raw;else if(text)out[key]=text;else add(key,'REQUIRED');
 }
 if(settings?.sameAddress){
  if(!project&&present(v.dropoffHotel)&&(typeof v.dropoffHotel!=='string'||v.dropoffHotel.trim()!==(out.pickupHotel??'').trim()))add('dropoffHotel','INVALID');
  if(out.pickupHotel)out.dropoffHotel=out.pickupHotel;
 }
 if(issues.length)throw new PackagePickupValidationError(issues);
 return settings?.pickupHotel||settings?.dropoffHotel?out:undefined;
}

const rows:Record<string,string[]>={
 en:['Hotel pick-up and drop-off','Collect pick-up hotel','Collect drop-off hotel','Same pick-up and drop-off address','Default pick-up time (local)','Pick-up hotel and address','Drop-off hotel and address','Required','Not collected','Separate addresses','Default time is provisional. Your operator will confirm the final pick-up details.'],
 ko:['호텔 픽업·샌딩','픽업 호텔 수집','샌딩 호텔 수집','픽업·샌딩 동일 주소','기본 픽업 시간 (현지)','픽업 호텔명·주소','샌딩 호텔명·주소','필수','수집 안 함','서로 다른 주소','기본 시간은 예정 시간입니다. 최종 픽업 안내는 담당자가 확정합니다.'],
 'zh-CN':['酒店接送','收集接客酒店','收集送客酒店','接送地址相同','默认接客时间（当地）','接客酒店及地址','送客酒店及地址','必填','不收集','不同地址','默认时间为暂定时间。最终接客详情由工作人员确认。'],
 'zh-TW':['飯店接送','收集接客飯店','收集送客飯店','接送地址相同','預設接客時間（當地）','接客飯店及地址','送客飯店及地址','必填','不收集','不同地址','預設時間為暫定時間。最終接客詳情由工作人員確認。'],
 ja:['ホテル送迎','お迎えのホテルを収集','お送りのホテルを収集','送迎先は同じ住所','既定のお迎え時刻（現地時間）','お迎えのホテル名・住所','お送りのホテル名・住所','必須','収集しない','異なる住所','既定時刻は予定です。最終的なお迎えの詳細は担当者が確定します。'],
 id:['Penjemputan dan pengantaran hotel','Minta hotel penjemputan','Minta hotel pengantaran','Alamat jemput dan antar sama','Waktu jemput standar (lokal)','Hotel dan alamat penjemputan','Hotel dan alamat pengantaran','Wajib','Tidak diminta','Alamat berbeda','Waktu standar bersifat sementara. Petugas akan mengonfirmasi rincian penjemputan akhir.'],
 es:['Recogida y traslado al hotel','Solicitar hotel de recogida','Solicitar hotel de destino','Misma dirección de recogida y destino','Hora de recogida por defecto (local)','Hotel y dirección de recogida','Hotel y dirección de destino','Obligatorio','No se solicita','Direcciones distintas','La hora por defecto es provisional. El operador confirmará los detalles finales de recogida.'],
 th:['การรับส่งที่โรงแรม','เก็บข้อมูลโรงแรมที่รับ','เก็บข้อมูลโรงแรมที่ส่ง','ที่อยู่รับและส่งเดียวกัน','เวลารับเริ่มต้น (เวลาท้องถิ่น)','โรงแรมและที่อยู่ที่รับ','โรงแรมและที่อยู่ที่ส่ง','จำเป็น','ไม่เก็บข้อมูล','คนละที่อยู่','เวลาเริ่มต้นเป็นเวลาโดยประมาณ เจ้าหน้าที่จะยืนยันรายละเอียดการรับที่แน่นอน'],
 vi:['Đón và trả tại khách sạn','Thu thập khách sạn đón','Thu thập khách sạn trả','Cùng địa chỉ đón và trả','Giờ đón mặc định (địa phương)','Khách sạn và địa chỉ đón','Khách sạn và địa chỉ trả','Bắt buộc','Không thu thập','Địa chỉ khác nhau','Giờ mặc định là dự kiến. Nhân viên sẽ xác nhận chi tiết đón cuối cùng.'],
 it:['Trasferimenti da e per hotel','Richiedi hotel di partenza','Richiedi hotel di destinazione','Stesso indirizzo di partenza e destinazione','Orario di prelievo predefinito (locale)','Hotel e indirizzo di partenza','Hotel e indirizzo di destinazione','Obbligatorio','Non richiesto','Indirizzi diversi','L’orario predefinito è provvisorio. L’operatore confermerà i dettagli definitivi.'],
 fr:['Transferts depuis et vers l’hôtel','Demander l’hôtel de départ','Demander l’hôtel de destination','Même adresse de départ et de destination','Heure de prise en charge par défaut (locale)','Hôtel et adresse de départ','Hôtel et adresse de destination','Obligatoire','Non demandé','Adresses différentes','L’heure par défaut est provisoire. L’opérateur confirmera les détails définitifs.'],
 pt:['Traslado de e para o hotel','Solicitar hotel de partida','Solicitar hotel de destino','Mesmo endereço de partida e destino','Horário de saída padrão (local)','Hotel e endereço de partida','Hotel e endereço de destino','Obrigatório','Não solicitado','Endereços diferentes','O horário padrão é provisório. O operador confirmará os detalhes finais.'],
 ms:['Pengambilan dan penghantaran hotel','Minta hotel pengambilan','Minta hotel penghantaran','Alamat pengambilan dan penghantaran sama','Masa pengambilan lalai (tempatan)','Hotel dan alamat pengambilan','Hotel dan alamat penghantaran','Wajib','Tidak diminta','Alamat berbeza','Masa lalai adalah sementara. Petugas akan mengesahkan butiran pengambilan akhir.'],
};
export function packagePickupCopy(locale='en'){
 const row=locale==='en-zh'?rows.en.map((v,i)=>v+' / '+rows['zh-CN'][i]):rows[locale==='zh'?'zh-CN':locale]??rows.en;
 return {title:row[0],collectPickup:row[1],collectDropoff:row[2],sameAddress:row[3],defaultTime:row[4],pickupHotel:row[5],dropoffHotel:row[6],required:row[7],notCollected:row[8],separateAddresses:row[9],provisional:row[10]};
}
export function packagePickupFacts(configuration:unknown,answers:PackagePickupAnswers|undefined,locale='en'){
 const s=normalizePackagePickupSettings(configuration),c=packagePickupCopy(locale),facts:{key:string;label:string;value:string}[]=[];if(!s)return facts;
 if(s.pickupHotel)facts.push({key:'pickupHotel',label:c.pickupHotel,value:answers?.pickupHotel||c.required});
 if(s.dropoffHotel)facts.push({key:'dropoffHotel',label:c.dropoffHotel,value:answers?.dropoffHotel||(s.sameAddress?answers?.pickupHotel:undefined)||c.required});
 if(s.pickupHotel&&s.dropoffHotel)facts.push({key:'addressMode',label:c.title,value:s.sameAddress?c.sameAddress:c.separateAddresses});
 if(s.defaultTime)facts.push({key:'defaultTime',label:c.defaultTime,value:s.defaultTime});return facts;
}
export function packagePickupDocumentFacts(snapshot:any,locale='en',includeGuests=true){
 const settings=snapshot?.selection?.pickupSettings,copy=packagePickupCopy(locale),facts=packagePickupFacts(settings,includeGuests?snapshot?.bookingAnswers?.pickup:undefined,locale).filter(f=>includeGuests||!['pickupHotel','dropoffHotel'].includes(f.key));
 if(settings?.defaultTime)facts.push({key:'defaultTimeNotice',label:copy.defaultTime,value:copy.provisional});return facts;
}
