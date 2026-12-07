import {financialLocaleRows} from './financial-panel-messages';
import {fareProblem,fareStandardTerm} from './fare-presentation';
import {productSectionProblem} from './product-section-messages';
import {referenceNumberErrorRows} from './reference-number-messages';
import {vehicleMessageKeys,vehicleText}from'./transfer-vehicle-messages';
import {externalPermissionRows} from './external-permission-messages';
import {transferErrorRows} from './transfer-error-messages';
import {areaBookingProblem} from './service-area-errors';
import {operationsLocaleRows} from './operations-messages';
import {resourceLocaleRows} from './resource-messages';
import {addonLocaleRows} from './addon-messages';
import {couponLocaleRows} from './coupon-messages';
import {affiliateLocaleRows} from './affiliate-messages';
import {extraLocaleRows} from './i18n-extra';
import {exportLocaleRows} from './export-messages';
import {ticketLocaleRows} from './ticket-messages';
import {supplierFileLocaleRows} from './supplier-order-file-messages';
import {agencyPriceLocaleRows} from './agency-pricing-messages';
export const locales=[{id:'ko',name:'한국어'},{id:'en',name:'English'},{id:'zh-CN',name:'中文'},{id:'ja',name:'日本語'},{id:'id',name:'Bahasa Indonesia'},{id:'es',name:'Español'}] as const;
export type Locale=typeof locales[number]['id'];
export const isLocale=(v:string):v is Locale=>locales.some(l=>l.id===v);
// Columns: Korean source, English, Simplified Chinese, Japanese, Indonesian, Spanish.
const rows=String.raw`
패키지 픽업 설정을 확인해 주세요.|Check the package pick-up settings.|请检查套餐接送设置。|パッケージの送迎設定を確認してください。|Periksa pengaturan penjemputan paket.|Revisa la configuración de recogida del paquete.
기본 현지 픽업 시간은 HH:mm 형식으로 입력해 주세요.|Use HH:mm for the default local pick-up time.|请使用HH:mm格式输入默认当地接客时间。|既定の現地お迎え時刻はHH:mm形式で入力してください。|Gunakan format HH:mm untuk waktu jemput lokal standar.|Usa HH:mm para la hora local de recogida por defecto.
픽업·샌딩 호텔 정보를 확인해 주세요.|Check the pick-up and drop-off hotel information.|请检查接送酒店信息。|送迎先のホテル情報を確認してください。|Periksa informasi hotel penjemputan dan pengantaran.|Revisa los datos de los hoteles de recogida y destino.
패키지 서비스 언어|Package service language|套餐服务语言|パッケージのサービス言語|Bahasa layanan paket|Idioma del servicio del paquete
패키지 이용 시간|Package duration|套餐时长|パッケージ所要時間|Durasi paket|Duración del paquete
패키지 서비스 범위|Package service range|套餐服务范围|パッケージのサービス範囲|Cakupan layanan paket|Cobertura del servicio del paquete
패키지 서비스 상세의 형식을 확인해 주세요.|Check the package service details format.|请检查套餐服务详情格式。|パッケージのサービス詳細の形式を確認してください。|Periksa format detail layanan paket.|Revisa el formato de los detalles del servicio del paquete.
패키지 서비스 언어를 확인해 주세요.|Check the package service language.|请检查套餐服务语言。|パッケージのサービス言語を確認してください。|Periksa bahasa layanan paket.|Revisa el idioma del servicio del paquete.
패키지 이용 시간은 1 이상의 안전한 정수와 일·시간·분 단위로 입력해 주세요.|Enter the package duration as a positive safe integer with a day, hour or minute unit.|请输入套餐时长，数值须为大于零的安全整数，单位为天、小时或分钟。|所要時間は1以上の安全な整数と日・時間・分の単位で入力してください。|Masukkan durasi paket sebagai bilangan bulat positif yang aman dengan satuan hari, jam, atau menit.|Introduce la duración del paquete como entero positivo seguro con unidad de día, hora o minuto.
패키지 서비스 범위는 시내 또는 시외를 선택해 주세요.|Select a citywide or out-of-town package service range.|请选择市内或市外套餐服务范围。|パッケージのサービス範囲は市内または市外を選択してください。|Pilih cakupan layanan paket dalam atau luar kota.|Selecciona la cobertura del paquete dentro o fuera de la ciudad.
이용 결과 미기록|Service outcome unrecorded|尚未记录服务结果|利用結果未記録|Hasil layanan belum dicatat|Resultado del servicio sin registrar
서비스 이용 완료|Service completed|服务已完成|サービス利用完了|Layanan selesai|Servicio completado
No Show · 미이용|No show · service not used|未到场·未使用服务|ノーショー・未利用|Tidak hadir · layanan tidak digunakan|No presentado · servicio no utilizado
서비스 이용 결과|Service outcome|服务结果|サービス利用結果|Hasil layanan|Resultado del servicio
이용 기록 재검토|Service record needs review|服务记录待复核|利用記録の再確認が必要|Catatan layanan perlu ditinjau|El registro del servicio requiere revisión
이용 결과 새로고침|Refresh service outcome|刷新服务结果|利用結果を更新|Muat ulang hasil layanan|Actualizar resultado del servicio
이용 결과는 예약 상태와 함께 표시됩니다. 청구·수납·재고는 이용 기록으로 변경되지 않습니다.|The service outcome is shown with the booking status. Recording it does not change charges, payments or inventory.|服务结果与预订状态一同显示。记录结果不会更改费用、收款或库存。|利用結果は予約状態とともに表示されます。結果の記録によって請求・入金・在庫は変更されません。|Hasil layanan ditampilkan bersama status pemesanan. Pencatatan tidak mengubah tagihan, pembayaran, atau persediaan.|El resultado se muestra junto al estado de la reserva. Registrarlo no modifica cargos, pagos ni inventario.
실제 이용 결과 시각|Actual service outcome time|实际服务结果时间|実際の利用結果日時|Waktu hasil layanan sebenarnya|Fecha y hora real del resultado
이용 결과 변경 이력|Service outcome history|服务结果变更记录|利用結果の変更履歴|Riwayat hasil layanan|Historial de resultados del servicio
이전 이용 이력 더 보기|Load earlier service history|查看更多服务记录|以前の利用履歴を表示|Muat riwayat layanan sebelumnya|Cargar historial anterior del servicio
이용 결과를 불러오는 중입니다.|Loading service outcome.|正在加载服务结果。|利用結果を読み込み中です。|Memuat hasil layanan.|Cargando resultado del servicio.
전체 이용 결과|All service outcomes|全部服务结果|すべての利用結果|Semua hasil layanan|Todos los resultados del servicio
이용 결과 필터|Service outcome filter|服务结果筛选|利用結果フィルター|Filter hasil layanan|Filtro de resultados del servicio

상품 분류|Product classification|商品分类|商品分類|Klasifikasi produk|Clasificación de productos
전체 분류|All classifications|全部分类|すべての分類|Semua klasifikasi|Todas las categorías
내부용|Internal|内部|内部用|Internal|Interno

정정됨|Reversed|已冲销|訂正済み|Dibalik|Anulado

청구 조정 문서|Charge adjustment documents|账单调整文件|請求調整書類|Dokumen penyesuaian tagihan|Documentos de ajuste de cargos
발행 당시 원본과 조정·정정 문서를 함께 확인하세요. 수납·환급 영수증이 아닙니다.|Review the original invoice with adjustment and reversal documents. These are not payment or refund receipts.|请同时核对原始账单、调整和冲销文件。这些并非收款或退款收据。|元の請求書と調整・訂正書類を併せて確認してください。入金・返金の領収書ではありません。|Periksa faktur asli bersama dokumen penyesuaian dan pembalikannya. Ini bukan bukti pembayaran atau pengembalian dana.|Revise la factura original junto con los ajustes y las anulaciones. No son recibos de pago ni de reembolso.
조정 문서가 없습니다.|No adjustment documents.|暂无调整文件。|調整書類はありません。|Belum ada dokumen penyesuaian.|No hay documentos de ajuste.
청구 감액서|Credit note|贷项通知单|減額通知書|Nota kredit|Nota de crédito
추가 청구서|Debit note|借项通知单|追加請求書|Nota debit|Nota de débito
일부 정정됨|Partially reversed|部分冲销|一部訂正済み|Dibalik sebagian|Anulado parcialmente
정정 문서|Reversal document|冲销文件|訂正書類|Dokumen pembalikan|Documento de anulación
발행 이력|Issued record|开具记录|発行履歴|Catatan penerbitan|Registro emitido
원본 인보이스 연결 대기|Awaiting original invoice|等待关联原始账单|元の請求書の連携待ち|Menunggu faktur asli|Pendiente de factura original
참조 인보이스 · 보관 사본|Referenced invoice · historical copy|参考账单 · 历史副本|参照請求書・保管用写し|Faktur referensi · salinan historis|Factura de referencia · copia histórica

청구 조정|Charge adjustments|账单调整|請求調整|Penyesuaian tagihan|Ajustes de cargos
원본 청구|Base charge|原始应收|元の請求|Tagihan dasar|Cargo base
재무 재검토|Financial review|财务复核|財務再確認|Tinjauan keuangan|Revisión financiera
예약 변경 후 재무 검토 필요. 표시 금액은 검토 전입니다.|Financial review is required after booking changes. Amounts are provisional.|预订变更后须进行财务复核。显示金额待审核。|予約変更後は財務の再確認が必要です。表示金額は暫定です。|Tinjauan keuangan diperlukan setelah perubahan reservasi. Jumlah masih sementara.|Se requiere revisión financiera tras los cambios. Los importes son provisionales.
인보이스 PDF는 발행 당시 원본입니다. 현재 청구액은 조정 내역과 함께 확인하세요.|The invoice PDF is the original issued amount. Review current charges with the adjustments.|PDF账单保留开具时金额。请结合调整记录核对当前应收。|請求書PDFは発行時の原本です。現在の請求額は調整履歴と併せて確認してください。|PDF faktur menyimpan jumlah saat diterbitkan. Periksa tagihan terkini bersama penyesuaiannya.|El PDF conserva el importe original emitido. Revise el cargo actual junto con los ajustes.
발행 당시 원본 · 조정은 정산 상세 확인|Original issue · see adjustments in settlement details|原始账单 · 调整见结算详情|発行時の原本・調整は精算詳細を確認|Asli saat diterbitkan · lihat penyesuaian di detail|Original emitido · ajustes en el detalle

주문 전체 처리|Whole-order actions|整单处理|注文全体の処理|Tindakan seluruh pesanan|Acciones de todo el pedido
접수 대기 항목 전체 확정|Confirm all requested items|确认所有待处理项目|受付待ち項目をすべて確定|Konfirmasi semua item yang diajukan|Confirmar todos los artículos pendientes
접수 대기 항목 전체 반려|Reject all requested items|拒绝所有待处理项目|受付待ち項目をすべて却下|Tolak semua item yang diajukan|Rechazar todos los artículos pendientes
활성 항목 전체 취소|Cancel all active items|取消所有有效项目|有効な項目をすべて取消|Batalkan semua item aktif|Cancelar todos los artículos activos
모든 항목 버전과 열린 요청을 함께 검사합니다. 한 항목이 달라지면 전체 처리를 적용하지 않습니다.|All item versions and open requests are checked together. If one item changed, no whole-order action is applied.|一起检查所有项目版本及未完成申请。任何项目发生变化时，整单操作均不生效。|全項目の版と未処理リクエストを一括確認します。1項目でも変わった場合は全体処理を適用しません。|Semua versi item dan permintaan terbuka diperiksa bersama. Jika satu item berubah, tindakan seluruh pesanan tidak diterapkan.|Se comprueban todas las versiones y solicitudes abiertas. Si cambió un artículo, no se aplica la acción a todo el pedido.
열린 변경·취소 요청을 항목별로 먼저 처리해 주세요.|Resolve open change and cancellation requests for each item first.|请先处理各项目未完成的变更或取消申请。|未処理の変更・取消依頼を項目別に先に処理してください。|Selesaikan dahulu permintaan perubahan dan pembatalan terbuka per item.|Resuelva primero las solicitudes abiertas de cambio y cancelación de cada artículo.
종료된 항목과 기존 취소료는 보존합니다. 실제 공급사 처리·결제·환급·발송은 별도입니다.|Closed items and existing cancellation fees are retained. Supplier actions, payments, refunds and sending are separate.|保留已关闭项目及现有取消费。供应商处理、付款、退款和发送需另行操作。|終了項目と既存の取消料を保持します。供給元への処理・支払・返金・送信は別途行います。|Item yang ditutup dan biaya pembatalan tetap disimpan. Tindakan pemasok, pembayaran, pengembalian, dan pengiriman terpisah.|Se conservan los artículos cerrados y cargos de cancelación. Las acciones del proveedor, pagos, reembolsos y envíos son independientes.
공급사·파트너 조건과 대상 항목·청구 변화를 검토했습니다.|I reviewed supplier and partner terms, affected items and charge changes.|我已审核供应商及合作方条件、目标项目和收费变化。|供給元・パートナーの条件、対象項目、請求の変更を確認しました。|Saya telah memeriksa ketentuan pemasok dan mitra, item terkait, serta perubahan tagihan.|He revisado las condiciones, los artículos afectados y los cambios en los cargos.
주문 항목이 변경되었습니다. 창을 닫고 최신 상태로 다시 검토해 주세요.|Order items changed. Close this form and review the latest state.|订单项目已变更。请关闭此表单并重新审核最新状态。|注文項目が変わりました。この画面を閉じ、最新状態で再確認してください。|Item pesanan berubah. Tutup formulir ini dan tinjau status terbaru.|Los artículos cambiaron. Cierre el formulario y revise el estado actual.
주문 처리 적용|Apply order action|应用订单操作|注文処理を適用|Terapkan tindakan pesanan|Aplicar acción al pedido
주문 통합 확정서·인보이스|Consolidated order confirmation and invoice|订单汇总确认书及账单|注文統合確認書・請求書|Konfirmasi dan faktur pesanan gabungan|Confirmación y factura consolidadas
항목 변경으로 이전 통합 문서가 대체되었습니다.|Item changes superseded the previous consolidated documents.|项目变更使以前的汇总文档失效。|項目変更により以前の統合書類が差し替え対象になりました。|Perubahan item menggantikan dokumen gabungan sebelumnya.|Los cambios sustituyeron los documentos consolidados anteriores.
모든 항목의 검토가 끝난 주문에서 확정 서비스와 승인 취소료만 문서에 반영합니다.|After every item is reviewed, documents include only confirmed services and approved cancellation fees.|所有项目审核完成后，文档仅包含已确认服务及批准的取消费。|全項目の確認後、確定サービスと承認済み取消料のみを書類に反映します。|Setelah seluruh item ditinjau, dokumen hanya memuat layanan terkonfirmasi dan biaya pembatalan yang disetujui.|Tras revisar todos los artículos, los documentos incluyen solo servicios confirmados y cargos de cancelación aprobados.
통합 인보이스 PDF|Consolidated invoice PDF|汇总账单 PDF|統合請求書 PDF|PDF faktur gabungan|PDF de factura consolidada
통합 예약 확정서 PDF|Consolidated confirmation PDF|汇总预订确认书 PDF|統合予約確認書 PDF|PDF konfirmasi gabungan|PDF de confirmación consolidada
현재 버전 통합 문서 발급·재시도|Issue or retry current consolidated documents|生成或重试当前版本汇总文档|現行版の統合書類を発行・再試行|Terbitkan atau coba ulang dokumen gabungan terkini|Emitir o reintentar los documentos actuales
주문 전체 처리 이력|Whole-order action history|整单操作记录|注文全体の処理履歴|Riwayat tindakan seluruh pesanan|Historial de acciones de todo el pedido
예약 확정서 PDF|Booking confirmation PDF|预订确认书 PDF|予約確認書 PDF|PDF konfirmasi pemesanan|PDF de confirmación de reserva
주문함|Cart|购物车|カート|Keranjang|Carrito
주문함에 추가|Add to cart|加入购物车|カートに追加|Tambahkan ke keranjang|Añadir al carrito
여러 상품·옵션을 한 주문번호로 접수합니다. 모든 항목이 함께 접수되거나 전체가 접수되지 않습니다.|Submit multiple products and options under one order number. All items are submitted together or none are submitted.|多个商品和选项使用同一订单号提交。所有项目一起提交，或全部不提交。|複数の商品・オプションを1つの注文番号で受け付けます。全項目を一括で受け付けるか、すべて受付なしとなります。|Ajukan beberapa produk dan opsi dengan satu nomor pesanan. Semua item diajukan bersama atau tidak ada yang diajukan.|Envíe varios productos y opciones con un solo número de pedido. Se aceptan todos los artículos juntos o ninguno.
견적은 재고를 보장하지 않습니다. 접수 시 항목들의 공유 재고를 함께 검사합니다.|A quote does not guarantee availability. Shared inventory across items is checked at submission.|报价不保证库存。提交时会一起检查所有项目的共享库存。|見積もりは在庫を保証しません。受付時に全項目の共有在庫を確認します。|Penawaran tidak menjamin stok. Stok bersama seluruh item diperiksa saat pengajuan.|La cotización no garantiza disponibilidad. El inventario compartido se comprueba al enviar.
주문함이 비어 있습니다. 상품에서 조건을 선택해 추가해 주세요.|Your cart is empty. Choose product options and add them.|购物车为空。请选择商品条件后添加。|カートは空です。商品の条件を選択して追加してください。|Keranjang kosong. Pilih opsi produk lalu tambahkan.|El carrito está vacío. Seleccione las opciones de un producto y añádalo.
항목 삭제|Remove item|删除项目|項目を削除|Hapus item|Eliminar artículo
주문 전체 다시 계산|Recalculate entire order|重新计算整个订单|注文全体を再計算|Hitung ulang seluruh pesanan|Recalcular todo el pedido
주문 합계|Order total|订单合计|注文合計|Total pesanan|Total del pedido
모든 항목의 조건과 합계를 확인했으며 접수 후 OP 확인이 필요함에 동의합니다.|I reviewed all items and the total, and understand operations must confirm the request.|我已确认所有项目条件和合计，并同意提交后仍需操作员确认。|全項目の条件と合計を確認し、受付後に担当者の確認が必要なことに同意します。|Saya telah memeriksa semua item dan total, serta memahami pengajuan perlu dikonfirmasi tim operasi.|He revisado todos los artículos y el total, y entiendo que operaciones debe confirmar la solicitud.
주문 전체 접수|Submit entire order|提交整个订单|注文全体を申し込む|Ajukan seluruh pesanan|Enviar todo el pedido
주문 항목이 변경되었습니다. 전체 금액을 다시 계산해 주세요.|Order items changed. Recalculate the entire order.|订单项目已变更，请重新计算全部金额。|注文項目が変更されました。全体の金額を再計算してください。|Item pesanan berubah. Hitung ulang seluruh pesanan.|Los artículos cambiaron. Recalcule todo el pedido.
상품 계속 선택|Continue selecting products|继续选择商品|商品選択を続ける|Lanjut memilih produk|Seguir seleccionando productos
주문 상세|Order details|订单详情|注文詳細|Detail pesanan|Detalles del pedido
최초 주문 금액|Original order amount|原订单金额|初回注文金額|Nilai pesanan awal|Importe original del pedido
현재 항목 금액 합계|Current item amounts|当前项目金额合计|現在の項目金額合計|Total nilai item saat ini|Importes actuales de los artículos
현재 청구 합계|Current total charge|当前应收合计|現在の請求合計|Total tagihan saat ini|Cargo total actual
수납 잔액 합계|Total net receipts|实收净额合计|実収残高合計|Total penerimaan bersih|Total de cobros netos
항목별 미수 합계|Total item balances due|各项目未收金额合计|項目別未収合計|Total sisa tagihan per item|Total pendiente por artículo
항목별 환급 대기 합계|Total item refunds due|各项目待退款合计|項目別返金待ち合計|Total pengembalian per item|Total de reembolsos pendientes por artículo
예약 상태·문서·수납은 항목별로 처리되며 주문 화면에 합산됩니다.|Booking status, documents and receipts are managed per item and summarized here.|预订状态、文档及收款按项目处理，并在订单中汇总。|予約状態・書類・入金は項目別に処理され、この注文画面に集計されます。|Status pemesanan, dokumen, dan penerimaan dikelola per item lalu dirangkum di sini.|Los estados, documentos y cobros se gestionan por artículo y se resumen aquí.
여러 항목 주문|Multi-item orders|多项目订单|複数項目の注文|Pesanan multi-item|Pedidos de varios artículos
주문·예약 검색|Search orders and bookings|搜索订单及预订|注文・予約を検索|Cari pesanan dan pemesanan|Buscar pedidos y reservas
개 항목| items|个项目|項目| item| artículos
접수된 여러 항목 주문이 없습니다.|No multi-item orders submitted.|尚无已提交的多项目订单。|受付済みの複数項目注文はありません。|Belum ada pesanan multi-item.|No hay pedidos de varios artículos.
주문번호|Order number|订单号|注文番号|Nomor pesanan|Número de pedido
주문 접수 대기|Order awaiting review|订单待审核|注文の確認待ち|Pesanan menunggu peninjauan|Pedido pendiente de revisión
일부 예약 확정|Partially confirmed|部分预订已确认|一部予約確定|Dikonfirmasi sebagian|Confirmado parcialmente
주문 예약 확정|Order confirmed|订单已确认|注文予約確定|Pesanan dikonfirmasi|Pedido confirmado
일부 항목 취소·반려|Some items cancelled or rejected|部分项目已取消或拒绝|一部項目が取消・却下|Sebagian item dibatalkan atau ditolak|Algunos artículos cancelados o rechazados
전체 항목 종료|All items closed|所有项目已关闭|全項目終了|Semua item ditutup|Todos los artículos cerrados
파트너가 해당 버전의 변경 조건과 차액에 동의했습니다.|The partner accepted this version of the changes and price difference.|合作方已同意此版本的变更条件及差额。|パートナーがこの版の変更条件と差額に同意しました。|Mitra menyetujui versi perubahan dan selisih harga ini.|El socio aceptó esta versión de los cambios y la diferencia de precio.
파트너가 변경 요청을 철회했습니다.|The partner withdrew the change request.|合作方已撤回变更申请。|パートナーが変更依頼を撤回しました。|Mitra menarik permintaan perubahan.|El socio retiró la solicitud de cambio.
파트너가 변경 제안을 거절했습니다.|The partner declined the proposed changes.|合作方已拒绝变更提案。|パートナーが変更提案を辞退しました。|Mitra menolak usulan perubahan.|El socio rechazó los cambios propuestos.
변경 요청 검토 대기|Change request awaiting review|变更申请待审核|変更依頼の確認待ち|Permintaan perubahan menunggu peninjauan|Solicitud de cambio pendiente de revisión
변경 요청|Change requests|变更申请|変更リクエスト|Permintaan perubahan|Solicitudes de cambio
변경 요청 접수|Request a change|申请变更|変更を依頼|Ajukan perubahan|Solicitar un cambio
변경 조건 동의 대기|Awaiting agreement on changes|等待同意变更条件|変更条件への同意待ち|Menunggu persetujuan perubahan|Pendiente de aceptar los cambios
변경 조건 동의 완료|Changes accepted|已同意变更条件|変更条件に同意済み|Perubahan disetujui|Cambios aceptados
변경 적용 완료|Changes applied|变更已生效|変更を適用済み|Perubahan diterapkan|Cambios aplicados
변경 요청 거절|Change request declined|变更申请已拒绝|変更リクエストを却下|Permintaan perubahan ditolak|Solicitud de cambio rechazada
변경 요청 철회|Change request withdrawn|变更申请已撤回|変更リクエストを撤回|Permintaan perubahan ditarik|Solicitud de cambio retirada
변경 조건 확인|Review proposed changes|查看变更条件|変更条件を確認|Tinjau usulan perubahan|Revisar los cambios propuestos
제안 유효기한|Proposal valid until|提案有效期至|提案の有効期限|Usulan berlaku hingga|Propuesta válida hasta
표시된 변경 조건과 차액에 동의합니다.|I accept the displayed changes and price difference.|我同意所显示的变更条件及差额。|表示された変更条件と差額に同意します。|Saya menyetujui perubahan dan selisih harga yang ditampilkan.|Acepto los cambios y la diferencia de precio indicados.
동의만으로 예약은 변경되지 않습니다. OP 최종 적용 시 재고와 요금을 다시 확인합니다.|Accepting does not change the booking. Operations checks availability and pricing before applying it.|同意不会立即更改预订。操作员最终应用时将再次检查库存和价格。|同意のみでは予約は変わりません。担当者が最終適用時に在庫と料金を再確認します。|Persetujuan belum mengubah pemesanan. Tim operasi memeriksa stok dan harga sebelum penerapan.|La aceptación no cambia la reserva. Operaciones verifica disponibilidad y precios antes de aplicarla.
변경 조건 동의|Accept proposed changes|同意变更条件|変更条件に同意|Setujui perubahan|Aceptar los cambios
제안이 변경되었습니다. 최신 조건을 확인해 주세요.|The proposal changed. Review the latest terms.|提案已更新，请查看最新条件。|提案が変更されました。最新条件をご確認ください。|Usulan berubah. Tinjau ketentuan terbaru.|La propuesta cambió. Revise las condiciones actuales.
변경 전|Before change|变更前|変更前|Sebelum perubahan|Antes del cambio
변경 후|After change|变更后|変更後|Setelah perubahan|Después del cambio
금액 조정 사유|Price adjustment reason|金额调整原因|金額調整の理由|Alasan penyesuaian harga|Motivo del ajuste de precio
요청·제안·동의 단계에서는 원예약과 재고를 유지합니다.|The original booking and inventory remain unchanged during request, proposal and acceptance.|申请、提案和同意阶段保持原预订及库存。|依頼・提案・同意の段階では元の予約と在庫を維持します。|Pemesanan awal dan stok tetap selama permintaan, usulan, dan persetujuan.|La reserva original y el inventario se mantienen durante la solicitud, propuesta y aceptación.
요청 조건|Requested changes|申请条件|依頼内容|Perubahan yang diminta|Cambios solicitados
만료|Expired|已过期|期限切れ|Kedaluwarsa|Caducada
변경 제안 거절|Decline proposed changes|拒绝变更提案|変更提案を辞退|Tolak usulan perubahan|Rechazar los cambios
변경 조건 제안|Propose changes|提出变更条件|変更条件を提案|Usulkan perubahan|Proponer cambios
변경 최종 적용|Apply accepted changes|最终应用变更|変更を最終適用|Terapkan perubahan yang disetujui|Aplicar cambios aceptados
파트너 동의·공급사 결과·변경 조건·차액을 검토했습니다.|I reviewed partner consent, supplier results, changes and price difference.|我已审核合作方同意、供应商结果、变更条件及差额。|パートナーの同意・供給元の結果・変更条件・差額を確認しました。|Saya telah memeriksa persetujuan mitra, hasil pemasok, perubahan, dan selisih harga.|He revisado la aceptación, los resultados del proveedor, los cambios y la diferencia de precio.
변경 요청 사유|Reason for change request|变更申请原因|変更依頼の理由|Alasan permintaan perubahan|Motivo de la solicitud de cambio
예약 담당자·요청|Booking contact and requests|预订联系人及要求|予約担当者・要望|Kontak pemesanan dan permintaan|Contacto y solicitudes de reserva
수하물 수량|Baggage count|行李数量|手荷物数|Jumlah bagasi|Cantidad de equipaje
담당자 이메일|Contact email|联系人邮箱|担当者メール|Email kontak|Correo del contacto
변경 견적·비교|Calculate and compare|计算并比较变更报价|変更見積もり・比較|Hitung dan bandingkan|Calcular y comparar
처리 중…|Processing…|处理中…|処理中…|Memproses…|Procesando…
기존 예약과 최초 접수 이력을 보존합니다. 변경 견적은 재고를 추가로 점유하지 않습니다.|The original booking and submission history are retained. A change quote does not hold extra inventory.|保留原预订及首次申请记录。变更报价不会额外占用库存。|元の予約と初回受付履歴を保存します。変更見積もりは追加在庫を確保しません。|Pemesanan awal dan riwayat pengajuan disimpan. Penawaran perubahan tidak menahan stok tambahan.|Se conservan la reserva original y el historial inicial. La cotización de cambio no retiene inventario adicional.
이전 문서 버전 · 현재 사용 불가|Previous document versions · not valid for current use|历史文档版本 · 当前不可使用|以前の文書版・現在使用不可|Versi dokumen sebelumnya · tidak berlaku saat ini|Versiones anteriores · no válidas para uso actual
새 문서로 대체됨|Replaced by a newer document|已被新文档替代|新しい文書に差し替え済み|Diganti dengan dokumen baru|Sustituido por un documento nuevo
보관 사본|Archived copy|存档副本|保管用の写し|Salinan arsip|Copia archivada

예약 변경 이력|Booking amendment history|预订修改记录|予約変更履歴|Riwayat perubahan pemesanan|Historial de cambios de reserva
예약 변경|Booking amendment|预订修改|予約変更|Perubahan pemesanan|Cambio de reserva
변경 차액|Price adjustment|变更差额|変更差額|Selisih harga|Diferencia de precio

배정·미팅 안내|Assignment and meeting details|派车与集合信息|配車・集合のご案内|Penugasan dan informasi pertemuan|Asignación e información de encuentro
기사|Driver|司机|ドライバー|Pengemudi|Conductor
가이드|Guide|导游|ガイド|Pemandu|Guía
차량번호|Vehicle registration|车牌号|車両番号|Nomor kendaraan|Matrícula del vehículo
픽업 시각|Pickup time|接客时间|お迎え時刻|Waktu penjemputan|Hora de recogida
그룹번호|Group number|团队编号|グループ番号|Nomor grup|Número de grupo
미팅 안내|Meeting instructions|集合说明|集合案内|Petunjuk pertemuan|Instrucciones del encuentro

검토 대기|Awaiting review|待审核|確認待ち|Menunggu tinjauan|Pendiente de revisión
예약 검색|Search bookings|搜索预订|予約検索|Cari pemesanan|Buscar reservas

처리 사유|Reason|处理原因|処理理由|Alasan|Motivo
처리 사유 미기재|No reason provided|未填写处理原因|理由の記入なし|Alasan tidak diisi|No se indicó motivo

공급사 검토 결과와 취소료를 확인해 주세요.|Check the supplier outcome and cancellation fee.|请检查供应商结果和取消费。|仕入先の結果と取消料を確認してください。|Periksa hasil pemasok dan biaya pembatalan.|Compruebe el resultado del proveedor y la tarifa.
제안된 취소료를 확인하고 동의해 주세요.|Review and accept the proposed cancellation fee.|请确认并同意拟定取消费。|提示された取消料を確認して同意してください。|Tinjau dan setujui biaya pembatalan yang diusulkan.|Revise y acepte la tarifa propuesta.
취소 요청을 찾을 수 없습니다.|Cancellation request not found.|未找到取消申请。|取消申請が見つかりません。|Permintaan pembatalan tidak ditemukan.|No se encontró la solicitud de cancelación.
요청 키를 확인해 주세요.|Check the request key.|请检查请求标识。|リクエストキーを確認してください。|Periksa kunci permintaan.|Compruebe la clave de solicitud.
처리 사유는 2~1,000자 이내로 입력해 주세요.|Enter a reason of 2 to 1,000 characters.|请填写2至1,000个字符的原因。|理由は2～1,000文字で入力してください。|Masukkan alasan 2 hingga 1.000 karakter.|Introduzca un motivo de 2 a 1.000 caracteres.

취소 요청|Cancellation requests|取消申请|取消リクエスト|Permintaan pembatalan|Solicitudes de cancelación
취소 요청 접수|Submit cancellation request|提交取消申请|取消を申請|Ajukan pembatalan|Enviar solicitud de cancelación
취소 요청 검토 중|Cancellation under review|取消申请审核中|取消申請を確認中|Pembatalan sedang ditinjau|Cancelación en revisión
취소료 동의 대기|Awaiting fee consent|等待同意取消费|取消料への同意待ち|Menunggu persetujuan biaya|Pendiente de aceptación de la tarifa
취소료 동의 완료|Cancellation fee accepted|已同意取消费|取消料に同意済み|Biaya pembatalan disetujui|Tarifa de cancelación aceptada
취소 요청 승인|Cancellation approved|取消申请已批准|取消申請承認済み|Pembatalan disetujui|Cancelación aprobada
취소 요청 거절|Cancellation declined|取消申请已拒绝|取消申請却下|Pembatalan ditolak|Cancelación rechazada
취소 요청 철회|Cancellation request withdrawn|取消申请已撤回|取消申請取下げ|Permintaan dibatalkan|Solicitud retirada
요청만으로 예약과 재고는 변경되지 않습니다.|A request alone does not change the booking or inventory.|仅提交申请不会改变预订或库存。|申請だけでは予約・在庫は変更されません。|Permintaan saja tidak mengubah pemesanan atau stok.|La solicitud por sí sola no cambia la reserva ni el inventario.
제안된 취소료|Proposed cancellation fee|拟定取消费|提示された取消料|Usulan biaya pembatalan|Tarifa de cancelación propuesta
공급사 검토 결과|Supplier review outcome|供应商审核结果|仕入先の確認結果|Hasil tinjauan pemasok|Resultado de revisión del proveedor
제안된 취소료와 처리 조건에 동의합니다.|I accept the proposed cancellation fee and conditions.|我同意拟定的取消费和处理条件。|提示された取消料と処理条件に同意します。|Saya menyetujui biaya dan ketentuan pembatalan.|Acepto la tarifa y las condiciones propuestas.
취소료 동의|Accept cancellation fee|同意取消费|取消料に同意|Setujui biaya pembatalan|Aceptar tarifa de cancelación
요청 철회|Withdraw request|撤回申请|申請を取り下げる|Tarik permintaan|Retirar solicitud
요청 거절|Decline request|拒绝申请|申請を却下|Tolak permintaan|Rechazar solicitud
취소료·조건 제안|Propose fee and conditions|提出费用与条件|取消料・条件を提示|Usulkan biaya dan ketentuan|Proponer tarifa y condiciones
최종 취소 승인|Approve cancellation|最终批准取消|取消を最終承認|Setujui pembatalan akhir|Aprobar cancelación
요청 처리 이력|Request history|申请处理记录|申請の処理履歴|Riwayat permintaan|Historial de solicitudes
원예약 정책·공급사 결과·취소료를 검토했습니다.|I reviewed the original policy, supplier outcome and fee.|我已审核原预订政策、供应商结果和取消费。|元の予約規定・仕入先の結果・取消料を確認しました。|Saya telah meninjau kebijakan awal, hasil pemasok dan biaya.|He revisado la política original, el resultado del proveedor y la tarifa.
승인 시 재고를 반환하고 동의된 취소료를 청구액에 반영합니다. 실제 환급은 별도입니다.|Approval releases inventory and applies the accepted cancellation fee. Actual refunds are separate.|批准后释放库存并按已同意的取消费计费，实际退款需另行处理。|承認すると在庫を戻し、同意済み取消料を請求に反映します。実際の返金は別途行います。|Persetujuan mengembalikan stok dan menerapkan biaya yang disetujui. Pengembalian dana diproses terpisah.|La aprobación libera inventario y aplica la tarifa aceptada. El reembolso real se procesa por separado.
취소 요청 또는 예약 상태가 변경되었습니다.|The cancellation request or booking has changed.|取消申请或预订状态已改变。|取消申請または予約状態が変更されました。|Permintaan pembatalan atau pemesanan telah berubah.|La solicitud o la reserva ha cambiado.
제안된 취소료에 동의했습니다.|The proposed cancellation fee was accepted.|已同意拟定取消费。|提示された取消料に同意しました。|Biaya pembatalan yang diusulkan telah disetujui.|Se aceptó la tarifa propuesta.
파트너가 취소 요청을 철회했습니다.|The partner withdrew the cancellation request.|合作伙伴已撤回取消申请。|パートナーが取消申請を取り下げました。|Mitra menarik permintaan pembatalan.|El socio retiró la solicitud de cancelación.
대기 중인 취소 요청을 먼저 처리해 주세요.|Process the pending cancellation request first.|请先处理待办取消申请。|保留中の取消申請を先に処理してください。|Proses permintaan pembatalan yang tertunda terlebih dahulu.|Procese primero la solicitud de cancelación pendiente.
취소 요청이 이미 있거나 예약 상태가 변경되었습니다.|A cancellation request already exists or the booking has changed.|已有取消申请或预订状态已改变。|取消申請が既に存在するか予約状態が変更されました。|Permintaan pembatalan sudah ada atau pemesanan telah berubah.|Ya existe una solicitud o la reserva ha cambiado.
동의할 취소료 제안이 변경되었습니다.|The fee proposal has changed.|取消费提案已改变。|同意対象の取消料提案が変更されました。|Usulan biaya telah berubah.|La propuesta de tarifa ha cambiado.
파트너 취소료 동의와 최신 요청 상태를 확인해 주세요.|Check partner fee consent and the latest request status.|请确认合作伙伴同意取消费及最新申请状态。|パートナーの取消料同意と最新の申請状態を確認してください。|Periksa persetujuan biaya mitra dan status permintaan terbaru.|Compruebe la aceptación de la tarifa y el estado actual.

중문 이름|Chinese name|中文姓名|中国語氏名|Nama Tionghoa|Nombre en chino
영문 이름|Name in English|英文姓名|英字氏名|Nama dalam bahasa Inggris|Nombre en inglés
성별|Gender|性别|性別|Jenis kelamin|Género
생년월일|Date of birth|出生日期|生年月日|Tanggal lahir|Fecha de nacimiento
키 (cm)|Height (cm)|身高（厘米）|身長（cm）|Tinggi (cm)|Altura (cm)
체중 (kg)|Weight (kg)|体重（公斤）|体重（kg）|Berat (kg)|Peso (kg)
신분증 번호|Identity document number|身份证件号码|身分証番号|Nomor identitas|Número de identificación
여권 번호|Passport number|护照号码|旅券番号|Nomor paspor|Número de pasaporte
홍콩·마카오 통행증|Hong Kong–Macau travel permit|港澳通行证|香港・マカオ通行証|Izin perjalanan Hong Kong–Makau|Permiso de viaje Hong Kong–Macao
대만 입국 허가증|Taiwan entry permit|入台证|台湾入境許可証|Izin masuk Taiwan|Permiso de entrada a Taiwán
휴대전화|Mobile phone|手机号码|携帯電話|Ponsel|Teléfono móvil
해외 연락처|Overseas phone|境外联系电话|海外連絡先|Telepon luar negeri|Teléfono en el extranjero
여행자 이메일|Traveler email|旅客邮箱|旅行者のメール|Email wisatawan|Correo del viajero
WeChat ID|WeChat ID|微信号|WeChat ID|ID WeChat|ID de WeChat
QQ|QQ|QQ|QQ|QQ|QQ
배송 주소|Delivery address|收件地址|配送先住所|Alamat pengiriman|Dirección de entrega
여행자 요청 사항|Traveler requests|旅客特殊要求|旅行者の要望|Permintaan wisatawan|Solicitudes del viajero
시력|Eyesight|视力|視力|Penglihatan|Visión
신발 크기|Shoe size|鞋码|靴のサイズ|Ukuran sepatu|Talla de calzado
여권 발급 지역|Passport place of issue|护照签发地|旅券発行地|Tempat penerbitan paspor|Lugar de expedición del pasaporte
국적|Nationality|国籍|国籍|Kewarganegaraan|Nacionalidad
여권 발급일|Passport issue date|护照签发日期|旅券発行日|Tanggal penerbitan paspor|Fecha de expedición del pasaporte
여권 만료일|Passport expiry date|护照到期日|旅券有効期限|Tanggal kedaluwarsa paspor|Fecha de caducidad del pasaporte
의류 크기|Clothing size|服装尺码|服のサイズ|Ukuran pakaian|Talla de ropa
항공편명|Flight number|航班号|便名|Nomor penerbangan|Número de vuelo
희망 예약 시각|Requested reservation time|预约时间|希望予約時刻|Waktu reservasi yang diminta|Hora de reserva solicitada
항공편 출발 시각|Flight departure time|航班起飞时间|航空便の出発時刻|Waktu keberangkatan penerbangan|Hora de salida del vuelo
항공편 도착 시각|Flight arrival time|航班抵达时间|航空便の到着時刻|Waktu kedatangan penerbangan|Hora de llegada del vuelo
총 승객 수|Total passengers|乘客总数|総乗客数|Total penumpang|Total de pasajeros
총 수하물 수|Total bags|行李总件数|総荷物数|Total bagasi|Total de equipaje
지점 선택|Select branch|选择分店|支店の選択|Pilih cabang|Seleccionar sucursal
출발 도시|Departure city|出发城市|出発都市|Kota keberangkatan|Ciudad de salida
대체 날짜|Alternative date|备选日期|代替日|Tanggal alternatif|Fecha alternativa
대체 시각|Alternative time|备选时间|代替時刻|Waktu alternatif|Hora alternativa
필수|Required|必填|必須|Wajib|Obligatorio
선택해 주세요|Please select|请选择|選択してください|Silakan pilih|Seleccione una opción
필수 항목입니다.|This field is required.|此项为必填。|必須項目です。|Kolom ini wajib diisi.|Este campo es obligatorio.
수집하지 않는 항목입니다.|This field is not collected.|此项不收集。|この項目は収集しません。|Kolom ini tidak dikumpulkan.|Este campo no se recopila.
입력 형식을 확인해 주세요.|Check the input format.|请检查输入格式。|入力形式を確認してください。|Periksa format isian.|Compruebe el formato.
여행자·예약 추가 정보|Traveler and booking details|旅客及预订补充信息|旅行者・予約の追加情報|Detail wisatawan dan pemesanan|Datos de viajeros y de la reserva
상품에서 요청한 항목만 입력해 주세요.|Enter only the details requested for this product.|请仅填写本产品要求的信息。|この商品で求められる項目のみ入力してください。|Isi hanya informasi yang diminta untuk produk ini.|Introduzca solo los datos solicitados para este producto.
여행자 정보 개수를 확인해 주세요.|Check the number of traveler records.|请检查旅客信息数量。|旅行者情報の人数を確認してください。|Periksa jumlah data wisatawan.|Compruebe el número de registros de viajeros.
선택한 여행자 전원의 정보를 입력합니다.|Enter details for every selected traveler.|请填写所有已选旅客的信息。|選択した全員の情報を入力してください。|Masukkan data setiap wisatawan yang dipilih.|Introduzca los datos de todos los viajeros seleccionados.
최소 1명의 여행자 정보를 입력합니다.|Enter details for at least one traveler.|请至少填写一位旅客的信息。|少なくとも1名の情報を入力してください。|Masukkan data setidaknya satu wisatawan.|Introduzca los datos de al menos un viajero.
이 여행자 정보 삭제|Remove this traveler record|删除此旅客信息|この旅行者情報を削除|Hapus data wisatawan ini|Eliminar este registro de viajero
여행자 정보 추가|Add traveler details|添加旅客信息|旅行者情報を追加|Tambah data wisatawan|Añadir datos de viajero
예약 전체 정보|Booking details|预订整体信息|予約全体の情報|Informasi pemesanan|Datos generales de la reserva
현장 연락 담당자|Service contact|现场联系人|現地連絡担当者|Kontak di lokasi|Contacto en destino
여행사 담당자와 별도로 현장에서 연락할 분의 정보를 입력합니다.|Enter the person to contact during the service, separately from your agency contact.|请填写服务现场联系人，与旅行社负责人分开。|旅行会社の担当者とは別に、当日連絡する方の情報を入力してください。|Masukkan kontak selama layanan, terpisah dari kontak agen.|Indique el contacto durante el servicio, por separado del contacto de su agencia.
현장 담당자 이름|Service contact name|现场联系人姓名|現地担当者の氏名|Nama kontak di lokasi|Nombre del contacto en destino
현장 담당자 전화번호|Service contact phone|现场联系人电话|現地担当者の電話番号|Telepon kontak di lokasi|Teléfono del contacto en destino
현장 담당자 이메일|Service contact email|现场联系人邮箱|現地担当者のメール|Email kontak di lokasi|Correo del contacto en destino
예약 당시 여행자·추가 정보|Traveler details recorded at booking|预订时的旅客及补充信息|予約時の旅行者・追加情報|Data wisatawan saat pemesanan|Datos de viajeros registrados al reservar
여행자·예약 정보의 누락 또는 형식을 확인해 주세요.|Check missing or invalid traveler and booking details.|请检查旅客及预订信息的缺失或格式错误。|旅行者・予約情報の不足や形式を確認してください。|Periksa data wisatawan dan pemesanan yang kosong atau tidak valid.|Revise los datos de viajeros y de la reserva que faltan o no son válidos.
일|days|天|日|hari|días
해당 시각 이전|Before this cutoff|该时刻之前|この時刻より前|Sebelum batas ini|Antes de este límite
운영 시간대|Operating timezone|运营时区|運営タイムゾーン|Zona waktu operasional|Zona horaria del servicio
예약 접수 마감|Booking cutoff|预订截止时间|予約受付締切|Batas waktu pemesanan|Límite de reserva
기간별 취소료|Cancellation fee schedule|分时段取消费|期間別キャンセル料|Jadwal biaya pembatalan|Tarifas de cancelación por plazo
전까지|before|之前|より前|sebelum|antes de
이후|afterwards|之后|以降|setelahnya|después
취소료와 환급은 담당 OP의 확인 후 처리합니다.|Cancellation fees and refunds are processed after operator review.|取消费及退款经负责人确认后处理。|取消料と返金は担当者の確認後に処理します。|Biaya pembatalan dan pengembalian dana diproses setelah ditinjau operator.|Los cargos por cancelación y los reembolsos se procesan tras la revisión del operador.
방문지|Places visited|参观地点|訪問地|Tempat yang dikunjungi|Lugares visitados
지도 보기|View map|查看地图|地図を見る|Lihat peta|Ver mapa
여행 일정|Itinerary|行程|旅程|Rencana perjalanan|Itinerario
이용 안내·준비물|Instructions and what to bring|使用须知与准备物品|利用案内・持ち物|Petunjuk dan barang bawaan|Instrucciones y qué llevar
예약 시 확인 사항|Before you book|预订须知|予約前の確認事項|Sebelum memesan|Antes de reservar
일자별 요금|Rates by date|按日期价格|日付別料金|Harga menurut tanggal|Precios por fecha
상품의 현지 시간 기준 예약 접수가 마감되었습니다.|Booking has closed according to the product’s local time.|按产品当地时间，预订已截止。|商品の現地時間で予約受付が終了しました。|Pemesanan telah ditutup menurut waktu setempat produk.|La reserva ha cerrado según la hora local del producto.
상품 둘러보기|Explore tours|浏览产品|商品を探す|Jelajahi tur|Explorar tours
예약 내역|My bookings|我的预订|予約一覧|Pemesanan saya|Mis reservas
파트너 상담|Partner support|合作伙伴咨询|パートナー相談|Bantuan mitra|Soporte para socios
어드민|Admin|管理后台|管理画面|Admin|Administración
파트너 로그인|Partner login|合作伙伴登录|パートナーログイン|Masuk mitra|Acceso para socios
로그인|Sign in|登录|ログイン|Masuk|Iniciar sesión
로그아웃|Sign out|退出登录|ログアウト|Keluar|Cerrar sesión
언어|Language|语言|言語|Bahasa|Idioma
닫기|Close|关闭|閉じる|Tutup|Cerrar
전체|All|全部|すべて|Semua|Todos
검색|Search|搜索|検索|Cari|Buscar
상품 검색|Search tours|搜索产品|商品検索|Cari tur|Buscar tours
상품명 또는 지역 검색|Search tour or destination|搜索产品或目的地|商品名・地域で検索|Cari tur atau tujuan|Buscar tour o destino
여행의 시작부터,|From the first idea,|从旅行的起点，|旅の始まりから、|Dari awal perjalanan,|Desde la primera idea,
믿을 수 있는 파트너.|your trusted Korea partner.|您值得信赖的韩国伙伴。|信頼できる韓国のパートナー。|mitra Korea tepercaya Anda.|su socio de confianza en Corea.
상품 선택부터 예약 요청까지 한곳에서.|Choose tours and request bookings in one place.|产品选择与预订申请，一站完成。|商品選びから予約申請まで一か所で。|Pilih tur dan ajukan pemesanan di satu tempat.|Elija tours y solicite reservas en un solo lugar.
정호여행사와 함께 다음 여정을 준비하세요.|Plan your next journey with Jung Ho Travel.|与正浩旅行社一起规划下一段旅程。|Jung Ho Travelと次の旅を準備しましょう。|Rencanakan perjalanan bersama Jung Ho Travel.|Planifique su próximo viaje con Jung Ho Travel.
여행 상품 살펴보기|Explore experiences|探索旅行体验|旅行商品を見る|Lihat pengalaman|Explorar experiencias
한 번의 예약 접수|One booking request|统一预订申请|一度の予約申請|Satu permintaan pemesanan|Una solicitud de reserva
담당 OP 확인|Operator review|运营人员确认|担当者による確認|Pemeriksaan operator|Revisión del operador
파트너 추천 여행|Experiences for your clients|为您的客户精选体验|お客様におすすめの旅|Pengalaman untuk klien Anda|Experiencias para sus clientes
이동부터 하루의 경험까지, 필요한 상품을 선택하세요.|From transfers to day tours, choose the right experience.|从接送到一日游，选择所需产品。|送迎から日帰りツアーまで、必要な商品をお選びください。|Dari antar jemput hingga tur harian, pilih pengalaman yang tepat.|Desde traslados hasta excursiones, elija la experiencia adecuada.
개의 상품| tours| 个产品| 件の商品| tur| tours
견적 문의|Request a quote|询价|見積もり相談|Minta penawaran|Solicitar presupuesto
성인/단위 기준|Per adult / unit|每位成人／单位|大人・単位あたり|Per dewasa / unit|Por adulto / unidad
차량당|Per vehicle|每辆车|車両あたり|Per kendaraan|Por vehículo
그룹당|Per group|每组|グループあたり|Per grup|Por grupo
1인당|Per person|每人|1名あたり|Per orang|Por persona
부터| from| 起| から| mulai| desde
검색 결과가 없습니다|No results found|未找到结果|検索結果がありません|Tidak ada hasil|No se encontraron resultados
다른 상품명이나 지역을 검색해 주세요.|Try another tour or destination.|请尝试其他产品或地区。|別の商品名や地域で検索してください。|Coba tur atau tujuan lain.|Pruebe otro tour o destino.
상품을 불러오는 중입니다.|Loading tours.|正在加载产品。|商品を読み込み中です。|Memuat tur.|Cargando tours.
단체 일정이나 특별한 조건이 있으신가요?|Planning a group or a custom itinerary?|需要团体行程或特殊安排？|団体旅行や特別な条件をご希望ですか？|Merencanakan grup atau jadwal khusus?|¿Planea un grupo o un itinerario a medida?
원하시는 일정과 인원을 남겨 주시면 담당 OP가 확인합니다.|Send your dates and group size for operator review.|请提供日期和人数，运营人员将进行确认。|ご希望の日程と人数を担当者にお知らせください。|Kirim tanggal dan jumlah peserta untuk ditinjau operator.|Envíe fechas y número de viajeros para su revisión.
파트너 문의|Contact our team|联系运营团队|担当者に問い合わせ|Hubungi tim kami|Contactar al equipo
새로고침|Refresh|刷新|更新|Muat ulang|Actualizar
예약 상세|Booking details|预订详情|予約詳細|Detail pemesanan|Detalles de la reserva
상세|Details|详情|詳細|Detail|Detalles
예약 내역 보기|View bookings|查看预订|予約一覧を見る|Lihat pemesanan|Ver reservas
접수 대기|Requested|待确认|受付待ち|Diajukan|Solicitada
예약 확정|Confirmed|已确认|予約確定|Dikonfirmasi|Confirmada
반려|Rejected|已拒绝|却下|Ditolak|Rechazada
취소|Cancelled|已取消|キャンセル|Dibatalkan|Cancelada
담당 OP가 운영 조건을 확인하고 있습니다.|Our operator is reviewing the service conditions.|运营人员正在确认服务条件。|担当者が提供条件を確認中です。|Operator sedang meninjau ketentuan layanan.|El operador está revisando las condiciones.
담당 OP가 예약을 확정했습니다. 안내받은 일정과 조건을 확인해 주세요.|Your booking is confirmed. Please check the agreed itinerary and conditions.|预订已确认，请核对行程和约定条件。|予約が確定しました。案内された日程と条件をご確認ください。|Pemesanan dikonfirmasi. Periksa jadwal dan ketentuan yang disepakati.|Su reserva está confirmada. Revise el itinerario y las condiciones.
예약 요청이 반려되었습니다. 사유를 확인하고 필요한 경우 새로 예약해 주세요.|Your request was rejected. Check the reason before making a new booking.|预订申请已被拒绝，请核对原因后重新申请。|予約申請が却下されました。理由を確認し、必要に応じて再予約してください。|Permintaan ditolak. Periksa alasan sebelum memesan kembali.|La solicitud fue rechazada. Revise el motivo antes de volver a reservar.
예약이 취소되었습니다. 취소 사유와 안내를 확인해 주세요.|Your booking is cancelled. Please check the reason and instructions.|预订已取消，请查看取消原因和说明。|予約がキャンセルされました。理由と案内をご確認ください。|Pemesanan dibatalkan. Periksa alasan dan petunjuk.|La reserva está cancelada. Revise el motivo y las instrucciones.
예약 상태와 서비스 날짜, 금액을 확인하세요. 상태는 15초마다 자동 갱신됩니다.|Check booking status, service dates and amounts. Status refreshes every 15 seconds.|查看预订状态、服务日期和金额。状态每15秒更新。|予約状況・利用日・金額を確認できます。15秒ごとに更新されます。|Lihat status, tanggal layanan, dan jumlah. Status diperbarui setiap 15 detik.|Consulte estado, fechas e importes. El estado se actualiza cada 15 segundos.
아직 예약 내역이 없습니다|No bookings yet|暂无预订|予約はまだありません|Belum ada pemesanan|Aún no hay reservas
여행 상품을 선택하고 첫 예약 요청을 남겨 주세요.|Choose a tour to request your first booking.|请选择产品并提交首次预订申请。|商品を選んで最初の予約を申請してください。|Pilih tur untuk mengajukan pemesanan pertama.|Elija un tour para solicitar su primera reserva.
선택에서 접수까지, 함께 준비하는 여정.|From selection to request, travel together.|从选择到申请，与您同行。|商品選びから予約申請まで、ご一緒に。|Dari pilihan hingga pengajuan, bersama Anda.|De la selección a la solicitud, juntos.
상품 선택 및 예약 접수|Choose a tour and request a booking|选择产品并申请预订|商品選択・予約申請|Pilih tur dan ajukan pemesanan|Elegir tour y solicitar reserva
패키지 선택 및 예약 접수|Choose a package and request a booking|选择套餐并申请预订|パッケージ選択・予約申請|Pilih paket dan ajukan pemesanan|Elegir paquete y solicitar reserva
상품 설명·일정·미디어 보기|Description, itinerary and media|产品说明、行程和媒体|商品説明・日程・メディア|Deskripsi, jadwal, dan media|Descripción, itinerario y contenido
상품 설명·미디어·예약 정책|Description, media and booking policy|产品说明、媒体和预订政策|商品説明・メディア・予約条件|Deskripsi, media, dan kebijakan|Descripción, contenido y política
상품 소개 동영상 열기|Watch product video|观看产品视频|紹介動画を見る|Tonton video produk|Ver vídeo del producto
미팅·픽업|Meeting / pickup|集合／接送|集合・お迎え|Pertemuan / penjemputan|Encuentro / recogida
포함 사항|Included|包含项目|含まれるもの|Termasuk|Incluido
불포함 사항|Not included|不包含项目|含まれないもの|Tidak termasuk|No incluido
예약 정책|Booking policy|预订政策|予約条件|Kebijakan pemesanan|Política de reserva
여행 조건|Travel details|旅行条件|旅行条件|Detail perjalanan|Datos del viaje
서비스 날짜|Service date|服务日期|利用日|Tanggal layanan|Fecha del servicio
여행자 수|Travelers|旅客人数|旅行者数|Peserta|Viajeros
차량 수|Vehicles|车辆数|車両数|Kendaraan|Vehículos
그룹 수|Groups|团队数|グループ数|Grup|Grupos
수하물 수|Luggage|行李数|荷物数|Bagasi|Equipaje
조건 확인·금액 계산|Check availability and price|查询库存与价格|条件確認・料金計算|Cek ketersediaan dan harga|Consultar disponibilidad y precio
선택 조건·금액 확인|Check selection and price|确认选择和价格|選択条件・金額の確認|Cek pilihan dan harga|Comprobar selección y precio
파트너 담당자|Partner contact|合作伙伴联系人|パートナー担当者|Kontak mitra|Contacto del socio
담당자 이름|Contact name|联系人姓名|担当者名|Nama kontak|Nombre del contacto
안내받을 이메일|Contact email|联系邮箱|連絡用メール|Email kontak|Correo de contacto
이름|Name|姓名|氏名|Nama|Nombre
파트너 예약번호|Partner reference|合作伙伴预订编号|パートナー予約番号|Referensi mitra|Referencia del socio
자사 참조번호|Your reference|贵公司参考编号|自社参照番号|Referensi Anda|Su referencia
요청 사항|Special requests|特殊要求|ご要望|Permintaan khusus|Solicitudes especiales
선택|Optional|选填|任意|Opsional|Opcional
선택 입력|Optional|选填|任意入力|Opsional|Opcional
상품 조건을 확인했으며, 예약 접수와 확정이 별도임에 동의합니다.|I reviewed the conditions and understand that a request is separate from confirmation.|我已核对条件，并理解申请与确认属于不同步骤。|条件を確認し、予約申請と確定が別の手続きであることに同意します。|Saya telah memeriksa ketentuan dan memahami pengajuan berbeda dari konfirmasi.|He revisado las condiciones y entiendo que solicitar no equivale a confirmar.
선택한 패키지·옵션·인원과 정책을 확인했으며 접수와 확정이 별도임에 동의합니다.|I reviewed the package, option, travelers and policy, and understand confirmation is separate.|我已核对套餐、选项、人数及政策，并理解确认是独立步骤。|パッケージ・オプション・人数・条件を確認し、申請と確定が別であることに同意します。|Saya memeriksa paket, opsi, peserta dan kebijakan serta memahami konfirmasi terpisah.|He revisado paquete, opción, viajeros y política; entiendo que la confirmación es independiente.
예약 요청 접수|Request booking|提交预订申请|予約を申請|Ajukan pemesanan|Solicitar reserva
선택 내용|Your selection|您的选择|選択内容|Pilihan Anda|Su selección
선택 내역|Your selection|您的选择|選択内容|Pilihan Anda|Su selección
지역|Destination|目的地|地域|Tujuan|Destino
여행자|Travelers|旅客|旅行者|Peserta|Viajeros
차량|Vehicle|车辆|車両|Kendaraan|Vehículo
그룹|Group|团队|グループ|Grup|Grupo
명| people| 人| 名| orang| personas
대| vehicles| 辆| 台| kendaraan| vehículos
개| units| 个| 個| unit| unidades
요청 금액 (KRW)|Booking amount (KRW)|预订金额（KRW）|申請金額（KRW）|Jumlah pemesanan (KRW)|Importe de la reserva (KRW)
조건 확인 필요|Check conditions first|请先确认条件|条件の確認が必要です|Periksa ketentuan dahulu|Compruebe las condiciones
상품 합계|Subtotal|产品小计|商品合計|Subtotal|Subtotal
할인|Discount|优惠|割引|Diskon|Descuento
휴무|Closed|休息|休業|Tutup|Cerrado
마감|Unavailable|不可预订|受付終了|Tidak tersedia|No disponible
잔여|Available|剩余|残り|Tersedia|Disponible
검토용 상품|Demo product|演示产品|デモ商品|Produk demo|Producto de demostración
예약 요청 상품|Booking request|预订申请产品|予約申請商品|Permintaan pemesanan|Solicitud de reserva
패키지 예약|Package booking|套餐预订|パッケージ予約|Pemesanan paket|Reserva de paquete
패키지와 여행 조건|Package and travel details|套餐和旅行条件|パッケージ・旅行条件|Paket dan detail perjalanan|Paquete y datos del viaje
패키지|Package|套餐|パッケージ|Paket|Paquete
판매 옵션|Option|选项|販売オプション|Opsi|Opción
옵션|Option|选项|オプション|Opsi|Opción
시간대 (한국 시간)|Time slot (Korea time)|时段（韩国时间）|時間帯（韓国時間）|Jadwal (waktu Korea)|Horario (hora de Corea)
시간대|Time slot|时段|時間帯|Jadwal|Horario
한국 시간|Korea time|韩国时间|韓国時間|Waktu Korea|Hora de Corea
성인|Adults|成人|大人|Dewasa|Adultos
아동|Children|儿童|子供|Anak|Niños
유아|Infants|婴幼儿|幼児|Bayi|Bebés
예약 수량|Units|预订数量|予約数量|Jumlah unit|Unidades
총|Total|总计|合計|Total|Total
서비스 언어|Service language|服务语言|サービス言語|Bahasa layanan|Idioma del servicio
날짜|Date|日期|日付|Tanggal|Fecha
시간|Time|时间|時間|Waktu|Hora
상품|Product|产品|商品|Produk|Producto
인원|Travelers|人数|人数|Peserta|Viajeros
예약 금액|Booking amount|预订金额|予約金額|Jumlah pemesanan|Importe de la reserva
담당자|Contact|联系人|担当者|Kontak|Contacto
파트너 참조|Partner reference|合作伙伴参考号|パートナー参照番号|Referensi mitra|Referencia del socio
미기재|Not provided|未填写|未記入|Tidak diisi|No indicado
없음|None|无|なし|Tidak ada|Ninguno
예약 당시 조건|Terms at booking|预订时的条件|予約時の条件|Ketentuan saat pemesanan|Condiciones de la reserva
예약 당시 선택·요금|Original selection and pricing|原始选择和价格|予約時の選択・料金|Pilihan dan harga saat pemesanan|Selección y precios originales
예약 당시 재고|Reserved resources|预订库存|予約時の在庫|Sumber daya dipesan|Recursos reservados
차감 기준|allocation basis|扣减基准|引当基準|dasar alokasi|base de asignación
예약 당시 환율|Exchange rate at booking|预订时汇率|予約時の為替レート|Kurs saat pemesanan|Tipo de cambio de la reserva
예약 요청 금액|Requested amount|申请金额|申請金額|Jumlah diajukan|Importe solicitado
성인 / 아동 / 유아|Adults / children / infants|成人／儿童／婴幼儿|大人・子供・幼児|Dewasa / anak / bayi|Adultos / niños / bebés
상태 변경 이력|Status history|状态记录|状態変更履歴|Riwayat status|Historial de estados
처리 사유 미기재|No reason provided|未填写原因|理由の記載なし|Alasan tidak diberikan|Sin motivo indicado
확정서·인보이스|Confirmation and invoice|确认书和发票|確認書・請求書|Konfirmasi dan invoice|Confirmación y factura
예약 확정서|Booking confirmation|预订确认书|予約確認書|Konfirmasi pemesanan|Confirmación de reserva
인보이스|Invoice|发票|請求書|Invoice|Factura
발급 완료|Issued|已签发|発行済み|Diterbitkan|Emitido
발급 전|Not issued|未签发|未発行|Belum diterbitkan|Sin emitir
발급 대기|Queued|待签发|発行待ち|Menunggu|En cola
PDF 생성 중|Generating PDF|正在生成PDF|PDF作成中|Membuat PDF|Generando PDF
발급 실패|Issue failed|签发失败|発行失敗|Gagal diterbitkan|Error de emisión
사용 중지|Voided|已作废|無効|Tidak berlaku|Anulado
발행일|Issued on|签发日期|発行日|Tanggal terbit|Fecha de emisión
예약을 확정하면 확정서와 인보이스 PDF가 자동 발급됩니다.|PDF confirmation and invoice are issued when your booking is confirmed.|预订确认后将自动签发确认书和发票PDF。|予約確定時に確認書と請求書PDFが自動発行されます。|PDF konfirmasi dan invoice diterbitkan saat pemesanan dikonfirmasi.|Los PDF se emiten al confirmar la reserva.
취소·반려된 예약의 문서는 현재 사용할 수 없습니다.|Documents for cancelled or rejected bookings are unavailable.|已取消或拒绝的预订文件不可用。|キャンセル・却下された予約の書類は利用できません。|Dokumen pemesanan yang dibatalkan atau ditolak tidak tersedia.|Los documentos de reservas canceladas o rechazadas no están disponibles.
처리 사유:|Reason:|原因：|理由：|Alasan:|Motivo:
파트너 계정|Partner account|合作伙伴账户|パートナーアカウント|Akun mitra|Cuenta de socio
가입 신청|Apply for access|申请加入|利用申請|Ajukan akses|Solicitar acceso
업체명|Company name|公司名称|会社名|Nama perusahaan|Nombre de la empresa
국가|Country|国家|国|Negara|País
전화번호|Phone number|电话号码|電話番号|Nomor telepon|Teléfono
웹사이트|Website|网站|ウェブサイト|Situs web|Sitio web
사업자등록번호|Business registration number|营业登记编号|事業者登録番号|Nomor registrasi usaha|Número de registro comercial
가입 신청 제출|Submit application|提交申请|申請を送信|Kirim pengajuan|Enviar solicitud
승인 대기|Awaiting approval|等待审核|承認待ち|Menunggu persetujuan|Pendiente de aprobación
승인됨|Approved|已批准|承認済み|Disetujui|Aprobado
거절됨|Rejected|已拒绝|却下|Ditolak|Rechazado
이용 중지|Suspended|已停用|利用停止|Ditangguhkan|Suspendido
업체 승인 후 예약·문서·정산을 이용할 수 있습니다.|Booking, documents and settlement are available after agency approval.|公司审核通过后可使用预订、文件和结算功能。|会社承認後に予約・書類・精算をご利用いただけます。|Pemesanan, dokumen dan penyelesaian tersedia setelah perusahaan disetujui.|Reservas, documentos y liquidaciones disponibles tras la aprobación.
업체 전체 예약|All company bookings|公司全部预订|会社の全予約|Semua pemesanan perusahaan|Todas las reservas de la empresa
본인 예약만 조회|Your bookings only|仅查看本人预订|自分の予約のみ|Hanya pemesanan Anda|Solo sus reservas
Sub 계정 관리|Sub account management|子账户管理|サブアカウント管理|Kelola sub akun|Gestión de subcuentas
파트너 가입·승인 관리|Agency applications and approvals|合作伙伴申请与审核|パートナー申請・承認管理|Pengajuan dan persetujuan mitra|Solicitudes y aprobaciones de agencias
신청자에게 업체 Master ID를 부여합니다. 승인 후 Master가 Sub ID 최대 20개를 초대합니다.|The applicant receives the agency Master ID. After approval, the Master can invite up to 20 Sub accounts.|申请人获得公司Master ID。审核通过后，Master最多可邀请20个子账户。|申請者に会社のMaster IDを発行します。承認後、Masterは最大20個のサブアカウントを招待できます。|Pemohon mendapat Master ID perusahaan. Setelah disetujui, Master dapat mengundang hingga 20 sub akun.|El solicitante recibe el Master ID de la agencia. Tras la aprobación, puede invitar hasta 20 subcuentas.
업체 / 국가|Agency / country|公司／国家|会社／国|Perusahaan / negara|Agencia / país
Master 담당자|Master account contact|Master账户联系人|Master担当者|Penanggung jawab Master|Contacto de la cuenta Master
승인|Approve|批准|承認|Setujui|Aprobar
업체에 공개할 처리 사유|Reason visible to the agency|向公司显示的处理原因|会社に表示する処理理由|Alasan yang terlihat oleh perusahaan|Motivo visible para la agencia
처리 저장|Save decision|保存处理结果|処理結果を保存|Simpan keputusan|Guardar decisión
신청 반려|Reject application|拒绝申请|申請を却下|Tolak pengajuan|Rechazar solicitud
업체 이용 중지|Suspend agency|停用公司|会社の利用を停止|Tangguhkan perusahaan|Suspender agencia
Sub 계정 중지|Suspend Sub account|停用子账户|サブアカウントを停止|Tangguhkan sub akun|Suspender subcuenta
Sub 계정 재활성|Reactivate Sub account|重新启用子账户|サブアカウントを再有効化|Aktifkan kembali sub akun|Reactivar subcuenta
Sub 계정 초대|Invite sub account|邀请子账户|サブアカウントを招待|Undang sub akun|Invitar subcuenta
초대 이메일|Invitation email|邀请邮箱|招待先メール|Email undangan|Correo de invitación
초대 링크 만들기|Create invitation link|生成邀请链接|招待リンクを作成|Buat tautan undangan|Crear enlace de invitación
초대 링크|Invitation link|邀请链接|招待リンク|Tautan undangan|Enlace de invitación
초대 수락|Accept invitation|接受邀请|招待を承諾|Terima undangan|Aceptar invitación
초대 코드|Invitation code|邀请码|招待コード|Kode undangan|Código de invitación
초대 대기|Invited|待接受邀请|招待中|Diundang|Invitada
사용 중|Active|使用中|利用中|Aktif|Activa
이용 재개|Reactivate|恢复使用|利用再開|Aktifkan kembali|Reactivar
초대 링크 재생성|Renew invitation link|重新生成邀请链接|招待リンク再作成|Perbarui tautan undangan|Renovar enlace de invitación
Sub ID는 업체당 최대 20개입니다.|Each agency can create up to 20 sub accounts.|每家公司最多可创建20个子账户。|1社につき最大20個のサブIDを作成できます。|Setiap perusahaan dapat membuat hingga 20 sub akun.|Cada empresa puede crear hasta 20 subcuentas.
계정 ID|Account ID|账户ID|アカウントID|ID akun|ID de cuenta
이메일|Email|邮箱|メール|Email|Correo
상태|Status|状态|状態|Status|Estado
작업|Actions|操作|操作|Tindakan|Acciones
복사|Copy|复制|コピー|Salin|Copiar
복사했습니다.|Copied.|已复制。|コピーしました。|Disalin.|Copiado.
초대 링크를 상대방에게 안전하게 전달해 주세요. 7일 후 만료됩니다.|Share the invitation link securely with the invited person. It expires in 7 days.|请将邀请链接安全地发送给受邀人。链接7天后过期。|招待した相手に安全にリンクを共有してください。7日で期限切れになります。|Bagikan tautan dengan aman kepada penerima. Berlaku 7 hari.|Comparta el enlace de forma segura con la persona invitada. Caduca en 7 días.
로그인한 이메일로 초대를 수락합니다.|Accept the invitation using the signed-in email.|使用当前登录邮箱接受邀请。|ログイン中のメールで招待を承諾します。|Terima undangan dengan email yang masuk.|Acepte la invitación con el correo de la sesión.
로그인 후 가입 신청을 진행해 주세요.|Sign in before applying.|请先登录后申请。|ログインしてから申請してください。|Masuk sebelum mengajukan akses.|Inicie sesión antes de solicitar acceso.
정산·인보이스|Settlement and invoices|结算和发票|精算・請求書|Penyelesaian dan invoice|Liquidaciones y facturas
서비스일 기준으로 청구·수납·미수·환급 대기를 확인합니다.|Review charges, receipts, balances and refunds by service date.|按服务日期查看应收、收款、未收和待退款金额。|利用日を基準に請求・入金・未収・返金待ちを確認します。|Tinjau tagihan, penerimaan, saldo, dan refund berdasarkan tanggal layanan.|Consulte cargos, cobros, saldos y reembolsos por fecha del servicio.
시작일|From|开始日期|開始日|Dari|Desde
종료일|To|结束日期|終了日|Sampai|Hasta
업체|Agency|公司|会社|Perusahaan|Agencia
정산 상태|Payment status|结算状态|精算状態|Status pembayaran|Estado de pago
조회|Apply filters|查询|検索|Terapkan filter|Aplicar filtros
CSV 다운로드|Download CSV|下载CSV|CSVダウンロード|Unduh CSV|Descargar CSV
청구 합계|Total charged|应收合计|請求合計|Total tagihan|Total facturado
순수납|Net receipts|净收款|純入金額|Penerimaan bersih|Cobros netos
미수액|Outstanding|未收款|未収額|Belum dibayar|Pendiente de cobro
환급 대기|Refund due|待退款|返金待ち|Refund terutang|Reembolso pendiente
미납|Unpaid|未付款|未入金|Belum dibayar|Sin pagar
일부 수납|Partially paid|部分付款|一部入金|Dibayar sebagian|Pago parcial
수납 완료|Paid|已付款|入金済み|Lunas|Pagado
청구 전|Not invoiced|未开票|請求前|Belum ditagih|Sin facturar
예약번호|Booking reference|预订编号|予約番号|Referensi pemesanan|Referencia de reserva
청구액|Charge|应收金额|請求額|Tagihan|Cargo
순수납액|Net received|净收金额|純入金額|Diterima bersih|Cobro neto
인보이스 PDF|Invoice PDF|发票PDF|請求書PDF|PDF invoice|Factura PDF
정산 상세|Settlement details|结算详情|精算詳細|Detail penyelesaian|Detalles de liquidación
입금 기록|Record receipt|记录收款|入金を記録|Catat penerimaan|Registrar cobro
환급 기록|Record refund|记录退款|返金を記録|Catat refund|Registrar reembolso
금액 (KRW)|Amount (KRW)|金额（KRW）|金額（KRW）|Jumlah (KRW)|Importe (KRW)
처리일|Transaction date|处理日期|処理日|Tanggal transaksi|Fecha de operación
처리 방법|Method|处理方式|方法|Metode|Método
은행 이체|Bank transfer|银行转账|銀行振込|Transfer bank|Transferencia bancaria
카드|Card|银行卡|カード|Kartu|Tarjeta
현금|Cash|现金|現金|Tunai|Efectivo
기타|Other|其他|その他|Lainnya|Otro
참조번호|Reference|参考编号|参照番号|Referensi|Referencia
메모|Note|备注|メモ|Catatan|Nota
기록 저장|Save record|保存记录|記録を保存|Simpan catatan|Guardar registro
정정|Void record|作废记录|記録を訂正|Batalkan catatan|Anular registro
정정 사유|Correction reason|更正原因|訂正理由|Alasan koreksi|Motivo de corrección
정정 완료|Voided|已作废|訂正済み|Dibatalkan|Anulado
이전|Previous|上一页|前へ|Sebelumnya|Anterior
다음|Next|下一页|次へ|Berikutnya|Siguiente
해당 기간의 정산 내역이 없습니다.|No settlement records for this period.|该期间暂无结算记录。|この期間の精算履歴はありません。|Tidak ada catatan untuk periode ini.|No hay registros para este periodo.
이 화면은 입금·환급 기록입니다. 실제 결제·송금·환불을 실행하지 않습니다.|This is a receipts and refunds ledger. It does not execute payments, transfers or refunds.|此页面仅记录收款和退款，不执行实际支付、转账或退款。|この画面は入金・返金の記録です。実際の決済・送金・返金は行いません。|Ini adalah buku penerimaan dan refund. Tidak menjalankan pembayaran, transfer, atau refund.|Este es un registro de cobros y reembolsos. No ejecuta pagos, transferencias ni devoluciones.
원문 보기|View original|查看原文|原文を見る|Lihat teks asli|Ver original
번역 미등록 · 원문을 표시합니다.|Translation unavailable. Showing the original.|尚无翻译，显示原文。|翻訳未登録のため原文を表示します。|Terjemahan belum tersedia. Menampilkan teks asli.|Traducción no disponible. Se muestra el original.
검토된 번역|Reviewed translation|已审核翻译|確認済みの翻訳|Terjemahan ditinjau|Traducción revisada
서울|Seoul|首尔|ソウル|Seoul|Seúl
부산|Busan|釜山|釜山|Busan|Busan
제주|Jeju|济州|済州|Jeju|Jeju
공항 이동|Airport transfer|机场接送|空港送迎|Antar jemput bandara|Traslado al aeropuerto
데이 투어|Day tour|一日游|日帰りツアー|Tur harian|Excursión de un día
맞춤 여행|Tailor-made tour|定制旅行|オーダーメイド旅行|Tur khusus|Viaje a medida
서울 공항 프라이빗 이동|Seoul private airport transfer|首尔私人机场接送|ソウル空港プライベート送迎|Antar jemput bandara pribadi Seoul|Traslado privado al aeropuerto de Seúl
서울의 하루, 시티 하이라이트|A day in Seoul: city highlights|首尔一日精华游|ソウルの一日・市内ハイライト|Sehari di Seoul: sorotan kota|Un día en Seúl: lo mejor de la ciudad
부산 프라이빗 데이 투어|Busan private day tour|釜山私人一日游|釜山プライベート日帰りツアー|Tur harian pribadi Busan|Excursión privada de un día en Busan
제주 맞춤 단체 여정|Jeju tailor-made group itinerary|济州定制团体行程|済州オーダーメイド団体旅行|Jadwal grup khusus Jeju|Itinerario de grupo a medida en Jeju
프라이빗|Private|私人|プライベート|Pribadi|Privado
문화·산책|Culture and walks|文化与漫步|文化・散策|Budaya dan jalan kaki|Cultura y paseos
소규모 그룹|Small group|小团|少人数グループ|Grup kecil|Grupo pequeño
편도 이동|One-way transfer|单程接送|片道送迎|Transfer satu arah|Traslado de ida
약 7시간|About 7 hours|约7小时|約7時間|Sekitar 7 jam|Unas 7 horas
약 8시간|About 8 hours|约8小时|約8時間|Sekitar 8 jam|Unas 8 horas
일정 협의|On request|行程协商|日程応相談|Sesuai permintaan|A consultar
전용 차량 1대|One private vehicle|一辆专车|専用車1台|Satu kendaraan pribadi|Un vehículo privado
기사 서비스|Driver service|司机服务|ドライバーサービス|Layanan pengemudi|Servicio de conductor
기본 통행료|Basic tolls|基本通行费|基本通行料|Tol dasar|Peajes básicos
가이드 동행|Guide service|导游陪同|ガイド同行|Layanan pemandu|Servicio de guía
일정 내 입장료|Itinerary admission fees|行程内门票|日程内の入場料|Tiket masuk sesuai jadwal|Entradas del itinerario
투어 운영|Tour operation|行程运营|ツアー運営|Operasional tur|Operación del tour
그룹 전용 차량|Private group vehicle|团队专车|グループ専用車|Kendaraan pribadi grup|Vehículo privado del grupo
기본 투어 운영|Basic tour operation|基本行程运营|基本ツアー運営|Operasional tur dasar|Operación básica del tour
맞춤 일정 상담|Custom itinerary consultation|定制行程咨询|旅程の個別相談|Konsultasi jadwal khusus|Asesoramiento de itinerario
조건별 견적 검토|Quote review for your requirements|按需求审核报价|条件に応じた見積確認|Tinjauan penawaran sesuai kebutuhan|Revisión de presupuesto según requisitos
로그인이 필요합니다.|Sign-in is required.|请先登录。|ログインが必要です。|Harap masuk.|Es necesario iniciar sesión.
파트너 가입과 업체 승인이 필요합니다. 파트너 계정 화면을 확인해 주세요.|Agency approval is required. Please check your partner account.|需要公司审核通过，请查看合作伙伴账户。|会社の承認が必要です。パートナーアカウントをご確認ください。|Persetujuan perusahaan diperlukan. Periksa akun mitra.|Se requiere aprobación de la agencia. Revise su cuenta de socio.
처리 중 문제가 발생했습니다.|The request could not be completed.|请求处理失败。|処理を完了できませんでした。|Permintaan tidak dapat diselesaikan.|No se pudo completar la solicitud.
이 작업을 수행할 직원 권한이 없습니다.|Your staff role does not allow this action.|当前员工角色无权执行此操作。|この操作を実行するスタッフ権限がありません。|Peran staf Anda tidak mengizinkan tindakan ini.|Tu rol de empleado no permite esta acción.
편집 중 다른 변경이 반영되었습니다. 새로고침해 주세요.|Other changes were applied while you were editing. Refresh this page.|编辑期间数据已更新，请刷新页面。|編集中に別の変更が反映されました。ページを更新してください。|Perubahan lain diterapkan saat Anda mengedit. Muat ulang halaman.|Se aplicaron otros cambios mientras editabas. Actualiza la página.
저장|Save|保存|保存|Simpan|Guardar
처리 중|Processing|处理中|処理中|Memproses|Procesando
로그인한 계정|Signed-in account|当前登录账户|ログイン中のアカウント|Akun yang masuk|Cuenta de la sesión
다시 신청|Apply again|重新申请|再申請|Ajukan kembali|Volver a solicitar
이력을 불러오는 중입니다.|Loading history.|正在加载记录。|履歴を読み込み中です。|Memuat riwayat.|Cargando historial.
요청이 접수되었습니다.|Your request was submitted.|申请已提交。|申請を受け付けました。|Permintaan terkirim.|Solicitud enviada.
기록을 저장했습니다.|Record saved.|记录已保存。|記録を保存しました。|Catatan disimpan.|Registro guardado.
복귀|Back|返回|戻る|Kembali|Volver
파트너 참조번호|Partner reference|合作伙伴参考号|パートナー参照番号|Referensi mitra|Referencia del socio
예약 요청이 접수되었습니다|Booking request received|已收到预订申请|予約申請を受け付けました|Permintaan pemesanan diterima|Solicitud de reserva recibida
예약 상태를 확인해 주세요|Please check your booking status|请查看预订状态|予約状態をご確認ください|Periksa status pemesanan Anda|Consulte el estado de la reserva
예약 접수 결과|Booking request result|预订申请结果|予約申請結果|Hasil pengajuan pemesanan|Resultado de la solicitud
상품 화면으로 돌아가기|Back to tours|返回产品列表|商品一覧に戻る|Kembali ke tur|Volver a tours
파트너 상담 열기|Open partner support|打开合作伙伴咨询|パートナー相談を開く|Buka bantuan mitra|Abrir soporte para socios
인원 / 요청 금액|Travelers / amount|人数／金额|人数・申請金額|Peserta / jumlah|Viajeros / importe
파트너 로그인이 필요합니다|Partner sign-in required|需要合作伙伴登录|パートナーログインが必要です|Masuk mitra diperlukan|Se requiere acceso de socio
본인 계정으로 접수한 예약을 확인할 수 있습니다.|View bookings available to your account.|查看您账户权限内的预订。|アカウントの権限内の予約を確認できます。|Lihat pemesanan sesuai akses akun Anda.|Consulte las reservas autorizadas para su cuenta.
공개된 상품을 선택하고 예약을 신청할 수 있습니다.|Choose a published product and request a booking.|选择已发布的产品并申请预订。|公開商品を選んで予約を申請できます。|Pilih produk yang diterbitkan dan ajukan pemesanan.|Elija un producto publicado y solicite una reserva.
예약 요청 후 OP 확인이 필요합니다. 운영일·요금·재고가 등록된 날짜에 접수할 수 있으며 실제 공급사 예약·결제는 별도입니다.|Requests need operator confirmation. Bookable dates require configured rates and inventory. Supplier booking and payment are handled separately.|申请需运营人员确认。仅可预订已设置价格和库存的日期。供应商预订和支付另行处理。|申請後に担当者の確認が必要です。料金・在庫設定済みの日のみ受付可能です。仕入先予約と決済は別途行います。|Permintaan memerlukan konfirmasi operator. Tanggal tersedia harus memiliki tarif dan stok. Pemesanan pemasok dan pembayaran ditangani terpisah.|Las solicitudes requieren confirmación del operador. Las fechas deben tener tarifas e inventario. Reservas con proveedores y pagos se gestionan por separado.
이 화면은 플랫폼의 예약 상태를 표시합니다. 결제·환불 및 외부 공급사 동기화는 별도 운영 업무입니다.|This shows the portal booking status. Payment, refunds and supplier updates are managed separately.|此处显示平台预订状态。支付、退款及供应商同步另行处理。|この画面はポータルの予約状態を表示します。決済・返金・仕入先連携は別途管理します。|Ini menampilkan status pemesanan portal. Pembayaran, refund, dan pemasok dikelola terpisah.|Esta pantalla muestra el estado de la reserva. Pagos, reembolsos y proveedores se gestionan por separado.
픽업 위치, 서비스 언어 등 필요한 조건을 남겨 주세요.|Add pickup location, service language and other requests.|请填写接送地点、服务语言等要求。|お迎え場所・サービス言語などの条件を記入してください。|Tambahkan lokasi jemput, bahasa layanan, dan permintaan lain.|Indique recogida, idioma del servicio y otras solicitudes.
운영일을 확인하고 있습니다.|Checking operating dates.|正在查询营业日期。|営業日を確認中です。|Memeriksa tanggal operasional.|Consultando fechas de operación.
Black-out · 판매 중지일입니다.|Blackout date. Sales are closed.|该日期暂停销售。|販売停止日です。|Tanggal blackout. Penjualan ditutup.|Fecha bloqueada. Venta cerrada.
선택일 재고가 소진되었거나 판매 기간이 아닙니다.|The date is sold out or outside the sales period.|所选日期库存已售罄或不在销售期内。|選択日は売り切れ、または販売期間外です。|Tanggal habis terjual atau di luar periode penjualan.|La fecha está agotada o fuera del periodo de venta.
선택일의 요금·재고가 아직 등록되지 않았습니다.|Rates and inventory are not configured for this date.|所选日期尚未设置价格和库存。|選択日の料金・在庫は未設定です。|Tarif dan stok tanggal ini belum diatur.|No se han configurado tarifas e inventario para esta fecha.
판매 가능 날짜 보기|View available dates|查看可预订日期|販売日を表示|Lihat tanggal tersedia|Ver fechas disponibles
잔여 |Available |剩余 |残り |Tersedia |Disponible 
할인 ·|Discount ·|优惠 ·|割引 ·|Diskon ·|Descuento ·
적용환율: 1|Exchange rate: 1|适用汇率：1|適用為替：1|Kurs: 1|Tipo de cambio: 1
적용 가능한 할인 중 최대 할인 1개만 반영합니다.|Only the largest eligible discount applies.|仅适用符合条件的最大一项优惠。|適用可能な最大の割引1件のみを反映します。|Hanya diskon terbesar yang berlaku.|Solo se aplica el mayor descuento disponible.
견적 유효시간:|Quote expires:|报价有效期：|見積有効期限：|Penawaran berlaku hingga:|El presupuesto vence:
까지| until| 截止| まで| hingga| hasta
까지 유효| valid until| 前有效| まで有効| berlaku hingga| válido hasta
선택 가능한 패키지·옵션·시간대가 없습니다. 담당 OP에게 문의해 주세요.|No selectable package, option or time slot. Contact our operator.|暂无可选套餐、选项或时段，请联系运营人员。|選択できるパッケージ・オプション・時間帯がありません。担当者へお問い合わせください。|Tidak ada paket, opsi atau jadwal tersedia. Hubungi operator.|No hay paquetes, opciones u horarios disponibles. Contacte al operador.
성인 (|Adult (|成人（|大人（|Dewasa (|Adulto (
아동 (|Child (|儿童（|子供（|Anak (|Niño (
유아 (|Infant (|婴幼儿（|幼児（|Bayi (|Bebé (
세 이상)| years and over)|岁以上）|歳以上）| tahun ke atas)| años o más)
세)| years)|岁）|歳）| tahun)| años)
세 미만)| years under)|岁以下）|歳未満）| tahun ke bawah)| años, menor de)
성인 최소|Minimum adults|最低成人人数|大人の最低人数|Minimum dewasa|Mínimo de adultos
명 · 총| people · total|人 · 总计|名・合計| orang · total| personas · total
미팅·픽업:|Meeting / pickup:|集合／接送：|集合・お迎え：|Pertemuan / jemput:|Encuentro / recogida:
시간대별 재고를 확인하고 있습니다.|Checking time-slot availability.|正在查询时段库存。|時間帯別の在庫を確認中です。|Memeriksa stok per jadwal.|Consultando disponibilidad por horario.
선택한 날짜·시간대는 Black-out입니다.|The selected date or slot is closed.|所选日期或时段暂停销售。|選択した日・時間帯は販売停止です。|Tanggal atau jadwal dipilih ditutup.|La fecha u horario seleccionado está bloqueado.
선택한 날짜·시간대는 판매 준비 중입니다.|The selected date or slot is not on sale yet.|所选日期或时段尚未开放销售。|選択した日・時間帯は販売準備中です。|Tanggal atau jadwal belum dijual.|La fecha u horario aún no está a la venta.
선택한 시간대가 품절되었거나 접수가 종료되었습니다.|This slot is sold out or booking has closed.|该时段已售罄或已截止预订。|時間帯が満席、または受付終了です。|Jadwal habis terjual atau pemesanan ditutup.|El horario está agotado o cerrado.
판매일 보기|View selling dates|查看销售日期|販売日を見る|Lihat tanggal penjualan|Ver fechas de venta
· 아동|· Children|· 儿童|・子供|· Anak|· Niños
· 유아|· Infants|· 婴幼儿|・幼児|· Bayi|· Bebés
성인 1명|One adult|每位成人|大人1名|Satu dewasa|Un adulto
아동 1명|One child|每位儿童|子供1名|Satu anak|Un niño
유아 1명|One infant|每位婴幼儿|幼児1名|Satu bayi|Un bebé
수량 1개|One unit|每单位|1単位|Satu unit|Una unidad
수량|Quantity|数量|数量|Jumlah|Cantidad
돌아가기|Back|返回|戻る|Kembali|Volver
(한국 시간)|(Korea time)|（韩国时间）|（韓国時間）|(waktu Korea)|(hora de Corea)
 · 예약 수량 | · Units | · 预订数量 |・予約数量 | · Jumlah unit | · Unidades 
명 /| people /|人 /|名 /| orang /| personas /
· 어드민과 파트너 화면에서 동일한 문서를 제공합니다.|· The admin and partner screens share the same documents.|· 管理后台和合作伙伴页面提供相同文件。|・管理画面とパートナー画面で同じ書類を提供します。|· Layar admin dan mitra menggunakan dokumen yang sama.|· Administración y socios comparten los mismos documentos.
확정서와 인보이스를 생성하고 있습니다. 잠시 후 자동으로 갱신됩니다.|Generating confirmation and invoice. The page will refresh automatically.|正在生成确认书和发票，页面将自动更新。|確認書と請求書を作成中です。自動更新されます。|Membuat konfirmasi dan invoice. Halaman diperbarui otomatis.|Generando confirmación y factura. La página se actualizará automáticamente.
문서 발급을 완료하지 못했습니다. 담당자가 발급 상태를 확인할 수 있습니다.|Document generation is incomplete. Your operator can check the issue status.|文件尚未签发完成，运营人员可查询签发状态。|書類の発行が完了していません。担当者が状態を確認できます。|Penerbitan belum selesai. Operator dapat memeriksa status.|La emisión está incompleta. El operador puede revisar el estado.
정호여행사 홈|Jung Ho Travel home|正浩旅行社首页|Jung Ho Travelホーム|Beranda Jung Ho Travel|Inicio de Jung Ho Travel
한국 여행 풍경 일러스트|Korea travel landscape|韩国旅行风景插图|韓国の旅行風景|Ilustrasi pemandangan Korea|Ilustración de paisajes de Corea
연결됨|Connected|已连接|接続済み|Terhubung|Conectado
연결 대기|Awaiting connection|等待连接|接続待ち|Menunggu koneksi|Pendiente de conexión
AI 안내 · 담당 OP 인계|AI support · operator handoff|AI咨询 · 转交运营人员|AI案内・担当者への引継ぎ|Bantuan AI · alih ke operator|Soporte IA · derivación al operador
기본 안내 · AI 연결 대기|Basic support · AI not connected|基础咨询 · AI尚未连接|基本案内・AI接続待ち|Bantuan dasar · AI belum terhubung|Soporte básico · IA sin conectar
상담 닫기|Close support|关闭咨询|相談を閉じる|Tutup bantuan|Cerrar soporte
나|You|您|あなた|Anda|Usted
확인 중입니다.|Checking.|正在确认。|確認中です。|Memeriksa.|Consultando.
담당 OP 문의 목록에 접수했습니다.|Submitted to the operator queue.|已提交至运营咨询列表。|担当者の問い合わせ一覧に登録しました。|Dikirim ke antrean operator.|Enviado a la cola del operador.
담당자에게 전달할 내용|Message for your operator|给运营人员的留言|担当者へのメッセージ|Pesan untuk operator|Mensaje para el operador
예약번호, 여행 기간, 인원과 요청 사항|Booking reference, dates, travelers and requests|预订编号、日期、人数和要求|予約番号・日程・人数・ご要望|Referensi, tanggal, peserta dan permintaan|Referencia, fechas, viajeros y solicitudes
문의 접수|Submit inquiry|提交咨询|問い合わせを送信|Kirim pertanyaan|Enviar consulta
상담 질문|Support question|咨询问题|相談内容|Pertanyaan bantuan|Pregunta de soporte
상품이나 예약에 대해 질문하세요|Ask about a tour or booking|咨询产品或预订|商品や予約についてご質問ください|Tanyakan tur atau pemesanan|Pregunte por un tour o reserva
질문 보내기|Send question|发送问题|質問を送信|Kirim pertanyaan|Enviar pregunta
담당 OP에게 문의 남기기|Leave a message for an operator|给运营人员留言|担当者に問い合わせる|Tinggalkan pesan untuk operator|Dejar un mensaje al operador
안녕하세요. 정호여행사 파트너 상담입니다. 상품과 예약 요청 방법을 안내하고, 필요한 문의를 OP에게 전달할 수 있습니다.|Welcome to Jung Ho Travel partner support. We can explain products and booking requests and send your inquiry to an operator.|欢迎使用正浩旅行社合作伙伴咨询。我们可介绍产品和预订申请，并将咨询转交运营人员。|Jung Ho Travelパートナー相談へようこそ。商品・予約申請のご案内と担当者への問い合わせができます。|Selamat datang di bantuan mitra Jung Ho Travel. Kami menjelaskan produk dan pengajuan pemesanan serta meneruskan pertanyaan ke operator.|Bienvenido al soporte de Jung Ho Travel. Podemos explicar productos y solicitudes de reserva y enviar su consulta a un operador.
공항과 서울 시내를 잇는 우리 일행만의 이동. 선택한 차량의 승객·수하물 정원을 기준으로 예약을 요청합니다.|Private transport between the airport and central Seoul. Request a booking within the chosen vehicle's passenger and luggage limits.|提供机场与首尔市区之间的私人接送。请按所选车辆的乘客与行李容量申请预订。|空港とソウル市内を結ぶ専用送迎です。選択車両の乗客・荷物定員内でご予約ください。|Transportasi pribadi antara bandara dan pusat Seoul. Ajukan sesuai kapasitas penumpang dan bagasi kendaraan.|Transporte privado entre el aeropuerto y Seúl. Solicite dentro de los límites de pasajeros y equipaje del vehículo.
궁궐과 오래된 골목, 도시의 풍경을 함께 보는 하루. 파트너의 인원과 서비스 날짜를 기준으로 접수합니다.|A day exploring palaces, historic lanes and city views. Requests are based on your group size and service date.|一天探索宫殿、古老街巷和城市景观。按人数和服务日期提交申请。|宮殿・古い路地・街の風景を楽しむ一日。人数と利用日を基準に受け付けます。|Sehari menjelajahi istana, gang bersejarah dan pemandangan kota. Pengajuan sesuai jumlah peserta dan tanggal layanan.|Un día entre palacios, calles históricas y paisajes urbanos. Solicitudes según grupo y fecha del servicio.
바다와 로컬 명소를 작은 그룹으로 둘러보는 일정. 그룹 수와 실제 여행자 수를 별도로 기록합니다.|Explore the coast and local sights in a small group. Group count and traveler count are recorded separately.|小团游览海岸和当地景点。团队数与实际旅客人数分别记录。|少人数で海辺と地元の名所を巡ります。グループ数と実際の人数は別に記録します。|Jelajahi pantai dan tempat lokal dalam grup kecil. Jumlah grup dan peserta dicatat terpisah.|Explore la costa y lugares locales en grupo pequeño. Grupos y viajeros se registran por separado.
여행 기간·인원·숙박·가이드 조건에 맞춰 설계하는 단체 일정. 담당 OP에게 견적 문의를 남겨 주세요.|A group itinerary tailored to dates, travelers, accommodation and guide needs. Ask your operator for a quote.|根据日期、人数、住宿和导游需求定制团体行程。请向运营人员询价。|日程・人数・宿泊・ガイド条件に合わせた団体旅行です。担当者に見積をご相談ください。|Jadwal grup sesuai tanggal, peserta, akomodasi dan pemandu. Minta penawaran kepada operator.|Itinerario de grupo según fechas, viajeros, alojamiento y guía. Solicite presupuesto al operador.
검토용 조건: 접수 후 OP가 운행 가능 여부와 추가요금을 확인합니다. 취소 조건은 확정 안내에서 확인해 주세요.|Demo terms: after your request, the operator checks availability and additional fees. Check cancellation terms in the confirmation.|演示条件：申请后由运营人员确认可用性及附加费用。取消条件请以确认通知为准。|デモ条件：申請後に運行可否と追加料金を確認します。取消条件は確定案内をご確認ください。|Ketentuan demo: operator memeriksa ketersediaan dan biaya tambahan setelah pengajuan. Periksa ketentuan pembatalan dalam konfirmasi.|Condiciones de demostración: el operador revisa disponibilidad y cargos adicionales. Consulte la cancelación en la confirmación.
검토용 조건: 운영 가능 날짜·언어·관광지 휴무는 OP 확인이 필요합니다. 접수만으로 투어가 확정되지는 않습니다.|Demo terms: available dates, language and attraction closures require operator review. A request does not confirm the tour.|演示条件：运营日期、语言及景点休息日需运营人员确认。提交申请不代表行程已确认。|デモ条件：営業日・言語・観光地の休業日は担当者の確認が必要です。申請だけでは確定しません。|Ketentuan demo: tanggal, bahasa dan penutupan objek wisata perlu diperiksa operator. Pengajuan belum mengonfirmasi tur.|Condiciones de demostración: fechas, idioma y cierres requieren revisión del operador. La solicitud no confirma el tour.
검토용 조건: 그룹당 최대 6명입니다. 픽업 위치와 세부 일정은 OP가 확인한 뒤 안내합니다.|Demo terms: up to 6 travelers per group. Pickup and itinerary are provided after operator review.|演示条件：每组最多6人。接送地点与详细行程经运营人员确认后通知。|デモ条件：1グループ最大6名。お迎え場所と詳細日程は担当者確認後にご案内します。|Ketentuan demo: maksimal 6 peserta per grup. Penjemputan dan jadwal diberikan setelah pemeriksaan operator.|Condiciones de demostración: máximo 6 viajeros por grupo. Recogida e itinerario tras la revisión del operador.
가격 미설정 상품입니다. 무료 예약으로 처리하지 않고 견적 문의로 접수합니다.|No price is configured. Submit a quote inquiry; this is not a free booking.|此产品尚未定价，请提交询价，并非免费预订。|価格未設定商品です。無料予約ではなく見積相談として受け付けます。|Harga belum diatur. Kirim permintaan penawaran; ini bukan pemesanan gratis.|Sin precio configurado. Solicite presupuesto; no es una reserva gratuita.

상품 상세|Product details|产品详情|商品詳細|Detail produk|Detalles del producto
예약 확정은 언제인가요?|When is a booking confirmed?|何时确认预订？|予約はいつ確定しますか？|Kapan pemesanan dikonfirmasi?|¿Cuándo se confirma una reserva?
공항 이동 정원 안내|Airport transfer capacity|机场接送人数限制|空港送迎の定員|Kapasitas antar jemput bandara|Capacidad del traslado al aeropuerto
예약 접수는 요청이 저장된 상태입니다. OP가 공급사와 운영 조건을 확인한 뒤 별도로 확정 안내를 드립니다.|A request has been saved. The operator checks the supplier and service conditions before confirming separately.|申请已保存。运营人员确认供应商及服务条件后，将另行发送确认通知。|予約申請が保存された状態です。担当者が仕入先・提供条件を確認後、別途確定をご案内します。|Permintaan telah disimpan. Operator memeriksa pemasok dan ketentuan layanan sebelum mengonfirmasi secara terpisah.|La solicitud está guardada. El operador revisa proveedor y condiciones antes de confirmar por separado.
파트너 상담에서 예약번호와 변경 내용을 남겨 주세요. 취소료·차액·공급사 처리 결과를 확인한 뒤 안내합니다. 챗봇은 예약을 직접 변경하거나 취소하지 않습니다.|Send the reference and requested change in partner support. The operator checks fees, price differences and supplier results. The chatbot cannot change or cancel bookings.|请在合作伙伴咨询中提供预订编号和变更要求。运营人员核对费用、差额及供应商处理结果后回复。聊天机器人不能直接变更或取消预订。|パートナー相談に予約番号と変更内容をご記入ください。取消料・差額・仕入先の結果を確認後にご案内します。チャットボットは予約変更・取消を行いません。|Kirim referensi dan perubahan melalui bantuan mitra. Operator memeriksa biaya, selisih harga dan hasil pemasok. Chatbot tidak mengubah atau membatalkan pemesanan.|Envíe referencia y cambios al soporte. El operador revisa gastos, diferencias y respuesta del proveedor. El chatbot no modifica ni cancela reservas.
관리자가 예약을 확정하면 확정서와 인보이스 PDF를 자동 발급합니다. 내 예약 상세에서 같은 원본 파일을 내려받을 수 있습니다. 이메일 발송은 OP가 수신자와 첨부 문서를 확인한 뒤 진행합니다.|Confirmation and invoice PDFs are issued after admin confirmation. Download the same originals from booking details. The operator reviews the recipient and attachments before emailing.|管理员确认预订后自动签发确认书和发票PDF。可在预订详情下载相同原件。运营人员核对收件人和附件后发送邮件。|管理者の予約確定後、確認書と請求書PDFを発行します。予約詳細で同じ原本をダウンロードできます。担当者が宛先と添付を確認してメール送信します。|PDF konfirmasi dan invoice diterbitkan setelah admin mengonfirmasi. Unduh dokumen asli yang sama dari detail pemesanan. Operator meninjau penerima dan lampiran sebelum mengirim email.|Los PDF se emiten al confirmar el administrador. Descargue los mismos originales desde la reserva. El operador revisa destinatario y adjuntos antes de enviarlos.
관광지 운영일·운영시간은 최종 일정과 공식 안내를 대조해야 합니다. 필요한 경우 OP에게 관광지 검증을 요청해 주세요. 현재 상담은 실시간 휴무 검증을 수행하지 않습니다.|Attraction dates and hours must be checked against the final itinerary and official notices. Ask the operator to verify if needed. This support does not check closures in real time.|景点营业日期和时间需与最终行程及官方公告核对。必要时请运营人员核查。此咨询不实时验证休息日。|観光地の営業日・時間は最終日程と公式案内との照合が必要です。担当者へ確認をご依頼ください。この相談では休業日のリアルタイム検証は行いません。|Tanggal dan jam objek wisata perlu dicocokkan dengan jadwal akhir dan pengumuman resmi. Minta operator memverifikasi. Bantuan ini tidak memeriksa penutupan langsung.|Los horarios deben cotejarse con el itinerario y avisos oficiales. Solicite verificación al operador. Este soporte no verifica cierres en tiempo real.
AI 연결 대기 · 등록된 상품/정책을 바탕으로 기본 안내합니다.|AI not connected. Basic guidance uses the registered products and policies.|AI尚未连接，基于已登记产品和政策提供基础说明。|AI接続待ち。登録済み商品・条件に基づく基本案内です。|AI belum terhubung. Panduan dasar menggunakan produk dan kebijakan terdaftar.|IA sin conectar. La orientación básica usa productos y políticas registrados.
상품과 예약 접수, 변경·취소 요청 방법을 안내할 수 있습니다. 확인되지 않은 운영 조건이나 맞춤 단체 견적은 아래 담당자 문의 버튼으로 남겨 주세요.|We can explain products, booking requests and how to request changes or cancellations. Use the operator inquiry button for unverified conditions or custom group quotes.|可介绍产品、预订申请以及变更和取消申请方式。未确认的服务条件或定制团体报价，请通过运营咨询按钮提交。|商品・予約申請・変更取消の依頼方法をご案内します。未確認の条件や団体見積は担当者への問い合わせをご利用ください。|Kami menjelaskan produk, pengajuan pemesanan serta permintaan perubahan atau pembatalan. Gunakan tombol operator untuk ketentuan belum terverifikasi atau penawaran grup khusus.|Podemos explicar productos y solicitudes de reserva, cambios o cancelación. Use el botón del operador para condiciones no verificadas o presupuestos de grupo.
상담하려면 파트너 로그인이 필요합니다.|Sign in to contact partner support.|请登录后咨询。|相談にはパートナーログインが必要です。|Masuk untuk menghubungi bantuan mitra.|Inicie sesión para consultar al soporte.
초대가 만료되었거나 로그인 이메일이 초대받은 이메일과 다릅니다.|The invitation expired or the signed-in email does not match the recipient.|邀请已过期，或登录邮箱与受邀邮箱不符。|招待の期限切れ、またはログイン中のメールが招待先と異なります。|Undangan kedaluwarsa atau email masuk berbeda dengan penerima.|La invitación caducó o el correo no coincide con el destinatario.
이미 파트너 계정이 연결되어 있습니다.|A partner account is already linked.|已关联合作伙伴账户。|パートナーアカウントは接続済みです。|Akun mitra sudah ditautkan.|Ya hay una cuenta de socio vinculada.
초대 링크를 확인해 주세요.|Check the invitation link.|请检查邀请链接。|招待リンクをご確認ください。|Periksa tautan undangan.|Revise el enlace de invitación.
Master 계정 권한이 필요합니다.|Master account access is required.|需要Master账户权限。|Masterアカウントの権限が必要です。|Akses akun Master diperlukan.|Se requiere acceso de cuenta Master.
계정 상태가 변경되었습니다.|Account information changed. Refresh and try again.|账户状态已更改，请刷新后重试。|アカウントの状態が変わりました。再読み込みしてお試しください。|Status akun berubah. Muat ulang dan coba lagi.|El estado de la cuenta cambió. Actualice e inténtelo de nuevo.
이미 등록되거나 초대된 이메일입니다.|This email is already registered or invited.|此邮箱已注册或已被邀请。|登録済み、または招待済みのメールです。|Email sudah terdaftar atau diundang.|Este correo ya está registrado o invitado.
파트너에게 이메일 발송|Email partner|向合作伙伴发送邮件|パートナーにメール送信|Kirim email ke mitra|Enviar correo al socio
발송 상태 확인|Check delivery status|查询发送状态|送信状態を確認|Periksa status pengiriman|Consultar estado del envío

 선택| select| 选择| 選択| pilih| seleccionar
 예약 선택| booking selection| 预订选择| 予約選択| pilihan pemesanan| selección de reserva
주 메뉴|Main menu|主菜单|メインメニュー|Menu utama|Menú principal
단위|Unit|单位|単位|Unit|Unidad
선택 조건 재고|Selected resource usage|所选条件使用库存|選択条件の在庫使用|Penggunaan stok pilihan|Uso de recursos seleccionado
사용|used|使用|使用|digunakan|utilizado
Incheon / Gimpo · Private transfer|Incheon / Gimpo · Private transfer|仁川／金浦 · 私人接送|仁川・金浦・プライベート送迎|Incheon / Gimpo · Transfer pribadi|Incheon / Gimpo · Traslado privado
Seoul · Culture & city walk|Seoul · Culture & city walk|首尔 · 文化与城市漫步|ソウル・文化と街歩き|Seoul · Budaya dan jalan kota|Seúl · Cultura y paseo urbano
Busan · Coast & local stories|Busan · Coast & local stories|釜山 · 海岸与当地故事|釜山・海岸と地元の物語|Busan · Pantai dan cerita lokal|Busan · Costa e historias locales
Jeju · Tailor-made itinerary|Jeju · Tailor-made itinerary|济州 · 定制行程|済州・オーダーメイド旅程|Jeju · Jadwal khusus|Jeju · Itinerario a medida

명 ·| people ·|人 ·|名 ·| orang ·| personas ·
선택과 입력 초안은 본인 계정에 저장됩니다. 30일 동안 변경하지 않으면 만료됩니다.|Selections and drafts are saved to your account. They expire after 30 days without changes.|选择和输入草稿保存在本人账户中，30天未修改后到期。|選択内容と入力下書きは本人のアカウントに保存され、30日間変更がないと期限切れになります。|Pilihan dan draf disimpan di akun Anda. Draf kedaluwarsa setelah 30 hari tanpa perubahan.|Las selecciones y borradores se guardan en tu cuenta y caducan tras 30 días sin cambios.
저장된 금액은 마지막 확인 금액이며 재고를 보장하지 않습니다. 접수 전 전체 조건을 다시 계산해 주세요.|Saved amounts are the last checked prices and do not reserve stock. Recalculate all items before submitting.|保存金额为上次核价结果，不保证库存。提交前请重新计算全部条件。|保存金額は前回確認時の金額で、在庫を確保しません。送信前に全項目を再計算してください。|Harga tersimpan adalah harga terakhir yang diperiksa dan tidak menjamin stok. Hitung ulang semua item sebelum mengirim.|Los importes guardados son los últimos precios consultados y no reservan existencias. Recalcula todos los artículos antes de enviar.
입력 초안을 저장하고 있습니다.|Saving your draft.|正在保存输入草稿。|入力下書きを保存中です。|Menyimpan draf Anda.|Guardando el borrador.
입력 초안이 아직 저장되지 않았습니다.|Draft changes have not been saved yet.|输入草稿尚未保存。|入力下書きはまだ保存されていません。|Perubahan draf belum tersimpan.|Los cambios del borrador aún no se han guardado.
주문함이 저장되었습니다.|Cart saved.|购物车已保存。|カートを保存しました。|Keranjang tersimpan.|Carrito guardado.
주문함을 불러오고 있습니다.|Loading your cart.|正在加载购物车。|カートを読み込み中です。|Memuat keranjang Anda.|Cargando el carrito.
보관 기한|Saved until|保留期限|保存期限|Disimpan hingga|Guardado hasta
다른 창의 변경을 덮어쓰지 않았습니다. 현재 입력 대신 최신 저장 내용을 불러와 다시 검토해 주세요.|Changes from another tab were preserved. Load the latest saved cart and review it again.|未覆盖其他窗口的修改。请加载最新保存内容并重新检查。|別の画面の変更は上書きしていません。最新の保存内容を読み込み、再確認してください。|Perubahan dari tab lain tidak ditimpa. Muat keranjang terbaru dan periksa kembali.|Se han conservado los cambios de otra pestaña. Carga el carrito guardado más reciente y revísalo.
입력 초안 저장·재시도|Save or retry draft|保存草稿／重试|下書き保存・再試行|Simpan atau coba lagi draf|Guardar o reintentar borrador
현재 입력 대신 최신 저장 내용 불러오기|Replace current inputs with latest saved cart|用最新保存内容替换当前输入|現在の入力を最新の保存内容に置き換える|Ganti input saat ini dengan keranjang tersimpan terbaru|Sustituir datos actuales por el último carrito guardado
항목 조건 수정|Edit item selection|修改项目条件|項目の条件を編集|Ubah pilihan item|Editar selección del artículo
항목 변경 저장|Save item changes|保存项目修改|項目の変更を保存|Simpan perubahan item|Guardar cambios del artículo
주문함 비우기|Clear cart|清空购物车|カートを空にする|Kosongkan keranjang|Vaciar carrito
최근 접수 주문|Latest submitted order|最近提交的订单|最近送信した注文|Pesanan terakhir terkirim|Último pedido enviado
접수된 주문 보기|View submitted order|查看已提交订单|送信済みの注文を見る|Lihat pesanan terkirim|Ver pedido enviado
새 패키지·옵션 선택|Choose a new package and option|选择新的套餐及选项|新しいパッケージとオプションを選択|Pilih paket dan opsi baru|Elegir nuevo paquete y opción
선택 조건·마지막 확인 요금|Selection and last checked price|所选条件与上次核价|選択条件・前回確認料金|Pilihan dan harga terakhir|Selección y último precio consultado
공유 재고 차감 기준|Shared stock usage basis|共享库存占用基准|共有在庫の使用基準|Dasar penggunaan stok bersama|Criterio de uso de existencias compartidas
마지막 확인 환율|Last checked exchange rate|上次确认汇率|前回確認した為替レート|Kurs terakhir diperiksa|Último tipo de cambio consultado
마지막 확인 금액|Last checked amount|上次确认金额|前回確認した金額|Jumlah terakhir diperiksa|Último importe consultado
주문 항목 또는 견적이 변경되었습니다. 전체 금액을 다시 계산해 주세요.|Order items or the quote changed. Recalculate the full order.|订单项目或报价已变更，请重新计算总金额。|注文項目または見積もりが変更されました。合計を再計算してください。|Item atau penawaran berubah. Hitung ulang seluruh pesanan.|Han cambiado los artículos o el presupuesto. Recalcula todo el pedido.
편집 중 주문함이 변경되었습니다. 최신 항목을 다시 열어 주세요.|The cart changed while you were editing. Reopen the latest item.|编辑期间购物车已变更，请重新打开最新项目。|編集中にカートが変更されました。最新の項目を開き直してください。|Keranjang berubah saat diedit. Buka ulang item terbaru.|El carrito cambió durante la edición. Vuelve a abrir el artículo actualizado.
로그인 계정이 변경되었습니다.|The signed-in account changed.|登录账户已变更。|ログインアカウントが変更されました。|Akun masuk berubah.|La cuenta conectada ha cambiado.
로그인 계정이 변경되었습니다. 화면을 새로고침해 주세요.|The signed-in account changed. Refresh this page.|登录账户已变更，请刷新页面。|ログインアカウントが変更されました。ページを更新してください。|Akun masuk berubah. Muat ulang halaman.|La cuenta conectada ha cambiado. Actualiza la página.
주문함 항목이 변경되었습니다. 다시 확인해 주세요.|The cart item changed. Review it again.|购物车项目已变更，请重新确认。|カートの項目が変更されました。再確認してください。|Item keranjang berubah. Periksa kembali.|El artículo del carrito ha cambiado. Revísalo de nuevo.
이 상품은 현재 선택할 수 없습니다. 기존 항목을 삭제하고 다른 상품을 골라 주세요.|This product is no longer selectable. Remove the saved item and choose another product.|此商品目前无法选择，请删除原项目并选择其他商品。|この商品は現在選択できません。保存項目を削除し、別の商品を選んでください。|Produk ini tidak lagi dapat dipilih. Hapus item tersimpan dan pilih produk lain.|Este producto ya no se puede seleccionar. Elimina el artículo guardado y elige otro producto.
다른 창에서 주문함을 변경했습니다. 최신 내용을 확인해 주세요.|Another tab changed your cart. Review the latest saved content.|其他窗口已修改购物车，请查看最新内容。|別の画面でカートが変更されました。最新の内容を確認してください。|Tab lain mengubah keranjang. Periksa isi terbaru.|Otra pestaña ha modificado el carrito. Revisa el contenido más reciente.
견적이 만료되었습니다. 전체 금액을 다시 계산해 주세요.|The quote expired. Recalculate the full order.|报价已到期，请重新计算总金额。|見積もりの期限が切れました。合計を再計算してください。|Penawaran kedaluwarsa. Hitung ulang seluruh pesanan.|El presupuesto ha caducado. Recalcula todo el pedido.
이전 접수 결과를 먼저 확인해 주세요.|Check the previous submission result first.|请先确认上次提交结果。|先に前回の送信結果を確認してください。|Periksa hasil pengiriman sebelumnya terlebih dahulu.|Comprueba primero el resultado del envío anterior.
접수 결과 다시 확인|Check submission result again|重新确认提交结果|送信結果を再確認|Periksa kembali hasil pengiriman|Volver a comprobar el resultado del envío
`;
export const messages:Record<string,Record<string,string>>={};
for(const row of (rows+'\n'+externalPermissionRows+'\n'+extraLocaleRows+'\n'+exportLocaleRows+'\n'+ticketLocaleRows+'\n'+supplierFileLocaleRows).trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==6)throw Error('Invalid language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i]]));messages[v[0]]=m;messages[v[1]]=m;}
// New pricing aliases must not change established navigation or shared wording.
for(const row of agencyPriceLocaleRows.trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==6)throw Error('Invalid agency language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i]]));messages[v[0]]??=m;messages[v[1]]??=m;}
for(const row of addonLocaleRows.trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==6)throw Error('Invalid add-on language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i]]));messages[v[0]]??=m;messages[v[1]]??=m;}
for(const row of couponLocaleRows.trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==6)throw Error('Invalid coupon language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i]]));messages[v[0]]??=m;messages[v[1]]??=m;}
for(const row of affiliateLocaleRows.trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==6)throw Error('Invalid affiliate language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i]]));messages[v[0]]??=m;messages[v[1]]??=m;}
for(const row of [operationsLocaleRows,resourceLocaleRows,transferErrorRows,financialLocaleRows].join('\n').trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==6)throw Error('Invalid operations language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i]]));messages[v[0]]??=m;messages[v[1]]??=m;}
for(const row of referenceNumberErrorRows.trim().split('\n').filter(row=>row.trim())){const v=row.split('|');if(v.length!==7)throw Error('Invalid numbering language row: '+v[0]);const m=Object.fromEntries(['ko','en','zh-CN','ja','id','es'].map((l,i)=>[l,v[i+1]]));messages[v[0]]=m;messages[v[1]]??=m;messages[v[2]]??=m;}
messages["Automatic copy requires HTTPS on an approved source media host. Upload other originals manually."]={"ko":"허용된 원본 미디어 호스트의 HTTPS 파일만 자동 복사할 수 있습니다. 다른 원본은 직접 등록해 주세요.","en":"Automatic copy requires HTTPS on an approved source media host. Upload other originals manually.","zh-CN":"仅支持自动复制已批准来源媒体主机上的 HTTPS 文件。其他原始文件请手动上传。","ja":"承認済みの配信元にあるHTTPSファイルのみ自動コピーできます。その他の原本は手動でアップロードしてください。","id":"Salin otomatis hanya mendukung berkas HTTPS dari host media sumber yang disetujui. Unggah sumber lain secara manual.","es":"La copia automática requiere archivos HTTPS de un servidor de origen autorizado. Cargue los demás originales manualmente."};
export function translateText(source:string|null|undefined,locale:Locale){if(source===null||source===undefined)return '';const passengerProblem=fareStandardTerm(locale,source)??fareProblem(locale,source);if(passengerProblem)return passengerProblem;const sectionProblem=productSectionProblem(source,locale);if(sectionProblem)return sectionProblem;if(source.startsWith('VM_')&&vehicleMessageKeys.includes(source))return vehicleText(locale,source);const areaProblem=areaBookingProblem(source,locale);if(areaProblem)return areaProblem;if(locale==='ko')return messages[source]?.ko??source;const normalized=source.trim().replace(/\s+/g,' ');const direct=messages[source]?.[locale];if(direct!==undefined)return direct;const translated=messages[normalized]?.[locale];return translated===undefined?source:(source.match(/^\s*/)?.[0]??'')+translated+(source.match(/\s*$/)?.[0]??'');}
