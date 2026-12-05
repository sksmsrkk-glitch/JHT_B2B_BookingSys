// Frontend interface labels. Product and partner-entered content use separate reviewed translations.
export const extraLocaleRows=String.raw`
문서·정산 조회 권한이 필요합니다.|Document and settlement access is required.|需要文档与结算查看权限。|書類・精算の閲覧権限が必要です。|Akses dokumen dan penyelesaian diperlukan.|Se requiere permiso para consultar documentos y liquidaciones.
옵션 한도 {quota} · 접수 {used}|Option limit {quota} · booked {used}|选项限额{quota} · 已预订{used}|オプション上限{quota}・受付{used}|Batas opsi {quota} · dipesan {used}|Límite de opción {quota} · reservado {used}
총 {capacity} · 최대 점유 {used}|Total {capacity} · peak usage {used}|总量{capacity} · 最大占用{used}|総数{capacity}・最大占有{used}|Total {capacity} · pemakaian tertinggi {used}|Total {capacity} · uso máximo {used}
이미지 주소를 확인해 주세요. HTTPS 또는 등록된 상품 이미지를 사용하세요.|Check the image URL. Use HTTPS or a registered product image.|请检查图片地址，使用HTTPS地址或已登记的商品图片。|画像URLを確認してください。HTTPSまたは登録済みの商品画像を使用してください。|Periksa URL gambar. Gunakan HTTPS atau gambar produk terdaftar.|Comprueba la URL de la imagen. Usa HTTPS o una imagen registrada del producto.
일정·상품 본문|Itinerary and product body|行程与商品正文|日程・商品本文|Isi rencana perjalanan dan produk|Contenido del itinerario y producto
본문 편집|Body editor|正文编辑|本文編集|Editor isi|Editor del contenido
굵게|Bold|粗体|太字|Tebal|Negrita
기울임|Italic|斜体|斜体|Miring|Cursiva
소제목|Subheading|小标题|小見出し|Subjudul|Subtítulo
문단 추가|Add paragraph|添加段落|段落を追加|Tambah paragraf|Añadir párrafo
상품 본문 편집|Edit product body|编辑商品正文|商品本文を編集|Edit isi produk|Editar contenido del producto
등록된 이미지|Registered images|已登记图片|登録済み画像|Gambar terdaftar|Imágenes registradas
이미지 선택|Select image|选择图片|画像を選択|Pilih gambar|Seleccionar imagen
본문 이미지 주소|Body image URL|正文图片地址|本文画像URL|URL gambar isi|URL de imagen del contenido
이미지 설명|Image description|图片说明|画像の説明|Deskripsi gambar|Descripción de la imagen
본문에 이미지 추가|Add image to body|在正文中添加图片|本文に画像を追加|Tambah gambar ke isi|Añadir imagen al contenido
서식과 이미지를 붙여 넣을 수 있습니다. 새 파일은 이미지·동영상 탭에 등록한 뒤 선택하세요. 공개 전 미리보기에서 전체 일정을 확인하세요.|You can paste formatting and images. Upload new files in Images and videos, then select them. Review the full itinerary in preview before publishing.|可以粘贴格式和图片。新文件请先在图片与视频页上传后选择。公开前请在预览中检查完整行程。|書式と画像を貼り付けできます。新規ファイルは画像・動画タブで登録してから選択します。公開前にプレビューで全日程を確認してください。|Anda dapat menempel format dan gambar. Unggah berkas baru di Gambar dan video, lalu pilih. Tinjau seluruh perjalanan sebelum dipublikasikan.|Puedes pegar formato e imágenes. Sube los nuevos archivos en Imágenes y vídeos y selecciónalos. Revisa el itinerario completo antes de publicar.
HTML 원문 편집|Edit HTML source|编辑HTML源码|HTMLソースを編集|Edit sumber HTML|Editar código HTML
상품 본문 HTML|Product body HTML|商品正文HTML|商品本文HTML|HTML isi produk|HTML del contenido del producto
공유 정원|Shared capacity|共享容量|共有定員|Kapasitas bersama|Capacidad compartida
기본 옵션|Default option|默认选项|標準オプション|Opsi bawaan|Opción predeterminada
기본 패키지|Default package|默认套餐|標準パッケージ|Paket bawaan|Paquete predeterminado
오전|Morning|上午|午前|Pagi|Mañana
오후|Afternoon|下午|午後|Sore|Tarde
운영 시간·예약 마감|Operating time and booking cutoff|运营时间与预订截止|運営時間・予約締切|Waktu operasi dan batas pemesanan|Horario y cierre de reservas
운영 시간대 (IANA)|Operating time zone (IANA)|运营时区（IANA）|運営タイムゾーン（IANA）|Zona waktu operasi (IANA)|Zona horaria operativa (IANA)
예약 마감 기준|Booking cutoff basis|预订截止依据|予約締切の基準|Dasar batas pemesanan|Criterio de cierre de reservas
서비스 시작 전까지|Until service starts|服务开始前|サービス開始まで|Hingga layanan dimulai|Hasta el inicio del servicio
서비스 날짜 N일 전 특정 시각|A set time N days before service|服务日期前N天的指定时间|利用日のN日前の指定時刻|Waktu tertentu N hari sebelum layanan|Hora concreta N días antes del servicio
며칠 전 (0은 당일)|Days before (0 = same day)|提前天数（0为当天）|何日前（0は当日）|Hari sebelumnya (0 = hari yang sama)|Días antes (0 = mismo día)
현지 마감 시각|Local cutoff time|当地截止时间|現地締切時刻|Waktu batas setempat|Hora límite local
마감 시각부터 신규 접수를 차단합니다. 시간대 없는 일반 상품은 서비스 날짜의 현지 자정까지를 기본 기준으로 사용합니다. 이미 발급한 견적도 마감 후 저장할 수 없습니다.|New bookings stop at the cutoff. Products without a time slot default to local midnight at the start of the service date. Previously issued quotes cannot be booked after the cutoff.|截止时间起停止接收新预订。无时段的普通商品默认以服务日期开始时的当地零点为准。已出具报价也不可在截止后提交预订。|締切時刻から新規受付を停止します。時間帯のない商品は利用日開始時の現地午前0時が標準基準です。発行済みの見積も締切後は予約できません。|Pemesanan baru dihentikan pada batas waktu. Produk tanpa slot memakai tengah malam setempat pada awal tanggal layanan. Penawaran sebelumnya juga tidak dapat dipesan setelah batas waktu.|Las nuevas reservas se bloquean al llegar la hora límite. Sin horario se usa la medianoche local al inicio de la fecha del servicio. Las cotizaciones anteriores tampoco pueden reservarse tras el cierre.
취소료 안내 규칙|Cancellation fee guidance rules|取消费用说明规则|取消料の案内規則|Aturan informasi biaya pembatalan|Reglas informativas de gastos de cancelación
정책 방식|Policy mode|政策方式|ポリシー方式|Mode kebijakan|Modalidad de política
담당 OP가 정책 확인|Operator reviews the policy|由负责人员核实政策|担当者がポリシーを確認|Operator memeriksa kebijakan|El operador revisa la política
기간별 정률 안내|Percentage tiers by time|分时段比例说明|期間別の定率案内|Persentase menurut periode|Porcentajes por periodo
서비스 날짜 며칠 전|Days before the service date|服务日期前几天|利用日の何日前|Hari sebelum tanggal layanan|Días antes de la fecha del servicio
현지 기준 시각|Local reference time|当地基准时间|現地基準時刻|Waktu acuan setempat|Hora local de referencia
그 시각 전까지 취소료 (%)|Cancellation fee before that time (%)|该时间前的取消费率（%）|その時刻前までの取消料（%）|Biaya pembatalan sebelum waktu itu (%)|Gastos de cancelación antes de esa hora (%)
구간 삭제|Remove tier|删除区间|区分を削除|Hapus periode|Eliminar tramo
취소료 구간 추가|Add cancellation tier|添加取消费用区间|取消料区分を追加|Tambah periode pembatalan|Añadir tramo de cancelación
마지막 기준 시각 이후 취소료 (%)|Cancellation fee after the last cutoff (%)|最后基准时间后的取消费率（%）|最後の基準時刻以降の取消料（%）|Biaya pembatalan setelah batas terakhir (%)|Gastos de cancelación tras la última hora límite (%)
예약 당시 규칙을 보존해 안내합니다. 이 설정은 취소·수납·환급을 자동 실행하지 않습니다. 정액 취소료·유효기간형 이용권 등은 원문 정책을 함께 확인하세요.|Guidance retains the rules recorded at booking. These settings do not execute cancellations, payments or refunds. Check the original policy for fixed fees or validity-based tickets.|说明会保留预订时的规则。此设置不会自动执行取消、收款或退款。固定取消费、有效期票券等请同时核对原文政策。|予約時の規則を保存して案内します。この設定は取消・入金・返金を自動実行しません。定額取消料や有効期間型チケットなどは原文ポリシーも確認してください。|Informasi mempertahankan aturan saat pemesanan. Pengaturan ini tidak menjalankan pembatalan, pembayaran, atau pengembalian dana. Periksa kebijakan asli untuk biaya tetap atau tiket berbatas masa berlaku.|La información conserva las reglas de la reserva. Estos ajustes no ejecutan cancelaciones, cobros ni reembolsos. Consulta la política original para importes fijos o entradas con vigencia.
입력 항목|Field|填写项|入力項目|Kolom|Campo
수집 방식|Collection mode|收集方式|収集方式|Mode pengumpulan|Modo de recopilación
미수집|Not collected|不收集|収集しない|Tidak dikumpulkan|No se recopila
예약 시 입력할 정보|Information required at booking|预订时填写的信息|予約時に入力する情報|Informasi saat pemesanan|Información al reservar
여행자 정보 대상|Traveler information scope|旅客信息范围|旅行者情報の対象|Cakupan informasi wisatawan|Ámbito de datos de viajeros
여행자 정보 없음|No traveler information|无需旅客信息|旅行者情報なし|Tanpa informasi wisatawan|Sin datos de viajeros
최소 1명|At least one traveler|至少1名旅客|最低1名|Minimal satu wisatawan|Al menos un viajero
전원|Every traveler|所有旅客|全員|Semua wisatawan|Todos los viajeros
수집하지 않음|Do not collect|不收集|収集しない|Jangan kumpulkan|No recopilar
이름·전화번호 필수, 이메일 선택|Name and phone required; email optional|姓名与电话必填，邮箱选填|氏名・電話番号は必須、メールは任意|Nama dan telepon wajib; email opsional|Nombre y teléfono obligatorios; correo opcional
여행사 담당자 이름·안내 이메일은 기존처럼 별도로 받습니다. 아래 항목은 실제 여행자와 현장 운영에 필요한 정보입니다. 미수집 항목은 예약 데이터에 저장하지 않습니다.|The agency contact name and email are collected separately. These fields are for travelers and onsite operations. Fields marked not collected are not stored in booking data.|旅行社负责人姓名和联系邮箱仍单独收集。以下为实际旅客与现场运营所需信息。标记为不收集的项目不会存入预订数据。|旅行会社担当者の氏名・メールは別途取得します。以下は旅行者と現場運営に必要な情報です。収集しない項目は予約データに保存しません。|Nama kontak agen dan email dikumpulkan terpisah. Kolom ini untuk wisatawan dan operasi lapangan. Kolom yang tidak dikumpulkan tidak disimpan dalam data pemesanan.|El nombre y correo del contacto de la agencia se recopilan aparte. Estos campos son para viajeros y operaciones. Los campos no recopilados no se guardan en la reserva.
여행자별 항목|Fields per traveler|每位旅客填写项|旅行者別項目|Kolom per wisatawan|Campos por viajero
예약 전체 항목|Booking-level fields|整笔预订填写项|予約全体の項目|Kolom tingkat pemesanan|Campos de la reserva
선택 가능한 지점|Available branches|可选网点|選択可能な支店|Cabang tersedia|Sedes disponibles
지점명|Branch name|网点名称|支店名|Nama cabang|Nombre de la sede
지점 삭제|Remove branch|删除网点|支店を削除|Hapus cabang|Eliminar sede
새 지점|New branch|新网点|新しい支店|Cabang baru|Nueva sede
지점 추가|Add branch|添加网点|支店を追加|Tambah cabang|Añadir sede
상품 저장 이후 새로 생성하는 견적부터 적용됩니다. 기존 예약의 입력 항목과 답변은 예약 당시 조건으로 보존됩니다.|Changes apply to quotes created after the product is saved. Existing booking fields and answers retain the conditions recorded at booking.|保存商品后新生成的报价开始适用。现有预订的填写项与答案保留预订时的条件。|商品保存後に新規作成する見積から適用されます。既存予約の入力項目・回答は予約時の条件を保持します。|Perubahan berlaku untuk penawaran baru setelah produk disimpan. Kolom dan jawaban pemesanan lama mempertahankan ketentuan saat pemesanan.|Se aplica a cotizaciones creadas tras guardar el producto. Los campos y respuestas de reservas existentes conservan las condiciones originales.
도시|City|城市|都市|Kota|Ciudad
방문지 이름|Place name|景点名称|訪問先名|Nama tempat|Nombre del lugar
주소|Address|地址|住所|Alamat|Dirección
위도|Latitude|纬度|緯度|Lintang|Latitud
경도|Longitude|经度|経度|Bujur|Longitud
방문지 삭제|Remove place|删除景点|訪問先を削除|Hapus tempat|Eliminar lugar
새 방문지|New place|新景点|新しい訪問先|Tempat baru|Nuevo lugar
방문지 추가|Add place|添加景点|訪問先を追加|Tambah tempat|Añadir lugar
일정 제목|Itinerary title|行程标题|日程のタイトル|Judul rencana perjalanan|Título del itinerario
현지 시각 (선택)|Local time (optional)|当地时间（选填）|現地時刻（任意）|Waktu setempat (opsional)|Hora local (opcional)
일정 안내|Itinerary description|行程说明|日程の案内|Deskripsi rencana perjalanan|Descripción del itinerario
일정 삭제|Remove itinerary item|删除行程项|日程を削除|Hapus item perjalanan|Eliminar elemento del itinerario
새 일정|New itinerary item|新行程项|新しい日程|Item perjalanan baru|Nuevo elemento del itinerario
일정 추가|Add itinerary item|添加行程项|日程を追加|Tambah item perjalanan|Añadir elemento del itinerario
(중지)|(disabled)|（停用）|（停止）|(nonaktif)|(desactivado)
일자별 재고|Daily inventory|每日库存|日別在庫|Persediaan harian|Inventario diario
초안|Draft|草稿|下書き|Draf|Borrador
판매 공개|Published for sale|公开销售|販売公開|Dipublikasikan untuk dijual|Publicado para venta
보관|Archived|已归档|アーカイブ|Diarsipkan|Archivado
운영 데이터를 불러오는 중입니다.|Loading operations data.|正在加载运营数据。|運営データを読み込み中です。|Memuat data operasional.|Cargando datos de operaciones.
상품의 콘텐츠와 판매 조건을 관리하세요.|Manage product content and sale conditions.|管理商品内容与销售条件。|商品内容と販売条件を管理します。|Kelola konten produk dan syarat penjualan.|Gestiona el contenido y las condiciones de venta.
일자별 조건은 견적과 예약 가능 수량에 바로 반영됩니다.|Daily conditions immediately affect quotes and availability.|每日条件会立即影响报价与可预订数量。|日別条件は見積と予約可能数に直ちに反映されます。|Ketentuan harian langsung memengaruhi penawaran dan ketersediaan.|Las condiciones diarias afectan de inmediato a cotizaciones y disponibilidad.
여행일·접수일·요일에 따라 정률 또는 정액 할인을 설정하세요.|Set percentage or fixed discounts by service date, booking date and weekday.|按出行日、预订日和星期设置比例或固定额折扣。|利用日・受付日・曜日に応じた定率・定額割引を設定します。|Atur diskon persentase atau tetap menurut tanggal layanan, tanggal pemesanan, dan hari.|Configura descuentos porcentuales o fijos por fecha de servicio, reserva y día de la semana.
외화 상품의 KRW 환산 기준과 유효기간을 관리하세요.|Manage KRW conversion rates and validity for foreign-currency products.|管理外币商品的韩元换算标准与有效期。|外貨商品のKRW換算基準と有効期間を管理します。|Kelola kurs KRW dan masa berlaku produk bermata uang asing.|Gestiona la conversión a KRW y la vigencia de productos en moneda extranjera.
상품과 판매 조건의 변경 내역입니다.|Product and sale condition change history.|商品与销售条件的更改记录。|商品と販売条件の変更履歴です。|Riwayat perubahan produk dan ketentuan penjualan.|Historial de cambios de productos y condiciones de venta.
관리 상품 검색|Search managed products|搜索管理商品|管理商品を検索|Cari produk yang dikelola|Buscar productos gestionados
상품명, 지역, 분류, ID 검색|Search title, region, category or ID|搜索商品名、地区、分类或ID|商品名・地域・分類・IDを検索|Cari nama, wilayah, kategori, atau ID|Buscar nombre, región, categoría o ID
상품 상태 필터|Product status filter|商品状态筛选|商品状態フィルター|Filter status produk|Filtro de estado del producto
모든 상태|All statuses|全部状态|すべての状態|Semua status|Todos los estados
새 상품 등록|Create product|新增商品|商品を新規登録|Buat produk|Crear producto
· 검토용|· for review|· 供审核|・確認用|· untuk ditinjau|· para revisión
담당자 견적|Operator quote|由负责人报价|担当者見積|Penawaran operator|Cotización del operador
인|person|人|人|orang|persona
표시 순서|Display order|显示顺序|表示順序|Urutan tampilan|Orden de visualización
분류·순서 관리|Manage categories and order|管理分类与顺序|分類・順序を管理|Kelola kategori dan urutan|Gestionar categorías y orden
상품 공개|Publish product|公开商品|商品を公開|Publikasikan produk|Publicar producto
조건에 맞는 상품이 없습니다|No matching products|没有符合条件的商品|条件に合う商品がありません|Tidak ada produk yang cocok|No hay productos que coincidan
관리 상품|Managed product|管理商品|管理商品|Produk yang dikelola|Producto gestionado
기간·요일 일괄 변경|Bulk edit by date and weekday|按日期与星期批量更改|期間・曜日で一括変更|Ubah massal menurut tanggal dan hari|Editar en lote por fecha y día
이 상품은 패키지 판매 방식입니다.|This product uses package sales.|此商品按套餐销售。|この商品はパッケージ販売方式です。|Produk ini menggunakan penjualan paket.|Este producto se vende mediante paquetes.
패키지·옵션의 요금·공유 재고 관리 열기|Open package rates and shared inventory|打开套餐与选项的价格及共享库存管理|パッケージ料金・共有在庫管理を開く|Buka tarif paket dan persediaan bersama|Abrir tarifas de paquetes e inventario compartido
기본 요금|Base rate|基础价格|基本料金|Tarif dasar|Tarifa base
문의|Enquire|询价|要問合せ|Hubungi kami|Consultar
일자 미설정|Unconfigured dates|未设置日期|日付未設定|Tanggal belum diatur|Fechas sin configurar
판매 불가|Unavailable for sale|不可销售|販売不可|Tidak dapat dijual|No disponible para venta
재고 수량은 총 할당량입니다. 접수 중·확정 예약이 차감됩니다.|Capacity is the total allocation. Requested and confirmed bookings consume it.|库存数量为总分配量，已接收及已确认的预订会扣减库存。|在庫数は総割当量です。受付中・確定予約が差し引かれます。|Kapasitas adalah alokasi total. Pemesanan diajukan dan dikonfirmasi menguranginya.|La capacidad es la asignación total. Las reservas solicitadas y confirmadas la consumen.
요금·재고 편집|Edit rate and inventory|编辑价格与库存|料金・在庫を編集|Edit tarif dan persediaan|Editar tarifa e inventario
판매 중|On sale|销售中|販売中|Sedang dijual|En venta
접수·확정|Requested and confirmed|已接收与已确认|受付・確定|Diajukan dan dikonfirmasi|Solicitadas y confirmadas
미설정: 예약 불가|Unconfigured: bookings unavailable|未设置：不可预订|未設定：予約不可|Belum diatur: tidak dapat dipesan|Sin configurar: no admite reservas
Black-out: 신규 판매 중지|Blackout: stop new sales|禁售：停止新增销售|販売停止：新規販売を停止|Blackout: hentikan penjualan baru|Bloqueo: detener nuevas ventas
기존 예약의 금액·조건은 유지됩니다.|Existing booking amounts and conditions are retained.|现有预订的金额与条件保持不变。|既存予約の金額・条件は維持されます。|Jumlah dan ketentuan pemesanan yang ada tetap dipertahankan.|Se conservan los importes y condiciones de las reservas existentes.
중복 할인 없이 적용 가능한 할인 중 최대 금액 1개를 사용합니다.|Apply only the largest eligible discount, without stacking.|仅使用符合条件的最大一项折扣，不叠加。|対象となる最大額の割引を1件だけ適用します。割引は併用しません。|Terapkan diskon terbesar yang memenuhi syarat tanpa menumpuk diskon.|Se aplica solo el mayor descuento elegible, sin acumularlos.
프로모션 등록|Create promotion|新增促销|プロモーションを登録|Buat promosi|Crear promoción
여행일 / 접수일|Service dates / booking dates|出行日 / 预订日|利用日 / 受付日|Tanggal layanan / pemesanan|Fechas de servicio / reserva
대상·요일|Products and weekdays|适用商品与星期|対象・曜日|Produk dan hari|Productos y días
예약 1건당 정액|Fixed amount per booking|每笔预订固定额|予約1件あたりの定額|Nominal tetap per pemesanan|Importe fijo por reserva
상품 합계 기준|Based on product total|按商品总额|商品合計を基準|Berdasarkan total produk|Sobre el total del producto
접수|Booked|预订|受付|Dipesan|Reservado
전체 상품|All products|全部商品|すべての商品|Semua produk|Todos los productos
중지|Disabled|停用|停止|Nonaktif|Desactivado
등록된 프로모션이 없습니다|No promotions configured|尚未设置促销|登録されたプロモーションがありません|Belum ada promosi|No hay promociones configuradas
변경 일시 (한국)|Changed at (Korea time)|更改时间（韩国时间）|変更日時（韓国時間）|Waktu perubahan (Korea)|Fecha del cambio (hora de Corea)
변경 내용|Changes|更改内容|変更内容|Perubahan|Cambios
상품 저장|Save product|保存商品|商品を保存|Simpan produk|Guardar producto
요금·재고 일괄 변경|Bulk rate and inventory change|批量更改价格与库存|料金・在庫の一括変更|Perubahan massal tarif dan persediaan|Cambio de tarifas e inventario en lote
프로모션 저장|Save promotion|保存促销|プロモーションを保存|Simpan promosi|Guardar promoción
파일 등록|Upload file|上传文件|ファイルを登録|Unggah berkas|Subir archivo
미디어 수정|Update media|修改媒体|メディアを更新|Perbarui media|Actualizar medios
변경 이력이 없습니다|No change history|暂无更改记录|変更履歴がありません|Belum ada riwayat perubahan|No hay historial de cambios
: 파일 크기 한도를 초과했습니다.|: file size limit exceeded.|：文件大小超出限制。|：ファイルサイズの上限を超えています。|: ukuran berkas melebihi batas.|: se ha superado el tamaño máximo del archivo.
상품 등록·편집|Create or edit product|新增或编辑商品|商品登録・編集|Buat atau edit produk|Crear o editar producto
상품 편집|Edit product|编辑商品|商品を編集|Edit produk|Editar producto
기본 정보를 먼저 저장하면 파일을 등록할 수 있습니다.|Save basic information before uploading files.|请先保存基本信息，再上传文件。|基本情報を保存するとファイルを登録できます。|Simpan informasi dasar sebelum mengunggah berkas.|Guarda la información básica antes de subir archivos.
기본·판매 조건|Basics and sale conditions|基本信息与销售条件|基本・販売条件|Dasar dan ketentuan penjualan|Datos básicos y condiciones de venta
설명·안내|Description and information|说明与须知|説明・案内|Deskripsi dan informasi|Descripción e información
방문지·일정|Places and itinerary|景点与行程|訪問先・日程|Tempat dan rencana perjalanan|Lugares e itinerario
예약 마감·정책|Booking cutoff and policies|预订截止与政策|予約締切・ポリシー|Batas pemesanan dan kebijakan|Cierre de reservas y políticas
예약 입력 항목|Booking fields|预订填写项|予約入力項目|Kolom pemesanan|Campos de reserva
이미지·동영상|Images and videos|图片与视频|画像・動画|Gambar dan video|Imágenes y vídeos
언어·AI 번역|Languages and AI translation|语言与AI翻译|言語・AI翻訳|Bahasa dan terjemahan AI|Idiomas y traducción con IA
상품명 *|Product title *|商品名称 *|商品名 *|Nama produk *|Nombre del producto *
지역 *|Region *|地区 *|地域 *|Wilayah *|Región *
입장권|Admission ticket|门票|入場券|Tiket masuk|Entrada
공연·행사|Shows and events|演出与活动|公演・イベント|Pertunjukan dan acara|Espectáculos y eventos
액티비티|Activity|体验活动|アクティビティ|Aktivitas|Actividad
숙박|Accommodation|住宿|宿泊|Akomodasi|Alojamiento
레스토랑|Restaurant|餐厅|レストラン|Restoran|Restaurante
요금·재고 기준|Price and inventory basis|价格与库存依据|料金・在庫基準|Dasar harga dan persediaan|Criterio de precio e inventario
인원당|Per person|每人|1人あたり|Per orang|Por persona
상품 통화|Product currency|商品币种|商品通貨|Mata uang produk|Moneda del producto
기본 판매가 (빈칸은 견적 문의)|Base price (blank for a quote request)|基础售价（留空为询价）|基本販売価格（空欄は見積依頼）|Harga dasar (kosong untuk permintaan penawaran)|Precio base (vacío para solicitar cotización)
예상 소요시간|Estimated duration|预计时长|所要時間の目安|Perkiraan durasi|Duración estimada
예: 약 8시간|Example: about 8 hours|例如：约8小时|例：約8時間|Contoh: sekitar 8 jam|Ejemplo: unas 8 horas
예약 1단위당 최대 승객|Maximum passengers per booking unit|每个预订单位最多乘客数|予約1単位あたりの最大乗客数|Penumpang maksimum per unit pemesanan|Máximo de pasajeros por unidad reservada
차량 1대당 수하물 한도|Luggage limit per vehicle|每辆车行李限额|車両1台あたりの荷物上限|Batas bagasi per kendaraan|Límite de equipaje por vehículo
카드 부제목|Card subtitle|卡片副标题|カード副見出し|Subjudul kartu|Subtítulo de tarjeta
표시 태그|Display tag|显示标签|表示タグ|Tag tampilan|Etiqueta visible
검토용 상품으로 표시|Mark as a review product|标记为审核用商品|確認用商品として表示|Tandai sebagai produk untuk ditinjau|Marcar como producto para revisión
운영일이 등록된 뒤에는 통화·요금 기준을 변경할 수 없습니다. 일자별 재고가 없는 날은 판매되지 않습니다.|Currency and pricing basis cannot change after sale dates are registered. Dates without inventory cannot be sold.|登记运营日后不可更改币种或计价依据。未设置每日库存的日期不可销售。|営業日登録後は通貨・料金基準を変更できません。日別在庫がない日は販売できません。|Mata uang dan dasar tarif tidak dapat diubah setelah tanggal jual terdaftar. Tanggal tanpa persediaan tidak dapat dijual.|La moneda y el criterio de precio no pueden cambiar tras registrar fechas de venta. Los días sin inventario no se venden.
상품 설명·일정 *|Product description and itinerary *|商品说明与行程 *|商品説明・日程 *|Deskripsi dan rencana perjalanan *|Descripción e itinerario *
포함 사항 (줄바꿈으로 구분)|Included items (one per line)|包含项目（每行一项）|含まれるもの（1行に1件）|Termasuk (satu per baris)|Incluido (un elemento por línea)
불포함 사항 (줄바꿈으로 구분)|Excluded items (one per line)|不包含项目（每行一项）|含まれないもの（1行に1件）|Tidak termasuk (satu per baris)|No incluido (un elemento por línea)
미팅·픽업 안내|Meeting and pickup instructions|集合与接送说明|集合・送迎案内|Petunjuk pertemuan dan penjemputan|Instrucciones de encuentro y recogida
예약·변경·취소 정책 *|Booking, change and cancellation policies *|预订、更改及取消政策 *|予約・変更・取消ポリシー *|Kebijakan pemesanan, perubahan, dan pembatalan *|Políticas de reserva, cambios y cancelación *
상세 편집기를 불러오고 있습니다.|Loading the detail editor.|正在加载详情编辑器。|詳細エディターを読み込み中です。|Memuat editor detail.|Cargando el editor de detalles.
YouTube / Vimeo 동영상 주소|YouTube / Vimeo video URL|YouTube / Vimeo视频地址|YouTube / Vimeo動画URL|URL video YouTube / Vimeo|URL de vídeo de YouTube / Vimeo
외부 동영상 주소는 상품 저장으로 반영됩니다. 파일 등록은 저장된 상품에 즉시 반영됩니다.|Save the product to update external video URLs. File uploads update saved products immediately.|保存商品后外部视频地址生效。上传文件会立即更新已保存的商品。|外部動画URLは商品保存時に反映されます。ファイル登録は保存済み商品に即時反映されます。|Simpan produk untuk memperbarui URL video eksternal. Unggahan berkas langsung memperbarui produk tersimpan.|Guarda el producto para actualizar URL de vídeo externas. Los archivos subidos actualizan inmediatamente el producto guardado.
파일을 등록하는 중입니다.|Uploading files.|正在上传文件。|ファイルを登録中です。|Mengunggah berkas.|Subiendo archivos.
이미지·동영상 파일 등록|Upload images and videos|上传图片与视频文件|画像・動画ファイルを登録|Unggah gambar dan video|Subir imágenes y vídeos
JPG·PNG·WebP·AVIF 10MB / MP4·WebM 24MB · 상품당 최대 20개|JPG/PNG/WebP/AVIF 10MB · MP4/WebM 24MB · up to 20 files per product|JPG/PNG/WebP/AVIF 10MB · MP4/WebM 24MB · 每个商品最多20个文件|JPG/PNG/WebP/AVIF 10MB・MP4/WebM 24MB・商品ごとに最大20件|JPG/PNG/WebP/AVIF 10MB · MP4/WebM 24MB · maksimal 20 berkas per produk|JPG/PNG/WebP/AVIF 10MB · MP4/WebM 24MB · hasta 20 archivos por producto
상품 미디어 파일|Product media files|商品媒体文件|商品メディアファイル|Berkas media produk|Archivos multimedia del producto
저장 시 공개 상품에 반영됩니다.|Saving updates the published product.|保存后更新公开商品。|保存すると公開商品に反映されます。|Penyimpanan memperbarui produk yang dipublikasikan.|Al guardar se actualiza el producto publicado.
초안·보관 상품은 프론트에 노출되지 않습니다.|Draft and archived products are not shown in the storefront.|草稿及归档商品不会在前台展示。|下書き・アーカイブ商品は販売画面に表示されません。|Produk draf dan arsip tidak ditampilkan di etalase.|Los borradores y productos archivados no aparecen en el catálogo público.
표시 순서 (작을수록 먼저)|Display order (lower first)|显示顺序（数字小的优先）|表示順序（小さい順）|Urutan tampilan (angka kecil dahulu)|Orden de visualización (menor primero)
설명·순서 저장|Save description and order|保存说明与顺序|説明・順序を保存|Simpan deskripsi dan urutan|Guardar descripción y orden
숨기기|Hide|隐藏|非表示|Sembunyikan|Ocultar
요금·재고 변경|Change rates and inventory|更改价格与库存|料金・在庫の変更|Ubah tarif dan persediaan|Cambiar tarifas e inventario
일자별 요금·재고 변경|Edit daily rates and inventory|更改每日价格与库存|日別料金・在庫の変更|Edit tarif dan persediaan harian|Editar tarifas e inventario diarios
기준|basis|依据|基準|dasar|criterio
판매가 변경|Change sale price|更改售价|販売価格を変更|Ubah harga jual|Cambiar precio de venta
변경 판매가|New sale price|新售价|変更後の販売価格|Harga jual baru|Nuevo precio de venta
빈칸: 기본 판매가|Blank: use base price|留空：使用基础售价|空欄：基本販売価格を使用|Kosong: gunakan harga dasar|Vacío: usar el precio base
빈칸으로 적용하면 일자 요금을 해제하고 기본 판매가를 사용합니다.|Applying a blank value removes the daily override and uses the base price.|留空应用会取消每日价格覆盖，改用基础售价。|空欄で適用すると日別料金を解除し、基本販売価格を使います。|Menerapkan nilai kosong menghapus tarif harian khusus dan memakai harga dasar.|Aplicar un valor vacío elimina la tarifa diaria y utiliza el precio base.
총 재고 수량 변경|Change total capacity|更改总库存数量|総在庫数を変更|Ubah kapasitas total|Cambiar capacidad total
변경 재고 수량|New total capacity|新总库存数量|変更後の総在庫数|Kapasitas total baru|Nueva capacidad total
잔여 수량이 아닌 총 할당량입니다. 이미 접수된 수량보다 작게 저장할 수 없습니다.|This is total capacity, not remaining availability. It cannot be less than the quantity already booked.|此处为总分配量而非剩余量，不得低于已预订数量。|残数ではなく総割当量です。受付済みの数量より少なく設定できません。|Ini kapasitas total, bukan sisa. Nilainya tidak boleh kurang dari jumlah yang sudah dipesan.|Es la capacidad total, no la restante. No puede ser inferior a la cantidad ya reservada.
Black-out 상태 변경|Change blackout status|更改禁售状态|販売停止状態を変更|Ubah status blackout|Cambiar estado de bloqueo
Black-out 상태|Blackout status|禁售状态|販売停止状態|Status blackout|Estado de bloqueo
Black-out · 신규 판매 중지|Blackout · stop new sales|禁售 · 停止新增销售|販売停止・新規販売を停止|Blackout · hentikan penjualan baru|Bloqueo · detener nuevas ventas
운영 메모 변경|Change operations note|更改运营备注|運営メモを変更|Ubah catatan operasional|Cambiar nota de operaciones
{count}일 변경 예정|Days to update: {count}|将更改{count}天|{count}日分の変更予定|{count} hari akan diperbarui|Días por actualizar: {count}
선택한 항목만 덮어쓰며 기존 예약은 유지됩니다.|Only selected fields are overwritten; existing bookings are retained.|仅覆盖所选字段，现有预订保持不变。|選択した項目のみを上書きし、既存予約を維持します。|Hanya kolom terpilih ditimpa; pemesanan yang ada dipertahankan.|Solo se sobrescriben los campos seleccionados; se conservan las reservas existentes.
일자 요금|Daily rate|每日价格|日別料金|Tarif harian|Tarifa diaria
총 재고|Total inventory|总库存|総在庫|Persediaan total|Inventario total
판매 상태|Sale status|销售状态|販売状態|Status penjualan|Estado de venta
검토한 {count}일에 적용|Apply to reviewed dates ({count})|应用至已审核的{count}天|確認した{count}日分に適用|Terapkan pada {count} hari yang ditinjau|Aplicar a fechas revisadas ({count})
프로모션 편집|Edit promotion|编辑促销|プロモーションを編集|Edit promosi|Editar promoción
프로모션 등록·편집|Create or edit promotion|新增或编辑促销|プロモーション登録・編集|Buat atau edit promosi|Crear o editar promoción
프로모션명|Promotion name|促销名称|プロモーション名|Nama promosi|Nombre de la promoción
할인 방식|Discount type|折扣方式|割引方式|Jenis diskon|Tipo de descuento
정률 · 상품 합계의 %|Percentage · % of product total|按比例 · 商品总额的百分比|定率・商品合計の%|Persentase · % dari total produk|Porcentaje · % del total del producto
정액 · 예약 1건당 할인|Fixed · discount per booking|固定额 · 每笔预订折扣|定額・予約1件ごとの割引|Tetap · diskon per pemesanan|Fijo · descuento por reserva
할인율 (%)|Discount rate (%)|折扣率（%）|割引率（%）|Persentase diskon (%)|Porcentaje de descuento (%)
할인 금액|Discount amount|折扣金额|割引額|Nominal diskon|Importe del descuento
정액 할인 통화|Fixed discount currency|固定额折扣币种|定額割引の通貨|Mata uang diskon tetap|Moneda del descuento fijo
여행일 시작|Service start date|出行开始日|利用開始日|Tanggal mulai layanan|Inicio del servicio
여행일 종료|Service end date|出行结束日|利用終了日|Tanggal selesai layanan|Fin del servicio
접수일 시작 (한국 기준)|Booking start date (Korea time)|预订开始日（韩国时间）|受付開始日（韓国時間）|Tanggal mulai pemesanan (waktu Korea)|Inicio de reservas (hora de Corea)
접수일 종료 (한국 기준)|Booking end date (Korea time)|预订结束日（韩国时间）|受付終了日（韓国時間）|Tanggal akhir pemesanan (waktu Korea)|Fin de reservas (hora de Corea)
적용 상품|Eligible products|适用商品|対象商品|Produk yang memenuhi syarat|Productos aplicables
정률 할인은 미선택 시 전체 상품, 정액 할인은 동일 통화의 상품을 지정합니다.|Percentage discounts apply to all products when none are selected. Fixed discounts require products in the same currency.|比例折扣未选商品时适用全部商品；固定额折扣须指定相同币种的商品。|定率割引は未選択なら全商品に適用します。定額割引は同じ通貨の商品を指定します。|Diskon persentase berlaku untuk semua produk jika tidak dipilih. Diskon tetap memerlukan produk bermata uang sama.|El descuento porcentual se aplica a todos si no se seleccionan productos. El fijo requiere productos de la misma moneda.
프로모션 사용|Enable promotion|启用促销|プロモーションを有効化|Aktifkan promosi|Activar promoción
동시 적용 조건에 해당하면 할인 금액이 가장 큰 프로모션 1개만 적용합니다. 정액 할인은 상품 합계를 초과하지 않습니다.|Apply only the promotion with the largest discount when several qualify. A fixed discount cannot exceed the product total.|多个促销同时符合时，仅应用折扣金额最大的一项。固定额折扣不超过商品总额。|複数の条件に該当する場合は最大額のプロモーション1件のみ適用します。定額割引は商品合計を超えません。|Jika beberapa promosi memenuhi syarat, terapkan yang terbesar saja. Diskon tetap tidak melebihi total produk.|Si coinciden varias, se aplica solo la promoción de mayor descuento. El descuento fijo no supera el total del producto.
변경 후 기존 견적은 다시 계산해야 합니다.|Existing quotes must be recalculated after changes.|更改后须重新计算现有报价。|変更後は既存の見積を再計算してください。|Penawaran yang ada harus dihitung ulang setelah perubahan.|Las cotizaciones existentes deben recalcularse tras los cambios.
예: 계약 적용환율 · 은행 고시 기준|Example: contracted rate or published bank rate|例如：合同汇率或银行公布汇率|例：契約適用レート・銀行公示レート|Contoh: kurs kontrak atau kurs yang diterbitkan bank|Ejemplo: tipo contratado o publicado por el banco
적용 순서: 일자 판매가 → 할인 → KRW 환산 → 원 단위 반올림.|Calculation order: daily price, discount, KRW conversion, then rounding to won.|计算顺序：每日售价、折扣、换算韩元、按韩元四舍五入。|適用順序：日別価格、割引、KRW換算、ウォン単位への四捨五入。|Urutan: harga harian, diskon, konversi KRW, lalu pembulatan ke won.|Orden: precio diario, descuento, conversión a KRW y redondeo a won.
실시간 환율 연동은 사용하지 않습니다. 유효한 환율이 없는 외화 상품은 견적·예약이 차단됩니다. 예약 당시 환율과 계산 내역은 보존됩니다.|Rates are not updated live. Foreign-currency products without a valid rate cannot be quoted or booked. The booking-time rate and calculation are preserved.|汇率不实时更新。外币商品没有有效汇率时不可报价或预订。预订时的汇率与计算明细会保留。|リアルタイム換算は使用しません。有効レートがない外貨商品は見積・予約できません。予約時のレートと計算を保存します。|Kurs tidak diperbarui langsung. Produk mata uang asing tanpa kurs sah tidak dapat ditawarkan atau dipesan. Kurs dan perhitungan saat pemesanan dipertahankan.|Los tipos no se actualizan en tiempo real. Sin un tipo válido no se puede cotizar ni reservar un producto extranjero. Se conserva el tipo y el cálculo de la reserva.
이 역할에는 변경 권한이 없습니다.|This role cannot make changes.|此角色无权修改。|この役割では変更できません。|Peran ini tidak dapat mengubah data.|Este rol no puede realizar cambios.
패키지 판매 설정을 저장했습니다.|Package sales settings saved.|套餐销售设置已保存。|パッケージ販売設定を保存しました。|Pengaturan penjualan paket disimpan.|Configuración de venta de paquetes guardada.
옵션별 인원 요금과 시간대, 패키지 간 공유 재고를 관리합니다.|Manage passenger rates, time slots and inventory shared across packages.|管理各选项的人数价格、时段及套餐间共享库存。|オプション別の人数料金・時間帯・パッケージ間の共有在庫を管理します。|Kelola tarif penumpang, slot waktu, dan persediaan bersama antarpaket.|Gestiona tarifas por pasajero, horarios e inventario compartido entre paquetes.
패키지 관리 상품|Product for package management|套餐管理商品|パッケージ管理商品|Produk yang dikelola|Producto para gestionar paquetes
조회 월|Calendar month|查询月份|表示月|Bulan kalender|Mes del calendario
패키지·옵션 구성|Packages and options|套餐与选项配置|パッケージ・オプション構成|Paket dan opsi|Paquetes y opciones
옵션별 요금·판매일|Option rates and sale dates|选项价格与销售日期|オプション別料金・販売日|Tarif opsi dan tanggal penjualan|Tarifas y fechas de venta por opción
공유 재고 캘린더|Shared inventory calendar|共享库存日历|共有在庫カレンダー|Kalender persediaan bersama|Calendario de inventario compartido
설정을 불러오는 중입니다.|Loading settings.|正在加载设置。|設定を読み込み中です。|Memuat pengaturan.|Cargando configuración.
이 상품을 패키지·옵션 방식으로 판매|Sell this product using packages and options|通过套餐和选项销售此商品|この商品をパッケージ・オプション方式で販売|Jual produk ini melalui paket dan opsi|Vender este producto mediante paquetes y opciones
구성 저장|Save configuration|保存配置|構成を保存|Simpan konfigurasi|Guardar configuración
먼저 재고 그룹과 시간대를 만들고 옵션에 연결하세요. 서로 다른 패키지라도 같은 재고 그룹에 연결하면 재고를 공유합니다. 구성 저장 후 옵션 판매일과 공유 재고를 각각 등록해야 예약할 수 있습니다.|Create inventory pools and time slots, then link the options. Packages linked to the same pool share inventory. After saving, set both option sale dates and pool capacity before accepting bookings.|请先创建库存组和时段并关联选项。同一库存组的套餐共享库存。保存配置后，须分别设置选项销售日期和共享库存才能接受预订。|在庫グループと時間帯を作成してオプションに関連付けます。同じグループのパッケージは在庫を共有します。保存後、販売日と共有在庫の両方を登録すると予約できます。|Buat grup persediaan dan slot waktu, lalu hubungkan opsi. Paket dalam grup yang sama berbagi persediaan. Setelah menyimpan, atur tanggal penjualan dan kapasitas bersama agar dapat menerima pemesanan.|Crea grupos de inventario y horarios y vincula las opciones. Los paquetes del mismo grupo comparten inventario. Tras guardar, configura las fechas de venta y la capacidad compartida para aceptar reservas.
실제로 함께 사용하는 좌석·차량·가이드 등의 재고입니다.|Inventory for shared seats, vehicles, guides and other resources.|实际共享的座位、车辆、导游等资源库存。|座席・車両・ガイドなど、実際に共有するリソースの在庫です。|Persediaan kursi, kendaraan, pemandu, dan sumber daya bersama.|Inventario de plazas, vehículos, guías y otros recursos compartidos.
재고 그룹 추가|Add inventory pool|添加库存组|在庫グループを追加|Tambah grup persediaan|Añadir grupo de inventario
재고 그룹|Inventory pool|库存组|在庫グループ|Grup persediaan|Grupo de inventario
재고 그룹 제거|Remove inventory pool|移除库存组|在庫グループを削除|Hapus grup persediaan|Eliminar grupo de inventario
재고 그룹명|Inventory pool name|库存组名称|在庫グループ名|Nama grup persediaan|Nombre del grupo de inventario
공유 범위|Sharing scope|共享范围|共有範囲|Cakupan berbagi|Ámbito de uso compartido
겹치는 시간에 공유 · 시간 종료 후 재사용|Overlapping times · reusable after the slot ends|按重叠时段共享 · 结束后可再次使用|重なる時間帯で共有・終了後に再利用|Waktu yang bertumpang tindih · dapat dipakai lagi setelah berakhir|Horarios coincidentes · reutilizable al terminar
하루 전체 공유 · 시간대가 달라도 합산|Whole day · aggregate across all time slots|全天共享 · 不同时段合并计算|終日共有・異なる時間帯も合算|Sepanjang hari · akumulasi semua slot waktu|Día completo · suma de todos los horarios
재고 차감 기준|Inventory consumption basis|库存扣减依据|在庫消費の基準|Dasar pengurangan persediaan|Criterio de consumo de inventario
인원 수|Passenger count|人数|人数|Jumlah penumpang|Número de pasajeros
예약 수량 (차량·팀 등)|Booking units (vehicles, groups, etc.)|预订数量（车辆、团队等）|予約数量（車両・グループなど）|Unit pemesanan (kendaraan, grup, dll.)|Unidades reservadas (vehículos, grupos, etc.)
재고 표시 단위|Inventory display unit|库存显示单位|在庫表示単位|Satuan tampilan persediaan|Unidad de visualización del inventario
명, 대, 척, 팀|people, vehicles, boats, groups|人、辆、艘、组|人・台・隻・組|orang, kendaraan, kapal, grup|personas, vehículos, barcos, grupos
유아도 재고 인원에 포함|Include infants in inventory counts|婴儿计入库存人数|幼児も在庫人数に含める|Hitung bayi dalam persediaan|Incluir bebés en el consumo de plazas
· 같은 날 시작·종료|· starts and ends on the same day|· 同一天开始与结束|・同日中に開始・終了|· mulai dan berakhir pada hari yang sama|· inicio y fin el mismo día
새 시간대|New time slot|新时段|新しい時間帯|Slot waktu baru|Nuevo horario
시간대 추가|Add time slot|添加时段|時間帯を追加|Tambah slot waktu|Añadir horario
시간대명|Time slot name|时段名称|時間帯名|Nama slot waktu|Nombre del horario
시작|Start|开始|開始|Mulai|Inicio
종료|End|结束|終了|Selesai|Fin
12:00 또는 24:00|12:00 or 24:00|12:00或24:00|12:00 または 24:00|12:00 atau 24:00|12:00 o 24:00
시간대 제거|Remove time slot|移除时段|時間帯を削除|Hapus slot waktu|Eliminar horario
패키지와 판매 옵션|Packages and sale options|套餐与销售选项|パッケージと販売オプション|Paket dan opsi penjualan|Paquetes y opciones de venta
각 옵션에 요금·인원 조건·재고 그룹·시간대를 지정합니다.|Set rates, passenger limits, inventory pools and time slots for each option.|为每个选项设置价格、人数条件、库存组和时段。|各オプションに料金・人数条件・在庫グループ・時間帯を設定します。|Atur tarif, batas penumpang, grup persediaan, dan slot waktu setiap opsi.|Configura tarifas, límites de pasajeros, grupos de inventario y horarios por opción.
새 패키지|New package|新套餐|新しいパッケージ|Paket baru|Nuevo paquete
패키지 추가|Add package|添加套餐|パッケージを追加|Tambah paket|Añadir paquete
패키지명|Package name|套餐名称|パッケージ名|Nama paket|Nombre del paquete
패키지 사용|Enable package|启用套餐|パッケージを有効化|Aktifkan paket|Activar paquete
패키지 제거|Remove package|移除套餐|パッケージを削除|Hapus paket|Eliminar paquete
패키지 안내|Package description|套餐说明|パッケージ説明|Deskripsi paket|Descripción del paquete
(복제)|(copy)|（副本）|（コピー）|(salinan)|(copia)
판매 옵션 추가|Add sale option|添加销售选项|販売オプションを追加|Tambah opsi penjualan|Añadir opción de venta
저장하지 않은 구성 변경이 있습니다.|There are unsaved configuration changes.|有未保存的配置更改。|未保存の構成変更があります。|Ada perubahan konfigurasi yang belum disimpan.|Hay cambios de configuración sin guardar.
구성을 저장한 상태입니다.|The configuration is saved.|配置已保存。|構成は保存済みです。|Konfigurasi telah disimpan.|La configuración está guardada.
패키지·옵션 구성 저장|Save packages and options|保存套餐与选项配置|パッケージ・オプション構成を保存|Simpan paket dan opsi|Guardar paquetes y opciones
판매 시간대|Sale time slot|销售时段|販売時間帯|Slot waktu penjualan|Horario de venta
옵션 판매일 일괄 등록·변경|Bulk set option sale dates|批量设置选项销售日期|オプション販売日を一括設定|Atur massal tanggal penjualan opsi|Configurar fechas de venta de opciones en lote
공유 재고 일괄 등록·변경|Bulk set shared inventory|批量设置共享库存|共有在庫を一括設定|Atur persediaan bersama secara massal|Configurar inventario compartido en lote
공유 그룹|Shared pool|共享组|共有グループ|Grup bersama|Grupo compartido
방식|Method|方式|方式|Metode|Método
겹치는 시간만 합산|Aggregate overlapping times only|仅合计重叠时段|重なる時間帯のみ合算|Akumulasi waktu yang bertumpang tindih saja|Sumar solo horarios coincidentes
하루 전체 합산|Aggregate the whole day|全天合计|終日で合算|Akumulasi sepanjang hari|Sumar el día completo
재고 단위|Inventory unit|库存单位|在庫単位|Satuan persediaan|Unidad de inventario
옵션 판매 한도와 공유 잔여량 중 작은 수량까지 판매합니다.|Sales are limited to the lower of the option limit and shared availability.|可售数量取选项限额与共享剩余量中的较小值。|オプションの販売上限と共有残数の小さい方まで販売できます。|Penjualan dibatasi nilai terkecil antara batas opsi dan sisa persediaan bersama.|La venta se limita al menor valor entre el límite de la opción y la disponibilidad compartida.
여러 패키지의 모든 연결 옵션이 이 재고를 함께 차감합니다.|All linked options across packages consume this inventory.|各套餐的所有关联选项共同扣减此库存。|各パッケージの関連オプションがこの在庫を消費します。|Semua opsi yang terhubung di berbagai paket memakai persediaan ini.|Todas las opciones vinculadas de los paquetes consumen este inventario.
요금 설정|Rate configured|已设置价格|料金設定済み|Tarif diatur|Tarifa configurada
판매 가능|Available for sale|可销售|販売可能|Tersedia untuk dijual|Disponible para la venta
품절|Sold out|售罄|売り切れ|Habis terjual|Agotado
공유|Shared|共享|共有|Bersama|Compartido
옵션 판매일과 공유 재고가 모두 설정되어야 예약할 수 있습니다. 같은 재고 그룹을 연결한 다른 패키지 예약도 잔여량에 반영됩니다.|Bookings require both option sale dates and shared inventory. Bookings in other packages using the same pool also reduce availability.|须同时设置选项销售日期与共享库存才能预订。同一库存组中其他套餐的预订也会扣减剩余量。|予約にはオプション販売日と共有在庫の両方が必要です。同じ在庫グループを使う他のパッケージの予約も残数に反映されます。|Pemesanan memerlukan tanggal penjualan opsi dan persediaan bersama. Pemesanan paket lain dalam grup yang sama juga mengurangi ketersediaan.|Las reservas requieren fechas de venta e inventario compartido. Las reservas de otros paquetes del mismo grupo también reducen la disponibilidad.
시간 공유는 예약 시간이 실제로 겹치는 최대 점유량을 사용합니다. 종료 시간과 다음 예약의 시작 시간이 같으면 재사용할 수 있습니다.|Time sharing uses peak simultaneous occupancy. A resource can be reused when one booking ends exactly as the next begins.|时段共享按实际重叠的最大占用量计算。前一预订结束时间等于下一预订开始时间时可再次使用。|時間共有では実際に重なる最大占有数を使用します。終了時刻と次の開始時刻が同じなら再利用できます。|Berbagi waktu memakai okupansi bersamaan tertinggi. Sumber daya dapat dipakai kembali saat pemesanan berikutnya dimulai tepat setelah yang sebelumnya berakhir.|El uso por horario toma la ocupación simultánea máxima. El recurso puede reutilizarse si una reserva empieza justo cuando termina la anterior.
인원별 요금|Per-passenger rates|按人数计价|人数別料金|Tarif per penumpang|Tarifas por pasajero
수량당 요금|Per-unit rates|按数量计价|数量別料金|Tarif per unit|Tarifas por unidad
재고 미연결|No inventory linked|未关联库存|在庫未連携|Persediaan belum terhubung|Sin inventario vinculado
옵션 사용|Enable option|启用选项|オプションを有効化|Aktifkan opsi|Activar opción
복제|Duplicate|复制|複製|Duplikasikan|Duplicar
옵션 제거|Remove option|移除选项|オプションを削除|Hapus opsi|Eliminar opción
옵션명|Option name|选项名称|オプション名|Nama opsi|Nombre de la opción
요금 기준|Pricing basis|计价依据|料金基準|Dasar tarif|Criterio de precio
성인·아동·유아별 요금|Separate adult, child and infant rates|成人、儿童、婴儿分别计价|大人・子供・幼児別料金|Tarif dewasa, anak, dan bayi terpisah|Tarifas separadas para adultos, niños y bebés
그룹·차량 등 예약 수량당 요금|Per booked unit, such as a group or vehicle|按预订数量计价，如团队或车辆|グループ・車両など予約数量別料金|Per unit yang dipesan, seperti grup atau kendaraan|Por unidad reservada, como grupo o vehículo
연결 재고 그룹|Linked inventory pool|关联库存组|関連在庫グループ|Grup persediaan terhubung|Grupo de inventario vinculado
예약 1건당 재고 차감량|Inventory units per booking|每笔预订扣减库存量|予約1件あたりの在庫消費量|Unit persediaan per pemesanan|Unidades de inventario por reserva
예약 수량 1개당 재고 차감량|Inventory units per booked unit|每个预订单位扣减库存量|予約数量1単位あたりの在庫消費量|Unit persediaan per unit pesanan|Inventario consumido por unidad reservada
성인 기본가 (|Adult base rate (|成人基础价（|大人基本料金（|Tarif dasar dewasa (|Tarifa base de adulto (
아동 예약 허용|Allow children|允许儿童预订|子供の予約を許可|Izinkan anak|Permitir niños
아동 기본가 (|Child base rate (|儿童基础价（|子供基本料金（|Tarif dasar anak (|Tarifa base de niño (
유아 예약 허용|Allow infants|允许婴儿预订|幼児の予約を許可|Izinkan bayi|Permitir bebés
유아 기본가 (|Infant base rate (|婴儿基础价（|幼児基本料金（|Tarif dasar bayi (|Tarifa base de bebé (
수량당 기본가 (|Base rate per unit (|每单位基础价（|数量別基本料金（|Tarif dasar per unit (|Tarifa base por unidad (
최소 성인 수|Minimum adults|最少成人数|最低大人数|Dewasa minimum|Mínimo de adultos
최소 총 인원|Minimum total passengers|最少总人数|最低総人数|Total penumpang minimum|Mínimo total de pasajeros
최대 총 인원|Maximum total passengers|最多总人数|最大総人数|Total penumpang maksimum|Máximo total de pasajeros
아동 최소 나이|Minimum child age|儿童最低年龄|子供の最低年齢|Usia anak minimum|Edad mínima infantil
아동 최대 나이|Maximum child age|儿童最高年龄|子供の最高年齢|Usia anak maksimum|Edad máxima infantil
픽업·미팅 안내|Pickup and meeting instructions|接送与集合说明|送迎・集合案内|Petunjuk penjemputan dan pertemuan|Instrucciones de recogida y encuentro
옵션 설명|Option description|选项说明|オプション説明|Deskripsi opsi|Descripción de la opción
옵션별 예약 마감·취소료|Option booking cutoff and cancellation fees|选项预订截止与取消费用|オプション別予約締切・取消料|Batas pemesanan dan biaya pembatalan opsi|Cierre de reservas y gastos de cancelación por opción
상품 기본 규칙 대신 이 옵션의 규칙 사용|Use these option rules instead of product defaults|使用此选项规则替代商品默认规则|商品標準の代わりにこのオプションの規則を使う|Gunakan aturan opsi ini, bukan aturan bawaan produk|Usar estas reglas en lugar de las predeterminadas del producto
옵션별 예약 입력 항목|Option booking fields|选项预订填写项|オプション別予約入力項目|Kolom pemesanan opsi|Campos de reserva por opción
상품 기본 입력 항목 대신 이 옵션의 설정 사용|Use these option fields instead of product defaults|使用此选项设置替代商品默认填写项|商品標準の代わりにこのオプションの入力設定を使う|Gunakan kolom opsi ini, bukan kolom bawaan produk|Usar estos campos en lugar de los predeterminados del producto
판매할 시간대|Enabled sale time slots|可销售时段|販売する時間帯|Slot waktu yang dijual|Horarios disponibles para venta
 (중지)| (disabled)|（停用）|（停止）| (nonaktif)| (desactivado)
Black-out · 신규 접수 중지|Blackout · stop new bookings|禁售 · 停止新预订|販売停止・新規受付を停止|Blackout · hentikan pemesanan baru|Bloqueo · detener nuevas reservas
빈칸: 공유 재고 한도|Blank: use shared inventory limit|留空：使用共享库存限额|空欄：共有在庫の上限を使用|Kosong: gunakan batas persediaan bersama|Vacío: usar el límite del inventario compartido
빈칸: 옵션 기본가|Blank: use option base rate|留空：使用选项基础价|空欄：オプション基本料金を使用|Kosong: gunakan tarif dasar opsi|Vacío: usar la tarifa base de la opción
공유 재고 설정|Shared inventory settings|共享库存设置|共有在庫設定|Pengaturan persediaan bersama|Configuración de inventario compartido
옵션 요금·판매일 설정|Option rate and sale date settings|选项价格与销售日期设置|オプション料金・販売日設定|Pengaturan tarif dan tanggal penjualan opsi|Tarifas y fechas de venta de la opción
평일|Weekdays|工作日|平日|Hari kerja|Días laborables
적용 시간대|Time slots to apply|应用时段|適用する時間帯|Slot waktu yang diterapkan|Horarios a aplicar
공유 재고 총 수량|Total shared capacity|共享库存总量|共有在庫の総数|Total kapasitas bersama|Capacidad compartida total
성인 일자 요금|Daily adult rate|成人日价|大人日別料金|Tarif harian dewasa|Tarifa diaria de adulto
아동 일자 요금|Daily child rate|儿童日价|子供日別料金|Tarif harian anak|Tarifa diaria de niño
유아 일자 요금|Daily infant rate|婴儿日价|幼児日別料金|Tarif harian bayi|Tarifa diaria de bebé
수량당 일자 요금|Daily per-unit rate|每单位日价|数量別日別料金|Tarif harian per unit|Tarifa diaria por unidad
옵션·시간대별 판매 한도|Sale limit per option and time slot|各选项及时段销售限额|オプション・時間帯別販売上限|Batas penjualan per opsi dan slot|Límite de venta por opción y horario
판매 상태 설정|Set sale status|设置销售状态|販売状態を設定|Atur status penjualan|Configurar estado de venta
운영 메모|Operations note|运营备注|運営メモ|Catatan operasional|Nota de operaciones
공유 총량은 연결된 모든 패키지·옵션이 함께 사용합니다. 시간 공유는 동시에 점유된 최대 수량보다 적게 줄일 수 없습니다.|Linked packages and options share total capacity. For time sharing, capacity cannot be reduced below peak simultaneous usage.|所有关联套餐和选项共用总库存。按时段共享时，总量不得低于最大同时占用量。|関連する全パッケージ・オプションが総在庫を共有します。時間共有では最大同時占有数より少なくできません。|Paket dan opsi terhubung berbagi kapasitas total. Kapasitas berbagi waktu tidak boleh di bawah pemakaian bersamaan tertinggi.|Los paquetes y opciones vinculados comparten la capacidad total. No puede reducirse por debajo del uso simultáneo máximo.
옵션 한도를 비워 적용하면 공유 재고만 따릅니다. 판매 상태를 허용으로 적용하면 해당 날짜·시간대의 판매일을 생성합니다. 공유 재고도 등록해야 예약할 수 있습니다.|A blank option limit uses shared inventory only. Allowing sales creates sale dates for the selected dates and slots. Shared capacity must also be configured.|选项限额留空时仅使用共享库存。允许销售会为所选日期和时段创建销售日。还须设置共享库存才能预订。|オプション上限を空欄にすると共有在庫だけを使います。販売許可で指定日・時間帯の販売日を作成します。予約には共有在庫の登録も必要です。|Batas opsi kosong hanya mengikuti persediaan bersama. Mengizinkan penjualan membuat tanggal jual untuk tanggal dan slot terpilih. Kapasitas bersama juga harus diatur.|Un límite vacío usa solo el inventario compartido. Permitir ventas crea fechas de venta para los días y horarios elegidos. También debe configurarse la capacidad compartida.
변경 내용 미리보기|Preview changes|预览更改|変更をプレビュー|Pratinjau perubahan|Vista previa de cambios
{count}개 적용 예정|Pending changes: {count}|将应用{count}项更改|{count}件の変更予定|{count} perubahan akan diterapkan|Cambios por aplicar: {count}
검토한 {count}개 적용|Apply reviewed changes ({count})|应用已审核的{count}项更改|確認した{count}件を適用|Terapkan {count} perubahan yang ditinjau|Aplicar cambios revisados ({count})
날짜 / 시간대|Date / time slot|日期 / 时段|日付 / 時間帯|Tanggal / slot waktu|Fecha / horario
총 수량|Total capacity|总数量|総数|Total kapasitas|Capacidad total
요금 (성인/아동 또는 수량당)|Rate (adult/child or per unit)|价格（成人/儿童或每单位）|料金（大人・子供または数量別）|Tarif (dewasa/anak atau per unit)|Tarifa (adulto/niño o por unidad)
최대 점유|Peak usage|最大占用量|最大占有数|Pemakaian tertinggi|Uso máximo
판매 한도 / 접수|Sale limit / booked|销售限额 / 已预订|販売上限 / 受付数|Batas penjualan / dipesan|Límite de venta / reservado
기본|Default|默认|標準|Bawaan|Predeterminado
연도|Year|年份|年|Tahun|Año
월 선택|Select month|选择月份|月を選択|Pilih bulan|Seleccionar mes
휴일 색인은 판매 중지 설정을 변경하지 않습니다.|Holiday markers do not change blackout settings.|假日标记不会更改禁售设置。|休日表示によって販売停止設定は変わりません。|Penanda hari libur tidak mengubah pengaturan blackout.|Las marcas de festivos no cambian los bloqueos de venta.
추천 정보를 확인하지 못했습니다. 다시 시도해 주세요.|Referral information could not be verified. Please try again.|无法核实推荐信息，请重试。|紹介情報を確認できませんでした。再試行してください。|Informasi rujukan belum dapat diverifikasi. Silakan coba lagi.|No se pudo verificar la información de referencia. Inténtalo de nuevo.
이 추천 링크는 만료되었거나 사용할 수 없습니다.|This referral link has expired or is unavailable.|此推荐链接已过期或不可用。|この紹介リンクは期限切れか利用できません。|Tautan rujukan ini kedaluwarsa atau tidak tersedia.|Este enlace de referencia ha caducado o no está disponible.
추천 정보 저장을 확인하지 못했습니다. 다시 시도해 주세요.|Referral capture could not be verified. Try again.|无法核实推荐信息，请重试。|紹介情報を確認できませんでした。再試行してください。|Informasi rujukan belum dapat diverifikasi. Coba lagi.|No se pudo verificar la referencia. Inténtalo de nuevo.
제휴자·수수료 그룹 조회|View affiliates and commission groups|查看推广员与佣金组|紹介者・手数料グループの閲覧|Lihat afiliasi dan grup komisi|Consultar afiliados y grupos de comisiones
제휴자·추천·수수료 설정 관리|Manage affiliates, referrals and commission settings|管理推广员、推荐和佣金设置|紹介者・紹介・手数料設定の管理|Kelola afiliasi, rujukan, dan pengaturan komisi|Gestionar afiliados, referencias y comisiones
제휴자·수수료 관리|Affiliate and commission management|推广员与佣金管理|紹介者・手数料管理|Pengelolaan afiliasi dan komisi|Gestión de afiliados y comisiones
예약 상세를 불러오는 중입니다.|Loading booking details.|正在加载预订详情。|予約詳細を読み込み中です。|Memuat detail pemesanan.|Cargando los detalles de la reserva.
예약 상세를 다시 불러와 주세요.|Please reload the booking details.|请重新加载预订详情。|予約詳細を再読み込みしてください。|Muat ulang detail pemesanan.|Vuelve a cargar los detalles de la reserva.
다시 불러오기|Reload|重新加载|再読み込み|Muat ulang|Volver a cargar
주문 전체 재무·배분 원장 열기|Open order finance and allocation ledger|打开订单财务与分配账簿|注文の財務・配分台帳を開く|Buka buku keuangan dan alokasi pesanan|Abrir el libro financiero y de asignación del pedido
휴일 기준 국가|Holiday country|节假日国家|祝日の基準国|Negara hari libur|País de festivos
주말|Weekend|周末|週末|Akhir pekan|Fin de semana
공휴일|Public holiday|公共假日|祝日|Hari libur nasional|Festivo
대체공휴일|Observed holiday|补休日|振替休日|Hari libur pengganti|Festivo observado
조정근무일|Adjusted working day|调休工作日|振替出勤日|Hari kerja pengganti|Día laborable compensatorio
공동휴가|Collective leave|集体休假|一斉休暇|Cuti bersama|Permiso colectivo
기관별 적용|Application varies by organization|按机构适用|組織により適用|Berlaku sesuai instansi|Según la organización
이달의 휴일|Holidays this month|本月假日|今月の祝日|Hari libur bulan ini|Festivos de este mes
전국 공휴일 · 지역 휴일 별도|National holidays · regional holidays vary|全国假日 · 地区假日另计|全国の祝日・地域の休日は別途|Libur nasional · libur daerah berbeda|Festivos nacionales · los regionales varían
잠정 공휴일 · 공식 발표 확인 필요|Provisional holidays · check official announcements|假日暂定 · 请核对官方公告|祝日は暫定・公式発表を確認|Libur sementara · periksa pengumuman resmi|Festivos provisionales · consulte anuncios oficiales
해당 연도 공휴일 자료가 없습니다.|Holiday data is unavailable for this year.|暂无该年度假日资料。|この年の祝日データはありません。|Data hari libur untuk tahun ini belum tersedia.|No hay datos de festivos para este año.
공식 자료|Official source|官方资料|公式資料|Sumber resmi|Fuente oficial
휴일 자료 확인일|Holiday data reviewed|假日资料核查日期|祝日データ確認日|Data libur ditinjau|Datos de festivos revisados
관광지 운영일은 상품 조건을 확인하세요.|Check product conditions for attraction opening days.|景点开放日期请查看商品条件。|観光施設の営業日は商品条件をご確認ください。|Periksa ketentuan produk untuk hari buka tempat wisata.|Consulte las condiciones del producto para los días de apertura.
확인 중|Checking|正在检查|確認中|Memeriksa|Comprobando
이미 저장된 이용 결과입니다. 현재 기록을 표시합니다.|This outcome was already saved. The current record is shown.|此结果已保存，现显示当前记录。|保存済みです。現在の記録を表示します。|Hasil sudah disimpan. Catatan saat ini ditampilkan.|Ya se guardó este resultado. Se muestra el registro actual.
이용 결과를 저장했습니다.|Service outcome saved.|服务结果已保存。|利用結果を保存しました。|Hasil layanan disimpan.|Resultado del servicio guardado.
내부 확인 근거·메모|Internal evidence and notes|内部依据与备注|社内確認の根拠・メモ|Bukti dan catatan internal|Pruebas y notas internas
서비스 완료·No Show 기록|Record completion or no show|记录完成或未到场|利用完了・ノーショーを記録|Catat selesai atau tidak hadir|Registrar servicio completado o no presentado
이용 결과 정정·되돌림|Correct or reset service outcome|更正或重置服务结果|利用結果を訂正・リセット|Koreksi atau atur ulang hasil layanan|Corregir o restablecer resultado
내부 처리 사유·변경 전후|Internal reason and changes|内部理由及变更前后|社内処理理由・変更前後|Alasan internal dan perubahan|Motivo interno y cambios
이전 이용 시각:|Previous service time:|原服务时间：|変更前の利用時刻：|Waktu layanan sebelumnya:|Hora de servicio anterior:
이후 이용 시각:|Updated service time:|更新后的服务时间：|変更後の利用時刻：|Waktu layanan terbaru:|Hora de servicio actualizada:
이전 근거:|Previous evidence:|原依据：|変更前の根拠：|Bukti sebelumnya:|Pruebas anteriores:
이후 근거:|Updated evidence:|更新后的依据：|変更後の根拠：|Bukti terbaru:|Pruebas actualizadas:
이전 메모:|Previous notes:|原备注：|変更前のメモ：|Catatan sebelumnya:|Notas anteriores:
이후 메모:|Updated notes:|更新后的备注：|変更後のメモ：|Catatan terbaru:|Notas actualizadas:
서비스 이용 결과 기록·정정|Record or correct service outcome|记录或更正服务结果|利用結果の記録・訂正|Catat atau koreksi hasil layanan|Registrar o corregir el resultado del servicio
이용 결과|Service outcome|服务结果|利用結果|Hasil layanan|Resultado del servicio
예약된 서비스일|Booked service date|预订服务日期|予約サービス日|Tanggal layanan yang dipesan|Fecha del servicio reservado
· 예약 버전| · Booking version| · 预订版本| ・予約バージョン| · Versi reservasi| · Versión de reserva
/ 이용 기록| / Service revision| ／服务记录版本| ／利用記録| / Revisi layanan| / Revisión del servicio
차| edition|版|版| edisi| edición
미기록으로 되돌리기|Reset to unrecorded|重置为未记录|未記録に戻す|Atur ulang menjadi belum dicatat|Restablecer a sin registrar
실제 결과 날짜 ·|Actual outcome date ·|实际结果日期 ·|実際の結果日 ・|Tanggal hasil sebenarnya ·|Fecha real del resultado ·
실제 결과 시각 ·|Actual outcome time ·|实际结果时间 ·|実際の結果時刻 ・|Waktu hasil sebenarnya ·|Hora real del resultado ·
파트너에게 표시할 안내|Message visible to partner|向合作伙伴显示的说明|パートナーに表示する案内|Pesan yang terlihat oleh mitra|Mensaje visible para el socio
내부 확인 근거|Internal evidence|内部确认依据|社内確認の根拠|Bukti internal|Pruebas internas
내부 메모|Internal notes|内部备注|社内メモ|Catatan internal|Notas internas
기록·정정 사유|Reason for recording or correction|记录或更正理由|記録・訂正理由|Alasan pencatatan atau koreksi|Motivo del registro o corrección
현재 예약·실제 이용 시각·확인 근거 검토 완료|I reviewed the booking, actual service time and evidence.|我已核对预订、实际服务时间及依据。|予約・実際の利用時刻・根拠を確認しました。|Saya meninjau reservasi, waktu layanan, dan bukti.|He revisado la reserva, la hora del servicio y las pruebas.
저장 중|Saving|正在保存|保存中|Menyimpan|Guardando
이용 결과 저장|Save service outcome|保存服务结果|利用結果を保存|Simpan hasil layanan|Guardar resultado del servicio
저장 결과 확인 중|Checking saved result|正在核实保存结果|保存結果を確認中|Memeriksa hasil tersimpan|Comprobando el resultado guardado
같은 요청으로 저장 결과 확인|Check saved result using the same request|使用同一请求核实保存结果|同じリクエストで保存結果を確認|Periksa hasil dengan permintaan yang sama|Comprobar resultado con la misma solicitud
예약 또는 이용 결과가 변경되었습니다. 창을 닫고 최신 내용을 확인해 주세요.|The booking or outcome changed. Close this window and review the latest record.|预订或结果已变更，请关闭窗口并查看最新记录。|予約または結果が変更されました。画面を閉じ、最新記録を確認してください。|Reservasi atau hasil berubah. Tutup jendela dan periksa catatan terbaru.|La reserva o el resultado cambió. Cierre la ventana y revise el registro actual.
가이드·공급사 확인 등 실제 근거를 입력하세요. 이미 기록한 결과의 정정·미기록 되돌림은 이전 기록을 보존합니다. 취소/변경 요청을 처리 중인 예약은 이용 결과를 기록할 수 없습니다.|Enter guide or supplier evidence. Corrections and resets preserve prior records. Outcomes cannot be recorded while a cancellation or change request is open.|请输入导游或供应商确认等依据。更正和重置保留原记录。取消或变更处理中无法记录结果。|ガイド・供給者の確認などの根拠を入力してください。訂正・リセット後も過去の記録を保存します。取消・変更申請中は記録できません。|Masukkan bukti pemandu atau pemasok. Koreksi menyimpan catatan lama. Hasil tidak dapat dicatat saat permintaan perubahan atau pembatalan terbuka.|Introduzca pruebas del guía o proveedor. Las correcciones conservan los registros. No se registran resultados con solicitudes de cambio o cancelación abiertas.
저장 응답을 확인할 수 없습니다. 같은 요청으로 저장 결과를 확인하세요. 이미 기록된 결과를 중복 처리하지 않습니다.|The save response is uncertain. Check with the same request to avoid duplicates.|保存响应不确定，请使用同一请求核实，避免重复记录。|保存の応答を確認できません。重複を避けるため同じリクエストで再確認してください。|Respons penyimpanan belum pasti. Periksa dengan permintaan yang sama untuk menghindari duplikasi.|La respuesta es incierta. Compruebe con la misma solicitud para evitar duplicados.
저장 결과를 확인할 때까지 입력을 유지합니다. 자동 조회에 새 결과가 보여도 같은 요청으로 응답을 복구할 수 있습니다.|Inputs stay locked until the saved result is confirmed. The same request can recover the response after a refresh.|核实保存结果前输入保持锁定。刷新后仍可用同一请求恢复响应。|保存結果を確認するまで入力を保持します。更新後も同じリクエストで応答を復元できます。|Input tetap terkunci sampai hasil dikonfirmasi. Permintaan yang sama memulihkan respons setelah pemuatan ulang.|Los datos siguen bloqueados hasta confirmar el guardado. La misma solicitud recupera la respuesta tras actualizar.
날짜 선택 달력 열기|Open date calendar|打开日期日历|日付カレンダーを開く|Buka kalender tanggal|Abrir calendario de fechas
날짜 선택|Choose a date|选择日期|日付を選択|Pilih tanggal|Elegir fecha
이전 달|Previous month|上个月|前の月|Bulan sebelumnya|Mes anterior
다음 달|Next month|下个月|次の月|Bulan berikutnya|Mes siguiente
오늘|Today|今天|今日|Hari ini|Hoy
날짜 지우기|Clear date|清除日期|日付をクリア|Hapus tanggal|Borrar fecha
날짜를 선택해 주세요.|Please choose a date.|请选择日期。|日付を選択してください。|Pilih tanggal.|Elija una fecha.
날짜를 YYYY-MM-DD 형식으로 입력해 주세요.|Enter a valid date in YYYY-MM-DD format.|请输入有效日期，格式为YYYY-MM-DD。|YYYY-MM-DD形式で有効な日付を入力してください。|Masukkan tanggal valid dalam format YYYY-MM-DD.|Introduzca una fecha válida en formato YYYY-MM-DD.
선택 가능한 날짜 범위를 확인해 주세요.|Choose a date within the allowed range.|请选择允许范围内的日期。|選択可能な範囲の日付を指定してください。|Pilih tanggal dalam rentang yang diizinkan.|Elija una fecha dentro del intervalo permitido.
수동 정산 상태|Recorded settlement status|手动结算状态|手動精算の状態|Status penyelesaian tercatat|Estado de liquidación registrado
미정산 기록|Recorded as unsettled|记录为未结算|未精算の記録|Tercatat belum diselesaikan|Registrado como pendiente
정산 완료 기록|Recorded as settled|记录为已结算|精算完了の記録|Tercatat telah diselesaikan|Registrado como liquidado
수동 정산|Recorded settlement|手动结算|手動精算|Penyelesaian tercatat|Liquidación registrada
완료 기록|Recorded as complete|已完成记录|完了記録|Tercatat selesai|Registrado como completado
미정산|Unsettled|未结算|未精算|Belum diselesaikan|Pendiente de liquidación
· 재검토 필요| · Review required| · 需要复核| ・再確認が必要| · Perlu ditinjau| · Requiere revisión
Agent 재무 원장에서 정정|Reverse in the agent finance ledger|在代理财务账簿中冲销|代理店の財務元帳で訂正|Balikkan di buku besar keuangan agen|Anular en el libro financiero de la agencia
실제 처리 시각(선택)|Actual processing time (optional)|实际处理时间（可选）|実際の処理時刻（任意）|Waktu pemrosesan sebenarnya (opsional)|Hora real de procesamiento (opcional)
처리 시간대|Processing time zone|处理时区|処理タイムゾーン|Zona waktu pemrosesan|Zona horaria del procesamiento
정호여행사 내부 직원 계정입니다.|This is a Jung Ho Travel staff account.|这是正浩旅行社内部员工账户。|正浩旅行社の社内スタッフアカウントです。|Ini akun staf Jung Ho Travel.|Esta es una cuenta del personal de Jung Ho Travel.
상품 화면에서 예약을 접수할 수 있습니다.|You can submit bookings from the product page.|您可以在商品页面提交预订。|商品画面から予約を申し込めます。|Anda dapat mengajukan reservasi dari halaman produk.|Puede enviar reservas desde la página del producto.
현재 역할에는 내부 예약 접수 권한이 없습니다.|Your current role cannot submit internal bookings.|当前角色无权提交内部预订。|現在の役割では社内予約を申し込めません。|Peran Anda tidak dapat mengajukan reservasi internal.|Su rol no permite enviar reservas internas.
배정된 운영 업무 열기|Open assigned operations|打开已分配的运营任务|割り当てられた運営業務を開く|Buka tugas operasional|Abrir tareas operativas asignadas
초대 링크를 선택해 복사해 주세요.|Select and copy the invitation link.|请选择并复制邀请链接。|招待リンクを選択してコピーしてください。|Pilih dan salin tautan undangan.|Seleccione y copie el enlace de invitación.
처리|Action|处理|処理|Tindakan|Acción
미기록|Unrecorded|未记录|未記録|Belum dicatat|Sin registrar
예약 변경 검토|Review booking change|审核预订变更|予約変更を確認|Tinjau perubahan reservasi|Revisar cambio de reserva
파트너에게 변경 제안|Propose changes to partner|向合作伙伴提出变更|パートナーに変更を提案|Ajukan perubahan kepada mitra|Proponer cambios al socio
예약이 다른 작업으로 변경되었습니다. 창을 닫고 최신 내용으로 다시 검토해 주세요.|Another action changed this booking. Close this window and review the latest details.|预订已变更，请关闭窗口并查看最新内容。|予約が変更されました。画面を閉じ、最新内容を確認してください。|Reservasi berubah. Tutup jendela dan periksa rincian terbaru.|La reserva ha cambiado. Cierre la ventana y revise los datos actuales.
변경 가능한 상품을 불러오고 있습니다.|Loading products available for this change.|正在加载可变更的商品。|変更可能な商品を読み込み中です。|Memuat produk yang tersedia untuk perubahan.|Cargando productos disponibles para este cambio.
기존 상품 · 판매 상태 확인 필요|Original product · review availability|原商品 · 需核查销售状态|元の商品・販売状態の確認が必要|Produk lama · tinjau ketersediaan|Producto original · revisar disponibilidad
합의한 KRW 총액으로 조정|Adjust to an agreed KRW total|调整为商定的韩元总额|合意したKRW合計額に調整|Sesuaikan ke total KRW yang disepakati|Ajustar al total en KRW acordado
비워 두면 현재 요금·할인·환율을 사용합니다. 입력하면 자동 계산액과 조정 사유를 따로 보존합니다.|Leave blank to use current prices, discounts and exchange rates. An override preserves the calculated amount and adjustment reason.|留空则使用当前价格、折扣及汇率。手动调整会保留自动计算金额及理由。|空欄では現在の料金・割引・為替を使用します。指定時は自動計算額と調整理由を保存します。|Kosongkan untuk memakai harga, diskon, dan kurs saat ini. Penyesuaian menyimpan hasil perhitungan dan alasannya.|Déjelo vacío para usar precios, descuentos y cambio actuales. El ajuste conserva el importe calculado y su motivo.
합의 총액 (KRW)|Agreed total (KRW)|商定总额（KRW）|合意合計額（KRW）|Total disepakati (KRW)|Total acordado (KRW)
명 · 수량| people · Quantity|人 · 数量|名 ・数量| orang · Jumlah| personas · Cantidad
견적 만료:|Quote expires:|报价到期时间：|見積もり期限：|Penawaran berakhir:|El presupuesto vence:
자동 계산|Calculated amount|自动计算金额|自動計算額|Jumlah terhitung|Importe calculado
→ 합의 금액| → Agreed amount| → 商定金额| → 合意金額| → Jumlah disepakati| → Importe acordado
변경 사유 · 파트너 공개|Change reason · visible to partner|变更理由 · 向合作伙伴公开|変更理由・パートナー公開|Alasan perubahan · terlihat oleh mitra|Motivo del cambio · visible para el socio
공급사 결과와 제안할 변경 조건·차액을 검토했습니다.|I reviewed the supplier response, proposed changes and price difference.|我已核对供应商结果、变更条件及差额。|供給者の結果・変更条件・差額を確認しました。|Saya meninjau respons pemasok, usulan perubahan, dan selisih harga.|He revisado la respuesta del proveedor, los cambios y la diferencia de precio.
공급사·파트너 확인, 차액, 재고, 여행자 정보를 검토했습니다.|I reviewed supplier and partner confirmations, price difference, stock and traveler details.|我已核对双方确认、差额、库存及旅客信息。|供給者とパートナーの確認・差額・在庫・旅行者情報を確認しました。|Saya meninjau konfirmasi, selisih harga, stok, dan data wisatawan.|He revisado las confirmaciones, la diferencia, las existencias y los viajeros.
제안은 최대 24시간 또는 예약 마감까지 유효합니다. 파트너 동의 후 OP가 최종 적용하기 전까지 원예약과 재고를 유지합니다.|The proposal is valid for up to 24 hours or the booking cutoff. The original booking and stock remain until operations applies the accepted proposal.|提案有效期最长24小时或截至预订截止时间。同意后，在操作员最终应用前保留原预订及库存。|提案は最長24時間または予約締切まで有効です。担当者が最終適用するまで元の予約・在庫を維持します。|Usulan berlaku hingga 24 jam atau batas pemesanan. Reservasi dan stok awal tetap sampai operator menerapkan usulan yang disetujui.|La propuesta es válida hasta 24 horas o el cierre de reservas. La reserva y el stock se conservan hasta la aplicación por operaciones.
최종 적용은 기존 재고를 새 조건으로 교체하고 확정 예약의 PDF를 새 버전으로 발급합니다. 배정은 재검토 초안이 되며 실제 공급사 변경·알림·수납·환급은 별도로 처리합니다.|Applying replaces inventory with the new selection and reissues confirmed booking PDFs. Assignments return to review. Supplier changes, notifications, payments and refunds are handled separately.|应用后按新条件更换库存并重发已确认预订的PDF。分配转为待审核。供应商变更、通知、收款及退款另行处理。|新条件の在庫に置き換え、確定予約のPDFを再発行します。手配は再確認用の下書きに戻ります。供給者変更・通知・入金・返金は別途処理します。|Penerapan mengganti stok dan menerbitkan ulang PDF. Penugasan ditinjau ulang. Perubahan pemasok, pemberitahuan, pembayaran, dan pengembalian diproses terpisah.|Se sustituye el stock y se reemiten los PDF confirmados. Las asignaciones vuelven a revisión. Los cambios al proveedor, avisos, cobros y reembolsos se gestionan por separado.
최종 적용에는 예약 변경과 정산 편집 권한이 모두 필요합니다.|Applying requires booking-change and finance-edit permissions.|应用需要预订变更和结算编辑权限。|適用には予約変更と精算編集の権限が必要です。|Penerapan memerlukan izin perubahan reservasi dan keuangan.|Se requieren permisos de cambio de reservas y edición financiera.
변경 조건 제안 보내기|Send change proposal|发送变更提案|変更条件の提案を送信|Kirim usulan perubahan|Enviar propuesta de cambio
조건 다시 선택|Choose conditions again|重新选择条件|条件を選び直す|Pilih ulang ketentuan|Volver a elegir condiciones
열린 변경·취소 요청을 먼저 처리한 뒤 직접 변경을 검토해 주세요.|Resolve open change or cancellation requests first.|请先处理未完成的变更或取消申请。|未処理の変更・取消申請を先に処理してください。|Selesaikan permintaan perubahan atau pembatalan terbuka terlebih dahulu.|Resuelva primero las solicitudes de cambio o cancelación abiertas.
기록된 예약 변경이 없습니다.|No recorded booking changes.|暂无预订变更记录。|予約変更の記録はありません。|Belum ada perubahan reservasi tercatat.|No hay cambios de reserva registrados.
PDF 발급 재시도 · 원장 금액 변경 없음|Retry PDF issue · ledger amounts unchanged|重试签发PDF · 不更改账簿金额|PDF発行を再試行・元帳金額は変更なし|Coba ulang PDF · jumlah buku besar tetap|Reintentar PDF · importes sin cambios
재시도 사유|Reason for retry|重试理由|再試行の理由|Alasan mencoba ulang|Motivo del reintento
원장과 참조 인보이스를 확인했습니다.|I reviewed the ledger and referenced invoice.|我已核对账簿及参考发票。|元帳と参照請求書を確認しました。|Saya memeriksa buku besar dan faktur rujukan.|He revisado el libro y la factura de referencia.
발급 재시도 사유와 검토를 확인해 주세요.|Enter a retry reason and confirm your review.|请输入重试理由并确认已核查。|再試行の理由を入力し、確認してください。|Masukkan alasan dan konfirmasi tinjauan.|Introduzca el motivo y confirme su revisión.
기록 결과가 불확실합니다. 입력을 바꾸지 않고 같은 요청으로 결과를 다시 확인합니다. 새 기록을 만들지 마세요.|The result is uncertain. Retry the same request without changing the inputs. Do not create another record.|结果不确定。请保留输入并重试同一请求，不要创建新记录。|結果が不明です。入力を変更せず同じリクエストで再確認し、新規記録を作らないでください。|Hasil belum pasti. Ulangi permintaan yang sama tanpa mengubah input. Jangan buat catatan baru.|El resultado es incierto. Reintente la misma solicitud sin modificar los datos. No cree otro registro.
저장된 내역 다시 조회|Reload saved records|重新查询已保存记录|保存済みの記録を再取得|Muat ulang catatan tersimpan|Volver a cargar registros guardados
기록 결과 다시 확인|Check recorded result again|再次核实记录结果|記録結果を再確認|Periksa ulang hasil pencatatan|Comprobar de nuevo el resultado
검토 내용 기록|Save reviewed record|保存审核记录|確認内容を記録|Simpan catatan yang ditinjau|Guardar registro revisado
이 역할에는 문서 조회 권한이 없습니다.|Your role cannot access documents.|当前角色无权查看文档。|この役割には書類の閲覧権限がありません。|Peran Anda tidak dapat mengakses dokumen.|Su rol no permite acceder a documentos.

운영 관리|Operations|运营管理|運営管理|Operasional|Operaciones
예약을 한눈에, 다음 업무를 명확하게.|See bookings and plan the next step.|一览预订，明确下一步工作。|予約を一覧し、次の業務を明確に。|Lihat reservasi dan rencanakan langkah berikutnya.|Consulte las reservas y planifique el siguiente paso.
프론트에서 접수된 예약을 같은 예약번호와 금액으로 확인하세요.|Review submitted bookings with the same reference and amount.|使用相同的预订编号和金额查看已提交的预订。|同じ予約番号と金額で、受け付けた予約を確認できます。|Tinjau reservasi yang diterima dengan referensi dan jumlah yang sama.|Revise las reservas recibidas con la misma referencia y el mismo importe.
조회된 예약 기준|Based on displayed bookings|以显示的预订为准|表示中の予約に基づく|Berdasarkan reservasi yang ditampilkan|Según las reservas mostradas
확정 예약 금액|Confirmed booking amount|已确认预订金额|確定予約金額|Jumlah reservasi terkonfirmasi|Importe de reservas confirmadas
결제·정산과 별도|Separate from payments and settlements|与付款及结算分开|支払・精算とは別集計|Terpisah dari pembayaran dan penyelesaian|Separado de pagos y liquidaciones
상담 인계 접수|Support handoffs|客服转接记录|問い合わせ引き継ぎ|Pengalihan dukungan|Derivaciones de soporte
아직 접수된 예약이 없습니다|No bookings have been received yet|尚未收到预订|まだ予約がありません|Belum ada reservasi yang diterima|Aún no se han recibido reservas
파트너 화면에서 상품을 선택해 예약을 접수하면 여기에 표시됩니다.|Bookings submitted from the partner portal will appear here.|从合作伙伴门户提交的预订将显示在此处。|パートナーポータルから申し込んだ予約がここに表示されます。|Reservasi yang dikirim dari portal mitra akan muncul di sini.|Las reservas enviadas desde el portal de socios aparecerán aquí.
접수 정보와 운영 준비 상태를 확인합니다.|Review booking details and operational readiness.|查看预订信息和运营准备状态。|受付情報と運営準備状況を確認できます。|Tinjau detail reservasi dan kesiapan operasional.|Revise los datos de la reserva y el estado de preparación operativa.
상품 종류를 확인해 주세요.|Check the product type.|请检查产品类型。|商品タイプを確認してください。|Periksa jenis produk.|Revise el tipo de producto.
대한민국|South Korea|韩国|韓国|Korea Selatan|Corea del Sur
태국|Thailand|泰国|タイ|Thailand|Tailandia
말레이시아|Malaysia|马来西亚|マレーシア|Malaysia|Malasia
방콕|Bangkok|曼谷|バンコク|Bangkok|Bangkok
쿠알라룸푸르|Kuala Lumpur|吉隆坡|クアラルンプール|Kuala Lumpur|Kuala Lumpur
`;
