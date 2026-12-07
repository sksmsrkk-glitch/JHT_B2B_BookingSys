import type {BookingAnswers} from './booking-requirements';
import type {FareAgeBound,FareAgeRange,FareCategory,FareCounts,FareKind,FareSelection} from './fare-categories';
import type {SaleOption,SellingModel} from './selling-types';

const uiLocales=['ko','en','zh','ja','id','es'] as const;
type CopyRow=readonly [string,string,string,string,string,string];
const copy={
 emptySource:['원문이 비어 있는 요금 문구입니다. 원문에 먼저 입력한 뒤 번역하세요.','This fare text has no original. Add the original text before translating.','此票价文字没有原文，请先填写原文再翻译。','料金の原文が空欄です。原文を入力してから翻訳してください。','Teks tarif asli kosong. Isi teks asli sebelum menerjemahkan.','Este texto de tarifa no tiene original. Añada el original antes de traducir.'],
 before:['변경 전','Before','修改前','変更前','Sebelum','Antes'],
 after:['변경 후','After','修改后','変更後','Sesudah','Después'],
 chooseFields:['변경할 항목을 선택하세요. 선택한 항목만 적용하며, 빈 요금은 기본 요금 상속을 뜻합니다.','Select the fields to change. Only selected fields are applied; a blank price inherits the base price.','请选择要修改的字段。仅应用所选字段；空票价表示继承基础票价。','変更する項目を選択してください。選択項目のみ適用し、空欄の料金は基本料金を継承します。','Pilih kolom yang akan diubah. Hanya kolom terpilih diterapkan; harga kosong mengikuti harga dasar.','Seleccione los campos a cambiar. Solo se aplicarán los seleccionados; un precio vacío hereda el precio base.'],
 title:['승객 요금 분류','Passenger fares','乘客票价分类','旅客料金区分','Kategori tarif penumpang','Tarifas por pasajero'],
 custom:['분류별 요금 사용','Use fare categories','使用票价分类','料金区分を使用','Gunakan kategori tarif','Usar categorías de tarifa'],
 customHint:['분류 ID별로 요금·연령·재고를 관리합니다. 기존 예약의 분류는 변경할 수 없습니다.','Manage prices, ages and stock by fare identity. Categories used by existing bookings are protected.','按票价分类管理价格、年龄和库存。已有预订使用的分类受到保护。','区分ごとに料金・年齢・在庫を管理します。既存予約で使用中の区分は保護されます。','Kelola harga, usia, dan stok per kategori. Kategori pada reservasi yang ada dilindungi.','Gestione precios, edades y existencias por categoría. Las categorías usadas por reservas existentes están protegidas.'],
 add:['요금 분류 추가','Add fare category','添加票价分类','料金区分を追加','Tambah kategori tarif','Añadir categoría'],
 remove:['분류 제거','Remove category','删除分类','区分を削除','Hapus kategori','Eliminar categoría'],
 kind:['승객 종류','Passenger type','乘客类型','旅客種別','Jenis penumpang','Tipo de pasajero'],
 name:['표시명','Display name','显示名称','表示名','Nama tampilan','Nombre visible'],
 nameHint:['비워 두면 선택 언어의 기본 분류명을 표시합니다.','Leave blank to use the default name in the selected language.','留空以使用所选语言的默认名称。','空欄の場合、選択言語の標準名を表示します。','Kosongkan untuk memakai nama bawaan dalam bahasa yang dipilih.','Déjelo vacío para usar el nombre predeterminado del idioma elegido.'],
 enabled:['판매 사용','Enabled for sale','启用销售','販売有効','Aktif untuk penjualan','Venta habilitada'],
 price:['기본 요금','Base price','基础票价','基本料金','Harga dasar','Precio base'],
 remarks:['요금 안내','Fare notes','票价说明','料金のご案内','Catatan tarif','Notas de tarifa'],
 minAge:['최소 연령','Minimum age','最低年龄','最低年齢','Usia minimum','Edad mínima'],
 maxAge:['최대 연령','Maximum age','最高年龄','最高年齢','Usia maksimum','Edad máxima'],
 unlimited:['제한 없음','No limit','不限','制限なし','Tanpa batas','Sin límite'],
 month:['개월','months','个月','か月','bulan','meses'],
 year:['세','years','岁','歳','tahun','años'],
 atLeast:['{age} 이상','{age} and above','{age}及以上','{age}以上','{age} ke atas','Desde {age}'],
 atMost:['{age} 이하','Up to {age}','不超过{age}','{age}以下','Hingga {age}','Hasta {age}'],
 ageHint:['서비스 날짜의 완료된 연령 기준입니다. 생년월일을 수집하는 경우에만 검증합니다.','Age is measured in completed years or months on the service date. It is checked only when date of birth is collected.','以服务日期的周岁或整月龄为准，仅在收集出生日期时验证。','サービス日時点の満年齢・月齢です。生年月日を収集する場合のみ検証します。','Usia penuh pada tanggal layanan. Diperiksa hanya jika tanggal lahir dikumpulkan.','Se usa la edad cumplida en la fecha del servicio. Se comprueba solo si se recoge la fecha de nacimiento.'],
 inventory:['연결 재고','Stock source','关联库存','連携在庫','Sumber stok','Origen de existencias'],
 inherit:['옵션의 재고 그룹 사용','Use the option stock pool','使用选项库存组','オプションの在庫グループを使用','Gunakan grup stok opsi','Usar el grupo de existencias de la opción'],
 mappedSlot:['연결 재고 시간대','Mapped stock time','映射库存时段','在庫時間枠の対応','Slot waktu stok terkait','Horario de existencias vinculado'],
 chooseSlot:['같은 시작·종료 시간의 재고를 선택하세요.','Choose stock with matching start and end times.','请选择起止时间相同的库存。','開始・終了時刻が一致する在庫を選択してください。','Pilih stok dengan waktu mulai dan selesai yang sama.','Elija existencias con las mismas horas de inicio y fin.'],
 returns:['귀환 시간 안내','Return time information','返程时间说明','帰着時刻のご案内','Informasi waktu kembali','Información de regreso'],
 returnHint:['안내용 시간·설명입니다. 실제 배정이나 별도 시간대 예약을 생성하지 않습니다.','Times and descriptions are informational. They do not create assignments or a separate service booking.','时间及说明仅供参考，不会创建接送安排或独立时段预订。','時刻と説明は案内用です。実際の手配や別の時間枠の予約は作成しません。','Waktu dan deskripsi hanya informasi; tidak membuat penugasan atau reservasi terpisah.','Los horarios y descripciones son informativos; no crean asignaciones ni reservas adicionales.'],
 addReturn:['귀환 시간 추가','Add return time','添加返程时间','帰着時刻を追加','Tambah waktu kembali','Añadir horario de regreso'],
 time:['시간','Time','时间','時刻','Waktu','Hora'],
 description:['설명','Description','说明','説明','Deskripsi','Descripción'],
 daily:['분류별 요금·판매일','Fare prices and operating dates','分类票价与销售日期','区分別料金・販売日','Tarif dan tanggal penjualan','Tarifas y fechas de venta'],
 bulk:['분류별 일괄 변경','Bulk edit fare category','批量修改票价分类','料金区分を一括変更','Ubah kategori sekaligus','Edición masiva de categoría'],
 common:['옵션 공통 판매일·한도','Common option dates and quota','选项公共销售日期与限额','オプション共通の販売日・上限','Tanggal dan kuota bersama opsi','Fechas y cupo común de la opción'],
 quota:['분류별 인원 한도','Fare passenger quota','分类人数限额','区分別人数上限','Kuota penumpang per kategori','Cupo de pasajeros por categoría'],
 inheritPrice:['빈칸: 분류 기본 요금 사용','Blank: use the category base price','留空：使用分类基础票价','空欄：区分の基本料金を使用','Kosong: gunakan harga dasar kategori','Vacío: usar el precio base de la categoría'],
 inheritQuota:['빈칸: 추가 분류 한도 없음','Blank: no additional category quota','留空：无额外分类限额','空欄：区分の追加上限なし','Kosong: tanpa kuota tambahan kategori','Vacío: sin cupo adicional de categoría'],
 calendarHint:['옵션 공통 판매일과 실제 공유 재고도 설정해야 접수할 수 있습니다. 분류별 잔여량은 서로 합산할 수 없습니다.','Common option dates and physical stock must also be configured. Category availability cannot be added together.','还需配置选项公共销售日期及实际共享库存。各分类余量不可相加。','共通販売日と共有在庫も設定してください。区分別残数は合算できません。','Tanggal bersama opsi dan stok fisik juga harus diatur. Sisa kategori tidak dapat dijumlahkan.','También debe configurar las fechas comunes y las existencias físicas. No se pueden sumar las disponibilidades de las categorías.'],
 stale:['요금 분류가 변경되었습니다. 현재 분류로 인원을 다시 선택해 주세요.','Fare categories have changed. Select passengers using the current categories.','票价分类已变更，请按当前分类重新选择人数。','料金区分が変更されました。現在の区分で人数を選び直してください。','Kategori tarif berubah. Pilih kembali penumpang dengan kategori saat ini.','Las categorías han cambiado. Vuelva a elegir los pasajeros con las categorías actuales.'],
 reset:['현재 분류로 다시 선택','Reset to current categories','按当前分类重新选择','現在の区分で選び直す','Pilih kategori saat ini','Restablecer categorías actuales'],
 limits:['총 {min}–{max}명 · 성인 최소 {adults}명','Total {min}–{max} passengers · at least {adults} adults','共{min}–{max}人 · 至少{adults}名成人','合計{min}～{max}名・大人最低{adults}名','Total {min}–{max} penumpang · minimal {adults} dewasa','Total: {min}–{max} pasajeros · mínimo {adults} adultos'],
 total:['총 인원','Total passengers','总人数','合計人数','Total penumpang','Total de pasajeros'],
 unavailable:['이 분류는 선택 날짜·시간에 이용할 수 없습니다.','This category is unavailable for the selected date and time.','此分类在所选日期和时段不可用。','選択した日時ではこの区分を利用できません。','Kategori ini tidak tersedia pada tanggal dan waktu yang dipilih.','Esta categoría no está disponible en la fecha y hora elegidas.'],
 remaining:['잔여 {count}명','{count} passengers available','余量{count}人','残り{count}名','Tersedia {count} penumpang','{count} pasajeros disponibles'],
 missing:['일자·재고 설정 확인 필요','Check operating dates and stock','请检查销售日期和库存','販売日・在庫を確認','Periksa tanggal dan stok','Revise fechas y existencias'],
 minimum:['인원 조건과 분류별 잔여량을 확인해 주세요.','Check passenger limits and availability for each category.','请检查人数条件和各分类余量。','人数条件と区分別残数を確認してください。','Periksa batas penumpang dan ketersediaan tiap kategori.','Revise los límites de pasajeros y la disponibilidad de cada categoría.'],
 ordered:['아래 분류 순서에 맞춰 여행자 정보를 입력해 주세요.','Enter traveler details in the category order shown below.','请按下方分类顺序填写旅客资料。','以下の区分順に旅行者情報を入力してください。','Isi data wisatawan sesuai urutan kategori di bawah ini.','Introduzca los datos de viajeros en el orden de categorías indicado.'],
 priceColumn:['분류 요금','Category price','分类票价','区分料金','Harga kategori','Precio de categoría'],
 quotaColumn:['분류 한도 / 접수 인원','Category quota / booked passengers','分类限额 / 已订人数','区分上限／予約人数','Kuota kategori / penumpang dipesan','Cupo / pasajeros reservados'],
 stock:['공유 재고 사용','Shared stock usage','共享库存占用','共有在庫の使用','Penggunaan stok bersama','Uso de existencias compartidas'],
 noChange:['변경할 항목을 선택해 주세요.','Select a field to change.','请选择要修改的项目。','変更項目を選択してください。','Pilih kolom yang akan diubah.','Seleccione un campo para modificar.'],
 boundValue:['연령 값','Age value','年龄数值','年齢の値','Nilai usia','Valor de edad'],
 boundUnit:['연령 단위','Age unit','年龄单位','年齢の単位','Satuan usia','Unidad de edad'],
 removeReturn:['귀환 시간 제거','Remove return time','删除返程时间','帰着時刻を削除','Hapus waktu kembali','Eliminar horario de regreso'],
 selection:['선택한 요금 분류','Selected passenger fares','所选票价分类','選択した料金区分','Tarif penumpang terpilih','Tarifas de pasajeros elegidas'],
 configurationError:['요금 분류 설정을 확인해 주세요.','Check the passenger fare categories.','请检查乘客票价分类设置。','旅客料金区分の設定を確認してください。','Periksa pengaturan kategori tarif penumpang.','Revise la configuración de las categorías de tarifa.'],
 ageError:['선택한 요금 분류의 연령 조건과 생년월일을 확인해 주세요.','Check the date of birth against the selected fare age limits.','请检查出生日期是否符合所选票价的年龄条件。','生年月日が選択した料金区分の年齢条件に合うか確認してください。','Periksa tanggal lahir terhadap batas usia tarif yang dipilih.','Compruebe la fecha de nacimiento y los límites de edad de la tarifa elegida.'],
 inventoryError:['분류별 재고 그룹과 서비스 시간대 연결을 확인해 주세요.','Check the fare stock pools and service-time mappings.','请检查分类库存组与服务时段映射。','区分別在庫とサービス時間枠の対応を確認してください。','Periksa grup stok tarif dan pemetaan waktu layanan.','Revise los grupos de existencias y los horarios vinculados.'],
 calendarError:['분류별 날짜·시간대와 요금 변경 내용을 확인해 주세요.','Check the fare dates, service times and price changes.','请检查分类日期、时段和票价更改。','区分別の日付・時間枠・料金変更を確認してください。','Periksa tanggal, waktu layanan, dan perubahan tarif.','Revise las fechas, horarios y cambios de precio de la categoría.'],
 quotaError:['분류 한도를 이미 접수된 인원보다 낮게 줄일 수 없습니다.','The category quota cannot be lower than its booked passenger count.','分类限额不能低于已订人数。','区分上限を予約済み人数より少なくできません。','Kuota kategori tidak boleh di bawah jumlah penumpang yang telah dipesan.','El cupo no puede ser menor que el número de pasajeros ya reservados.'],
 commonQuotaError:['선택한 총 인원이 옵션 공통 한도를 초과합니다.','The selected passenger total exceeds the common option quota.','所选总人数超过选项公共限额。','選択した合計人数がオプション共通上限を超えています。','Total penumpang melebihi kuota bersama opsi.','El total de pasajeros supera el cupo común de la opción.'],
 stockError:['선택한 분류의 재고·인원 한도가 부족합니다. 인원을 조정하거나 다시 조회해 주세요.','The selected fares exceed available stock or quotas. Adjust the passengers or refresh availability.','所选票价超过可用库存或人数限额。请调整人数或刷新查询。','選択した区分の在庫・人数上限が不足しています。人数を調整するか再取得してください。','Tarif yang dipilih melebihi stok atau kuota. Ubah jumlah penumpang atau muat ulang ketersediaan.','Las tarifas elegidas superan las existencias o cupos. Ajuste los pasajeros o actualice la disponibilidad.'],
 sourceError:['이 옵션의 공급사 티켓이 준비되지 않았습니다. 담당 OP에게 문의해 주세요.','Supplier tickets are not ready for this option. Contact the operator.','此选项的供应商票券尚未就绪，请联系操作人员。','このオプションの仕入先チケットが未準備です。担当者にお問い合わせください。','Tiket pemasok belum siap untuk opsi ini. Hubungi operator.','Los billetes del proveedor aún no están listos. Contacte con el operador.'],
 reviewError:['저장된 분류 정보는 담당 OP의 검토가 필요합니다.','The stored fare information requires operator review.','已保存的票价资料需要操作人员复核。','保存済み料金情報は担当者の確認が必要です。','Informasi tarif tersimpan perlu ditinjau operator.','La información de tarifas guardada requiere revisión del operador.'],
 newQuoteError:['분류와 재고가 변경되었습니다. 새 견적을 확인해 주세요.','Fare or stock information has changed. Review a new quote.','票价或库存资料已变更，请重新获取并审核报价。','区分または在庫情報が変更されました。新しい見積を確認してください。','Informasi tarif atau stok berubah. Tinjau penawaran baru.','Las tarifas o existencias han cambiado. Revise una nueva cotización.'],
} as const satisfies Record<string,CopyRow>;
export type FareCopyKey=keyof typeof copy;
export function fareText(locale:string,key:FareCopyKey,params:Record<string,string|number>={}){const index=uiLocales.indexOf((locale==='zh-CN'?'zh':locale) as typeof uiLocales[number]);return Object.entries(params).reduce((text,[key,value])=>text.replaceAll('{'+key+'}',String(value)),copy[key][index<0?1:index] as string);}
export const fareProblemKeys:Record<string,FareCopyKey>={
 'Check the passenger quantities for ticket verification.':'minimum','The original ticket files must match every booked passenger category.':'minimum','Use the selected passenger fare calendar to change its prices.':'calendarError','Check the passenger fare categories.':'configurationError','Check the selected passenger fare quantities.':'minimum','Check the traveler age against the selected fare category.':'ageError','Check the fare category stock and service-time bindings.':'inventoryError','Check the fare category calendar and price changes.':'calendarError',
 'Select a passenger fare category.':'configurationError','Select valid fare service times.':'inventoryError','Select operating dates.':'calendarError','A fare quota cannot be lower than its existing live passenger count.':'quotaError','This passenger fare is not available for the selected date and time.':'unavailable',
 'Select the passenger fare quantities using their category identities.':'stale','The selected passenger fares are not available for this service date.':'unavailable','The selected passenger fares exceed the common option quota.':'commonQuotaError','The selected passenger fare inventory or quota is insufficient.':'stockError','The selected passenger fares exceed their shared stock.':'stockError','The supplier ticket source is not ready for this option.':'sourceError','Stored passenger fare quantities require operational review.':'reviewError','Passenger fare inventory requires a new quote.':'newQuoteError',
};
export function fareProblem(locale:string,message:string){const key=Object.hasOwn(fareProblemKeys,message)?fareProblemKeys[message]:undefined;return key?fareText(locale,key):undefined;}
const kinds:Record<string,readonly string[]>={
 ko:['승객','성인','아동','경로','청소년','학생','유아'],en:['Passenger','Adult','Child','Senior','Youth','Student','Infant'],zh:['乘客','成人','儿童','长者','青少年','学生','婴儿'],ja:['旅客','大人','子供','シニア','青少年','学生','乳幼児'],id:['Penumpang','Dewasa','Anak','Lansia','Remaja','Pelajar','Bayi'],es:['Pasajero','Adulto','Niño','Mayor','Joven','Estudiante','Bebé'],
 vi:['Hành khách','Người lớn','Trẻ em','Người cao tuổi','Thanh thiếu niên','Học sinh, sinh viên','Em bé'],th:['ผู้โดยสาร','ผู้ใหญ่','เด็ก','ผู้สูงอายุ','เยาวชน','นักเรียน/นักศึกษา','ทารก'],fr:['Passager','Adulte','Enfant','Senior','Jeune','Étudiant','Bébé'],de:['Passagier','Erwachsener','Kind','Senior','Jugendlicher','Student','Kleinkind'],ru:['Пассажир','Взрослый','Ребёнок','Пожилой','Подросток','Студент','Младенец'],pt:['Passageiro','Adulto','Criança','Idoso','Jovem','Estudante','Bebé'],it:['Passeggero','Adulto','Bambino','Anziano','Giovane','Studente','Neonato'],ar:['مسافر','بالغ','طفل','كبير السن','شاب','طالب','رضيع'],
};
kinds['zh-CN']=kinds.zh;kinds['zh-TW']=['乘客','成人','兒童','長者','青少年','學生','嬰兒'];kinds.ms=['Penumpang','Dewasa','Kanak-kanak','Warga emas','Remaja','Pelajar','Bayi'];kinds['en-zh']=kinds.en.map((label,index)=>kinds.zh[index]+' / '+label);
const kindOrder:FareKind[]=['PAX','ADULT','CHILD','SENIOR','YOUTH','STUDENT','INFANT'];
export function fareKindLabel(kind:FareKind,locale:string){return (kinds[locale]??kinds.en)[kindOrder.indexOf(kind)]??'';}
export function fareLabel(fare:Pick<FareSelection,'kind'|'name'>,locale:string){return fare.name.trim()||fareKindLabel(fare.kind,locale);}
// A quote keeps canonical booked identities and amounts. Current reviewed
// catalogue text is used only for the active checkout's visible labels.
export function fareDisplaySelection(fares:FareSelection[]|undefined,categories:Pick<FareCategory,'id'|'kind'|'name'>[]|undefined):FareSelection[]|undefined{
 return fares?.map(fare=>{const display=categories?.find(category=>category.id===fare.id&&category.kind===fare.kind);return {...fare,name:display?.name??fare.name};});
}
const boundText=(bound:FareAgeBound,locale:string)=>`${bound.value} ${fareText(locale,bound.unit==='MONTH'?'month':'year')}`;
export function fareAgeLabel(age:FareAgeRange|undefined,locale:string){if(!age?.min&&!age?.max)return '';if(age.min&&age.max)return `${boundText(age.min,locale)} – ${boundText(age.max,locale)}`;return fareText(locale,age.min?'atLeast':'atMost',{age:boundText((age.min??age.max)!,locale)});}
export function defaultFareCounts(option:Pick<SaleOption,'fareCategories'|'minAdults'|'minPax'>|undefined):FareCounts{if(!option)return {};const enabled=option.fareCategories?.filter(f=>f.enabled)??[],adult=enabled.find(f=>f.kind==='ADULT'),first=adult??enabled[0];if(!first)return {};return {[first.id]:Math.max(1,option.minPax,adult?option.minAdults:0)};}
export function draftFareSelection(categories:FareCategory[],counts:FareCounts):FareSelection[]{return categories.filter(f=>f.enabled&&Number.isSafeInteger(counts[f.id])&&counts[f.id]>0&&counts[f.id]<=100).map(({id,kind,name,remarks,age,returnTimes})=>({id,kind,name,remarks,count:counts[id],...(age?{age}:{}),...(returnTimes?{returnTimes}:{})}));}
export function fareForTravelerDisplay(fares:FareSelection[]|undefined,index:number){if(!Number.isSafeInteger(index)||index<0)return undefined;let offset=0;for(const fare of fares??[]){offset+=fare.count;if(index<offset)return fare;}return undefined;}
export function fareCountsFromSelection(fares:FareSelection[]){return Object.fromEntries(fares.map(f=>[f.id,f.count]));}
export function projectFareTravelerRows<T>(before:FareSelection[]|undefined,after:FareSelection[]|undefined,rows:T[],blank:()=>T):T[]{
 const byIdentity=new Map<string,T>();let index=0;for(const fare of before??[]){for(let n=0;n<fare.count;n++,index++)if(rows[index]!==undefined)byIdentity.set(JSON.stringify([fare.id,fare.kind,n]),rows[index]);}
 return (after??[]).flatMap(fare=>Array.from({length:fare.count},(_,n)=>byIdentity.get(JSON.stringify([fare.id,fare.kind,n]))??blank()));
}
export function projectFareBookingAnswers(value:BookingAnswers|undefined,before:FareSelection[]|undefined,after:FareSelection[]|undefined,mode?:string):BookingAnswers|undefined{if(!value||!before&&!after)return value;const travelers=projectFareTravelerRows(before,after,value.travelers,()=>({}));return {...value,travelers:travelers.slice(0,mode==='AT_LEAST_ONE'?Math.max(1,value.travelers.length):100)};}
export function fareQuantityBody(option:Pick<SaleOption,'fareCategories'>|undefined,counts:FareCounts,legacy:{adults:number;children:number;infants:number;quantity:number}){return option?.fareCategories?{fareCounts:{...counts}}:legacy;}
export function fareCheckoutState(option:SaleOption,model:SellingModel,counts:FareCounts,day:any){
 const categories=option.fareCategories??[],stale=Object.keys(counts).some(id=>!categories.some(f=>f.id===id&&f.enabled)),valid=Object.values(counts).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100),fares=draftFareSelection(categories,counts),travelers=fares.reduce((n,f)=>n+f.count,0),adults=fares.filter(f=>f.kind==='ADULT').reduce((n,f)=>n+f.count,0),groups=new Map<string,{needed:number;remaining:number}>();
 let available=!!day?.available&&!stale&&valid&&travelers>=option.minPax&&travelers<=option.maxPax&&travelers<=100&&adults>=option.minAdults;
 for(const fare of fares){const row=day?.fares?.find((f:any)=>f.id===fare.id),pool=model.pools.find(p=>p.id===(categories.find(c=>c.id===fare.id)?.inventory?.poolId??option.poolId));if(!row?.available||fare.count>row.remaining||(!Number.isFinite(row?.poolRemaining)&&!(row?.poolUnlimited===true&&row.poolRemaining===null))||!pool){available=false;continue;}const old=groups.get(pool.id),quantity=pool.unit==='UNIT'?option.unitsPerBooking:fare.kind==='INFANT'&&!pool.countInfants?0:fare.count;groups.set(pool.id,{needed:pool.unit==='UNIT'?quantity:(old?.needed??0)+quantity,remaining:Math.min(old?.remaining??Infinity,row.poolRemaining===null?Infinity:row.poolRemaining)});}
 if(day?.optionRemaining!==undefined&&travelers>day.optionRemaining)available=false;
 if(day?.quota!==null&&day?.quota!==undefined&&travelers+(day.optionUsed??0)>day.quota)available=false;
 if([...groups.values()].some(g=>g.needed>g.remaining))available=false;
 return {fares,travelers,adults,stale,valid,available,groups};
}

export function fareStandardTerm(locale:string,source:string){const kinds:Record<string,FareKind>={'승객':'PAX','경로':'SENIOR','청소년':'YOUTH','학생':'STUDENT'};return Object.hasOwn(kinds,source)?fareKindLabel(kinds[source],locale):undefined;}
