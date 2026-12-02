import {AppError} from './booking-logic';

export const packageServiceLanguages=['NONE','ZH_GUIDE','EN_GUIDE','EN_GUIDE_ZH_TRANSLATION','ZH_GUIDED_TOUR','ZH_SUPPORT','OTHER','ZH_SERVICE','EN_SERVICE'] as const;
export const packageDurationUnits=['DAY','HOUR','MINUTE'] as const;
export const packageServiceRanges=['CITYWIDE','OUT_OF_TOWN'] as const;
export type PackageServiceLanguage=typeof packageServiceLanguages[number];
export type PackageServiceDuration={value:number;unit:typeof packageDurationUnits[number]};
export type PackageServiceDetails={language?:PackageServiceLanguage;duration?:PackageServiceDuration;range?:typeof packageServiceRanges[number]};
export const packageServiceErrors={
 value:'패키지 서비스 상세의 형식을 확인해 주세요.',
 language:'패키지 서비스 언어를 확인해 주세요.',
 duration:'패키지 이용 시간은 1 이상의 안전한 정수와 일·시간·분 단위로 입력해 주세요.',
 range:'패키지 서비스 범위는 시내 또는 시외를 선택해 주세요.',
};
function keys(value:unknown,allowed:string[]){if(!value||typeof value!=='object'||Object.prototype.toString.call(value)!=='[object Object]'||Array.isArray(value)||Object.keys(value).some(k=>!allowed.includes(k)))throw new AppError(packageServiceErrors.value);}
export function normalizePackageServiceDetails(value:unknown):PackageServiceDetails|undefined{
 if(value===undefined||value===null)return undefined;
 keys(value,['language','duration','range']);const v=value as Record<string,any>,out:PackageServiceDetails={};
 if(v.language!==undefined&&v.language!==null&&v.language!==''){if(!(packageServiceLanguages as readonly unknown[]).includes(v.language))throw new AppError(packageServiceErrors.language);out.language=v.language;}
 if(v.duration!==undefined&&v.duration!==null){keys(v.duration,['value','unit']);if(!Number.isSafeInteger(v.duration.value)||v.duration.value<1||!(packageDurationUnits as readonly unknown[]).includes(v.duration.unit))throw new AppError(packageServiceErrors.duration);out.duration={value:v.duration.value,unit:v.duration.unit};}
 if(v.range!==undefined&&v.range!==null&&v.range!==''){if(!(packageServiceRanges as readonly unknown[]).includes(v.range))throw new AppError(packageServiceErrors.range);out.range=v.range;}
 return Object.keys(out).length?out:undefined;
}
export function packageServiceDetailsField(value:unknown){const serviceDetails=normalizePackageServiceDetails(value);return serviceDetails?{serviceDetails}:{};}
const rows:Record<string,string[]>={
 en:['Package service details','Service language','Duration','Service range','Set package duration','Not specified','Day','Hour','Minute','Without Guide','Chinese Guide','English Guide','English Guide with Chinese Translation','Chinese Guided Tour','Chinese Support','Other Language','Chinese Service','English Service','Citywide','Out of town'],
 ko:['패키지 서비스 상세','서비스 언어','이용 시간','서비스 범위','패키지 이용 시간 설정','지정 안 함','일','시간','분','가이드 없음','중국어 가이드','영어 가이드','영어 가이드·중국어 통역','중국어 가이드 투어','중국어 지원','기타 언어','중국어 서비스','영어 서비스','시내','시외'],
 'zh-CN':['套餐服务详情','服务语言','时长','服务范围','设置套餐时长','未指定','天','小时','分钟','无导游','中文导游','英语导游','英语导游及中文翻译','中文导览游程','中文协助','其他语言','中文服务','英语服务','市内','市外'],
 'zh-TW':['套裝服務詳情','服務語言','時長','服務範圍','設定套裝時長','未指定','天','小時','分鐘','無導遊','中文導遊','英語導遊','英語導遊及中文翻譯','中文導覽行程','中文協助','其他語言','中文服務','英語服務','市內','市外'],
 ja:['パッケージのサービス詳細','サービス言語','所要時間','サービス範囲','所要時間を設定','指定なし','日','時間','分','ガイドなし','中国語ガイド','英語ガイド','英語ガイド・中国語通訳','中国語ガイドツアー','中国語サポート','その他の言語','中国語サービス','英語サービス','市内','市外'],
 id:['Detail layanan paket','Bahasa layanan','Durasi','Cakupan layanan','Atur durasi paket','Tidak ditentukan','Hari','Jam','Menit','Tanpa pemandu','Pemandu berbahasa Mandarin','Pemandu berbahasa Inggris','Pemandu Inggris dengan penerjemahan Mandarin','Tur berpemandu Mandarin','Bantuan berbahasa Mandarin','Bahasa lainnya','Layanan berbahasa Mandarin','Layanan berbahasa Inggris','Dalam kota','Luar kota'],
 es:['Detalles del servicio del paquete','Idioma del servicio','Duración','Cobertura del servicio','Definir duración del paquete','Sin especificar','Día','Hora','Minuto','Sin guía','Guía en chino','Guía en inglés','Guía en inglés con traducción al chino','Visita guiada en chino','Asistencia en chino','Otro idioma','Servicio en chino','Servicio en inglés','Dentro de la ciudad','Fuera de la ciudad'],
 th:['รายละเอียดบริการของแพ็กเกจ','ภาษาที่ให้บริการ','ระยะเวลา','พื้นที่ให้บริการ','กำหนดระยะเวลาแพ็กเกจ','ไม่ระบุ','วัน','ชั่วโมง','นาที','ไม่มีมัคคุเทศก์','มัคคุเทศก์ภาษาจีน','มัคคุเทศก์ภาษาอังกฤษ','มัคคุเทศก์ภาษาอังกฤษพร้อมล่ามภาษาจีน','ทัวร์พร้อมมัคคุเทศก์ภาษาจีน','ความช่วยเหลือภาษาจีน','ภาษาอื่น','บริการภาษาจีน','บริการภาษาอังกฤษ','ในเมือง','นอกเมือง'],
 vi:['Chi tiết dịch vụ gói','Ngôn ngữ dịch vụ','Thời lượng','Phạm vi dịch vụ','Đặt thời lượng gói','Chưa chỉ định','Ngày','Giờ','Phút','Không có hướng dẫn viên','Hướng dẫn viên tiếng Trung','Hướng dẫn viên tiếng Anh','Hướng dẫn tiếng Anh kèm phiên dịch tiếng Trung','Tour có hướng dẫn tiếng Trung','Hỗ trợ tiếng Trung','Ngôn ngữ khác','Dịch vụ tiếng Trung','Dịch vụ tiếng Anh','Trong thành phố','Ngoài thành phố'],
 it:['Dettagli del servizio del pacchetto','Lingua del servizio','Durata','Area del servizio','Imposta durata del pacchetto','Non specificato','Giorno','Ora','Minuto','Senza guida','Guida in cinese','Guida in inglese','Guida in inglese con traduzione cinese','Visita guidata in cinese','Assistenza in cinese','Altra lingua','Servizio in cinese','Servizio in inglese','In città','Fuori città'],
 fr:['Détails du service du forfait','Langue du service','Durée','Zone de service','Définir la durée du forfait','Non précisé','Jour','Heure','Minute','Sans guide','Guide en chinois','Guide en anglais','Guide en anglais avec traduction chinoise','Visite guidée en chinois','Assistance en chinois','Autre langue','Service en chinois','Service en anglais','En ville','Hors de la ville'],
 pt:['Detalhes do serviço do pacote','Idioma do serviço','Duração','Área do serviço','Definir duração do pacote','Não especificado','Dia','Hora','Minuto','Sem guia','Guia em chinês','Guia em inglês','Guia em inglês com tradução em chinês','Visita guiada em chinês','Assistência em chinês','Outro idioma','Serviço em chinês','Serviço em inglês','Na cidade','Fora da cidade'],
 ms:['Butiran perkhidmatan pakej','Bahasa perkhidmatan','Tempoh','Kawasan perkhidmatan','Tetapkan tempoh pakej','Tidak dinyatakan','Hari','Jam','Minit','Tanpa pemandu','Pemandu bahasa Cina','Pemandu bahasa Inggeris','Pemandu Inggeris dengan terjemahan Cina','Lawatan berpandu bahasa Cina','Bantuan bahasa Cina','Bahasa lain','Perkhidmatan bahasa Cina','Perkhidmatan bahasa Inggeris','Dalam bandar','Luar bandar'],
};
function languageKey(locale:string){return locale==='zh'?'zh-CN':Object.hasOwn(rows,locale)?locale:'en';}
function languageRow(locale:string){if(locale==='en-zh')return rows.en.map((v,i)=>v+' / '+rows['zh-CN'][i]);return rows[languageKey(locale)];}
export function packageServiceCopy(locale='en'){
 const r=languageRow(locale);
 const unitTitles:Record<string,string>={en:'Unit',ko:'단위','zh-CN':'单位','zh-TW':'單位',ja:'単位',id:'Satuan',es:'Unidad',th:'หน่วย',vi:'Đơn vị',it:'Unità',fr:'Unité',pt:'Unidade',ms:'Unit'};
 return {unit:locale==='en-zh'?'Unit / 单位':unitTitles[languageKey(locale)],title:r[0],language:r[1],duration:r[2],range:r[3],setDuration:r[4],unset:r[5],units:Object.fromEntries(packageDurationUnits.map((k,i)=>[k,r[6+i]])) as Record<PackageServiceDuration['unit'],string>,languages:Object.fromEntries(packageServiceLanguages.map((k,i)=>[k,r[9+i]])) as Record<PackageServiceLanguage,string>,ranges:{CITYWIDE:r[18],OUT_OF_TOWN:r[19]}};
}
export function formatPackageDuration(duration:PackageServiceDuration,locale='en'){
 const d=normalizePackageServiceDetails({duration})!.duration!,format=(lang:string)=>new Intl.NumberFormat(languageKey(lang),{style:'unit',unit:d.unit.toLowerCase(),unitDisplay:'long',maximumFractionDigits:0}).format(d.value);
 return locale==='en-zh'?format('en')+' / '+format('zh-CN'):format(locale);
}
export function packageServiceFacts(value:PackageServiceDetails|undefined,locale='en'){
 const details=normalizePackageServiceDetails(value),copy=packageServiceCopy(locale),facts:{key:'language'|'duration'|'range';label:string;value:string}[]=[];
 if(details?.language)facts.push({key:'language',label:copy.language,value:copy.languages[details.language]});
 if(details?.duration)facts.push({key:'duration',label:copy.duration,value:formatPackageDuration(details.duration,locale)});
 if(details?.range)facts.push({key:'range',label:copy.range,value:copy.ranges[details.range]});
 return facts;
}
