import type {Locale} from './i18n-data';
const messages:Record<string,string[]>={
 mode:['이전 모드','Import mode','导入模式','取込モード','Mode impor','Modo de importación'],
 new:['신규 상품 초안 등록','Create new product drafts','创建商品草稿','新規商品を下書き登録','Buat draf produk baru','Crear borradores de productos'],
 append:['기존 상품에 운영일 추가','Append dates to existing products','为现有商品追加日期','既存商品に営業日を追加','Tambahkan tanggal ke produk lama','Añadir fechas a productos existentes'],
 notice:['먼저 이전한 원본 ID를 사용합니다. 기존 날짜는 덮어쓰지 않습니다. 공개 상품에 추가하면 즉시 판매 조건에 반영됩니다.','Use previously imported source IDs. Existing dates cannot be overwritten. Appending to a published product immediately changes its selling calendar.','使用已导入的源 ID，不覆盖现有日期。为已发布商品追加后立即影响销售日历。','取込済みの元 ID を使用します。既存日は上書きしません。公開済み商品への追加は販売日程に即時反映されます。','Gunakan ID sumber yang sudah diimpor. Tanggal lama tidak ditimpa. Produk yang dipublikasikan langsung menggunakan kalender tambahan.','Use los ID de origen ya importados. No se sobrescriben fechas existentes. En productos publicados, las fechas afectan inmediatamente al calendario de venta.'],
 review:['운영일 추가 검토','Calendar append review','追加日期审核','営業日追加の確認','Tinjauan tambahan kalender','Revisión de fechas adicionales'],
 apply:['검토한 운영일 추가','Append reviewed dates','追加已审核日期','確認済み営業日を追加','Tambahkan tanggal yang ditinjau','Añadir fechas revisadas'],
 consent:['기존 상품 연결·날짜별 요금·재고·Black-out과 즉시 반영 범위를 검토했습니다.','I reviewed existing product links, daily prices, stock, blackouts and the immediate effect on published products.','我已审核现有商品关联、每日价格、库存、禁售日及立即生效范围。','既存商品との紐付け、日別料金・在庫・販売停止日、即時反映範囲を確認しました。','Saya meninjau tautan produk, harga harian, stok, penutupan, dan dampak langsungnya.','He revisado los vínculos, precios diarios, existencias, cierres y efectos inmediatos.'],
 applied:['운영일 추가 완료','Dates appended','日期已追加','営業日追加済み','Tanggal ditambahkan','Fechas añadidas'],
 rollback:['이번 배치의 운영일만 되돌리기','Undo only this batch’s dates','仅撤回此批次日期','このバッチの営業日だけを元に戻す','Urungkan tanggal batch ini saja','Revertir solo las fechas de este lote'],
 rollbackHelp:['다른 운영 변경 또는 이번 운영일의 활성 예약이 있으면 되돌림을 차단합니다. 기존 상품·다른 날짜·예약 스냅샷은 유지합니다.','Undo is blocked after another commerce change or an active booking on these dates. Existing products, other dates and booking snapshots are preserved.','后续运营变更或这些日期存在有效预订时将阻止撤回。保留现有商品、其他日期和预订快照。','他の運用変更または対象日の有効予約がある場合は取消できません。既存商品・他の日付・予約スナップショットは保持します。','Pembatalan diblokir setelah perubahan lain atau pemesanan aktif pada tanggal ini. Produk, tanggal lain, dan snapshot tetap tersimpan.','Se bloquea la reversión tras otro cambio comercial o una reserva activa en estas fechas. Se conservan productos, otras fechas e instantáneas.'],
 source:['원본 상품 ID','Source product ID','源商品 ID','元商品 ID','ID produk sumber','ID de producto de origen'],
 target:['JHT 상품·옵션·시간대 ID','JHT product / option / slot ID','JHT 商品 / 选项 / 时段 ID','JHT 商品・オプション・時間枠 ID','ID produk / opsi / waktu JHT','ID de producto / opción / horario JHT'],
 date:['서비스 날짜','Service date','服务日期','サービス日','Tanggal layanan','Fecha del servicio'],
 price:['요금','Prices','价格','料金','Harga','Precios'],
 capacity:['재고 / 옵션 한도','Capacity / quota','库存 / 配额','在庫 / 上限','Kapasitas / kuota','Capacidad / cupo'],
 blackout:['Black-out','Blackout','禁售','販売停止','Penutupan','Cierre'],
 yes:['예','Yes','是','はい','Ya','Sí'],no:['아니오','No','否','いいえ','Tidak','No'],
 fallback:['기존 기본요금','Existing base price','现有基础价格','既存の基本料金','Harga dasar lama','Precio base existente'],
 unlimited:['한도 미설정','No quota override','无配额覆盖','上限の上書きなし','Tanpa perubahan kuota','Sin cupo adicional'],
 prev:['이전','Previous','上一页','前へ','Sebelumnya','Anterior'],next:['다음','Next','下一页','次へ','Berikutnya','Siguiente'],
 status:['현재 상태','Current status','当前状态','現在の状態','Status saat ini','Estado actual'],rows:['행','Rows','行','行','Baris','Filas'],
 adultPrice:['성인','Adult','成人','大人','Dewasa','Adulto'],childPrice:['아동','Child','儿童','子供','Anak','Niño'],infantPrice:['유아','Infant','婴儿','幼児','Bayi','Bebé'],unitPrice:['단위','Unit','单位','単位','Unit','Unidad'],
 filter:['원본 ID·날짜 검색','Search source ID or date','搜索源 ID 或日期','元 ID・日付を検索','Cari ID sumber atau tanggal','Buscar ID de origen o fecha'],page:['페이지','Page','页','ページ','Halaman','Página'],products:['기존 상품','Existing products','现有商品','既存商品','Produk yang ada','Productos existentes'],
 product_calendar:['일반 상품','Basic product','普通商品','基本商品','Produk dasar','Producto básico'],pool_calendar:['공유 재고','Shared pool','共享库存','共有在庫','Stok bersama','Inventario compartido'],option_calendar:['옵션·시간대','Option / time slot','选项 / 时段','オプション・時間枠','Opsi / waktu','Opción / horario'],addon_calendar:['추가 옵션','Add-on','附加选项','追加オプション','Tambahan','Complemento']
};
export function calendarImportText(locale:Locale,key:string){return messages[key]?.[Math.max(0,['ko','en','zh-CN','ja','id','es'].indexOf(locale))]??key;}
