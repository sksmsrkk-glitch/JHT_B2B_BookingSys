import type {AreaLocale} from './service-area-core';
const words={
 title:['출발지·도착지','Origin and destination','出发地与目的地','出発地・目的地','Asal dan tujuan','Origen y destino'],
 from:['출발지','Origin','出发地','出発地','Asal','Origen'],to:['도착지','Destination','目的地','目的地','Tujuan','Destino'],
 choose:['위치를 선택해 주세요.','Select a location.','请选择位置。','場所を選択してください。','Pilih lokasi.','Seleccione una ubicación.'],
 airports:['공항','Airports','机场','空港','Bandara','Aeropuertos'],saved:['기존에 확인한 위치','Previously verified locations','此前已确认的位置','確認済みの場所','Lokasi yang telah diverifikasi','Ubicaciones verificadas anteriormente'],
 loading:['서비스 지역을 확인하고 있습니다.','Checking service coverage.','正在确认服务范围。','サービス対象地域を確認しています。','Memeriksa cakupan layanan.','Comprobando la cobertura del servicio.'],
 failed:['서비스 지역을 확인하지 못했습니다. 다시 확인해 주세요.','Service coverage could not be checked. Please retry.','无法确认服务范围。请重试。','サービス対象地域を確認できませんでした。再試行してください。','Cakupan layanan tidak dapat diperiksa. Silakan coba lagi.','No se pudo comprobar la cobertura. Vuelva a intentarlo.'],
 retry:['다시 확인','Retry','重试','再試行','Coba lagi','Reintentar'],
 unavailable:['현재 선택할 수 있는 운송 경로가 없습니다. 담당자에게 문의해 주세요.','No transfer routes are currently available. Please contact our team.','目前没有可选的接送路线。请联系工作人员。','現在選択できる送迎経路がありません。担当者にお問い合わせください。','Saat ini tidak ada rute transfer yang tersedia. Silakan hubungi tim kami.','No hay rutas de traslado disponibles. Contacte con nuestro equipo.'],
 addressUnavailable:['새 주소 검색은 아직 연결되지 않았습니다. 등록된 공항이나 기존에 확인한 위치를 선택할 수 있습니다. 다른 주소는 담당자에게 문의해 주세요.','New address search is not connected yet. Select a listed airport or a previously verified location. Contact our team for other addresses.','新地址搜索尚未连接。可选择已列出的机场或此前已确认的位置。其他地址请联系工作人员。','新しい住所の検索はまだ接続されていません。登録空港または確認済みの場所を選択できます。他の住所は担当者にお問い合わせください。','Pencarian alamat baru belum terhubung. Pilih bandara yang terdaftar atau lokasi yang telah diverifikasi. Hubungi tim kami untuk alamat lain.','La búsqueda de direcciones nuevas aún no está conectada. Elija un aeropuerto de la lista o una ubicación verificada. Contacte con nuestro equipo para otras direcciones.'],
 calculate:['금액 계산 시 선택한 위치의 서비스 가능 지역과 추가요금을 확인합니다.','Coverage and any surcharge are checked for the selected locations when you calculate the price.','计算价格时，将根据所选位置确认服务范围及附加费。','金額計算時に、選択した場所のサービス対象地域と追加料金を確認します。','Cakupan dan biaya tambahan untuk lokasi pilihan diperiksa saat Anda menghitung harga.','La cobertura y los recargos de las ubicaciones elegidas se comprueban al calcular el precio.'],
 login:['위치를 선택하려면 승인된 계정으로 로그인해 주세요.','Sign in with an approved account to select locations.','请使用已批准的账户登录以选择位置。','承認済みアカウントでログインして場所を選択してください。','Masuk dengan akun yang disetujui untuk memilih lokasi.','Inicie sesión con una cuenta aprobada para elegir ubicaciones.'],
 } as const;
export function areaPickerText(locale:AreaLocale,key:keyof typeof words){return words[key][(['ko','en','zh-CN','ja','id','es'] as const).indexOf(locale)]??words[key][1];}
export {words as areaPickerMessages};
