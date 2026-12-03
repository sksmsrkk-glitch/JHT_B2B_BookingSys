import type {Locale} from './i18n-data';
const rows=String.raw`
title|판매 채널·외부 SKU|Sales channels and external SKUs|销售渠道与外部SKU|販売チャネル・外部SKU|Saluran penjualan dan SKU eksternal|Canales de venta y SKU externos
intro|판매처의 상품·SKU를 JHT 상품, 패키지, 옵션과 시간대에 연결합니다.|Map seller product and SKU identities to JHT products, packages, options and time slots.|将销售方商品和SKU标识关联至JHT商品、套餐、选项与时段。|販売元の商品・SKUをJHTの商品・パッケージ・オプション・時間帯に関連付けます。|Hubungkan identitas produk dan SKU penjual ke produk, paket, opsi, dan slot waktu JHT.|Vincule productos y SKU del vendedor con productos, paquetes, opciones y franjas de JHT.
transport|외부 주문 수신 미연결. 유효한 매핑만으로 외부 주문이 접수되지는 않습니다.|External order reception is not connected. A valid mapping alone does not receive external orders.|尚未连接外部订单接收。有效映射本身不会接收外部订单。|外部注文の受信は未接続です。有効なマッピングだけでは外部注文を受信しません。|Penerimaan pesanan eksternal belum terhubung. Pemetaan yang valid saja tidak menerima pesanan eksternal.|La recepción de pedidos externos no está conectada. Una asignación válida no recibe pedidos externos por sí sola.
channels|판매 채널|Sales channels|销售渠道|販売チャネル|Saluran penjualan|Canales de venta
mappings|SKU 연결|SKU mappings|SKU映射|SKUマッピング|Pemetaan SKU|Asignaciones de SKU
newChannel|판매 채널 추가|Add sales channel|添加销售渠道|販売チャネルを追加|Tambah saluran penjualan|Añadir canal de venta
newMapping|SKU 연결 추가|Add SKU mapping|添加SKU映射|SKUマッピングを追加|Tambah pemetaan SKU|Añadir asignación de SKU
agency|연결 여행사|Linked agency|关联旅行社|関連旅行会社|Agen terkait|Agencia vinculada
code|채널 코드|Channel code|渠道代码|チャネルコード|Kode saluran|Código del canal
name|이름|Name|名称|名前|Nama|Nombre
protocol|참고 인터페이스 규격|Reference interface specification|参考接口规范|参照インターフェース仕様|Spesifikasi antarmuka acuan|Especificación de interfaz de referencia
UNVERIFIED|미확인|Unverified|未验证|未確認|Belum diverifikasi|Sin verificar
BOOKINGMETA_V23|BookingMeta v2.3 문서 기준|BookingMeta v2.3 document reference|参考BookingMeta v2.3文档|BookingMeta v2.3文書を参照|Acuan dokumen BookingMeta v2.3|Referencia documental BookingMeta v2.3
externalProductId|외부 상품 ID (선택)|External product ID (optional)|外部商品ID（可选）|外部商品ID（任意）|ID produk eksternal (opsional)|ID de producto externo (opcional)
externalSkuId|외부 SKU ID|External SKU ID|外部SKU ID|外部SKU ID|ID SKU eksternal|ID de SKU externo
label|연결 이름|Mapping name|映射名称|マッピング名|Nama pemetaan|Nombre de la asignación
productId|JHT 상품|JHT product|JHT商品|JHT商品|Produk JHT|Producto JHT
packageId|패키지|Package|套餐|パッケージ|Paket|Paquete
optionId|옵션|Option|选项|オプション|Opsi|Opción
slotId|시간대|Time slot|时段|時間帯|Slot waktu|Franja horaria
fareId|요금 구분 (선택)|Fare category (optional)|票价类别（可选）|料金区分（任意）|Kategori tarif (opsional)|Categoría de tarifa (opcional)
target|JHT 연결 대상|JHT target|JHT关联目标|JHTの関連付け先|Tujuan JHT|Destino JHT
base|기본 상품|Base product|基础商品|基本商品|Produk dasar|Producto base
allFares|예약 시 요금 구분 선택|Select fare categories when booking|预订时选择票价类别|予約時に料金区分を選択|Pilih kategori tarif saat memesan|Elegir categorías de tarifa al reservar
identity|여행사·채널 코드와 외부 상품·SKU ID는 생성 후 변경할 수 없습니다.|Agency, channel code and external product/SKU identities cannot change after creation.|创建后不能更改旅行社、渠道代码及外部商品/SKU标识。|作成後は旅行会社・チャネルコード・外部商品/SKUの識別子を変更できません。|Agen, kode saluran, dan identitas produk/SKU eksternal tidak dapat diubah setelah dibuat.|La agencia, el código del canal y los ID externos de producto/SKU no se pueden cambiar tras su creación.
status|상태|Status|状态|状態|Status|Estado
ACTIVE|사용 중|Active|启用|有効|Aktif|Activo
INACTIVE|중지|Inactive|停用|無効|Nonaktif|Inactivo
APPROVED|승인|Approved|已批准|承認済み|Disetujui|Aprobado
DRAFT|초안|Draft|草稿|下書き|Draf|Borrador
PUBLISHED|판매 중|Published|已发布|公開中|Dipublikasikan|Publicado
ARCHIVED|보관|Archived|已归档|保管済み|Diarsipkan|Archivado
all|전체|All|全部|すべて|Semua|Todos
search|검색|Search|搜索|検索|Cari|Buscar
loading|불러오는 중…|Loading…|正在加载…|読み込み中…|Memuat…|Cargando…
empty|조회 결과가 없습니다.|No results.|无结果。|該当する結果はありません。|Tidak ada hasil.|No hay resultados.
choose|선택해 주세요|Select an item|请选择|選択してください|Pilih item|Seleccione un elemento
refresh|새로고침|Refresh|刷新|更新|Muat ulang|Actualizar
edit|편집|Edit|编辑|編集|Edit|Editar
close|닫기|Close|关闭|閉じる|Tutup|Cerrar
history|변경 이력|Change history|变更记录|変更履歴|Riwayat perubahan|Historial de cambios
inspect|연결 검증|Validate mapping|验证映射|マッピング検証|Validasi pemetaan|Validar asignación
more|다음 페이지|Next page|下一页|次のページ|Halaman berikutnya|Página siguiente
first|처음 페이지|First page|首页|最初のページ|Halaman pertama|Primera página
total|전체 건수|Total records|总记录数|総件数|Total catatan|Total de registros
preview|변경 내용 검토|Review changes|审核变更|変更内容を確認|Tinjau perubahan|Revisar cambios
before|변경 전|Before|变更前|変更前|Sebelum|Antes
after|변경 후|After|变更后|変更後|Sesudah|Después
reviewed|연결 대상과 변경 내용을 확인했습니다.|I checked the target and changes.|我已核对关联目标与变更。|関連付け先と変更内容を確認しました。|Saya telah memeriksa tujuan dan perubahan.|He revisado el destino y los cambios.
reason|변경 사유|Reason for change|变更原因|変更理由|Alasan perubahan|Motivo del cambio
save|검토한 연결 저장|Save reviewed mapping|保存已审核映射|確認した関連付けを保存|Simpan pemetaan yang ditinjau|Guardar asignación revisada
revision|버전|Revision|版本|版|Revisi|Revisión
actor|처리자|Recorded by|操作人|記録者|Dicatat oleh|Registrado por
date|처리 일시|Recorded at|记录时间|記録日時|Waktu pencatatan|Fecha de registro
permissionRead|판매 채널·외부 SKU 연결 조회|View sales channels and external SKU mappings|查看销售渠道与外部SKU映射|販売チャネル・外部SKUマッピングの閲覧|Lihat saluran dan pemetaan SKU eksternal|Ver canales y asignaciones de SKU externos
permissionWrite|판매 채널·외부 SKU 연결 관리|Manage sales channels and external SKU mappings|管理销售渠道与外部SKU映射|販売チャネル・外部SKUマッピングの管理|Kelola saluran dan pemetaan SKU eksternal|Gestionar canales y asignaciones de SKU externos
CM_INPUT|입력 형식과 필수 선택 항목을 확인해 주세요.|Check input formats and required selections.|请检查输入格式和必选项。|入力形式と必須選択項目を確認してください。|Periksa format masukan dan pilihan wajib.|Revise los formatos y las selecciones obligatorias.
CM_SESSION|로그인 계정이 변경되었습니다. 새로고침해 주세요.|Your signed-in account changed. Refresh the page.|登录账户已变更，请刷新页面。|ログインアカウントが変更されました。更新してください。|Akun masuk berubah. Muat ulang halaman.|Su cuenta ha cambiado. Actualice la página.
CM_SCOPE|조회·수정 권한을 다시 확인해 주세요.|Check your read and edit permissions.|请检查查看和编辑权限。|閲覧・編集権限を確認してください。|Periksa izin lihat dan edit Anda.|Revise sus permisos de consulta y edición.
CM_UNAVAILABLE|연결 정보를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.|Mapping data is unavailable. Try again shortly.|暂时无法读取映射数据，请稍后重试。|マッピング情報を取得できません。後でもう一度お試しください。|Data pemetaan tidak tersedia. Coba lagi sebentar.|Los datos de asignación no están disponibles. Reinténtelo en breve.
CM_CHANGED|데이터나 권한이 변경되었습니다. 최신 내용을 다시 검토해 주세요.|Data or permissions changed. Review the latest values.|数据或权限已变更，请重新审核最新内容。|データまたは権限が変更されました。最新の内容を確認してください。|Data atau izin berubah. Tinjau nilai terbaru.|Los datos o permisos han cambiado. Revise los valores actuales.
CM_REVIEW|변경 내용을 검토하고 사유를 두 글자 이상 입력해 주세요.|Review the change and enter a reason of at least two characters.|请审核变更并填写至少两个字符的原因。|変更内容を確認し、理由を2文字以上で入力してください。|Tinjau perubahan dan isi alasan minimal dua karakter.|Revise el cambio e indique un motivo de al menos dos caracteres.
CM_KEY|같은 요청 번호의 내용이 다릅니다. 최신 이력을 확인해 주세요.|This request ID has different content. Check the latest history.|同一请求ID的内容不同，请查看最新记录。|同じリクエストIDの内容が異なります。最新履歴を確認してください。|Isi ID permintaan ini berbeda. Periksa riwayat terbaru.|Este ID de solicitud tiene otro contenido. Revise el historial.
CM_DUPLICATE|같은 여행사 채널 코드 또는 외부 상품·SKU 연결이 이미 있습니다.|This agency channel code or external product/SKU mapping already exists.|该旅行社渠道代码或外部商品/SKU映射已存在。|同じ旅行会社のチャネルコード、または外部商品・SKUの関連付けが存在します。|Kode saluran agen atau pemetaan produk/SKU eksternal ini sudah ada.|Ya existe este código de canal de agencia o asignación externa de producto/SKU.
CM_IDENTITY|기존 연결의 식별자는 변경할 수 없습니다.|Existing mapping identities cannot change.|不能更改现有映射标识。|既存マッピングの識別子は変更できません。|Identitas pemetaan yang ada tidak dapat diubah.|No se pueden cambiar los identificadores existentes.
CM_AMBIGUOUS|같은 SKU가 여러 외부 상품에 있습니다. 외부 상품 ID를 지정해 주세요.|This SKU occurs under several external products. Specify the external product ID.|多个外部商品使用相同SKU，请指定外部商品ID。|同じSKUが複数の外部商品に存在します。外部商品IDを指定してください。|SKU ini ada pada beberapa produk eksternal. Tentukan ID produknya.|Este SKU aparece en varios productos externos. Indique el ID del producto externo.
CM_NOT_FOUND|일치하는 연결이 없습니다.|No matching mapping.|未找到匹配映射。|一致するマッピングがありません。|Tidak ada pemetaan yang cocok.|No existe una asignación coincidente.
CM_TARGET|연결 대상 상품·패키지·옵션·시간대·요금 구분을 다시 선택해 주세요.|Reselect the target product, package, option, time slot and fare category.|请重新选择目标商品、套餐、选项、时段和票价类别。|商品・パッケージ・オプション・時間帯・料金区分を選び直してください。|Pilih ulang produk, paket, opsi, slot waktu, dan kategori tarif.|Vuelva a elegir producto, paquete, opción, franja y categoría de tarifa.
CM_CHANNEL_INACTIVE|판매 채널이 중지되었거나 없습니다.|The sales channel is inactive or missing.|销售渠道已停用或不存在。|販売チャネルが無効または存在しません。|Saluran penjualan nonaktif atau tidak ada.|El canal está inactivo o no existe.
CM_AGENCY|연결 여행사가 승인 상태가 아닙니다.|The linked agency is not approved.|关联旅行社尚未获批。|関連旅行会社が承認されていません。|Agen terkait belum disetujui.|La agencia vinculada no está aprobada.
CM_MAPPING_INACTIVE|SKU 연결이 중지되었습니다.|The SKU mapping is inactive.|SKU映射已停用。|SKUマッピングが無効です。|Pemetaan SKU nonaktif.|La asignación del SKU está inactiva.
CM_NOT_SELLING|연결 대상이 현재 판매 중이 아닙니다.|The target is not currently on sale.|关联目标当前未销售。|関連付け先は現在販売されていません。|Tujuan saat ini tidak dijual.|El destino no está actualmente a la venta.
CM_SALES_BLOCKED|연결 여행사에 이 상품을 판매할 수 없습니다.|This product is not available to the linked agency.|此商品不向关联旅行社销售。|この商品は関連旅行会社に販売できません。|Produk ini tidak tersedia untuk agen terkait.|Este producto no está disponible para la agencia vinculada.
CM_VALID|연결 유효|Mapping valid|映射有效|マッピング有効|Pemetaan valid|Asignación válida
`;
const languages:Locale[]=['ko','en','zh-CN','ja','id','es'];
const messages=new Map(rows.trim().split('\n').map(line=>{const [key,...values]=line.split('|');return[key,values] as const}));
export function channelSkuText(locale:Locale,key:string){const values=messages.get(key);return values?.[languages.indexOf(locale)]??values?.[1]??key;}
export const channelSkuMessageKeys=[...messages.keys()];
