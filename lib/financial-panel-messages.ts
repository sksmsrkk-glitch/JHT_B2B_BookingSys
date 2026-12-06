// Interface copy only. Employee-entered financial content stays literal.
export const financialLocaleRows=String.raw`
증빙 업로드에 실패했습니다.|Evidence upload failed.|凭证上传失败。|証憑のアップロードに失敗しました。|Unggahan bukti gagal.|No se pudo subir el justificante.
여러 파일 · 파일당1,024KB · 선택한 파일만 이 기록에 연결합니다.|Multiple files · 1,024 KB per file · Only selected files are attached to this record.|可上传多个文件，每个文件限1,024KB；仅所选文件关联此记录。|複数ファイル・1件1,024KBまで。選択したファイルのみこの記録に添付します。|Beberapa berkas · Maksimal 1.024 KB per berkas · Hanya berkas terpilih dilampirkan ke catatan ini.|Varios archivos ·1.024 KB por archivo · Solo los seleccionados se adjuntan a este registro.
한 기록에 최대10개, 파일당1,024KB 한도를 확인해 주세요.|Select up to 10 files per record, each no larger than 1,024 KB.|每条记录最多选择10个文件，每个不超过1,024KB。|1記録につき10件まで、各1,024KB以下にしてください。|Pilih maksimal 10 berkas per catatan, masing-masing paling besar 1.024 KB.|Selecciona hasta 10 archivos por registro, de hasta 1.024 KB cada uno.
업로드 결과를 확인할 때까지 같은 파일·키로 재시도합니다.|Retry with the same files and request keys until the upload outcome is known.|在确认上传结果前，使用相同文件和请求标识重试。|アップロード結果が確認できるまで、同じファイルとリクエストキーで再確認します。|Coba lagi dengan berkas dan kunci permintaan yang sama sampai hasil unggahan diketahui.|Reintenta con los mismos archivos e identificadores de solicitud hasta conocer el resultado.
원본 다운로드|Download original|下载原件|原本をダウンロード|Unduh asli|Descargar original
수동 정산 상태·증빙|Recorded settlement status and evidence|手动结算状态与凭证|手動精算状況・証憑|Status penyelesaian manual dan bukti|Estado de liquidación manual y justificantes
접기|Collapse|收起|折りたたむ|Tutup panel|Contraer
열기|Open|展开|開く|Buka|Abrir
· 재검토 필요(거래/예약 변경)|· Review needed (transaction or booking changed)|· 需复核（交易或预订已变更）|・要再確認（取引・予約の変更）|· Perlu ditinjau (transaksi atau pemesanan berubah)|· Revisión necesaria (transacción o reserva modificada)
· 실제 잔액과 불일치|· Differs from the actual balance|· 与实际余额不符|・実際の残高と不一致|· Berbeda dari saldo aktual|· No coincide con el saldo real
실제 미수·미지급|Actual receivable or payable|实际应收或应付|実際の未収・未払|Piutang atau utang aktual|Importe real pendiente de cobro o pago
· 환급 대기|· Refund due|· 待退款|・返金待ち|· Pengembalian terutang|· Reembolso pendiente
. 상태 기록은 실제 잔액·송금 기록을 변경하지 않습니다.|. This status record does not change actual balances or payment records.|。此状态记录不会改变实际余额或收付款记录。|。状態の記録は実際の残高や送金記録を変更しません。|. Catatan status ini tidak mengubah saldo aktual atau catatan pembayaran.|. Este estado no modifica los saldos reales ni los registros de pago.
· 수납 계정 참조:|· Receiving account reference:|· 收款账户参考：|・入金口座参照：|· Referensi rekening penerima:|· Referencia de cuenta receptora:
정산 상태 새로 조회|Reload settlement status|重新查询结算状态|精算状況を再取得|Muat ulang status penyelesaian|Actualizar estado de liquidación
수동 정산 상태 기록|Record settlement status|记录手动结算状态|手動精算状況を記録|Catat status penyelesaian|Registrar estado de liquidación
정산 상태 기록 저장|Save settlement status record|保存结算状态记录|精算状況の記録を保存|Simpan catatan status penyelesaian|Guardar estado de liquidación
정산 기록 상태|Settlement record status|结算记录状态|精算記録の状況|Status catatan penyelesaian|Estado del registro de liquidación
정산 처리일|Settlement date|结算处理日期|精算処理日|Tanggal penyelesaian|Fecha de liquidación
수납 계정 참조|Receiving account reference|收款账户参考|入金口座参照|Referensi rekening penerima|Referencia de cuenta receptora
정산 메모|Settlement note|结算备注|精算メモ|Catatan penyelesaian|Nota de liquidación
선택한 정산 상태·실제 잔액·증빙을 검토했습니다. 잔액이 있어도 상태 기록은 자동 수납/지급을 만들지 않습니다.|I reviewed the selected status, actual balance and evidence. Recording a status never creates an automatic receipt or payment, even when a balance remains.|我已复核所选状态、实际余额及凭证。即使仍有余额，记录状态也不会自动生成收付款。|選択した状況・実残高・証憑を確認しました。残高があっても状態記録から自動入金・支払は作成されません。|Saya telah memeriksa status, saldo aktual, dan bukti. Catatan status tidak pernah membuat penerimaan atau pembayaran otomatis meskipun masih ada saldo.|He revisado el estado, el saldo real y los justificantes. Registrar un estado nunca crea cobros o pagos automáticos, aunque quede saldo.
입력 닫기|Close entry form|关闭输入表单|入力を閉じる|Tutup formulir|Cerrar formulario
정산 상태 이력|Settlement status history|结算状态历史|精算状況の履歴|Riwayat status penyelesaian|Historial de estados de liquidación
Agent 재무 분류·청구 조정 원장 열기|Open agent finance and charge adjustment ledger|展开代理财务分类与应收调整账簿|代理店の財務分類・請求調整台帳を開く|Buka buku besar keuangan agen dan penyesuaian tagihan|Abrir libro de finanzas del agente y ajustes de cargos
Agent 재무 분류·청구 조정|Agent finance and charge adjustments|代理财务分类与应收调整|代理店の財務分類・請求調整|Keuangan agen dan penyesuaian tagihan|Finanzas del agente y ajustes de cargos
원장 다시 조회|Reload ledger|重新查询账簿|台帳を再取得|Muat ulang buku besar|Actualizar libro mayor
적용 원장 KRW · 선택한 하위 예약|KRW ledger · Selected booking|KRW账簿 · 所选子预订|KRW台帳・選択した子予約|Buku besar KRW · Pemesanan terpilih|Libro en KRW · Reserva seleccionada
. 원본 예약·인보이스 금액과 재고는 바뀌지 않습니다. 외화 원본·저장 환율을 보존하며 실제 입출금은 확인된 원화액을 별도로 기록합니다. 계정 잔액 결제는 실행하지 않습니다.|. Original booking and invoice amounts and stock stay unchanged. Original currency and saved rates are retained; confirmed cash movements are recorded separately in KRW. Account-balance payments are not executed.|。原预订、发票金额及库存不变。保留原币与已保存汇率，实际收付款另按已确认韩元金额记录，不执行账户余额支付。|。元の予約・インボイス金額・在庫は変わりません。原通貨と保存レートを保持し、確認済み入出金は実際のKRW額で別途記録します。口座残高での決済は実行しません。|. Nilai pemesanan, faktur, dan stok asli tetap. Mata uang dan kurs tersimpan dipertahankan; arus kas terkonfirmasi dicatat terpisah dalam KRW. Pembayaran dari saldo akun tidak dijalankan.|. No cambian los importes originales de la reserva o factura ni el inventario. Se conservan moneda y tipo de cambio; los movimientos confirmados se registran aparte en KRW. No se ejecutan pagos con saldo de cuenta.
현재 청구|Current charge|当前应收|現在の請求額|Tagihan saat ini|Cargo actual
기타 수익−비용|Other income minus costs|其他收益减费用|その他収益−費用|Pendapatan lain dikurangi biaya|Otros ingresos menos costes
예약 변경 후 청구 조정을 재검토해야 합니다. 청구 추가 조정·입금은 검토 완료까지 제한합니다. 초과 감액|Review charge adjustments after a booking change. Further increases and receipts are blocked until review. Excess credit|预订变更后须复核应收调整。复核完成前限制追加应收及入账收款。超额减收|予約変更後は請求調整の再確認が必要です。確認完了まで追加請求・入金は制限されます。超過減額|Tinjau penyesuaian setelah perubahan pemesanan. Penambahan tagihan dan penerimaan dibatasi hingga ditinjau. Kelebihan pengurangan|Revisa los ajustes tras modificar la reserva. Se bloquean nuevos aumentos y cobros hasta revisar. El abono excesivo
은 먼저 정정하세요.|must be corrected first.|须先更正。|を先に訂正してください。|harus dikoreksi terlebih dahulu.|debe corregirse primero.
원본의 Income/Cost 표기는 분류명입니다. 아래 회계 영향을 명시적으로 선택하세요. 기타 현금 기록은 수익·비용과 별개여서 이익에 중복 반영하지 않습니다. 실제 결제·송금은 실행하지 않습니다.|Income/Cost in the source are category names. Select the accounting effect explicitly. Other cash records are separate from income and costs and are not counted twice in profit. No actual payment or transfer is executed.|源系统的Income/Cost为分类名称，请明确选择会计影响。其他现金记录与收益费用分离，不重复计入利润，不执行实际支付或转账。|原本のIncome/Costは分類名です。会計への影響を明示的に選択してください。その他の現金記録は収益・費用とは別で、利益に二重計上しません。実際の決済・送金は行いません。|Income/Cost pada sumber adalah nama kategori. Pilih dampak akuntansi secara tegas. Catatan kas lain terpisah dari pendapatan dan biaya sehingga laba tidak dihitung dua kali. Tidak ada pembayaran atau transfer aktual.|Income/Cost en el origen son nombres de categoría. Selecciona el efecto contable. Otros movimientos de caja son independientes de ingresos y costes y no duplican beneficios. No se ejecutan pagos ni transferencias.
처리일·분류|Date and category|处理日期与分类|処理日・分類|Tanggal dan kategori|Fecha y categoría
회계 영향·금액|Accounting effect and amount|会计影响与金额|会計への影響・金額|Dampak akuntansi dan jumlah|Efecto contable e importe
사유·상대방·증빙|Reason, counterparty and evidence|事由、交易对方与凭证|理由・取引先・証憑|Alasan, pihak lawan, dan bukti|Motivo, contraparte y justificantes
기록 상태|Record status|记录状态|記録の状態|Status catatan|Estado del registro
고객 공개:|Public reason:|客户公开事由：|顧客公開：|Alasan publik:|Motivo público:
내부:|Internal:|内部：|内部：|Internal:|Interno:
분류된 재무 기록이 없습니다.|No classified financial records.|暂无已分类财务记录。|分類済みの財務記録はありません。|Belum ada catatan keuangan terklasifikasi.|No hay registros financieros clasificados.
새 재무 기록|New financial record|新增财务记录|新しい財務記録|Catatan keuangan baru|Nuevo registro financiero
기존 청구 조정 재검토|Review existing charge adjustments|复核现有应收调整|既存の請求調整を再確認|Tinjau penyesuaian tagihan yang ada|Revisar ajustes de cargos existentes
검토한 재무 기록 저장|Save reviewed financial record|保存已复核财务记录|確認した財務記録を保存|Simpan catatan keuangan yang ditinjau|Guardar registro financiero revisado
원본 보존 후 기록 정정|Correct record and retain original|保留原记录并更正|原本を保持して記録を訂正|Koreksi catatan dan simpan aslinya|Corregir registro conservando el original
현재 예약 기준 청구 조정 검토 완료|Complete charge adjustment review for current booking|完成当前预订的应收调整复核|現在の予約で請求調整の確認を完了|Selesaikan tinjauan penyesuaian untuk pemesanan saat ini|Completar revisión de ajustes de la reserva actual
기록 정정 ·|Record correction ·|记录更正 ·|記録訂正・|Koreksi catatan ·|Corrección de registro ·
기존 청구 조정 유지 검토|Review keeping existing charge adjustments|复核并保留现有应收调整|既存の請求調整の維持を確認|Tinjau mempertahankan penyesuaian yang ada|Revisar conservación de ajustes existentes
재무 분류|Financial category|财务分类|財務分類|Kategori keuangan|Categoría financiera
분류 선택|Select category|选择分类|分類を選択|Pilih kategori|Seleccionar categoría
회계 영향|Accounting effect|会计影响|会計への影響|Dampak akuntansi|Efecto contable
영향을 직접 선택|Select the effect explicitly|明确选择影响|影響を明示的に選択|Pilih dampak secara tegas|Seleccionar el efecto explícitamente
기록 기준일|Record date|记录日期|記録基準日|Tanggal catatan|Fecha del registro
실제 처리 시각 (선택)|Actual processing time (optional)|实际处理时间（选填）|実際の処理時刻（任意）|Waktu pemrosesan aktual (opsional)|Hora real de procesamiento (opcional)
외부 지급 방법|External payment method|外部支付方式|外部支払方法|Metode pembayaran eksternal|Método de pago externo
금융 상대방·제휴자|Financial counterparty or affiliate|资金交易对方或合作方|金融取引先・提携先|Pihak lawan keuangan atau afiliasi|Contraparte financiera o afiliado
외부 기록 참조|External record reference|外部记录参考|外部記録の参照|Referensi catatan eksternal|Referencia del registro externo
고객 공개 청구 조정 사유|Public charge adjustment reason|客户公开应收调整事由|顧客公開用の請求調整理由|Alasan penyesuaian tagihan publik|Motivo público del ajuste de cargos
내부 전용 메모|Internal-only note|仅内部备注|内部専用メモ|Catatan internal saja|Nota solo interna
원화 참고 환산|Indicative KRW conversion|韩元参考换算|KRW参考換算|Konversi KRW acuan|Conversión orientativa a KRW
· 원장 적용|· Applied to ledger|· 账簿入账|・台帳適用額|· Diterapkan ke buku besar|· Aplicado al libro
· 현금 차이|· Cash difference|· 现金差额|・現金差額|· Selisih kas|· Diferencia de caja
(별도 수익/비용 자동 처리 없음)|(No automatic posting as separate income or cost)|(不自动计入单独收益或费用)|（別途の収益・費用には自動計上しません）|(Tidak diposting otomatis sebagai pendapatan atau biaya terpisah)|(Sin contabilización automática como ingreso o coste separado)
저장 후 청구|Charge after saving|保存后应收|保存後の請求額|Tagihan setelah disimpan|Cargo tras guardar
· 순수납|· Net received|· 净收款|・純入金|· Penerimaan bersih|· Cobro neto
· 미수|· Outstanding|· 未收|・未収|· Piutang tersisa|· Pendiente de cobro
· 기타 기록 순현금|· Other recorded net cash|· 其他记录净现金|・その他記録の純現金|· Kas bersih tercatat lainnya|· Otro efectivo neto registrado
현재 원본 청구와 모든 유효한 청구 조정의 합계를 확인하고, 변경된 예약에도 기존 조정을 유지한다는 검토를 기록합니다. 잘못된 조정은 먼저 정정하세요.|Review the sum of the original charge and all valid adjustments, and record that existing adjustments remain after the booking change. Correct invalid adjustments first.|复核原应收与全部有效调整的合计，并记录预订变更后仍保留现有调整。请先更正错误调整。|元の請求と全有効調整の合計を確認し、予約変更後も既存調整を維持することを記録します。誤った調整は先に訂正してください。|Tinjau total tagihan asli dan semua penyesuaian aktif, lalu catat bahwa penyesuaian tetap berlaku setelah perubahan pemesanan. Koreksi penyesuaian yang salah lebih dahulu.|Revisa la suma del cargo original y todos los ajustes válidos, y registra su conservación tras cambiar la reserva. Corrige antes los ajustes erróneos.
원본 기록과 증빙을 보존합니다. 연결된 고객 입금·환급도 같은 트랜잭션에서 정정합니다.|Original records and evidence are retained. Linked customer receipts and refunds are corrected in the same transaction.|保留原记录与凭证；关联的客户收款和退款在同一事务中更正。|原記録と証憑を保持します。連動する顧客入金・返金も同じ取引で訂正します。|Catatan asli dan bukti dipertahankan. Penerimaan dan pengembalian pelanggan terkait dikoreksi dalam transaksi yang sama.|Se conservan registros y justificantes originales. Los cobros y reembolsos vinculados se corrigen en la misma transacción.
현재 예약·원장·금액 영향을 확인했습니다.|I reviewed the current booking, ledger and amount effects.|我已复核当前预订、账簿与金额影响。|現在の予約・台帳・金額への影響を確認しました。|Saya telah meninjau pemesanan, buku besar, dan dampak jumlah saat ini.|He revisado la reserva, el libro y el efecto sobre los importes actuales.
주문 전체 재무·배분 ·|Whole-order finance and allocations ·|整单财务与分摊 ·|注文全体の財務・配分・|Keuangan dan alokasi seluruh pesanan ·|Finanzas y reparto de todo el pedido ·
현재 주문 다시 조회|Reload current order|重新查询当前订单|現在の注文を再取得|Muat ulang pesanan saat ini|Actualizar pedido actual
같은 JO의 1~20개 하위 예약을 함께 기록합니다. 선택된 항목 전체가 저장되거나 아무 항목도 저장되지 않습니다. 적용 원장은 KRW이며 외화 원본·저장 환율을 보존합니다. 원본 인보이스·재고는 변경하지 않습니다.|Record 1–20 child bookings in the same JO together. All selected items are saved, or none are. The ledger uses KRW while retaining original currencies and saved rates. Original invoices and stock stay unchanged.|同一JO下的1至20个子预订统一记账；所选项目全部保存或全部不保存。账簿使用KRW并保留原币及已保存汇率，原发票与库存不变。|同じJOの子予約1〜20件をまとめて記録します。選択項目は全件保存または全件不保存です。台帳はKRWで原通貨・保存レートを保持し、元のインボイス・在庫は変わりません。|Catat 1–20 pemesanan anak dalam JO yang sama bersama-sama. Semua item terpilih disimpan atau tidak satu pun. Buku besar memakai KRW serta menyimpan mata uang dan kurs asli. Faktur dan stok asli tetap.|Registra conjuntamente 1–20 reservas del mismo JO. Se guardan todas las seleccionadas o ninguna. El libro utiliza KRW y conserva monedas y tipos de cambio. No cambian facturas ni inventario originales.
하위 예약|Child booking|子预订|子予約|Pemesanan anak|Reserva del pedido
상태·재검토|Status and review|状态与复核|状態・再確認|Status dan tinjauan|Estado y revisión
현재 청구 / 미수 / 순수납|Current charge / outstanding / net receipts|当前应收／未收／净收款|現在の請求／未収／純入金|Tagihan saat ini / piutang / penerimaan bersih|Cargo actual / pendiente / cobro neto
· 재무 검토 필요|· Financial review required|· 需财务复核|・財務確認が必要|· Perlu tinjauan keuangan|· Requiere revisión financiera
새 배분 기록|New allocation record|新增分摊记录|新しい配分記録|Catatan alokasi baru|Nuevo registro de reparto
선택 항목 청구 조정 재검토|Review charge adjustments for selected items|复核所选项目应收调整|選択項目の請求調整を確認|Tinjau penyesuaian item terpilih|Revisar ajustes de los artículos seleccionados
미리보기와 같은 배분 전체 저장|Save all allocations as previewed|按预览保存全部分摊|プレビューどおり全配分を保存|Simpan semua alokasi sesuai pratinjau|Guardar todos los repartos de la vista previa
남은 유효 배분 전체 정정|Correct all remaining active allocations|更正全部剩余有效分摊|残る全有効配分を訂正|Koreksi seluruh alokasi aktif tersisa|Corregir todos los repartos activos restantes
선택 항목 청구 조정 검토 완료|Complete adjustment review for selected items|完成所选项目调整复核|選択項目の調整確認を完了|Selesaikan tinjauan penyesuaian item terpilih|Completar revisión de ajustes seleccionados
현재 입력의 서버 배분 미리보기가 필요합니다.|A server allocation preview for the current input is required.|须先生成当前输入的服务器分摊预览。|現在の入力のサーバー配分プレビューが必要です。|Diperlukan pratinjau alokasi server untuk input saat ini.|Se requiere una vista previa del reparto para los datos actuales.
새 주문 재무 배분|New whole-order financial allocation|新增整单财务分摊|新しい注文財務配分|Alokasi keuangan pesanan baru|Nuevo reparto financiero del pedido
배분 정정 ·|Allocation correction ·|分摊更正 ·|配分訂正・|Koreksi alokasi ·|Corrección del reparto ·
선택 항목의 기존 조정 유지 검토|Review retaining existing adjustments for selected items|复核保留所选项目现有调整|選択項目の既存調整の維持を確認|Tinjau mempertahankan penyesuaian item terpilih|Revisar conservación de ajustes seleccionados
대상·하위 예약|Target and child booking|目标与子预订|対象・子予約|Target dan pemesanan anak|Destino y reserva del pedido
상태·재무 검토|Status and financial review|状态与财务复核|状態・財務確認|Status dan tinjauan keuangan|Estado y revisión financiera
청구·미수·순수납|Charge, outstanding and net receipts|应收、未收与净收款|請求・未収・純入金|Tagihan, piutang, dan penerimaan bersih|Cargo, pendiente y cobro neto
직접 배분 (원본 통화 / 실제 KRW)|Manual allocation (original currency / actual KRW)|手动分摊（原币／实际KRW）|直接配分（原通貨／実際のKRW）|Alokasi manual (mata uang asli / KRW aktual)|Reparto manual (moneda original / KRW real)
재무 재검토 필요|Financial re-review required|需重新财务复核|財務の再確認が必要|Perlu tinjauan keuangan ulang|Se requiere nueva revisión financiera
현재 버전|Current version|当前版本|現在の版|Versi saat ini|Versión actual
원본 통화 배분|Original currency allocation|原币分摊|原通貨の配分|Alokasi mata uang asli|Reparto en moneda original
실제 원화 배분|Actual KRW allocation|实际韩元分摊|実際のKRW配分|Alokasi KRW aktual|Reparto en KRW real
직접 선택|Select explicitly|明确选择|明示的に選択|Pilih secara tegas|Seleccionar explícitamente
배분 방식|Allocation method|分摊方式|配分方式|Metode alokasi|Método de reparto
현재 기준 잔액 비례|Proportional to current relevant balance|按当前适用余额比例|現在の対象残高に比例|Proporsional terhadap saldo acuan saat ini|Proporcional al saldo actual aplicable
균등|Equal|均分|均等|Sama rata|Por igual
원본 통화 직접 배분|Manual allocation in original currency|手动原币分摊|原通貨で直接配分|Alokasi manual dalam mata uang asli|Reparto manual en moneda original
고객 공개 청구 사유|Public charge reason|客户公开应收事由|顧客公開の請求理由|Alasan tagihan publik|Motivo público del cargo
지급 방법|Payment method|支付方式|支払方法|Metode pembayaran|Método de pago
전체 참고 환산|Total indicative conversion|参考换算合计|参考換算合計|Total konversi acuan|Conversión orientativa total
· 전체 적용|· Total applied|· 入账合计|・適用合計|· Total diterapkan|· Total aplicado
· 실제 현금 차이|· Actual cash difference|· 实际现金差额|・実際の現金差額|· Selisih kas aktual|· Diferencia real de caja
. 현금 차이는 수익·비용으로 자동 전기하지 않습니다.|. Cash differences are not automatically posted as income or cost.|。现金差额不自动计入收益或费用。|。現金差額は収益・費用に自動計上しません。|. Selisih kas tidak diposting otomatis sebagai pendapatan atau biaya.|. Las diferencias de caja no se contabilizan automáticamente como ingresos o costes.
비례 기준: 입금은 미수, 환급은 순수납, 나머지는 현재 청구액입니다. 원본 통화의 최소 단위를 먼저 배분한 뒤 저장 환율로 각 항목을 계산합니다. 전체 환산액과 맞도록 소수 잔여가 큰 항목부터 1KRW를 더하며, 같은 잔여는 주문 위치 순입니다. 외화 현금은 확인된 실제 원화도 별도로 배분합니다. 직접 배분의 원본 통화·실제 원화 합계가 각각 전체와 같아야 합니다.|Allocation basis: receipts use outstanding amounts, refunds use net receipts, and other effects use current charges. Allocate original-currency minor units first, then convert each line at the saved rate. Add 1 KRW to the largest fractional remainders to match the total, breaking ties by order position. Allocate confirmed actual KRW separately for foreign-currency cash. Manual source-currency and actual-KRW sums must each match their totals.|分摊基准：收款按未收、退款按净收款、其他按当前应收。先分配原币最小单位，再按已保存汇率计算各项。为匹配总额，从小数余数较大的项目起各加1KRW；余数相同按订单顺序。外币现金另分摊已确认实际KRW。手动分摊的原币和实际KRW合计须分别等于总额。|配分基準は入金が未収、返金が純入金、その他が現在の請求額です。原通貨の最小単位を先に配分し、保存レートで各項目を換算します。合計に合わせ端数の大きい順に1KRWを加え、同率時は注文順とします。外貨現金は確認済み実KRWも別配分し、直接配分の原通貨・実KRWの合計は各総額と一致する必要があります。|Dasar alokasi: piutang untuk penerimaan, penerimaan bersih untuk pengembalian, dan tagihan saat ini untuk dampak lain. Alokasikan unit terkecil mata uang asli dahulu lalu konversi tiap item dengan kurs tersimpan. Tambahkan 1 KRW pada sisa pecahan terbesar agar sesuai total; jika sama, gunakan urutan pesanan. Alokasikan KRW aktual terkonfirmasi terpisah untuk kas valuta asing. Jumlah alokasi manual mata uang asli dan KRW aktual masing-masing harus sesuai totalnya.|Base: saldo pendiente para cobros, cobro neto para reembolsos y cargos actuales para otros efectos. Reparte primero unidades mínimas de moneda original y convierte cada línea con el tipo guardado. Añade 1 KRW a los mayores restos decimales para ajustar el total; los empates siguen el orden del pedido. Reparte aparte el KRW real confirmado del efectivo extranjero. Las sumas manuales en moneda original y KRW real deben coincidir con sus respectivos totales.
증빙을 연결할 하위 예약|Child booking for evidence|凭证关联子预订|証憑を関連付ける子予約|Pemesanan anak untuk bukti|Reserva a la que adjuntar justificantes
· 선택 증빙|· Selected evidence|· 已选凭证|・選択した証憑|· Bukti terpilih|· Justificantes seleccionados
이미 개별 정정한 항목은 보존하고 남은 유효한 배분만 같은 트랜잭션에서 정정합니다. 연결된 고객 수납도 함께 정정하며, 음수 순수납이 되는 항목이 하나라도 있으면 전체를 적용하지 않습니다.|Keep individually corrected items and correct only the remaining active allocations in one transaction. Linked receipts are also corrected. If any item would have negative net receipts, none are applied.|保留已单独更正项目，仅在同一事务中更正剩余有效分摊及关联客户收款。任何项目净收款将为负数时，整批不执行。|個別訂正済み項目を保持し、残る有効配分と連動入金だけを同一取引で訂正します。純入金が負になる項目が1件でもあれば全件適用しません。|Pertahankan item yang sudah dikoreksi terpisah dan koreksi hanya alokasi aktif tersisa dalam satu transaksi, termasuk penerimaan terkait. Jika satu item menghasilkan penerimaan bersih negatif, tidak ada yang diterapkan.|Conserva las correcciones individuales y corrige en una transacción solo los repartos activos restantes y sus cobros vinculados. Si algún cobro neto quedara negativo, no se aplica ninguno.
선택한 현재 예약의 청구·유효 조정을 검토해 유지합니다. 초과 감액은 먼저 개별 또는 전체 정정하세요.|Review and retain current charges and valid adjustments for selected bookings. Correct excess credits individually or as a batch first.|复核并保留所选预订的当前应收和有效调整。超额减收须先逐条或整批更正。|選択予約の現在の請求・有効調整を確認して維持します。超過減額は先に個別または一括で訂正してください。|Tinjau dan pertahankan tagihan serta penyesuaian aktif pemesanan terpilih. Koreksi kelebihan pengurangan satuan atau sekaligus terlebih dahulu.|Revisa y conserva cargos actuales y ajustes válidos de las reservas seleccionadas. Corrige primero los abonos excesivos de forma individual o por lote.
계산 중…|Calculating…|计算中…|計算中…|Menghitung…|Calculando…
서버 배분 미리보기|Preview server allocation|服务器分摊预览|サーバー配分をプレビュー|Pratinjau alokasi server|Vista previa del reparto del servidor
저장할 전체 배분|All allocations to save|将保存的全部分摊|保存する全配分|Semua alokasi yang disimpan|Todos los repartos que se guardarán
참고 환산 / 적용 KRW|Indicative conversion / applied KRW|参考换算／入账KRW|参考換算／適用KRW|Konversi acuan / KRW diterapkan|Conversión orientativa / KRW aplicado
저장 후 청구 / 순수납|Charge / net receipts after saving|保存后应收／净收款|保存後の請求／純入金|Tagihan / penerimaan bersih setelah disimpan|Cargo / cobro neto tras guardar
합계|Total|合计|合計|Total|Total
· 저장 환율|· Saved exchange rate|· 已保存汇率|・保存レート|· Kurs tersimpan|· Tipo de cambio guardado
모든 선택 항목과 배분·잔액·증빙을 확인했습니다.|I reviewed every selected item, allocation, balance and evidence.|我已复核全部所选项目、分摊、余额及凭证。|選択した全項目・配分・残高・証憑を確認しました。|Saya telah meninjau seluruh item, alokasi, saldo, dan bukti terpilih.|He revisado todos los artículos, repartos, saldos y justificantes seleccionados.
주문 배분 이력 · 최근50건|Order allocation history · Latest 50|订单分摊历史 · 最近50条|注文配分履歴・最新50件|Riwayat alokasi pesanan ·50 terakhir|Historial de repartos · Últimos 50
주문 배분 기록이 없습니다.|No order allocations recorded.|暂无订单分摊记录。|注文の配分記録はありません。|Belum ada catatan alokasi pesanan.|No hay repartos del pedido registrados.
· 원본 배분|· Original allocations|· 原始分摊|・元の配分|· Alokasi asli|· Repartos originales
건 · 유효|entries · Active|条 · 有效|件・有効|catatan · Aktif|registros · Activos
건 /|entries /|条／|件／|catatan /|registros /
· 원본|· Original|· 原币|・原本|· Asli|· Original
· 참고 환산|· Indicative conversion|· 参考换算|・参考換算|· Konversi acuan|· Conversión orientativa
· 적용|· Applied|· 入账|・適用|· Diterapkan|· Aplicado
공개:|Public:|公开：|公開：|Publik:|Público:
· 내부:|· Internal:|· 内部：|・内部：|· Internal:|· Interno:
이 배분의 남은 유효 기록 전체 정정|Correct all remaining active records in this allocation|更正此分摊的全部剩余有效记录|この配分の残る全有効記録を訂正|Koreksi semua catatan aktif tersisa dalam alokasi ini|Corregir todos los registros activos restantes de este reparto
원본 통화|Original currency|原币|原通貨|Mata uang asli|Moneda original
원본 통화 금액 (|Original currency amount (|原币金额（|原通貨金額（|Jumlah mata uang asli (|Importe en moneda original (
저장 환율 (KRW / 1|Saved exchange rate (KRW / 1|已保存汇率（KRW／1|保存レート（KRW／1|Kurs tersimpan (KRW / 1|Tipo de cambio guardado (KRW / 1
외부 확인 실제 원화액|Confirmed actual KRW amount|外部已确认实际韩元金额|外部確認済みの実KRW額|Jumlah KRW aktual terkonfirmasi|Importe real en KRW confirmado
원본|Original|原始|原本|Asli|Original
· 참고 환산 KRW|· Indicative conversion KRW|· 韩元参考换算|・KRW参考換算|· Konversi acuan KRW|· Conversión orientativa en KRW
· 실제 원화 차이|· Actual KRW difference|· 实际韩元差额|・実KRW差額|· Selisih KRW aktual|· Diferencia real en KRW
· 주문 배분|· Order allocation|· 订单分摊|・注文配分|· Alokasi pesanan|· Reparto del pedido
청구 증액|Charge increase|增加应收|請求増額|Penambahan tagihan|Aumento del cargo
청구 감액|Charge reduction|减少应收|請求減額|Pengurangan tagihan|Reducción del cargo
확인된 고객 입금|Confirmed customer receipt|已确认客户收款|確認済み顧客入金|Penerimaan pelanggan terkonfirmasi|Cobro confirmado del cliente
확인된 고객 환급|Confirmed customer refund|已确认客户退款|確認済み顧客返金|Pengembalian pelanggan terkonfirmasi|Reembolso confirmado al cliente
기타 수익 발생|Other income accrual|其他收益发生|その他収益の発生|Pengakuan pendapatan lain|Devengo de otros ingresos
기타 비용 발생|Other cost accrual|其他费用发生|その他費用の発生|Pengakuan biaya lain|Devengo de otros costes
기타 현금 유입 기록|Other cash inflow record|其他现金流入记录|その他現金流入の記録|Catatan arus kas masuk lain|Registro de otra entrada de caja
기타 현금 유출 기록|Other cash outflow record|其他现金流出记录|その他現金流出の記録|Catatan arus kas keluar lain|Registro de otra salida de caja
Agent 청구액|Agent amount due|代理应收款|代理店への請求額|Tagihan agen|Importe adeudado por el agente
주문 할인|Order discount|订单优惠|注文割引|Diskon pesanan|Descuento del pedido
Agent 환급|Agent refund|代理退款|代理店への返金|Pengembalian kepada agen|Reembolso al agente
Agent 수수료|Agent commission|代理佣金|代理店手数料|Komisi agen|Comisión del agente
Agent 수수료 반환|Agent commission return|代理佣金退回|代理店手数料の返還|Pengembalian komisi agen|Devolución de comisión del agente
가격 차액 수취|Price difference collected|收取差价|価格差額の受取|Selisih harga diterima|Diferencia de precio cobrada
가격 차액 반환|Price difference returned|退还差价|価格差額の返還|Selisih harga dikembalikan|Diferencia de precio devuelta
배송비 수취|Shipping fee collected|收取运费|送料の受取|Ongkos kirim diterima|Gastos de envío cobrados
배송비 반환|Shipping fee returned|退还运费|送料の返還|Ongkos kirim dikembalikan|Gastos de envío devueltos
Agent 기타 지급|Other payout to agent|其他代理付款|代理店へのその他支払|Pembayaran lain kepada agen|Otro pago al agente
Agent 기타 지급 반환|Other agent payout return|其他代理付款退回|代理店へのその他支払の返還|Pengembalian pembayaran lain kepada agen|Devolución de otro pago al agente
Agent 보상 수취|Agent allowance collected|收取代理补偿款|代理店補償金の受取|Tunjangan agen diterima|Compensación del agente cobrada
Agent 보상 반환|Agent allowance returned|退还代理补偿款|代理店補償金の返還|Tunjangan agen dikembalikan|Compensación del agente devuelta
제휴자 수수료|Affiliate commission|合作方佣金|提携先手数料|Komisi afiliasi|Comisión del afiliado
제휴자 수수료 반환|Affiliate commission return|合作方佣金退回|提携先手数料の返還|Pengembalian komisi afiliasi|Devolución de comisión del afiliado
하위 예약 할인|Child-booking discount|子预订优惠|子予約の割引|Diskon pemesanan anak|Descuento de la reserva del pedido
기존 예약 청구액에 추가합니다. 입금은 기록하지 않습니다.|Adds to the existing booking charge. No receipt is recorded.|增加原预订应收，不记录收款。|既存予約の請求に加算します。入金は記録しません。|Menambah tagihan pemesanan yang ada. Tidak mencatat penerimaan.|Se suma al cargo de la reserva existente. No registra ningún cobro.
기존 청구액에서 차감합니다. 실제 환급은 별도 기록합니다.|Deducts from the existing charge. Actual refunds are recorded separately.|扣减现有应收，实际退款另行记录。|既存請求から減額します。実際の返金は別途記録します。|Mengurangi tagihan yang ada. Pengembalian aktual dicatat terpisah.|Se descuenta del cargo existente. Los reembolsos reales se registran aparte.
외부에서 확인한 실제 입금을 기존 수납 원장에 한 번 기록합니다. 청구액은 바뀌지 않습니다.|Records an externally confirmed receipt once in the existing receipts ledger. The charge is unchanged.|将外部确认的实际收款在现有收款账簿记录一次，应收不变。|外部確認済みの実入金を既存入金台帳に1回記録します。請求額は変わりません。|Mencatat penerimaan yang dikonfirmasi eksternal sekali dalam buku penerimaan. Tagihan tidak berubah.|Registra una sola vez el cobro confirmado externamente en el libro de cobros. El cargo no cambia.
외부에서 확인한 실제 환급을 수납 원장에 기록합니다. 청구 감액은 별도입니다.|Records an externally confirmed refund in the receipts ledger. Charge reductions are separate.|在收款账簿记录外部确认的实际退款，应收减额另行处理。|外部確認済みの実返金を入金台帳に記録します。請求減額は別扱いです。|Mencatat pengembalian yang dikonfirmasi eksternal dalam buku penerimaan. Pengurangan tagihan terpisah.|Registra el reembolso confirmado externamente en el libro de cobros. Las reducciones del cargo se realizan aparte.
청구·수납과 분리한 기타 수익입니다. 기여 이익 계산에 한 번 포함됩니다.|Other income is separate from charges and receipts. It is included once in contribution profit.|其他收益与应收及收款分离，在贡献利润中仅计入一次。|請求・入金とは別のその他収益です。貢献利益に1回だけ含めます。|Pendapatan lain terpisah dari tagihan dan penerimaan. Dihitung sekali dalam laba kontribusi.|Otros ingresos independientes de cargos y cobros. Se incluyen una sola vez en el margen de contribución.
청구·수납과 분리한 기타 비용입니다. 기여 이익 계산에 한 번 포함됩니다.|Other cost is separate from charges and receipts. It is included once in contribution profit.|其他费用与应收及收款分离，在贡献利润中仅计入一次。|請求・入金とは別のその他費用です。貢献利益に1回だけ含めます。|Biaya lain terpisah dari tagihan dan penerimaan. Dihitung sekali dalam laba kontribusi.|Otros costes independientes de cargos y cobros. Se incluyen una sola vez en el margen de contribución.
고객 수납 외 현금 유입 기록입니다. 청구·순수납·수익을 자동 증가시키지 않습니다.|Records cash inflow other than customer receipts. It does not automatically increase charges, net receipts or income.|记录客户收款之外的现金流入，不自动增加应收、净收款或收益。|顧客入金以外の現金流入記録です。請求・純入金・収益を自動加算しません。|Mencatat kas masuk selain penerimaan pelanggan. Tidak otomatis menambah tagihan, penerimaan bersih, atau pendapatan.|Registra entradas de caja ajenas a cobros de clientes. No aumenta automáticamente cargos, cobro neto ni ingresos.
고객 환급 외 현금 유출 기록입니다. 청구·순수납·비용을 자동 증가시키지 않습니다.|Records cash outflow other than customer refunds. It does not automatically increase charges, net receipts or costs.|记录客户退款之外的现金流出，不自动增加应收、净收款或费用。|顧客返金以外の現金流出記録です。請求・純入金・費用を自動加算しません。|Mencatat kas keluar selain pengembalian pelanggan. Tidak otomatis menambah tagihan, penerimaan bersih, atau biaya.|Registra salidas de caja ajenas a reembolsos a clientes. No aumenta automáticamente cargos, cobro neto ni costes.
금액·정수 범위를 확인해 주세요.|Check the amount and integer range.|请检查金额与整数范围。|金額・整数の範囲を確認してください。|Periksa jumlah dan rentang bilangan bulat.|Comprueba el importe y el intervalo entero.
지원하는 원본 통화를 선택해 주세요.|Select a supported original currency.|请选择支持的原币。|対応する原通貨を選択してください。|Pilih mata uang asli yang didukung.|Selecciona una moneda original admitida.
저장 환율|Saved exchange rate|已保存汇率|保存レート|Kurs tersimpan|Tipo de cambio guardado
KRW 환율은 1이어야 합니다.|The KRW exchange rate must be 1.|KRW汇率必须为1。|KRWのレートは1にしてください。|Kurs KRW harus 1.|El tipo de cambio de KRW debe ser 1.
확인된 실제 원화|Confirmed actual KRW|已确认实际韩元|確認済みの実KRW|KRW aktual terkonfirmasi|KRW real confirmado
원화 환산|KRW conversion|韩元换算|KRW換算|Konversi KRW|Conversión a KRW
원화 원본 금액과 적용 금액이 다릅니다.|The original KRW amount differs from the applied amount.|原始韩元金额与入账金额不一致。|原本のKRW金額と適用額が異なります。|Jumlah KRW asli berbeda dari jumlah diterapkan.|El importe original en KRW difiere del aplicado.
제출한 적용 원화액이 계산·실제 금액과 다릅니다.|The submitted KRW amount differs from the calculated or actual amount.|提交的入账韩元金额与计算或实际金额不一致。|提出された適用KRW額が計算額・実額と異なります。|Jumlah KRW yang diajukan berbeda dari hasil hitung atau jumlah aktual.|El importe en KRW enviado difiere del calculado o real.
비현금 기록에는 실제 입출금액을 지정할 수 없습니다.|Non-cash records cannot specify an actual cash amount.|非现金记录不能指定实际收付款金额。|非現金記録には実際の入出金額を指定できません。|Catatan nonkas tidak dapat menetapkan jumlah kas aktual.|Los registros sin efectivo no pueden indicar un movimiento de caja real.
배분 합계|Allocation total|分摊合计|配分合計|Total alokasi|Total del reparto
배분 대상은 1~20개입니다.|Select 1–20 allocation targets.|请选择1至20个分摊对象。|配分対象は1〜20件です。|Pilih 1–20 target alokasi.|Selecciona entre 1 y 20 destinos de reparto.
배분 기준|Allocation basis|分摊基准|配分基準|Dasar alokasi|Base de reparto
배분 기준 합계가 0입니다. 균등·직접 배분을 선택해 주세요.|The allocation basis totals zero. Select equal or manual allocation.|分摊基准合计为0，请选择均分或手动分摊。|配分基準の合計が0です。均等・直接配分を選択してください。|Total dasar alokasi nol. Pilih alokasi sama rata atau manual.|La base de reparto suma cero. Selecciona reparto igual o manual.
금융 증빙 대상을 확인해 주세요.|Check the financial evidence target.|请检查财务凭证对象。|財務証憑の対象を確認してください。|Periksa target bukti keuangan.|Comprueba el destino del justificante financiero.
증빙 파일은 중복 없이 최대10개를 선택해 주세요.|Select up to 10 evidence files without duplicates.|最多选择10个凭证文件，不可重复。|証憑ファイルは重複なしで10件まで選択してください。|Pilih hingga 10 berkas bukti tanpa duplikat.|Selecciona hasta 10 justificantes sin duplicados.
실제 처리 시각의 시·분·초를 확인해 주세요.|Check the hours, minutes and seconds of the actual processing time.|请检查实际处理时间的时分秒。|実際の処理時刻の時・分・秒を確認してください。|Periksa jam, menit, dan detik waktu pemrosesan aktual.|Comprueba horas, minutos y segundos del procesamiento real.
증빙 파일당 최대1,024KB입니다.|Each evidence file is limited to 1,024 KB.|每个凭证文件最多1,024KB。|証憑ファイルは1件1,024KBまでです。|Setiap berkas bukti maksimal 1.024 KB.|Cada justificante admite hasta 1.024 KB.
지원하는 증빙 파일의 확장자·형식·내용을 확인해 주세요.|Check the evidence file extension, format and contents.|请检查凭证文件的扩展名、格式与内容。|証憑ファイルの拡張子・形式・内容を確認してください。|Periksa ekstensi, format, dan isi berkas bukti.|Comprueba extensión, formato y contenido del justificante.
증빙 파일 본문이 없습니다.|The evidence file body is missing.|缺少凭证文件正文。|証憑ファイル本体がありません。|Isi berkas bukti tidak ada.|Falta el contenido del justificante.
증빙 저장소 연결이 필요합니다.|Evidence storage must be connected.|需连接凭证存储。|証憑ストレージの接続が必要です。|Penyimpanan bukti harus terhubung.|Se requiere conectar el almacenamiento de justificantes.
금융 대상을 찾을 수 없습니다.|Financial target not found.|未找到财务对象。|財務対象が見つかりません。|Target keuangan tidak ditemukan.|No se encuentra el destino financiero.
금융 대상이 변경되었습니다. 새로 조회해 주세요.|The financial target changed. Reload it.|财务对象已变更，请重新查询。|財務対象が変更されました。再取得してください。|Target keuangan berubah. Muat ulang.|El destino financiero ha cambiado. Actualízalo.
요청 키와 2자 이상의 처리 사유가 필요합니다.|A request key and a reason of at least 2 characters are required.|需提供请求标识及至少2字的处理事由。|リクエストキーと2文字以上の処理理由が必要です。|Diperlukan kunci permintaan dan alasan minimal 2 karakter.|Se requiere identificador de solicitud y un motivo de al menos 2 caracteres.
같은 요청 키의 금융 작업 내용이 다릅니다.|The financial action differs for the same request key.|同一请求标识对应的财务操作内容不同。|同じリクエストキーの財務処理内容が異なります。|Tindakan keuangan berbeda untuk kunci permintaan yang sama.|La operación financiera difiere para el mismo identificador de solicitud.
금융 대상·버전·증빙·권한이 변경되었습니다. 전체 작업을 적용하지 않았습니다.|The financial target, version, evidence or permission changed. No part of the operation was applied.|财务对象、版本、凭证或权限已变更，整项操作均未执行。|財務対象・版・証憑・権限が変わりました。処理は一切適用していません。|Target, versi, bukti, atau izin berubah. Tidak ada bagian operasi yang diterapkan.|Han cambiado el destino, versión, justificantes o permisos. No se ha aplicado ninguna parte de la operación.
같은 금융 대상의 사용 가능한 증빙 파일을 선택해 주세요.|Select available evidence for the same financial target.|请选择属于同一财务对象且可用的凭证文件。|同じ財務対象の利用可能な証憑を選択してください。|Pilih bukti yang tersedia untuk target keuangan yang sama.|Selecciona justificantes disponibles del mismo destino financiero.
금융 증빙 접근 권한이 필요합니다.|Financial evidence access permission is required.|需要财务凭证访问权限。|財務証憑のアクセス権限が必要です。|Diperlukan izin akses bukti keuangan.|Se requiere permiso de acceso a justificantes financieros.
금융 증빙 처리에 실패했습니다.|Financial evidence processing failed.|财务凭证处理失败。|財務証憑の処理に失敗しました。|Pemrosesan bukti keuangan gagal.|Ha fallado el procesamiento del justificante financiero.
지원하지 않는 증빙 작업입니다.|Unsupported evidence action.|不支持此凭证操作。|対応していない証憑操作です。|Tindakan bukti tidak didukung.|Operación de justificantes no admitida.
요청 출처를 확인해 주세요.|Check the request origin.|请检查请求来源。|リクエストの送信元を確認してください。|Periksa asal permintaan.|Comprueba el origen de la solicitud.
파일명|File name|文件名|ファイル名|Nama berkas|Nombre del archivo
파일명을 확인해 주세요.|Check the file name.|请检查文件名。|ファイル名を確認してください。|Periksa nama berkas.|Comprueba el nombre del archivo.
업로드 요청 키|Upload request key|上传请求标识|アップロード要求キー|Kunci permintaan unggahan|Identificador de la solicitud de subida
업로드 요청 키를 확인해 주세요.|Check the upload request key.|请检查上传请求标识。|アップロード要求キーを確認してください。|Periksa kunci permintaan unggahan.|Comprueba el identificador de la solicitud de subida.
금융 대상 버전을 확인해 주세요.|Check the financial target version.|请检查财务对象版本。|財務対象の版を確認してください。|Periksa versi target keuangan.|Comprueba la versión del destino financiero.
같은 업로드 키의 파일 내용이 다릅니다.|The file contents differ for the same upload key.|同一上传标识对应的文件内容不同。|同じアップロードキーのファイル内容が異なります。|Isi berkas berbeda untuk kunci unggahan yang sama.|El contenido del archivo difiere para el mismo identificador de subida.
이 업로드 파일은 사용 중지되었습니다.|This uploaded file has been retired.|此上传文件已停用。|このアップロードファイルは使用停止済みです。|Berkas unggahan ini telah dinonaktifkan.|Este archivo subido está desactivado.
금융 대상 버전이 변경되었습니다.|The financial target version changed.|财务对象版本已变更。|財務対象の版が変わりました。|Versi target keuangan berubah.|Ha cambiado la versión del destino financiero.
금융 증빙 업로드|Financial evidence upload|上传财务凭证|財務証憑のアップロード|Unggah bukti keuangan|Subida de justificantes financieros
증빙 파일을 찾을 수 없습니다.|Evidence file not found.|未找到凭证文件。|証憑ファイルが見つかりません。|Berkas bukti tidak ditemukan.|No se encuentra el justificante.
사용 중지된 증빙 파일입니다.|This evidence file is retired.|此凭证文件已停用。|この証憑ファイルは使用停止済みです。|Berkas bukti ini dinonaktifkan.|Este justificante está desactivado.
증빙 파일 저장 상태를 확인해 주세요.|Check the evidence file storage state.|请检查凭证文件存储状态。|証憑ファイルの保存状態を確認してください。|Periksa status penyimpanan berkas bukti.|Comprueba el estado de almacenamiento del justificante.
증빙 파일 무결성을 확인해 주세요.|Check the evidence file integrity.|请检查凭证文件完整性。|証憑ファイルの完全性を確認してください。|Periksa integritas berkas bukti.|Comprueba la integridad del justificante.
파일 상태 또는 접근 권한이 변경되었습니다.|File status or access permission changed.|文件状态或访问权限已变更。|ファイルの状態またはアクセス権限が変わりました。|Status berkas atau izin akses berubah.|Ha cambiado el estado del archivo o su permiso de acceso.
증빙 대상을 확인해 주세요.|Check the evidence target.|请检查凭证对象。|証憑の対象を確認してください。|Periksa target bukti.|Comprueba el destino del justificante.
정산 대상·기록이 변경되었습니다. 실제 잔액과 증빙을 다시 검토해 주세요.|The settlement target or record changed. Review the actual balance and evidence again.|结算对象或记录已变更，请重新复核实际余额及凭证。|精算対象・記録が変わりました。実残高と証憑を再確認してください。|Target atau catatan penyelesaian berubah. Tinjau saldo aktual dan bukti lagi.|Ha cambiado el destino o registro de liquidación. Revisa de nuevo el saldo real y los justificantes.
정산 상태와 실제 잔액을 검토해 주세요.|Review the settlement status and actual balance.|请复核结算状态与实际余额。|精算状況と実残高を確認してください。|Tinjau status penyelesaian dan saldo aktual.|Revisa el estado de liquidación y el saldo real.
최신 예약과 공급사 합의를 검토한 뒤 정산 상태를 기록해 주세요.|Review the latest booking and supplier agreement before recording settlement status.|记录结算状态前，请复核最新预订及供应商协议。|最新予約と供給会社の合意を確認してから精算状況を記録してください。|Tinjau pemesanan terbaru dan kesepakatan pemasok sebelum mencatat status penyelesaian.|Revisa la reserva y el acuerdo con el proveedor actuales antes de registrar la liquidación.
정산 처리일을 입력해 주세요.|Enter the settlement date.|请输入结算处理日期。|精算処理日を入力してください。|Masukkan tanggal penyelesaian.|Introduce la fecha de liquidación.
공급사 정산에 고객 수납 계정을 지정할 수 없습니다.|Supplier settlement cannot specify a customer receiving account.|供应商结算不能指定客户收款账户。|供給会社精算に顧客の入金口座は指定できません。|Penyelesaian pemasok tidak dapat memakai rekening penerima pelanggan.|La liquidación del proveedor no puede indicar una cuenta receptora de clientes.
재무 기록 조회 한도를 초과했습니다.|The financial record query limit was exceeded.|超出财务记录查询上限。|財務記録の照会上限を超えました。|Batas pencarian catatan keuangan terlampaui.|Se ha superado el límite de consulta de registros financieros.
현재 예약·원장·잔액을 새로 검토해 주세요.|Review the current booking, ledger and balance again.|请重新复核当前预订、账簿及余额。|現在の予約・台帳・残高を再確認してください。|Tinjau lagi pemesanan, buku besar, dan saldo saat ini.|Revisa de nuevo la reserva, el libro y el saldo actuales.
음수 청구 또는 청구 전 상태를 먼저 정정해 주세요.|Correct negative charges or uninvoiced status first.|请先更正负应收或未开票状态。|負の請求または請求前の状態を先に訂正してください。|Koreksi tagihan negatif atau status belum ditagih terlebih dahulu.|Corrige primero los cargos negativos o el estado previo a facturación.
재무 기록을 찾을 수 없습니다.|Financial record not found.|未找到财务记录。|財務記録が見つかりません。|Catatan keuangan tidak ditemukan.|No se encuentra el registro financiero.
이미 정정된 기록입니다. 새로 조회해 주세요.|The record is already corrected. Reload it.|记录已更正，请重新查询。|すでに訂正済みです。再取得してください。|Catatan sudah dikoreksi. Muat ulang.|El registro ya está corregido. Actualízalo.
재무 작업을 확인해 주세요.|Check the financial action.|请检查财务操作。|財務操作を確認してください。|Periksa tindakan keuangan.|Comprueba la operación financiera.
예약당 재무 기록은 최대 500개입니다.|A booking can have at most 500 financial records.|每个预订最多500条财务记录。|予約ごとの財務記録は500件までです。|Satu pemesanan maksimal 500 catatan keuangan.|Cada reserva admite hasta 500 registros financieros.
확정 또는 취소된 예약에 기록해 주세요.|Record against a confirmed or cancelled booking.|请对已确认或已取消预订记账。|確定または取消済みの予約に記録してください。|Catat untuk pemesanan yang dikonfirmasi atau dibatalkan.|Registra en una reserva confirmada o cancelada.
금융 상대방|Financial counterparty|资金交易对方|金融取引先|Pihak lawan keuangan|Contraparte financiera
외부 참조|External reference|外部参考|外部参照|Referensi eksternal|Referencia externa
분류와 회계 영향을 확인해 주세요.|Check the category and accounting effect.|请检查分类与会计影响。|分類と会計への影響を確認してください。|Periksa kategori dan dampak akuntansi.|Comprueba la categoría y el efecto contable.
고객에게 공개할 청구 조정 사유가 필요합니다.|A public charge adjustment reason is required.|需填写客户公开应收调整事由。|顧客公開用の請求調整理由が必要です。|Diperlukan alasan penyesuaian tagihan publik.|Se requiere un motivo público para el ajuste del cargo.
외부에서 확인한 실제 지급 방법을 선택해 주세요.|Select the actual payment method confirmed externally.|请选择外部已确认的实际付款方式。|外部確認済みの実際の支払方法を選択してください。|Pilih metode pembayaran aktual yang dikonfirmasi eksternal.|Selecciona el método de pago real confirmado externamente.
제휴 수수료의 상대방을 입력해 주세요.|Enter the affiliate commission counterparty.|请输入合作方佣金的交易对方。|提携手数料の取引先を入力してください。|Masukkan pihak lawan komisi afiliasi.|Introduce la contraparte de la comisión del afiliado.
예약 변경에 따른 기존 청구 조정을 먼저 정정·재검토해 주세요.|Correct or review existing charge adjustments after the booking change first.|请先更正或复核预订变更后的现有应收调整。|予約変更に伴う既存の請求調整を先に訂正・確認してください。|Koreksi atau tinjau penyesuaian setelah perubahan pemesanan terlebih dahulu.|Corrige o revisa antes los ajustes existentes tras el cambio de reserva.
청구 감액은 현재 청구액을 초과할 수 없습니다.|A charge reduction cannot exceed the current charge.|应收减额不能超过当前应收。|請求減額は現在の請求額を超えられません。|Pengurangan tagihan tidak boleh melebihi tagihan saat ini.|La reducción no puede superar el cargo actual.
확인된 청구 미수액·실제 순수납 한도를 확인해 주세요.|Check the confirmed outstanding charge or actual net-receipt limit.|请检查已确认未收款或实际净收款上限。|確認済みの請求未収額・実純入金の上限を確認してください。|Periksa batas piutang terkonfirmasi atau penerimaan bersih aktual.|Comprueba el límite del cargo pendiente confirmado o del cobro neto real.
예약당 재무 기록 금액 한도를 초과했습니다.|The per-booking financial amount limit was exceeded.|超出每个预订的财务金额上限。|予約ごとの財務記録金額上限を超えました。|Batas jumlah keuangan per pemesanan terlampaui.|Se ha superado el límite financiero por reserva.
재무 분류 기록|Financial classification record|财务分类记录|財務分類の記録|Catatan klasifikasi keuangan|Registro de clasificación financiera
정정 후 청구액 또는 실제 순수납이 음수가 됩니다.|The corrected charge or actual net receipts would be negative.|更正后的应收或实际净收款将为负数。|訂正後の請求または実純入金が負になります。|Tagihan atau penerimaan bersih aktual setelah koreksi akan negatif.|El cargo o cobro neto real tras corregir quedaría negativo.
주문을 찾을 수 없습니다.|Order not found.|未找到订单。|注文が見つかりません。|Pesanan tidak ditemukan.|No se encuentra el pedido.
주문 구성은 1~20개입니다.|An order must contain 1–20 items.|订单须包含1至20个项目。|注文の構成は1〜20件です。|Pesanan harus berisi 1–20 item.|El pedido debe contener entre 1 y 20 artículos.
주문과 예약의 업체·계정 구성이 다릅니다.|The order and booking company or account do not match.|订单与预订的公司或账户不一致。|注文と予約の会社・アカウント構成が異なります。|Perusahaan atau akun pesanan dan pemesanan tidak sesuai.|La empresa o cuenta del pedido y la reserva no coinciden.
선택한 배분 항목은 1~20개입니다.|Select 1–20 allocation items.|请选择1至20个分摊项目。|選択する配分項目は1〜20件です。|Pilih 1–20 item alokasi.|Selecciona entre 1 y 20 artículos de reparto.
중복 없는 같은 주문의 하위 예약을 선택해 주세요.|Select unique child bookings from the same order.|请选择同一订单内不重复的子预订。|重複のない同じ注文の子予約を選択してください。|Pilih pemesanan anak unik dari pesanan yang sama.|Selecciona reservas únicas del mismo pedido.
비례·균등·직접 배분을 선택해 주세요.|Select proportional, equal or manual allocation.|请选择按比例、均分或手动分摊。|比例・均等・直接配分を選択してください。|Pilih alokasi proporsional, sama rata, atau manual.|Selecciona reparto proporcional, igual o manual.
직접 배분의 원본 통화 합계가 전체 원본 금액과 다릅니다.|Manual original-currency allocations do not match the total original amount.|手动原币分摊合计与原币总额不一致。|直接配分の原通貨合計が原通貨総額と異なります。|Jumlah alokasi manual mata uang asli tidak sesuai total aslinya.|La suma manual en moneda original no coincide con su total.
직접 배분의 실제 원화 합계가 전체 실제 원화액과 다릅니다.|Manual actual-KRW allocations do not match the total actual KRW.|手动实际韩元分摊合计与实际韩元总额不一致。|直接配分の実KRW合計が実KRW総額と異なります。|Jumlah alokasi manual KRW aktual tidak sesuai total KRW aktual.|La suma manual en KRW real no coincide con su total.
주문·예약·원장이 변경되었습니다. 전체 배분을 다시 검토해 주세요.|The order, bookings or ledger changed. Review the entire allocation again.|订单、预订或账簿已变更，请重新复核整批分摊。|注文・予約・台帳が変わりました。全配分を再確認してください。|Pesanan, pemesanan, atau buku besar berubah. Tinjau seluruh alokasi lagi.|Han cambiado el pedido, las reservas o el libro. Revisa todo el reparto de nuevo.
현재 입력의 서버 배분 미리보기를 확인해 주세요.|Review the server allocation preview for the current input.|请检查当前输入的服务器分摊预览。|現在の入力のサーバー配分プレビューを確認してください。|Tinjau pratinjau alokasi server untuk input saat ini.|Revisa la vista previa del servidor para los datos actuales.
현재 원장과 금액을 검토해 주세요.|Review the current ledger and amounts.|请复核当前账簿与金额。|現在の台帳と金額を確認してください。|Tinjau buku besar dan jumlah saat ini.|Revisa el libro y los importes actuales.
주문 배분 기록을 찾을 수 없습니다.|Order allocation record not found.|未找到订单分摊记录。|注文の配分記録が見つかりません。|Catatan alokasi pesanan tidak ditemukan.|No se encuentra el registro de reparto del pedido.
이미 전체 정정된 배분입니다.|The allocation is already fully corrected.|此分摊已全部更正。|この配分は全件訂正済みです。|Alokasi sudah dikoreksi seluruhnya.|El reparto ya está corregido por completo.
배분 예약 구성이 변경되었습니다.|The allocated booking selection changed.|分摊的预订构成已变更。|配分する予約構成が変わりました。|Pilihan pemesanan alokasi berubah.|Ha cambiado la selección de reservas del reparto.
모든 선택 항목의 음수 청구·예약 상태를 먼저 정정해 주세요.|Correct negative charges and booking status for all selected items first.|请先更正所有所选项目的负应收及预订状态。|全選択項目の負の請求・予約状態を先に訂正してください。|Koreksi tagihan negatif dan status semua item terpilih terlebih dahulu.|Corrige antes los cargos negativos y el estado de todos los artículos seleccionados.
주문 재무 작업을 확인해 주세요.|Check the order financial action.|请检查订单财务操作。|注文の財務操作を確認してください。|Periksa tindakan keuangan pesanan.|Comprueba la operación financiera del pedido.
조회 날짜를 확인해 주세요.|Check the query dates.|请检查查询日期。|照会日を確認してください。|Periksa tanggal pencarian.|Comprueba las fechas de consulta.
내부 정산 상태 조회 권한이 필요합니다.|Internal settlement status access permission is required.|需要内部结算状态查询权限。|内部精算状況の閲覧権限が必要です。|Diperlukan izin akses status penyelesaian internal.|Se requiere permiso para consultar el estado de liquidación interno.
정산 상태를 확인해 주세요.|Check the settlement status.|请检查结算状态。|精算状況を確認してください。|Periksa status penyelesaian.|Comprueba el estado de liquidación.
페이지를 확인해 주세요.|Check the page.|请检查页码。|ページを確認してください。|Periksa halaman.|Comprueba la página.
예약·금액·처리 방법·메모를 확인해 주세요.|Check the booking, amount, method and note.|请检查预订、金额、处理方式及备注。|予約・金額・処理方法・メモを確認してください。|Periksa pemesanan, jumlah, metode, dan catatan.|Comprueba la reserva, el importe, el método y la nota.
이미 기록된 요청과 내용이 다릅니다.|The request differs from the recorded request.|请求内容与已记录请求不同。|記録済みリクエストと内容が異なります。|Permintaan berbeda dari yang tercatat.|La solicitud difiere de la registrada.
금액·증빙 또는 예약 상태가 변경되었습니다.|The amount, evidence or booking status changed.|金额、凭证或预订状态已变更。|金額・証憑または予約状態が変わりました。|Jumlah, bukti, atau status pemesanan berubah.|Han cambiado el importe, justificantes o estado de la reserva.
기록 정정 사유를 입력해 주세요.|Enter the reason for correcting the record.|请输入记录更正事由。|記録の訂正理由を入力してください。|Masukkan alasan koreksi catatan.|Introduce el motivo de la corrección.
정산 기록을 찾을 수 없습니다.|Settlement record not found.|未找到结算记录。|精算記録が見つかりません。|Catatan penyelesaian tidak ditemukan.|No se encuentra el registro de liquidación.
분류된 기록은 Agent 재무 원장에서 정정해 주세요.|Correct classified records in the agent finance ledger.|请在代理财务账簿中更正已分类记录。|分類済み記録は代理店財務台帳で訂正してください。|Koreksi catatan terklasifikasi di buku besar keuangan agen.|Corrige los registros clasificados en el libro de finanzas del agente.
환급 기록과 잔액을 먼저 확인해 주세요. 음수 잔액이 되는 정정은 처리할 수 없습니다.|Check refunds and the balance first. A correction creating a negative balance is not allowed.|请先检查退款记录和余额，不可执行导致负余额的更正。|返金記録と残高を先に確認してください。残高が負になる訂正はできません。|Periksa pengembalian dan saldo dahulu. Koreksi yang membuat saldo negatif tidak diizinkan.|Comprueba primero reembolsos y saldo. No se permite una corrección que genere saldo negativo.
CSV는 최대 10,000건입니다. 조회 기간을 줄여 주세요.|CSV exports are limited to 10,000 rows. Shorten the date range.|CSV最多导出10,000条，请缩短查询期间。|CSVは10,000件までです。照会期間を短くしてください。|Ekspor CSV maksimal 10.000 baris. Perpendek rentang tanggal.|El CSV admite hasta 10.000 filas. Reduce el intervalo de fechas.
조정 문서 저장소 연결이 필요합니다.|Adjustment-document storage must be connected.|需连接调整文档存储。|調整文書ストレージの接続が必要です。|Penyimpanan dokumen penyesuaian harus terhubung.|Se requiere conectar el almacenamiento de documentos de ajuste.
문서 조회 권한이 필요합니다.|Document access permission is required.|需要文档查看权限。|文書の閲覧権限が必要です。|Diperlukan izin akses dokumen.|Se requiere permiso de consulta de documentos.
조정 문서를 찾을 수 없습니다.|Adjustment document not found.|未找到调整文档。|調整文書が見つかりません。|Dokumen penyesuaian tidak ditemukan.|No se encuentra el documento de ajuste.
원본 파일을 찾을 수 없습니다.|Original file not found.|未找到原始文件。|原本ファイルが見つかりません。|Berkas asli tidak ditemukan.|No se encuentra el archivo original.
문서 무결성 확인에 실패했습니다.|Document integrity check failed.|文档完整性校验失败。|文書の完全性確認に失敗しました。|Pemeriksaan integritas dokumen gagal.|Ha fallado la comprobación de integridad del documento.
참조할 당시의 인보이스 발급을 먼저 완료해야 합니다.|Finish issuing the invoice from the referenced version first.|请先完成参考版本的发票生成。|参照時点のインボイス発行を先に完了してください。|Selesaikan penerbitan faktur versi rujukan terlebih dahulu.|Finaliza antes la emisión de la factura de la versión de referencia.
참조할 당시의 인보이스를 먼저 발급해 주세요.|Issue the invoice from the referenced version first.|请先生成参考版本的发票。|参照時点のインボイスを先に発行してください。|Terbitkan faktur versi rujukan terlebih dahulu.|Emite antes la factura de la versión de referencia.
PDF 글꼴 미지원 문자|Unsupported PDF font characters|PDF字体不支持的字符|PDFフォント未対応文字|Karakter font PDF tidak didukung|Caracteres no admitidos por la fuente PDF
조정 PDF 생성·저장을 완료하지 못했습니다. 청구 원장은 이미 기록되었습니다.|Adjustment PDF generation or storage is incomplete. The charge ledger is already recorded.|调整PDF生成或保存未完成，应收账簿已记录。|調整PDFの生成・保存が未完了です。請求台帳は記録済みです。|Pembuatan atau penyimpanan PDF penyesuaian belum selesai. Buku tagihan sudah tercatat.|No se ha completado la generación o almacenamiento del PDF de ajuste. El cargo ya está registrado en el libro.
예약 또는 주문 하나를 지정해 주세요.|Specify either one booking or one order.|请指定一个预订或一个订单。|予約または注文のいずれか1件を指定してください。|Tentukan satu pemesanan atau satu pesanan.|Indica una sola reserva o un solo pedido.
조정 문서 조회 한도를 초과했습니다.|The adjustment document query limit was exceeded.|超出调整文档查询上限。|調整文書の照会上限を超えました。|Batas pencarian dokumen penyesuaian terlampaui.|Se ha superado el límite de consulta de documentos de ajuste.
조정 PDF 발급 상태를 확인해 주세요.|Check the adjustment PDF issuance status.|请检查调整PDF的生成状态。|調整PDFの発行状況を確認してください。|Periksa status penerbitan PDF penyesuaian.|Comprueba el estado de emisión del PDF de ajuste.
조정 문서 발급을 완료해야 합니다.|Finish issuing the adjustment document.|请完成调整文档生成。|調整文書の発行を完了してください。|Selesaikan penerbitan dokumen penyesuaian.|Completa la emisión del documento de ajuste.
참조 인보이스를 찾을 수 없습니다.|Referenced invoice not found.|未找到参考发票。|参照インボイスが見つかりません。|Faktur rujukan tidak ditemukan.|No se encuentra la factura de referencia.
{0} 금액·정수 범위를 확인해 주세요.|Check the amount and integer range for {0}.|请检查{0}的金额与整数范围。|{0}の金額・整数の範囲を確認してください。|Periksa jumlah dan rentang bilangan bulat untuk {0}.|Comprueba el importe y el intervalo entero de {0}.
원본 통화 금액 ({0})|Original currency amount ({0})|原币金额（{0}）|原通貨金額（{0}）|Jumlah mata uang asli ({0})|Importe en moneda original ({0})
저장 환율 (KRW / 1 {0})|Saved exchange rate (KRW / 1 {0})|已保存汇率（KRW／1 {0}）|保存レート（KRW／1 {0}）|Kurs tersimpan (KRW / 1 {0})|Tipo de cambio guardado (KRW / 1 {0})
정산 현황|Settlement overview|结算概览|精算概要|Ringkasan penyelesaian|Resumen de liquidaciones
확정|Confirmed|已确认|確定|Dikonfirmasi|Confirmado
접수|Requested|已受理|受付|Diterima|Recibido
반려|Rejected|已拒绝|却下|Ditolak|Rechazado
기록은 저장되었습니다. 최신 내역 조회를 다시 시도해 주세요.|The record is saved. Retry loading the latest details.|记录已保存，请重试查询最新明细。|記録は保存済みです。最新の明細を再取得してください。|Catatan telah disimpan. Coba muat detail terbaru lagi.|El registro está guardado. Vuelve a cargar los detalles actuales.
상품 분류·표시 순서를 저장했습니다.|Product categories and display order saved.|已保存商品分类和显示顺序。|商品分類と表示順を保存しました。|Kategori dan urutan produk disimpan.|Categorías y orden guardados.
최대6단계 태그를 상품 또는 패키지에 연결합니다. 새 예약의 분류는 당시 상태로 보존됩니다.|Link tags up to six levels deep to products or packages. New bookings keep the categories assigned at booking time.|可将最多六级标签关联商品或套餐。新预订保留预订时的分类。|最大6階層のタグを商品・パッケージに紐付けます。新規予約には予約時の分類を保存します。|Hubungkan tag hingga enam tingkat ke produk atau paket. Pemesanan baru menyimpan kategori saat dipesan.|Vincula etiquetas de hasta seis niveles a productos o paquetes. Las reservas nuevas conservan la clasificación del momento.
다시 조회 · 편집 초기화|Reload and reset editing|重新加载并重置编辑|再取得・編集をリセット|Muat ulang dan reset suntingan|Recargar y restablecer edición
분류를 불러오는 중입니다.|Loading categories…|正在加载分类…|分類を読み込み中…|Memuat kategori…|Cargando categorías…
태그 그룹|Tag groups|标签组|タググループ|Grup tag|Grupos de etiquetas
내부용 그룹은 파트너 상품 화면에 표시하지 않습니다.|Internal groups are hidden from partner product pages.|内部组不会显示在合作伙伴商品页面。|内部用グループはパートナーの商品画面に表示しません。|Grup internal tidak tampil di halaman produk mitra.|Los grupos internos no aparecen en las páginas de productos de los socios.
편집할 그룹|Group to edit|编辑的组|編集するグループ|Grup yang disunting|Grupo para editar
공개|Published|已公开|公開|Dipublikasikan|Publicado
그룹 표시 순서|Group display order|组显示顺序|グループ表示順|Urutan grup|Orden del grupo
그룹 상태|Group status|组状态|グループ状態|Status grup|Estado del grupo
파트너 상품에 공개|Show on partner products|在合作伙伴商品中公开|パートナー商品に公開|Tampilkan pada produk mitra|Mostrar en productos de socios
그룹 저장|Save group|保存组|グループを保存|Simpan grup|Guardar grupo
비어 있는 태그 그룹을 삭제할까요?|Delete this empty tag group?|删除此空标签组？|空のタググループを削除しますか？|Hapus grup tag kosong ini?|¿Eliminar este grupo vacío?
빈 그룹 삭제|Delete empty group|删除空组|空のグループを削除|Hapus grup kosong|Eliminar grupo vacío
계층형 태그|Hierarchical tags|分层标签|階層タグ|Tag bertingkat|Etiquetas jerárquicas
편집할 태그|Tag to edit|编辑的标签|編集するタグ|Tag yang disunting|Etiqueta para editar
새 태그|New tag|新标签|新規タグ|Tag baru|Nueva etiqueta
소속 그룹|Parent group|所属组|所属グループ|Grup induk|Grupo principal
그룹 선택|Select group|选择组|グループを選択|Pilih grup|Seleccionar grupo
상위 태그|Parent tag|上级标签|親タグ|Tag induk|Etiqueta superior
최상위 태그|Top-level tag|顶级标签|最上位タグ|Tag tingkat teratas|Etiqueta de nivel superior
태그명|Tag name|标签名|タグ名|Nama tag|Nombre de etiqueta
태그 표시 순서|Tag display order|标签显示顺序|タグ表示順|Urutan tag|Orden de etiqueta
태그 상태|Tag status|标签状态|タグ状態|Status tag|Estado de etiqueta
태그 저장|Save tag|保存标签|タグを保存|Simpan tag|Guardar etiqueta
하위 태그와 상품 연결이 없는 태그를 삭제할까요? 과거 예약 분류는 보존됩니다.|Delete this tag without child tags or product links? Past booking categories are preserved.|删除没有子标签和商品关联的此标签？历史预订分类会保留。|子タグ・商品との関連がないタグを削除しますか？過去の予約分類は保持されます。|Hapus tag tanpa anak atau tautan produk ini? Kategori pemesanan lama dipertahankan.|¿Eliminar esta etiqueta sin subetiquetas ni productos vinculados? Se conserva la clasificación de reservas anteriores.
태그 삭제|Delete tag|删除标签|タグを削除|Hapus tag|Eliminar etiqueta
분류 트리|Category tree|分类树|分類ツリー|Pohon kategori|Árbol de categorías
등록된 그룹이 없습니다.|No groups registered.|暂无已注册的组。|登録されたグループはありません。|Belum ada grup.|No hay grupos registrados.
단계 ·|levels ·|级 ·|階層 ·|tingkat ·|niveles ·
보관된 상위 분류 포함|Includes archived ancestors|包含已归档的上级分类|アーカイブ済みの上位分類を含む|Mencakup induk yang diarsipkan|Incluye categorías superiores archivadas
· 연결|· links|· 关联|· 関連数|· tautan|· vínculos
상품·패키지 연결|Product and package links|商品及套餐关联|商品・パッケージの関連|Tautan produk dan paket|Vínculos de productos y paquetes
연결할 상품|Product to link|关联的商品|関連付ける商品|Produk yang ditautkan|Producto para vincular
연결 범위|Link scope|关联范围|関連付けの範囲|Cakupan tautan|Ámbito del vínculo
상품 전체|Entire product|整个商品|商品全体|Seluruh produk|Todo el producto
 · 비활성| · inactive| · 已停用| · 無効| · nonaktif| · inactivo
/20 · 보관된 태그는 해제한 뒤 다시 선택할 수 없습니다.|/20 · Archived tags cannot be selected again after removal.|/20 · 已归档标签移除后无法再次选择。|/20 · アーカイブ済みタグは解除後に再選択できません。|/20 · Tag arsip tidak dapat dipilih lagi setelah dilepas.|/20 · Las etiquetas archivadas no pueden seleccionarse de nuevo tras quitarlas.
 · 보관| · archived| · 已归档| · アーカイブ済み| · diarsipkan| · archivado
태그 연결 저장|Save tag links|保存标签关联|タグの関連を保存|Simpan tautan tag|Guardar vínculos de etiquetas
상품 노출 순서|Product display order|商品显示顺序|商品表示順|Urutan tampilan produk|Orden de productos
작은 정수가 먼저 표시됩니다. 같은 값은 상품ID 순서로 고정합니다. 상품 설명 수정만으로 순서가 바뀌지 않습니다.|Lower integers appear first; ties use product ID. Editing descriptions does not change the order.|较小整数优先，同值按商品ID排序。修改说明不会改变顺序。|整数の小さい順に表示し、同値は商品ID順です。説明の編集では順序は変わりません。|Angka lebih kecil tampil dahulu; nilai sama diurutkan menurut ID produk. Perubahan deskripsi tidak mengubah urutan.|Los enteros menores aparecen primero; los empates se ordenan por ID. Editar descripciones no cambia el orden.
정렬 상품 검색|Find products to sort|搜索排序商品|並べ替える商品を検索|Cari produk untuk diurutkan|Buscar productos para ordenar
변경한 상품 순서 저장 (|Save changed order (|保存已更改的顺序（|変更した表示順を保存（|Simpan urutan yang diubah (|Guardar orden modificado (
이미 저장된 요청 · |Already saved · |已保存 · |保存済み · |Sudah disimpan · |Ya guardado · 
개 예약의 배정을 저장했습니다.|booking assignments saved.|条预订的分配已保存。|件の予約の割当を保存しました。|penugasan pemesanan disimpan.|asignaciones guardadas.
날짜별 배정 메모를 저장했습니다.|Daily assignment note saved.|已保存每日分配备注。|日別の割当メモを保存しました。|Catatan penugasan harian disimpan.|Nota diaria de asignación guardada.
서비스 날짜와 상품별로 예약을 조회하고 공급사·기사·가이드를 배정합니다.|Find bookings by service date and product, then assign suppliers, drivers and guides.|按服务日期及商品查找预订，并分配供应商、司机和导游。|利用日と商品で予約を検索し、仕入先・運転手・ガイドを割り当てます。|Cari pemesanan berdasarkan tanggal dan produk, lalu tugaskan pemasok, pengemudi, dan pemandu.|Busca reservas por fecha y producto y asigna proveedores, conductores y guías.
가이드 성명|Guide name|导游姓名|ガイド氏名|Nama pemandu|Nombre del guía
예약·상품·파트너 검색|Search booking, product or partner|搜索预订、商品或合作伙伴|予約・商品・パートナーを検索|Cari pemesanan, produk, atau mitra|Buscar reserva, producto o socio
입력 조건이 변경되었습니다. 검색을 눌러 반영하세요.|Filters changed. Select Search to apply.|筛选条件已更改，请点击搜索应用。|条件が変更されています。検索を押して反映してください。|Filter berubah. Pilih Cari untuk menerapkan.|Los filtros han cambiado. Pulsa Buscar para aplicarlos.
조회 조건 내|Matching bookings|符合条件的预订|条件内の予約|Pemesanan sesuai filter|Reservas coincidentes
개 선택|selected|条已选择|件選択|dipilih|seleccionadas
이전 날짜|Previous date|上一日|前の日|Tanggal sebelumnya|Fecha anterior
다음 날짜|Next date|下一日|次の日|Tanggal berikutnya|Fecha siguiente
이번 주 조회|This week|本周|今週を検索|Minggu ini|Esta semana
이전 주|Previous week|上一周|前の週|Minggu sebelumnya|Semana anterior
다음 주|Next week|下一周|次の週|Minggu berikutnya|Semana siguiente
일괄 배정|Bulk assign|批量分配|一括割当|Tugaskan sekaligus|Asignar en lote
일괄 해제|Bulk release|批量解除|一括解除|Lepaskan sekaligus|Liberar en lote
현재 페이지 예약 전체 선택|Select all bookings on this page|选择本页所有预订|現在のページの予約をすべて選択|Pilih semua pemesanan di halaman ini|Seleccionar todas las reservas de esta página
예약·파트너|Booking · partner|预订 · 合作伙伴|予約・パートナー|Pemesanan · mitra|Reserva · socio
서비스 날짜·선택|Service date · selection|服务日期 · 选择项|利用日・選択内容|Tanggal layanan · pilihan|Fecha del servicio · selección
인원·수량|Travelers · quantity|旅客 · 数量|人数・数量|Wisatawan · jumlah|Viajeros · cantidad
공급사·기사·가이드|Supplier · driver · guide|供应商 · 司机 · 导游|仕入先・運転手・ガイド|Pemasok · pengemudi · pemandu|Proveedor · conductor · guía
픽업·그룹|Pickup · group|接客 · 团组|迎車・グループ|Penjemputan · grup|Recogida · grupo
예약 선택 |Select booking |选择预订 |予約を選択 |Pilih pemesanan |Seleccionar reserva 
파트너 공개|Visible to partner|向合作伙伴公开|パートナーに公開|Terlihat oleh mitra|Visible para el socio
확정 후 파트너 공개|Visible after confirmation|确认后向合作伙伴公开|確定後にパートナーへ公開|Terlihat setelah konfirmasi|Visible tras la confirmación
공급사 사용 상태 재검토|Review supplier activity status|复核供应商启用状态|仕入先の利用状態を再確認|Tinjau status aktif pemasok|Revisar estado del proveedor
· 가이드|· guide|· 导游|· ガイド|· pemandu|· guía
해제|Release|解除|解除|Lepaskan|Liberar
날짜별 현황|Daily overview|每日概况|日別状況|Ringkasan harian|Resumen diario
시작일 메모|Note for start date|开始日备注|開始日のメモ|Catatan tanggal mulai|Nota de fecha inicial
검색 조건에 맞는 전체 예약을 집계합니다. 예약 수량과 예약에 기록한 인원은 별도로 합산합니다. 참석·검표 여부는 포함하지 않습니다.|Totals include all matching bookings. Booking quantities and recorded travelers are counted separately; attendance and redemption are excluded.|统计所有符合条件的预订。预订数量和已记录旅客人数分别汇总，不包含出席及核销情况。|条件内の全予約を集計します。予約数量と記録人数は別々に合計し、参加・検札の有無は含みません。|Total mencakup seluruh pemesanan sesuai filter. Jumlah pemesanan dan wisatawan tercatat dihitung terpisah; kehadiran dan penukaran tidak termasuk.|Los totales incluyen todas las reservas coincidentes. Las cantidades y los viajeros registrados se suman por separado; no se incluye asistencia ni canje.
예약|Bookings|预订|予約|Pemesanan|Reservas
미완료·종료|Pending · closed|未完成 · 已结束|未完了・終了|Tertunda · selesai|Pendiente · cerrado
날짜별 메모|Daily note|每日备注|日別メモ|Catatan harian|Nota diaria
메모 편집|Edit note|编辑备注|メモを編集|Sunting catatan|Editar nota
배정 메모|Assignment note|分配备注|割当メモ|Catatan penugasan|Nota de asignación
날짜별 메모 (최대 200자)|Daily note (up to 200 characters)|每日备注（最多200字）|日別メモ（200文字まで）|Catatan harian (maks. 200 karakter)|Nota diaria (máx. 200 caracteres)
발행사 정보를 저장했습니다. 이후 발급 문서부터 적용합니다.|Issuer saved. Changes apply to subsequently issued documents.|已保存开具方信息，更改适用于之后签发的文档。|発行者情報を保存しました。以降の発行分に適用されます。|Penerbit disimpan. Perubahan berlaku untuk dokumen berikutnya.|Emisor guardado. Se aplica a los documentos emitidos posteriormente.
문서 발행·이메일 설정|Document and email settings|文档及邮件设置|文書発行・メール設定|Pengaturan dokumen dan email|Configuración de documentos y correo
발행사 정보는 새 문서를 발급할 때 고정됩니다. 이미 발급된 PDF는 유지됩니다.|Issuer details are frozen when a new document is issued. Existing PDFs are preserved.|开具方信息在新文档签发时固定，已签发PDF保持不变。|発行者情報は新規発行時に固定され、発行済みPDFは保持されます。|Data penerbit dibekukan saat dokumen baru diterbitkan. PDF lama dipertahankan.|Los datos del emisor quedan fijados al emitir cada documento. Los PDF existentes se conservan.
회사명|Company name|公司名称|会社名|Nama perusahaan|Nombre de empresa
영문 회사명|English company name|英文公司名|英語の会社名|Nama perusahaan dalam bahasa Inggris|Nombre de empresa en inglés
문서 연락 이메일|Document contact email|文档联系邮箱|文書連絡先メール|Email kontak dokumen|Correo de contacto del documento
전화|Phone|电话|電話|Telepon|Teléfono
사업자등록번호 (선택)|Business registration number (optional)|营业登记号（选填）|事業者登録番号（任意）|Nomor registrasi usaha (opsional)|Número de registro empresarial (opcional)
결제 안내 (선택)|Payment instructions (optional)|付款说明（选填）|支払案内（任意）|Petunjuk pembayaran (opsional)|Instrucciones de pago (opcional)
기본 인보이스 통화는 예약에 저장된 KRW 금액입니다. 적용할 결제 조건과 계좌 정보를 확인한 뒤 입력해 주세요.|Invoices use the KRW amount stored in the booking. Review payment terms and account details before entering them.|发票使用预订中保存的KRW金额。请核实付款条款及账户信息后输入。|請求書は予約に保存されたKRW金額を使用します。支払条件と口座情報を確認して入力してください。|Invoice memakai nilai KRW tersimpan pada pemesanan. Periksa syarat pembayaran dan data rekening sebelum mengisi.|Las facturas usan el importe KRW guardado en la reserva. Revisa las condiciones y la cuenta antes de introducirlas.
발행사 정보 저장|Save issuer|保存开具方|発行者を保存|Simpan penerbit|Guardar emisor
중문·일문 PDF 글꼴|Chinese and Japanese PDF font|中文及日文PDF字体|中国語・日本語PDFフォント|Font PDF Mandarin dan Jepang|Fuente PDF china y japonesa
중문·일문 이름용 글꼴이 준비되었습니다.|The font for Chinese and Japanese names is ready.|中文及日文姓名字体已就绪。|中国語・日本語の氏名用フォントは準備済みです。|Font nama Mandarin dan Jepang siap.|La fuente para nombres chinos y japoneses está lista.
최초 사용 전 공용 글꼴을 문서 저장소에 준비해 주세요. 글꼴 파일만 내려받으며 고객 정보는 전송하지 않습니다.|Prepare the shared font in document storage before first use. Only font files are downloaded; no customer data is transmitted.|首次使用前请在文档存储中准备公共字体。仅下载字体文件，不发送客户数据。|初回利用前に文書ストレージへ共通フォントを準備してください。フォントのみを取得し、顧客情報は送信しません。|Siapkan font bersama di penyimpanan dokumen sebelum penggunaan pertama. Hanya font diunduh; data pelanggan tidak dikirim.|Prepara la fuente compartida antes del primer uso. Solo se descargan fuentes; no se envían datos de clientes.
한국어 기본 자형의 CJK 글꼴입니다. 지원하지 않는 문자는 발급 실패로 표시합니다.|This CJK font uses Korean default glyphs. Unsupported characters cause document generation to fail.|此CJK字体采用韩文默认字形。不支持的字符会导致文档生成失败。|韓国語の標準字形を使うCJKフォントです。非対応文字は発行エラーになります。|Font CJK ini memakai glif Korea bawaan. Karakter yang tidak didukung menyebabkan penerbitan gagal.|Esta fuente CJK usa glifos coreanos predeterminados. Los caracteres no admitidos hacen fallar la emisión.
글꼴 라이선스|Font license|字体许可|フォントライセンス|Lisensi font|Licencia de fuente
중문·일문 PDF 글꼴을 검증하여 저장했습니다.|Chinese and Japanese PDF font verified and stored.|已验证并保存中文及日文PDF字体。|中国語・日本語PDFフォントを検証して保存しました。|Font PDF Mandarin dan Jepang diverifikasi dan disimpan.|Fuente PDF china y japonesa verificada y guardada.
준비 중…|Preparing…|准备中…|準備中…|Menyiapkan…|Preparando…
PDF 글꼴 준비|Prepare PDF font|准备PDF字体|PDFフォントを準備|Siapkan font PDF|Preparar fuente PDF
Google Workspace 이메일|Google Workspace email|Google Workspace邮件|Google Workspaceメール|Email Google Workspace|Correo de Google Workspace
발송 계정|Sender account|发件账户|送信アカウント|Akun pengirim|Cuenta remitente
발송 연결 정보가 설정되어 있습니다. 연결 검사로 계정과 권한을 확인해 주세요.|Sending settings are present. Test the connection to verify account access.|已设置发送信息，请测试连接验证账户权限。|送信設定があります。接続テストでアカウントと権限を確認してください。|Pengaturan pengiriman tersedia. Uji koneksi untuk memeriksa akses akun.|La configuración de envío está disponible. Prueba la conexión para verificar el acceso.
Google Apps Script 발송 연결을 설정하면 예약 상세에서 PDF 2개를 첨부해 보낼 수 있습니다.|Configure the Google Apps Script mail bridge to send both PDFs from booking details.|配置Google Apps Script邮件连接后，可从预订详情发送两个PDF附件。|Google Apps Scriptの送信接続を設定すると予約詳細からPDF2件を添付できます。|Atur pengiriman Google Apps Script untuk mengirim kedua PDF dari detail pemesanan.|Configura el envío de Google Apps Script para adjuntar ambos PDF desde la reserva.
연결 확인: {0} · 오늘 남은 수신자 한도 {1}|Connection verified: {0} · Remaining recipient quota today: {1}|连接已验证：{0} · 今日剩余收件人数限额：{1}|接続確認：{0} · 本日の残り宛先枠：{1}|Koneksi terverifikasi: {0} · Sisa kuota penerima hari ini: {1}|Conexión verificada: {0} · Cuota restante de destinatarios hoy: {1}
메일 연결 검사|Test mail connection|测试邮件连接|メール接続テスト|Uji koneksi email|Probar conexión de correo
관리자 설치 안내|Administrator setup guide|管理员设置指南|管理者向け設定手順|Panduan penyiapan administrator|Guía de configuración del administrador
발송 계정으로|Using the sender account,|使用发件账户|送信アカウントで|Dengan akun pengirim,|Con la cuenta remitente,
프로젝트를 만듭니다.|create a project.|创建项目。|プロジェクトを作成します。|buat proyek.|crea un proyecto.
발송 스크립트|Sending script|发送脚本|送信スクリプト|Skrip pengiriman|Script de envío
와|and|和|と|dan|y
프로젝트 설정|Project settings|项目设置|プロジェクト設定|Pengaturan proyek|Configuración del proyecto
을 적용하고 Google 메일 발송 권한을 승인합니다.|Apply these and authorize Google mail sending.|应用这些设置并授权Google邮件发送。|を適用し、Googleメール送信権限を許可します。|Terapkan dan izinkan pengiriman email Google.|Aplícalos y autoriza el envío de correo de Google.
스크립트 속성의 BRIDGE_SECRET과 사이트 비밀 환경변수 MAIL_BRIDGE_SECRET에 같은 긴 임의 값을 저장합니다. 비밀 값은 채팅이나 소스에 남기지 마세요.|Store the same long random value in the script property BRIDGE_SECRET and the site secret MAIL_BRIDGE_SECRET. Never put secrets in chat or source code.|在脚本属性BRIDGE_SECRET与网站密钥MAIL_BRIDGE_SECRET中保存相同的长随机值。切勿在聊天或源代码中写入密钥。|スクリプトのBRIDGE_SECRETとサイトの秘密変数MAIL_BRIDGE_SECRETに同じ長い乱数を保存します。秘密値をチャットやソースに記載しないでください。|Simpan nilai acak panjang yang sama di properti skrip BRIDGE_SECRET dan rahasia situs MAIL_BRIDGE_SECRET. Jangan tulis rahasia di chat atau kode.|Guarda el mismo valor aleatorio largo en BRIDGE_SECRET del script y MAIL_BRIDGE_SECRET del sitio. No escribas secretos en el chat ni en el código.
웹 앱을 발송 계정으로 실행하도록 배포합니다. 사이트 환경변수 MAIL_BRIDGE_URL에 배포 /exec 주소, MAIL_SENDER_EMAIL에 발송 계정을 설정합니다. 서명 없는 요청은 스크립트에서 거부됩니다.|Deploy the web app to run as the sender account. Set MAIL_BRIDGE_URL to its /exec URL and MAIL_SENDER_EMAIL to the sender account. The script rejects unsigned requests.|将网页应用部署为以发件账户执行。MAIL_BRIDGE_URL设置为部署的/exec地址，MAIL_SENDER_EMAIL设置为发件账户。脚本会拒绝未签名请求。|ウェブアプリを送信者として実行する形で公開します。MAIL_BRIDGE_URLに/exec URL、MAIL_SENDER_EMAILに送信者を設定します。署名なしの要求は拒否されます。|Deploy aplikasi web sebagai akun pengirim. Atur MAIL_BRIDGE_URL ke URL /exec dan MAIL_SENDER_EMAIL ke akun pengirim. Skrip menolak permintaan tanpa tanda tangan.|Despliega la aplicación web con la cuenta remitente. Configura MAIL_BRIDGE_URL con la URL /exec y MAIL_SENDER_EMAIL con el remitente. Se rechazan solicitudes sin firma.
메일 연결 검사 후 예약 상세에서 수신자와 문서를 확인해 발송합니다.|After testing the connection, review recipients and documents in booking details before sending.|测试连接后，在预订详情确认收件人与文档再发送。|接続テスト後、予約詳細で宛先と文書を確認して送信します。|Setelah pengujian, periksa penerima dan dokumen di detail pemesanan sebelum mengirim.|Tras la prueba, revisa destinatarios y documentos en la reserva antes de enviar.
승객 요금 분류|Passenger fare categories|乘客票价分类|旅客料金区分|Kategori tarif penumpang|Categorías de tarifa de pasajeros
요금별 물리 재고 연결|Fare-to-physical-stock links|票价与物理库存关联|料金別の物理在庫関連|Tautan tarif ke stok fisik|Vínculos de tarifas e inventario físico
요금별 귀환 안내|Return instructions by fare|各票价返程说明|料金別の帰路案内|Petunjuk pulang per tarif|Indicaciones de regreso por tarifa
요금별 일자·시간대 요금|Fare by date and time slot|按日期时段的票价|料金別の日付・時間枠料金|Tarif menurut tanggal dan slot waktu|Tarifas por fecha y franja
운송 도시|Transfer cities|接送城市|送迎都市|Kota transfer|Ciudades de traslado
운송 영역·제외 구역|Transfer areas and exclusions|接送区域及排除区域|送迎エリア・除外区域|Area transfer dan pengecualian|Áreas de traslado y exclusiones
운송 공항|Transfer airports|接送机场|送迎空港|Bandara transfer|Aeropuertos de traslado
지역 경로·추가요금|Area routes and surcharges|区域路线及附加费|地域ルート・追加料金|Rute area dan biaya tambahan|Rutas y suplementos por zona
지역·상품/옵션 연결|Area-to-product/option links|区域与商品/选项关联|エリアと商品・オプションの関連|Tautan area ke produk/opsi|Vínculos de zona a producto/opción
운송 규칙·시간·추가 요금|Transfer rules, times and surcharges|接送规则、时间及附加费|送迎ルール・時間・追加料金|Aturan, waktu, dan biaya transfer|Reglas, horarios y suplementos de traslado
운송 규칙·상품/옵션 연결|Transfer-rule product/option links|接送规则与商品/选项关联|送迎ルールと商品・オプションの関連|Tautan aturan transfer ke produk/opsi|Vínculos de reglas de traslado a producto/opción
추가 옵션·공급사 원가|Add-ons and supplier costs|附加选项及供应商成本|追加オプション・仕入原価|Tambahan dan biaya pemasok|Extras y costes de proveedor
추가 옵션 운영일·재고|Add-on operating dates and stock|附加选项运营日及库存|追加オプションの営業日・在庫|Tanggal operasi dan stok tambahan|Fechas e inventario de extras
상품·패키지 태그 연결|Product/package tag links|商品/套餐标签关联|商品・パッケージとタグの関連|Tautan tag produk/paket|Etiquetas vinculadas a producto/paquete
상품 원문|Original product content|商品原文|商品原文|Konten asli produk|Contenido original del producto
판매 옵션·연령 요금|Sale options and age fares|销售选项及年龄票价|販売オプション・年齢別料金|Opsi penjualan dan tarif usia|Opciones de venta y tarifas por edad
일반 상품 판매일|Standard product sale dates|普通商品销售日期|通常商品の販売日|Tanggal penjualan produk standar|Fechas de venta de productos estándar
공유 재고 운영일|Shared-stock operating dates|共享库存运营日|共有在庫の営業日|Tanggal operasi stok bersama|Fechas de operación de inventario compartido
옵션·시간대 판매일|Option/time-slot sale dates|选项/时段销售日期|オプション・時間枠の販売日|Tanggal penjualan opsi/slot waktu|Fechas de venta de opciones y franjas
이미지·동영상 원본 목록|Original image/video list|图片/视频原始列表|画像・動画の原本一覧|Daftar gambar/video asli|Lista original de imágenes y vídeos
언어별 번역 초안|Translation drafts by language|各语言翻译草稿|言語別の翻訳下書き|Draf terjemahan per bahasa|Borradores de traducción por idioma
검증 완료 · 등록 대기|Validated · awaiting import|验证完成 · 待导入|検証済み・登録待ち|Tervalidasi · menunggu impor|Validado · pendiente de importación
오류 수정 필요|Errors need correction|需修正错误|エラー修正が必要|Kesalahan perlu diperbaiki|Corregir errores
초안 등록 완료|Drafts imported|草稿已导入|下書き登録済み|Draf diimpor|Borradores importados
되돌림 완료|Rolled back|已回滚|ロールバック済み|Dibatalkan kembali|Revertido
한 배치는 최대 5MB입니다.|Each batch is limited to 5 MB.|每批最多5MB。|1バッチは5MBまでです。|Setiap batch maksimal 5 MB.|Cada lote admite un máximo de 5 MB.
상품 CSV 이전|Product CSV migration|商品CSV迁移|商品CSV移行|Migrasi CSV produk|Migración de productos CSV
원본 ID와 관계를 검증한 뒤 상품을 초안으로 등록합니다.|Validate source IDs and relationships before importing draft products.|验证源ID及关系后，将商品导入为草稿。|原本IDと関連を検証して商品を下書き登録します。|Validasi ID dan relasi sumber sebelum mengimpor draf produk.|Valida los ID y relaciones de origen antes de importar borradores.
이전 순서|Migration steps|迁移步骤|移行手順|Langkah migrasi|Pasos de migración
CSV 선택 → 유형·열 매핑 → 서버 검증 → 오류·경고 검토 → 초안 등록 → 이미지·판매 규칙 확인 → 상품 공개|Choose CSV → map types/columns → validate → review errors/warnings → import drafts → check media/rules → publish|选择CSV → 类型/列映射 → 验证 → 检查错误/警告 → 导入草稿 → 检查媒体/规则 → 公开|CSV選択 → 種類・列の対応付け → 検証 → エラー・警告確認 → 下書き登録 → メディア・販売条件確認 → 公開|Pilih CSV → petakan jenis/kolom → validasi → tinjau kesalahan/peringatan → impor draf → periksa media/aturan → publikasikan|Elegir CSV → mapear tipos/columnas → validar → revisar errores/avisos → importar borradores → revisar medios/reglas → publicar
실제 BookingMeta CSV의 내보내기 범위는 아직 확인 전입니다. 아래 템플릿은 JHT 표준 입력 형식입니다. 누락된 옵션·재고·미디어 파일은 원본에서 별도 확보해야 합니다. 원본과 미매핑 열은 서버에 보존합니다.|The actual BookingMeta CSV export coverage is unverified. These templates use the JHT input format. Obtain missing options, stock and media separately. Original data and unmapped columns are preserved.|实际BookingMeta CSV导出范围尚未确认。以下模板为JHT输入格式。缺少的选项、库存及媒体需另行取得。系统保留原文及未映射列。|実際のBookingMeta CSVの出力範囲は未確認です。テンプレートはJHT標準入力形式です。不足するオプション・在庫・メディアは別途取得し、原本と未対応列は保持します。|Cakupan ekspor CSV BookingMeta belum diverifikasi. Templat memakai format JHT. Dapatkan opsi, stok, dan media yang kurang secara terpisah. Data asli dan kolom tanpa pemetaan disimpan.|El alcance del CSV real de BookingMeta no está verificado. Las plantillas usan el formato JHT. Obtén por separado las opciones, existencias y medios que falten. Se conservan el original y las columnas sin mapear.
종 표준 CSV 템플릿·입력 규칙|standard CSV templates and input rules|种标准CSV模板及输入规则|種類の標準CSVテンプレート・入力規則|templat CSV standar dan aturan input|plantillas CSV estándar y reglas de entrada
원본 ID는 그대로 입력하세요. 상품·패키지·옵션 연결은 같은 배치의 원본 ID를 참조합니다. 태그는 같은 배치 또는 먼저 이전한 공통 태그를 재사용합니다. 목록은|Keep source IDs unchanged. Products, packages and options reference IDs within the same batch. Reuse tags from this batch or previously imported shared tags. Lists use|请保持源ID不变。商品、套餐及选项关联引用同一批次的源ID。可复用本批次或之前导入的公共标签。列表使用|原本IDは変更せず入力してください。商品・パッケージ・オプションは同じバッチのIDを参照し、タグは同じバッチまたは移行済みの共通タグを再利用します。リストには|Pertahankan ID sumber. Produk, paket, dan opsi merujuk ID dalam batch yang sama. Gunakan kembali tag batch ini atau tag bersama yang telah diimpor. Daftar memakai|Conserva los ID de origen. Productos, paquetes y opciones remiten al mismo lote. Reutiliza etiquetas del lote o etiquetas compartidas ya importadas. Las listas usan
또는 JSON 문자열 배열, 불리언은 true/false, 날짜는 YYYY-MM-DD, 시간은 HH:mm, 금액은 통화의 소수 자릿수를 지켜 입력합니다. 빈 요금은 미설정이며 무료는 0입니다. 옵션·공유 재고는 명시적으로 연결합니다.|or a JSON string array. Use true/false, YYYY-MM-DD, HH:mm and the currency's decimal precision. An empty fare is unset; zero means free. Link options and shared stock explicitly.|或JSON字符串数组。布尔值用true/false，日期用YYYY-MM-DD，时间用HH:mm，金额遵循币种小数位。空票价为未设置，0为免费。请明确关联选项和共享库存。|またはJSON文字列配列を使います。真偽値はtrue/false、日付はYYYY-MM-DD、時刻はHH:mm、金額は通貨の小数桁に従います。空料金は未設定、0は無料です。オプションと共有在庫は明示的に関連付けます。|atau array string JSON. Gunakan true/false, YYYY-MM-DD, HH:mm, dan presisi desimal mata uang. Tarif kosong berarti belum diatur; nol berarti gratis. Tautkan opsi dan stok bersama secara eksplisit.|o una matriz JSON de cadenas. Usa true/false, YYYY-MM-DD, HH:mm y los decimales de la moneda. La tarifa vacía no está definida; cero significa gratis. Vincula explícitamente opciones y existencias compartidas.
상품 표시 순서는 작은 정수부터 적용합니다. 태그는 최대6단계이며 기본 내부용입니다. 공개 여부를 명시해 검토하세요. 기존 상품 덮어쓰기는 지원하지 않습니다. 동일 원본 ID 충돌은 오류로 표시합니다. 이미지/동영상 CSV는 원본 목록을 보존합니다. 초안 등록 후 원본 파일 복사 또는 직접 등록·연결, 저장 검증·본문 주소 교체까지 진행합니다. 번역은 검토 전 초안으로 등록합니다.|Lower sort values appear first. Tags support six levels and default to internal; review visibility explicitly. Existing products cannot be overwritten and duplicate source IDs are errors. Media CSVs retain the source list. After draft import, copy or upload/link original files, verify storage and replace body URLs. Translations are imported as unreviewed drafts.|排序值越小越靠前。标签最多六级，默认内部可见，请明确审核公开状态。不覆盖已有商品，源ID重复会报错。媒体CSV保留原始列表。导入草稿后复制或上传关联原始文件、验证存储并替换正文地址。翻译以未审核草稿导入。|表示順は小さい整数からです。タグは最大6階層で既定は内部用です。公開範囲を確認してください。既存商品は上書きせず、原本IDの重複はエラーです。メディアCSVは原本一覧を保持し、下書き登録後に原本のコピーまたは登録・関連付け、保存検証と本文URLの置換を行います。翻訳は未確認の下書きです。|Nilai urutan lebih kecil tampil dahulu. Tag mendukung enam tingkat dan default internal; tinjau visibilitas. Produk lama tidak ditimpa dan ID sumber ganda ditolak. CSV media menyimpan daftar asli. Setelah impor draf, salin atau unggah/tautkan berkas asli, verifikasi penyimpanan, lalu ganti URL isi. Terjemahan diimpor sebagai draf belum ditinjau.|Los valores menores aparecen primero. Las etiquetas admiten seis niveles y son internas por defecto; revisa su visibilidad. No se sobrescriben productos y los ID duplicados son errores. Los CSV de medios conservan el listado original. Tras importar borradores, copia o sube/vincula los archivos originales, verifica el almacenamiento y sustituye las URL del contenido. Las traducciones se importan como borradores sin revisar.
새 이전 배치|New migration batch|新迁移批次|新規移行バッチ|Batch migrasi baru|Nuevo lote de migración
CSV 문자 인코딩|CSV encoding|CSV字符编码|CSV文字コード|Pengodean CSV|Codificación CSV
CSV 파일 선택|Choose CSV files|选择CSV文件|CSVファイルを選択|Pilih berkas CSV|Elegir archivos CSV
최대 200개 상품 · 10,000행 · 5MB / 배치|Up to 200 products · 10,000 rows · 5 MB per batch|每批最多200个商品 · 10,000行 · 5MB|1バッチ最大200商品・10,000行・5MB|Maks. 200 produk · 10.000 baris · 5 MB per batch|Máx. 200 productos · 10.000 filas · 5 MB por lote
데이터 유형|Data type|数据类型|データ種類|Jenis data|Tipo de datos
 유형| type| 类型| 種類| jenis| tipo
구분자|Delimiter|分隔符|区切り文字|Pemisah|Delimitador
쉼표|Comma|逗号|カンマ|Koma|Coma
세미콜론|Semicolon|分号|セミコロン|Titik koma|Punto y coma
탭|Tab|制表符|タブ|Tab|Tabulador
제거|Remove|移除|削除|Hapus|Quitar
매핑하지 않음|Do not map|不映射|対応付けなし|Jangan petakan|No mapear
서버 사전 검증|Server validation|服务器预验证|サーバー事前検証|Validasi server|Validación del servidor
보존된 원본 내려받기|Download preserved original|下载保留的原始文件|保持された原本をダウンロード|Unduh asli tersimpan|Descargar original conservado
패키지 구조|Package structure|套餐结构|パッケージ構造|Struktur paket|Estructura de paquetes
운영일 행|Operating-date rows|运营日期行|営業日の行数|Baris tanggal operasi|Filas de fechas de operación
미디어 대기|Pending media|待处理媒体|メディア待ち|Media tertunda|Medios pendientes
번역 초안|Translation draft|翻译草稿|翻訳下書き|Draf terjemahan|Borrador de traducción
오류|Error|错误|エラー|Kesalahan|Error
· 레코드|· record|· 记录|· レコード|· catatan|· registro
검토 경고|Review warnings|审核警告|確認すべき警告|Peringatan peninjauan|Avisos de revisión
원본 상품 ID|Source product ID|源商品ID|原本商品ID|ID produk sumber|ID del producto de origen
통화·기본요금|Currency · base fare|币种 · 基础票价|通貨・基本料金|Mata uang · tarif dasar|Moneda · tarifa base
패키지/옵션|Package/option|套餐/选项|パッケージ・オプション|Paket/opsi|Paquete/opción
등록 상태|Import status|导入状态|登録状態|Status impor|Estado de importación
상품·관계·금액·경고를 검토했습니다. 판매 공개 전에 누락 규칙과 미디어를 확인하겠습니다.|I reviewed products, relationships, amounts and warnings. I will check missing rules and media before publication.|我已审核商品、关系、金额及警告，将在公开销售前确认缺失的规则及媒体。|商品・関連・金額・警告を確認しました。販売公開前に不足するルールとメディアを確認します。|Saya meninjau produk, relasi, nilai, dan peringatan. Aturan dan media yang kurang akan diperiksa sebelum publikasi.|He revisado productos, relaciones, importes y avisos. Revisaré las reglas y medios que falten antes de publicar.
검증 배치를 초안으로 등록|Import validated batch as drafts|将已验证批次导入草稿|検証済みバッチを下書き登録|Impor batch tervalidasi sebagai draf|Importar lote validado como borradores
상품 관리에서 이전 상품을 검토할 수 있습니다. 다른 운영 변경이나 예약·견적·번역 수정이 발생한 뒤에는 일괄 되돌림이 차단됩니다.|Review imported products in product management. Bulk rollback is blocked after other operational changes, bookings, quotes or translation edits.|可在商品管理检查已导入商品。发生其他运营更改、预订、报价或翻译修改后，将阻止批量回滚。|商品管理で移行商品を確認できます。他の運用変更や予約・見積・翻訳編集後は一括ロールバックできません。|Tinjau produk impor di pengelolaan produk. Pembatalan massal diblokir setelah perubahan operasi, pemesanan, penawaran, atau suntingan terjemahan.|Revisa los productos importados en la gestión de productos. Se bloquea la reversión del lote tras cambios operativos, reservas, presupuestos o traducciones.
일괄 되돌림 사유|Bulk rollback reason|批量回滚原因|一括ロールバック理由|Alasan pembatalan batch|Motivo de reversión del lote
이 배치의 초안 등록 되돌리기|Roll back this draft batch|回滚此草稿批次|この下書きバッチを戻す|Batalkan impor draf batch ini|Revertir este lote de borradores
이전 이력|Migration history|迁移记录|移行履歴|Riwayat migrasi|Historial de migración
생성일|Created|创建日期|作成日|Dibuat|Creación
배치|Batch|批次|バッチ|Batch|Lote
검토 열기|Open review|打开审核|確認を開く|Buka peninjauan|Abrir revisión
아직 이전 배치가 없습니다.|No migration batches yet.|暂无迁移批次。|移行バッチはまだありません。|Belum ada batch migrasi.|Todavía no hay lotes de migración.
복사 대기|Awaiting copy|待复制|コピー待ち|Menunggu penyalinan|Pendiente de copia
파일 작업 중|Processing file|文件处理中|ファイル処理中|Memproses berkas|Procesando archivo
파일 등록 완료|File registered|文件已注册|ファイル登録済み|Berkas terdaftar|Archivo registrado
재검토 필요|Review needed|需复核|再確認が必要|Perlu ditinjau|Requiere revisión
파일을 복사하고 크기·형식·해시를 등록했습니다.|File copied; size, format and hash recorded.|已复制文件并记录大小、格式及哈希值。|ファイルをコピーし、サイズ・形式・ハッシュを登録しました。|Berkas disalin; ukuran, format, dan hash dicatat.|Archivo copiado; tamaño, formato y hash registrados.
파일 복사 {0}건 · 재검토 {1}건|Files copied: {0} · Review needed: {1}|已复制：{0}个 · 待复核：{1}个|コピー{0}件・再確認{1}件|Berkas disalin: {0} · Perlu ditinjau: {1}|Archivos copiados: {0} · Por revisar: {1}
복사를 중단했습니다. 완료 {0}건 · 재검토 {1}건|Copy stopped. Completed: {0} · Review needed: {1}|复制已停止。完成：{0}个 · 待复核：{1}个|コピーを停止しました。完了{0}件・再確認{1}件|Penyalinan dihentikan. Selesai: {0} · Perlu ditinjau: {1}|Copia detenida. Completados: {0} · Por revisar: {1}
{0} · 저장 파일을 확인하고 있습니다.|{0} · Verifying stored files.|{0} · 正在验证已存储文件。|{0} · 保存済みファイルを確認中。|{0} · Memverifikasi berkas tersimpan.|{0} · Verificando archivos guardados.
파일 검증을 완료하지 못했습니다. 최신 상태를 확인하고 계속 검증해 주세요.|File verification is incomplete. Reload the current state and continue verification.|文件验证未完成，请刷新当前状态后继续验证。|ファイル検証が未完了です。最新状態を確認して検証を続けてください。|Verifikasi berkas belum selesai. Muat ulang status dan lanjutkan.|La verificación no terminó. Recarga el estado y continúa verificando.
파일 연결 검증 완료 {0}개 상품|File links verified for {0} products|已验证{0}个商品的文件关联|{0}商品のファイル関連を検証済み|Tautan berkas diverifikasi untuk {0} produk|Vínculos de archivos verificados para {0} productos
원본과 직접 등록할 파일을 대조한 뒤 확인란을 선택해 주세요.|Compare the original with the upload file, then select the confirmation box.|请对照原始文件与上传文件后勾选确认框。|原本と登録するファイルを照合し、確認欄にチェックしてください。|Bandingkan berkas asli dan unggahan, lalu centang konfirmasi.|Compara el original con el archivo que subirás y marca la confirmación.
이미지 10MB, 동영상 24MB 한도를 확인해 주세요.|Check the limits: 10 MB for images and 24 MB for videos.|请确认大小限制：图片10MB，视频24MB。|画像10MB・動画24MBの上限を確認してください。|Periksa batas: gambar 10 MB, video 24 MB.|Comprueba los límites: imágenes 10 MB y vídeos 24 MB.
직접 등록한 파일을 원본 항목과 연결했습니다.|Uploaded file linked to the source item.|已将上传文件关联到源项目。|登録ファイルを原本項目に関連付けました。|Berkas unggahan ditautkan ke item sumber.|Archivo subido vinculado al elemento de origen.
이전 파일 복사·본문 연결|Migration files and body links|迁移文件复制及正文关联|移行ファイルのコピー・本文関連付け|Berkas migrasi dan tautan isi|Archivos de migración y vínculos del contenido
건 · 파일 등록|items · files registered|项 · 已注册文件|件・ファイル登録|item · berkas terdaftar|elementos · archivos registrados
건 · 본문/갤러리 연결 검증|items · body/gallery links verified|项 · 正文/图库关联已验证|件・本文／ギャラリー関連検証|item · tautan isi/galeri diverifikasi|elementos · vínculos de contenido/galería verificados
자동 복사는 공개|Automatic copy uses public|自动复制使用公开的|自動コピーは公開された|Penyalinan otomatis memakai|La copia automática utiliza archivos públicos de
HTTPS 파일을 사용합니다. 로그인·만료 주소·다른 서버 이동·다른 호스트는 직접 파일을 등록해 연결하세요. 원본 주소만으로 완료 처리하지 않습니다.|HTTPS files. Upload and link files manually for sign-in, expired, redirected or other-host URLs. A source URL alone does not mean completion.|HTTPS文件。需登录、已过期、跳转或其他主机地址，请手动上传关联。仅有原始地址不代表完成。|HTTPSファイルを使用します。ログイン必須・期限切れ・リダイレクト・他ホストのファイルは直接登録して関連付けてください。原本URLのみでは完了扱いにしません。|berkas HTTPS publik. Untuk URL yang perlu login, kedaluwarsa, dialihkan, atau beda host, unggah dan tautkan manual. URL sumber saja tidak berarti selesai.|HTTPS. Sube y vincula manualmente archivos de URL con acceso, caducidad, redirección u otro host. Una URL de origen no significa que esté completo.
파일 작업은 CSV 이전 관리와 미디어 편집 권한이 모두 필요합니다.|File operations require both migration management and media editing permissions.|文件操作同时需要迁移管理与媒体编辑权限。|ファイル操作にはCSV移行管理とメディア編集の両権限が必要です。|Operasi berkas memerlukan izin pengelolaan migrasi dan sunting media.|Las operaciones requieren permisos de migración y edición de medios.
원본 파일 목록과 파일의 내용을 대조했습니다. 직접 등록 시 원본과 일치하는 파일을 선택하겠습니다.|I compared the source list and file contents. For manual uploads, I will select matching original files.|我已核对原始文件列表与内容，手动上传时会选择相符的原始文件。|原本一覧とファイル内容を照合しました。直接登録では原本と一致するファイルを選びます。|Saya membandingkan daftar sumber dan isi berkas. Untuk unggahan manual, saya akan memilih berkas asli yang cocok.|He comparado la lista de origen y los archivos. En las subidas manuales seleccionaré los originales correspondientes.
대기 파일 순서대로 복사|Copy pending files in order|按顺序复制待处理文件|待機ファイルを順にコピー|Salin berkas tertunda berurutan|Copiar pendientes en orden
등록 파일 검증·본문 연결|Verify files and link body content|验证文件并关联正文|登録ファイルを検証・本文に関連付け|Verifikasi berkas dan tautkan isi|Verificar archivos y vincular contenido
현재 파일 처리 후 중단|Stop after the current file|当前文件完成后停止|現在のファイル処理後に停止|Hentikan setelah berkas ini|Detener tras el archivo actual
상품·원본 위치|Product · source location|商品 · 源位置|商品・原本位置|Produk · lokasi sumber|Producto · ubicación de origen
파일·설명·순서|File · description · order|文件 · 说明 · 顺序|ファイル・説明・順序|Berkas · deskripsi · urutan|Archivo · descripción · orden
파일 상태|File status|文件状态|ファイル状態|Status berkas|Estado del archivo
원본·검증 결과|Source · verification|原始文件 · 验证结果|原本・検証結果|Sumber · verifikasi|Origen · verificación
본문 이미지|Body image|正文图片|本文画像|Gambar isi|Imagen del contenido
상품 갤러리|Product gallery|商品图库|商品ギャラリー|Galeri produk|Galería del producto
연결 검증 완료|Link verified|关联已验证|関連検証済み|Tautan terverifikasi|Vínculo verificado
연결 검증 전|Link not verified|关联未验证|関連未検証|Tautan belum diverifikasi|Vínculo sin verificar
원본 열기|Open original|打开原始文件|原本を開く|Buka asli|Abrir original
직접 연결|Manual link|手动关联|直接関連付け|Tautan manual|Vínculo manual
자동 복사|Automatic copy|自动复制|自動コピー|Salin otomatis|Copia automática
직접 등록·연결|Upload/link manually|手动上传/关联|直接登録・関連付け|Unggah/tautkan manual|Subir/vincular manualmente
만료 작업 재시도|Retry expired operation|重试已过期任务|期限切れ処理を再試行|Coba ulang operasi kedaluwarsa|Reintentar operación caducada
파일 연결 다시 준비|Prepare file relinking|准备重新关联文件|ファイル再関連付けを準備|Siapkan penautan ulang|Preparar nuevo vínculo
· 직접 등록·연결|· manual upload/link|· 手动上传/关联|· 直接登録・関連付け|· unggah/tautkan manual|· subir/vincular manualmente
현재 상품에 등록된 파일을 고르거나 원본 파일 하나를 새로 등록하세요. 본문 이미지로 등록한 새 파일은 갤러리에 중복 노출되지 않습니다.|Select an existing file or upload one original. New body images are not duplicated in the gallery.|选择已注册文件或上传一个原始文件。新正文图片不会在图库重复显示。|登録済みファイルを選ぶか原本を1件登録してください。本文用の新規画像はギャラリーに重複表示しません。|Pilih berkas terdaftar atau unggah satu berkas asli. Gambar isi baru tidak digandakan di galeri.|Selecciona un archivo existente o sube un original. Las imágenes nuevas del contenido no se duplican en la galería.
이미 등록한 파일|Existing files|已注册文件|登録済みファイル|Berkas terdaftar|Archivos existentes
파일 선택|Select file|选择文件|ファイルを選択|Pilih berkas|Seleccionar archivo
등록 파일을 원본 항목과 연결했습니다.|Existing file linked to the source item.|已将已注册文件关联源项目。|登録済みファイルを原本項目に関連付けました。|Berkas terdaftar ditautkan ke item sumber.|Archivo existente vinculado al elemento de origen.
선택 파일 연결|Link selected file|关联所选文件|選択ファイルを関連付け|Tautkan berkas terpilih|Vincular archivo seleccionado
원본 파일 새로 등록|Upload original file|上传原始文件|原本ファイルを新規登録|Unggah berkas asli|Subir archivo original
이전 원본 파일 등록|Upload migration source file|上传迁移原始文件|移行原本ファイルを登録|Unggah berkas sumber migrasi|Subir archivo de origen de migración
파일을 다시 연결할 수 있도록 준비했습니다.|File prepared for relinking.|文件已准备好重新关联。|再関連付けの準備ができました。|Berkas siap ditautkan ulang.|Archivo preparado para volver a vincularlo.
본문 연결 전 파일 재준비|Prepare files before body linking|正文关联前重新准备文件|本文関連付け前にファイルを再準備|Siapkan berkas sebelum penautan isi|Preparar archivos antes de vincular el contenido
복사한 미참조 파일은 정리하고 다시 선택할 수 있게 합니다. 직접 등록한 파일은 보존합니다. 본문 연결이 끝난 파일은 이 작업으로 변경하지 않습니다.|Unused copied files are cleaned up for reselection. Manually uploaded files are retained. Already linked body files are unchanged.|清理未引用的复制文件后可重新选择。手动上传文件会保留，已关联正文的文件保持不变。|未参照のコピーファイルを整理して再選択可能にします。直接登録ファイルは保持し、本文に関連済みのファイルは変更しません。|Berkas salinan yang tak terpakai dibersihkan agar dapat dipilih ulang. Unggahan manual dipertahankan. Berkas isi yang sudah ditautkan tidak diubah.|Se eliminan copias sin referencias para volver a seleccionar. Se conservan las subidas manuales y no cambian los archivos ya vinculados al contenido.
재연결 사유|Relinking reason|重新关联原因|再関連付けの理由|Alasan penautan ulang|Motivo del nuevo vínculo
연결 검증은 저장 파일을 10개씩 확인합니다. 미완료 파일이 있으면 해당 상품은 공개할 수 없습니다. 파일 작업 이후에는 기존의 일괄 등록 되돌리기가 차단되므로 원본과 초안 상태를 먼저 검토하세요.|Verification checks ten stored files at a time. Products with incomplete files cannot be published. File operations block the original bulk import rollback; review source and draft states first.|每次验证10个已存储文件。文件未完成的商品不可公开。文件操作后会阻止原有批量导入回滚，请先审核原始文件与草稿状态。|検証は保存ファイル10件ずつです。未完了ファイルがある商品は公開できません。ファイル操作後は元の一括登録を戻せないため、原本と下書きを先に確認してください。|Verifikasi memeriksa sepuluh berkas tersimpan sekaligus. Produk dengan berkas belum lengkap tidak dapat dipublikasikan. Operasi berkas memblokir pembatalan impor awal; tinjau sumber dan draf dahulu.|La verificación revisa diez archivos cada vez. No se publican productos con archivos incompletos. Las operaciones de archivos bloquean la reversión del lote original; revisa primero el origen y los borradores.
역할 중지|Role disabled|角色已停用|役割停止|Peran dinonaktifkan|Rol desactivado
쿠폰 관리·사용 이력|Coupon management and usage|优惠券管理及使用记录|クーポン管理・利用履歴|Pengelolaan dan penggunaan kupon|Gestión y uso de cupones
업체별 가격 관리|Agency pricing|旅行社价格管理|代理店別価格管理|Harga per agen|Precios por agencia
공급사 티켓 입고·배정|Supplier ticket intake/assignment|供应商票券入库/分配|仕入先チケット入庫・割当|Penerimaan/penugasan tiket pemasok|Entrada y asignación de entradas de proveedor
공급사 코드·회수 감독|Supplier code/recall supervision|供应商代码/回收监督|仕入先コード・回収監督|Pengawasan kode/penarikan pemasok|Supervisión de códigos y retirada de proveedor
JHT 이용권 검표|JHT ticket redemption|JHT票券核销|JHTチケット検札|Penukaran tiket JHT|Canje de entradas JHT
JHT 이용권 검표 감독|JHT redemption supervision|JHT核销监督|JHT検札監督|Pengawasan penukaran JHT|Supervisión de canje JHT
서비스 이용 기록|Service usage records|服务使用记录|サービス利用記録|Catatan penggunaan layanan|Registros de uso del servicio
이용 기록 정정 관리자|Usage correction supervisor|使用记录更正管理员|利用記録訂正管理者|Pengawas koreksi penggunaan|Supervisor de corrección de uso
재무 통계 조회|Financial statistics access|财务统计查询|財務統計照会|Akses statistik keuangan|Consulta de estadísticas financieras
공급사 발주·매입|Supplier purchase orders|供应商采购订单|仕入先発注・仕入|Pesanan pembelian pemasok|Órdenes de compra a proveedores
공급사 정산·원가 검토|Supplier settlement/cost review|供应商结算/成本复核|仕入先精算・原価確認|Penyelesaian pemasok/tinjauan biaya|Liquidación de proveedores y revisión de costes
상품·판매 관리|Product and sales management|商品及销售管理|商品・販売管理|Pengelolaan produk dan penjualan|Gestión de productos y ventas
예약 OP|Booking operator|预订操作员|予約担当者|Operator pemesanan|Operador de reservas
재무|Finance|财务|財務|Keuangan|Finanzas
조회 전용|Read only|只读|閲覧専用|Hanya baca|Solo lectura
전체 관리자|Full administrator|完整管理员|全体管理者|Administrator penuh|Administrador completo
직원·권한 설정을 저장했습니다.|Staff and permission settings saved.|员工及权限设置已保存。|職員・権限設定を保存しました。|Pengaturan staf dan izin disimpan.|Configuración de personal y permisos guardada.
직원 초대를 승인된 로그인에 연결하고 업무 권한을 관리합니다.|Link staff invitations to verified sign-ins and manage work permissions.|将员工邀请关联已验证登录并管理工作权限。|職員招待を承認済みログインに紐付け、業務権限を管理します。|Hubungkan undangan staf ke login terverifikasi dan kelola izin kerja.|Vincula invitaciones de personal a accesos verificados y gestiona los permisos.
역할 변경·중지는 새 요청에 바로 적용됩니다. 초대 링크는 7일 후 만료되며 로그인 이메일이 일치해야 수락할 수 있습니다. 링크를 생성한 뒤 담당자에게 전달하세요. 이메일을 자동 발송하지 않습니다. 사이트 소유자의 기본 권한은 직원 역할과 별도로 유지됩니다.|Role changes and suspensions apply to new requests immediately. Invitations expire after seven days and require a matching login email. Share the generated link with the staff member; no email is sent automatically. Site-owner privileges are managed separately.|角色变更及停用立即适用于新请求。邀请七天后失效，须使用匹配邮箱登录。请向员工安全转交链接，系统不会自动发邮件。网站所有者权限单独管理。|役割変更・停止は新しい要求から即時反映します。招待は7日で失効し、ログインメールの一致が必要です。生成リンクは本人に渡してください。メールは自動送信しません。サイト所有者権限は別管理です。|Perubahan peran dan penangguhan langsung berlaku untuk permintaan baru. Undangan kedaluwarsa dalam tujuh hari dan perlu email login yang cocok. Bagikan tautan kepada staf; email tidak dikirim otomatis. Hak pemilik situs dikelola terpisah.|Los cambios de rol y suspensiones se aplican de inmediato a nuevas solicitudes. Las invitaciones caducan a los siete días y requieren un correo coincidente. Comparte el enlace con el empleado; no se envía correo automático. Los privilegios del propietario se gestionan aparte.
업무 역할|Work roles|工作角色|業務の役割|Peran kerja|Roles de trabajo
역할 만들기|Create role|创建角色|役割を作成|Buat peran|Crear rol
역할|Role|角色|役割|Peran|Rol
권한|Permissions|权限|権限|Izin|Permisos
직원|Staff|员工|職員|Staf|Personal
권한 보기|View permissions|查看权限|権限を表示|Lihat izin|Ver permisos
역할 편집|Edit role|编辑角色|役割を編集|Sunting peran|Editar rol
직원을 초대하기 전에 업무 역할을 만들어 주세요.|Create a work role before inviting staff.|邀请员工前请先创建工作角色。|職員を招待する前に業務の役割を作成してください。|Buat peran kerja sebelum mengundang staf.|Crea un rol antes de invitar al personal.
직원 초대|Invite staff|邀请员工|職員を招待|Undang staf|Invitar personal
로그인 이메일|Login email|登录邮箱|ログインメール|Email login|Correo de acceso
역할 선택|Select role|选择角色|役割を選択|Pilih peran|Seleccionar rol
직원 초대 링크|Staff invitation link|员工邀请链接|職員招待リンク|Tautan undangan staf|Enlace de invitación de personal
이 링크를 해당 직원에게 안전하게 전달하세요. 재발급하면 이전 링크는 사용할 수 없습니다.|Share this link securely with the staff member. Reissuing invalidates the previous link.|请安全转交给对应员工。重新签发后，旧链接失效。|このリンクを本人へ安全に渡してください。再発行すると以前のリンクは無効になります。|Bagikan tautan dengan aman kepada staf tersebut. Penerbitan ulang membatalkan tautan lama.|Comparte este enlace de forma segura con el empleado. Al emitir otro se invalida el anterior.
초대 링크를 복사했습니다.|Invitation link copied.|邀请链接已复制。|招待リンクをコピーしました。|Tautan undangan disalin.|Enlace de invitación copiado.
직원 계정|Staff accounts|员工账户|職員アカウント|Akun staf|Cuentas de personal
초대|Invitation|邀请|招待|Undangan|Invitación
로그인 연결됨|Sign-in linked|登录已关联|ログイン連携済み|Login ditautkan|Acceso vinculado
역할 변경|Change role|更改角色|役割を変更|Ubah peran|Cambiar rol
초대 재발급|Reissue invitation|重新签发邀请|招待を再発行|Terbitkan ulang undangan|Reemitir invitación
최근 권한 변경 이력|Recent permission changes|最近权限更改|最近の権限変更履歴|Perubahan izin terbaru|Cambios recientes de permisos
최근 100건을 표시합니다.|Showing the latest 100 records.|显示最近100条记录。|最新100件を表示します。|Menampilkan 100 catatan terbaru.|Se muestran los últimos 100 registros.
처리 시각|Processed at|处理时间|処理時刻|Waktu proses|Fecha de procesamiento
대상|Target|对象|対象|Target|Destino
처리자|Processed by|处理人|処理者|Diproses oleh|Procesado por
역할 저장|Save role|保存角色|役割を保存|Simpan peran|Guardar rol
직원 상태 변경|Staff status change|员工状态变更|職員状態の変更|Perubahan status staf|Cambio de estado del empleado
직원 역할 변경|Staff role change|员工角色变更|職員役割の変更|Perubahan peran staf|Cambio de rol del empleado
이전 대상|Previous target|历史对象|以前の対象|Target sebelumnya|Destino anterior
운영자|Operator|操作员|担当者|Operator|Operador
업무 역할 편집|Edit work role|编辑工作角色|業務の役割を編集|Sunting peran kerja|Editar rol de trabajo
새 업무 역할|New work role|新工作角色|新しい業務の役割|Peran kerja baru|Nuevo rol de trabajo
역할명|Role name|角色名称|役割名|Nama peran|Nombre del rol
권한 구성 불러오기|Load permission preset|加载权限配置|権限構成を読み込む|Muat preset izin|Cargar permisos predefinidos
편집·처리에 필요한 조회 권한을 함께 선택합니다. 중지한 역할의 직원은 관리자 업무를 이용할 수 없습니다.|Include read permissions needed for editing and processing. Staff in disabled roles cannot use administrative operations.|请同时选择编辑处理所需的读取权限。角色停用后，员工无法执行管理操作。|編集・処理に必要な閲覧権限も選択します。停止した役割の職員は管理業務を利用できません。|Sertakan izin baca untuk menyunting dan memproses. Staf dengan peran nonaktif tidak dapat memakai operasi admin.|Incluye los permisos de lectura necesarios para editar y procesar. El personal con roles desactivados no puede usar las operaciones administrativas.
직원 설정 변경|Change staff settings|更改员工设置|職員設定を変更|Ubah pengaturan staf|Cambiar configuración del personal
변경 저장|Save changes|保存更改|変更を保存|Simpan perubahan|Guardar cambios
정호여행사 직원 초대|Jung Ho Travel staff invitation|正浩旅行社员工邀请|Jung Ho Travel職員招待|Undangan staf Jung Ho Travel|Invitación de personal de Jung Ho Travel
직원 초대를 수락했습니다. 배정된 업무 역할로 이용할 수 있습니다.|Staff invitation accepted. You can use your assigned role.|已接受员工邀请，可使用获分配的工作角色。|職員招待を承諾しました。割り当てられた役割で利用できます。|Undangan staf diterima. Gunakan peran yang ditetapkan.|Invitación aceptada. Ya puedes utilizar el rol asignado.
운영 화면 열기|Open operations|打开运营页面|運用画面を開く|Buka operasi|Abrir operaciones
상품 화면 열기|Open products|打开商品页面|商品画面を開く|Buka produk|Abrir productos
초대받은 이메일로 로그인한 뒤 수락해 주세요. 직원 초대는 여행사 Master/Sub 가입과 별도로 관리합니다.|Sign in with the invited email to accept. Staff invitations are separate from agency Master/Sub registration.|请使用受邀邮箱登录并接受邀请。员工邀请与旅行社Master/Sub注册分开管理。|招待されたメールでログインして承諾してください。職員招待は旅行会社のMaster/Sub登録とは別管理です。|Masuk dengan email yang diundang untuk menerima. Undangan staf terpisah dari registrasi Master/Sub agen.|Accede con el correo invitado para aceptar. Las invitaciones de personal son independientes del registro Master/Sub de las agencias.
로그인:|Signed in:|已登录：|ログイン：|Masuk:|Sesión:
다른 계정으로 로그인|Sign in with another account|使用其他账户登录|別のアカウントでログイン|Masuk dengan akun lain|Acceder con otra cuenta
직원 초대 코드|Staff invitation code|员工邀请码|職員招待コード|Kode undangan staf|Código de invitación de personal
직원 초대 수락|Accept staff invitation|接受员工邀请|職員招待を承諾|Terima undangan staf|Aceptar invitación de personal
초대 이메일로 로그인|Sign in with invited email|使用受邀邮箱登录|招待メールでログイン|Masuk dengan email undangan|Acceder con el correo invitado
로그인을 확인하고 있습니다.|Checking sign-in…|正在检查登录…|ログインを確認中…|Memeriksa login…|Comprobando acceso…
이미 저장된 변경을 확인했습니다.|Previously saved change verified.|已确认此前保存的更改。|保存済みの変更を確認しました。|Perubahan tersimpan terverifikasi.|Cambio guardado previamente verificado.
공급사 정보를 저장했습니다.|Supplier details saved.|供应商信息已保存。|仕入先情報を保存しました。|Data pemasok disimpan.|Datos del proveedor guardados.
공급사 연락처와 공급사 상품을 관리하고 JHT 상품·옵션에 연결합니다.|Manage supplier contacts and products, and link them to JHT products/options.|管理供应商联系人及商品，并关联到JHT商品/选项。|仕入先の連絡先と商品を管理し、JHT商品・オプションに関連付けます。|Kelola kontak dan produk pemasok, lalu tautkan ke produk/opsi JHT.|Gestiona contactos y productos de proveedores y vincúlalos a productos/opciones JHT.
공급사 상품·SKU 관리|Supplier products and SKUs|供应商商品及SKU|仕入先商品・SKU|Produk dan SKU pemasok|Productos y SKU de proveedores
차량·기사·가이드 배정과 별도로 관리합니다. 이 화면의 정산 통화는 기본 정보입니다. 이 카탈로그는 외부 예약·재고 동기화·알림 발송에 연결하지 않으며, 재무 처리는 별도 정산 업무를 사용합니다.|Manage these separately from vehicle, driver and guide assignments. Currency here is reference data. External bookings, stock sync and notifications are not connected in this catalog panel; financial operations use the separate settlement workflow.|本目录与车辆、司机及导游分配分开管理。此处币种为基础资料。此目录面板不连接外部预订、库存同步及通知；财务操作使用独立结算流程。|車両・運転手・ガイドの割当とは別管理です。ここの通貨は基本情報です。このカタログには外部予約・在庫同期・通知は接続せず、財務処理は別の精算フローを使用します。|Kelola terpisah dari penugasan kendaraan, pengemudi, dan pemandu. Mata uang di sini adalah data dasar. Panel katalog ini tidak terhubung ke pemesanan eksternal, sinkronisasi stok, dan notifikasi; keuangan memakai alur penyelesaian terpisah.|Se gestiona aparte de vehículos, conductores y guías. La moneda es un dato de referencia. Este catálogo no conecta reservas externas, sincronización ni avisos; las finanzas usan el flujo de liquidación separado.
공급사명·ID·계약명|Supplier name, ID or contract|供应商名称、ID或合同|仕入先名・ID・契約名|Nama, ID, atau kontrak pemasok|Nombre, ID o contrato del proveedor
 · 과거 통화| · historical currency| · 历史币种| · 過去の通貨| · mata uang historis| · moneda histórica
사용 상태|Active status|启用状态|利用状態|Status aktif|Estado de actividad
공급사 등록|Register supplier|注册供应商|仕入先を登録|Daftarkan pemasok|Registrar proveedor
공급사 ID|Supplier ID|供应商ID|仕入先ID|ID pemasok|ID del proveedor
공급사명|Supplier name|供应商名称|仕入先名|Nama pemasok|Nombre del proveedor
위치|Location|位置|所在地|Lokasi|Ubicación
상품 수|Products|商品数量|商品数|Jumlah produk|Productos
상세·상품|Details and products|详情及商品|詳細・商品|Detail dan produk|Detalles y productos
등록된 공급사가 없습니다.|No suppliers registered.|暂无已注册供应商。|仕入先が登録されていません。|Belum ada pemasok.|No hay proveedores registrados.
공급사 정보를 불러오고 있습니다.|Loading supplier details…|正在加载供应商信息…|仕入先情報を読み込み中…|Memuat data pemasok…|Cargando datos del proveedor…
공급사 편집|Edit supplier|编辑供应商|仕入先を編集|Sunting pemasok|Editar proveedor
계약명|Contract name|合同名称|契約名|Nama kontrak|Nombre del contrato
연락처|Contacts|联系人|連絡先|Kontak|Contactos
등록된 연락처가 없습니다.|No contacts registered.|暂无已注册联系人。|連絡先が登録されていません。|Belum ada kontak.|No hay contactos registrados.
공급사 상품 등록|Register supplier product|注册供应商商品|仕入先商品を登録|Daftarkan produk pemasok|Registrar producto de proveedor
공급사를 다시 사용 상태로 전환한 뒤 상품을 편집할 수 있습니다.|Reactivate this supplier before editing products.|请重新启用供应商后编辑商品。|仕入先を利用状態に戻してから商品を編集してください。|Aktifkan kembali pemasok sebelum menyunting produk.|Reactiva al proveedor antes de editar productos.
상품명·ID·SKU·옵션 ID 검색|Search product name, ID, SKU or option ID|搜索商品名、ID、SKU或选项ID|商品名・ID・SKU・オプションIDを検索|Cari nama, ID, SKU, atau ID opsi|Buscar nombre, ID, SKU o ID de opción
분류·도시|Category · city|分类 · 城市|分類・都市|Kategori · kota|Categoría · ciudad
공급사 SKU / 상품 코드|Supplier SKU / product code|供应商SKU / 商品代码|仕入先SKU／商品コード|SKU / kode produk pemasok|SKU / código de producto del proveedor
JHT 상품·옵션 연결|JHT product/option links|JHT商品/选项关联|JHT商品・オプションの関連|Tautan produk/opsi JHT|Vínculos de productos/opciones JHT
비공개 상품|Unpublished product|未公开商品|非公開商品|Produk belum dipublikasikan|Producto sin publicar
옵션 변경·삭제: 재검토|Option changed/deleted: review|选项已变更/删除：请复核|オプション変更・削除：要確認|Opsi diubah/dihapus: tinjau|Opción modificada/eliminada: revisar
상품 없음: 재검토|Product missing: review|商品不存在：请复核|商品なし：要確認|Produk hilang: tinjau|Falta producto: revisar
연결 없음|No links|无关联|関連なし|Tidak ada tautan|Sin vínculos
조건에 맞는 공급사 상품이 없습니다.|No matching supplier products.|暂无符合条件的供应商商品。|条件に一致する仕入先商品はありません。|Tidak ada produk pemasok yang cocok.|No hay productos de proveedor coincidentes.
최근 변경 이력|Recent changes|最近更改|最近の変更履歴|Perubahan terbaru|Cambios recientes
최근 100건 · 사유와 변경 전·후 정보를 기록합니다.|Latest 100 records, with reasons and before/after values.|最近100条记录，包含原因及更改前后值。|最新100件の理由・変更前後を表示します。|100 catatan terbaru, dengan alasan dan nilai sebelum/sesudah.|Últimos 100 registros, con motivos y valores anteriores/posteriores.
일시|Date and time|日期时间|日時|Tanggal dan waktu|Fecha y hora
공급사 저장|Supplier saved|供应商已保存|仕入先を保存|Pemasok disimpan|Proveedor guardado
공급사 상품 저장|Supplier product saved|供应商商品已保存|仕入先商品を保存|Produk pemasok disimpan|Producto de proveedor guardado
공급사 상품 편집|Edit supplier product|编辑供应商商品|仕入先商品を編集|Sunting produk pemasok|Editar producto de proveedor
공급사 정보|Supplier information|供应商信息|仕入先情報|Informasi pemasok|Información del proveedor
공급사 상품명|Supplier product name|供应商商品名称|仕入先商品名|Nama produk pemasok|Nombre del producto del proveedor
분류|Category|分类|分類|Kategori|Categoría
공급사 SKU (최대 12자)|Supplier SKU (up to 12 characters)|供应商SKU（最多12字）|仕入先SKU（12文字まで）|SKU pemasok (maks. 12 karakter)|SKU del proveedor (máx. 12 caracteres)
공급사 상품 코드 (최대 20자)|Supplier product code (up to 20 characters)|供应商商品代码（最多20字）|仕入先商品コード（20文字まで）|Kode produk pemasok (maks. 20 karakter)|Código del proveedor (máx. 20 caracteres)
연락처 추가|Add contact|添加联系人|連絡先を追加|Tambah kontak|Añadir contacto
연락 방법|Contact method|联系方式|連絡方法|Metode kontak|Método de contacto
연락처 값|Contact value|联系信息|連絡先の値|Nilai kontak|Dato de contacto
연락처 삭제|Delete contact|删除联系人|連絡先を削除|Hapus kontak|Eliminar contacto
한 공급사 상품을 여러 JHT 옵션에 연결할 수 있습니다. 연결은 외부 요금·재고를 자동 동기화하지 않습니다.|Link one supplier product to multiple JHT options. Links do not automatically sync external fares or stock.|可将一个供应商商品关联多个JHT选项。关联不会自动同步外部价格或库存。|1つの仕入先商品を複数のJHTオプションに関連付けられます。外部料金・在庫の自動同期は行いません。|Tautkan satu produk pemasok ke beberapa opsi JHT. Tautan tidak otomatis menyinkronkan tarif atau stok eksternal.|Vincula un producto de proveedor a varias opciones JHT. El vínculo no sincroniza automáticamente tarifas ni existencias externas.
JHT 상품|JHT product|JHT商品|JHT商品|Produk JHT|Producto JHT
JHT 옵션|JHT option|JHT选项|JHTオプション|Opsi JHT|Opción JHT
기본 상품|Base product|基础商品|基本商品|Produk dasar|Producto base
옵션 선택|Select option|选择选项|オプションを選択|Pilih opsi|Seleccionar opción
연결 삭제|Remove link|删除关联|関連を削除|Hapus tautan|Quitar vínculo
상품·옵션 연결 추가|Add product/option link|添加商品/选项关联|商品・オプション関連を追加|Tambah tautan produk/opsi|Añadir vínculo de producto/opción
공급사 바우처|Supplier voucher|供应商凭证|仕入先バウチャー|Voucher pemasok|Bono de proveedor
바우처 내용을 클립보드에 복사했습니다.|Voucher content copied to clipboard.|凭证内容已复制到剪贴板。|バウチャー内容をコピーしました。|Isi voucher disalin ke papan klip.|Contenido del bono copiado al portapapeles.
아래 바우처 내용을 선택해 복사해 주세요.|Select and copy the voucher text below.|请选择并复制下方凭证内容。|以下のバウチャー内容を選択してコピーしてください。|Pilih dan salin teks voucher di bawah.|Selecciona y copia el texto del bono de abajo.
공급사 서비스 바우처|Supplier service voucher|供应商服务凭证|仕入先サービスバウチャー|Voucher layanan pemasok|Bono de servicio del proveedor
바우처 상태 새로 조회|Reload voucher status|刷新凭证状态|バウチャー状態を再取得|Muat ulang status voucher|Recargar estado del bono
영문·중문 양식 · 확정 예약과 최신 공급사 수락이 필요합니다. 판매가를 포함하지 않으며, 매입 원가와 여행자 정보의 표시 범위를 선택합니다.|English/Chinese formats. Requires a confirmed booking and current supplier acceptance. Sale prices are excluded; choose whether to include purchase cost and traveler details.|英文/中文格式。需要已确认预订及最新供应商接受状态。不含销售价，可选择显示采购成本及旅客信息。|英語・中国語の様式です。確定予約と最新の仕入先承諾が必要です。販売価格は含めず、仕入原価と旅客情報の表示範囲を選びます。|Format Inggris/Mandarin. Memerlukan pemesanan terkonfirmasi dan persetujuan pemasok terkini. Harga jual tidak disertakan; pilih biaya pembelian dan data wisatawan.|Formatos inglés/chino. Requiere reserva confirmada y aceptación vigente del proveedor. Se excluyen precios de venta; elige si incluir coste de compra y datos de viajeros.
현재 예약·공급사 상태를 확인하세요. 변경 또는 취소된 합의의 서비스 바우처는 사용할 수 없습니다.|Check current booking and supplier status. Vouchers from changed or canceled agreements cannot be used.|请确认当前预订及供应商状态。已变更或取消协议的凭证不可使用。|現在の予約・仕入先状態を確認してください。変更・取消済み合意のバウチャーは使用できません。|Periksa status pemesanan dan pemasok terkini. Voucher perjanjian yang diubah atau dibatalkan tidak dapat digunakan.|Revisa el estado actual de la reserva y del proveedor. No se pueden usar bonos de acuerdos modificados o cancelados.
검토한 공급사 바우처 발급|Issue reviewed supplier voucher|签发已审核的供应商凭证|確認済み仕入先バウチャーを発行|Terbitkan voucher pemasok yang ditinjau|Emitir bono de proveedor revisado
공급사 매입 원가 포함|Include supplier purchase cost|包含供应商采购成本|仕入原価を含める|Sertakan biaya pembelian pemasok|Incluir coste de compra del proveedor
여행자 이름·현장 연락처 포함|Include traveler names and local contact|包含旅客姓名及现场联系人|旅客氏名・現地連絡先を含める|Sertakan nama wisatawan dan kontak lokal|Incluir nombres y contacto local
명단에 포함할 수집 항목|Collected fields for traveler list|旅客名单包含的采集字段|名簿に含める収集項目|Kolom terkumpul untuk daftar wisatawan|Campos recopilados para la lista de viajeros
도착 안내 (바우처 메모)|Arrival instructions (voucher note)|到达说明（凭证备注）|到着案内（バウチャーメモ）|Petunjuk kedatangan (catatan voucher)|Indicaciones de llegada (nota del bono)
공급사 서비스 안내|Supplier service instructions|供应商服务说明|仕入先サービス案内|Petunjuk layanan pemasok|Instrucciones del servicio del proveedor
같은 내용도 새 차수로 재발급|Reissue as a new edition even if unchanged|内容相同也重新签发新版本|同じ内容でも新版として再発行|Terbitkan edisi baru meski isinya sama|Reemitir una nueva edición aunque no cambie
발급 사유|Issue reason|签发原因|発行理由|Alasan penerbitan|Motivo de emisión
현재 예약·공급사 합의와 표시할 개인정보·매입 원가를 검토했습니다.|I reviewed the current booking, supplier agreement, personal data and purchase cost to display.|我已核实当前预订、供应商协议以及将显示的个人信息和采购成本。|現在の予約・仕入先合意と表示する個人情報・仕入原価を確認しました。|Saya meninjau pemesanan, perjanjian pemasok, data pribadi, dan biaya pembelian yang ditampilkan.|He revisado la reserva, el acuerdo con el proveedor, los datos personales y el coste que se mostrarán.
현재 합의|Current agreement|当前协议|現在の合意|Perjanjian saat ini|Acuerdo vigente
이전/사용 불가|Previous/unusable|历史/不可使用|以前の合意・使用不可|Sebelumnya/tidak dapat digunakan|Anterior/no utilizable
· 원가|· cost|· 成本|· 原価|· biaya|· coste
포함|Included|包含|含む|Disertakan|Incluido
· 여행자|· travelers|· 旅客|· 旅客|· wisatawan|· viajeros
바우처 PDF|Voucher PDF|凭证PDF|バウチャーPDF|PDF voucher|PDF del bono
보관본 PDF|Archived PDF|归档PDF|保管PDF|PDF arsip|PDF archivado
인쇄 미리보기|Print preview|打印预览|印刷プレビュー|Pratinjau cetak|Vista previa de impresión
바우처 내용 복사|Copy voucher content|复制凭证内容|バウチャー内容をコピー|Salin isi voucher|Copiar contenido del bono
복사할 바우처 내용|Voucher text to copy|待复制凭证内容|コピーするバウチャー内容|Teks voucher untuk disalin|Texto del bono para copiar
도시·서비스 지역·공항·경로 조회|View cities, areas, airports and routes|查看城市、区域、机场及路线|都市・エリア・空港・ルートを閲覧|Lihat kota, area, bandara, dan rute|Ver ciudades, áreas, aeropuertos y rutas
서비스 지역·공항·경로·상품 연결 관리|Manage service areas, routes and product links|管理服务区域、路线及商品关联|サービスエリア・ルート・商品関連を管理|Kelola area layanan, rute, dan tautan produk|Gestionar áreas, rutas y vínculos de productos
운송 견적 조회 이력 열람|View transfer quote history|查看接送报价记录|送迎見積履歴を閲覧|Lihat riwayat penawaran transfer|Ver historial de presupuestos de traslado
운송 견적 이력 분류·결과 대조|Classify and reconcile transfer quotes|分类及核对接送报价|送迎見積の分類・結果照合|Klasifikasi dan cocokkan penawaran transfer|Clasificar y conciliar presupuestos de traslado
에이전트·차량 SKU 매핑 조회|View agency/vehicle SKU mappings|查看旅行社/车辆SKU映射|代理店・車両SKU対応を閲覧|Lihat pemetaan SKU agen/kendaraan|Ver mapeos de SKU de agencia/vehículo
에이전트·차량 SKU 매핑 관리|Manage agency/vehicle SKU mappings|管理旅行社/车辆SKU映射|代理店・車両SKU対応を管理|Kelola pemetaan SKU agen/kendaraan|Gestionar mapeos de SKU de agencia/vehículo
예약 예외·판정 근거 조회|View booking exceptions and decision evidence|查看预订例外及判定依据|予約例外・判定根拠を閲覧|Lihat pengecualian dan dasar keputusan|Ver excepciones y criterios de decisión
Welcome Board 양식·이력 조회|View welcome-board templates/history|查看接机牌模板及记录|ウェルカムボードの様式・履歴を閲覧|Lihat templat/riwayat papan sambutan|Ver plantillas e historial de carteles de bienvenida
Welcome Board 양식·로고 연결 편집|Edit welcome-board templates/logo links|编辑接机牌模板及标志关联|ウェルカムボードの様式・ロゴを編集|Sunting templat dan logo papan sambutan|Editar plantillas y logotipos de bienvenida
최신 예약·배정 Welcome Board 출력|Print current booking/assignment welcome board|打印最新预订/分配接机牌|最新予約・割当のウェルカムボードを出力|Cetak papan sambutan pemesanan/penugasan terkini|Imprimir cartel de la reserva/asignación actual
사이트 콘텐츠·초안 조회|View site content/drafts|查看网站内容及草稿|サイト内容・下書きを閲覧|Lihat konten/draf situs|Ver contenido y borradores del sitio
사이트 콘텐츠·이미지 초안 편집|Edit site content/image drafts|编辑网站内容及图片草稿|サイト内容・画像下書きを編集|Sunting draf konten/gambar situs|Editar borradores de contenido e imágenes
사이트 콘텐츠 발행·철회|Publish/retract site content|发布/撤回网站内容|サイト内容を公開・撤回|Publikasikan/tarik konten situs|Publicar/retirar contenido del sitio
쿠폰 규칙·사용 한도 조회|View coupon rules and limits|查看优惠券规则及使用限额|クーポン条件・上限を閲覧|Lihat aturan dan batas kupon|Ver reglas y límites de cupones
쿠폰 생성·범위·상태 관리|Manage coupon creation, scope and status|管理优惠券创建、范围及状态|クーポン作成・範囲・状態を管理|Kelola pembuatan, cakupan, dan status kupon|Gestionar creación, ámbito y estado de cupones
고객별 쿠폰 사용 내역 조회|View coupon usage by customer|查看各客户优惠券使用记录|顧客別クーポン利用を閲覧|Lihat penggunaan kupon per pelanggan|Ver uso de cupones por cliente
업체별 가격 그룹·전용 요금 조회|View agency pricing groups/private fares|查看旅行社价格组及专属票价|代理店価格グループ・専用料金を閲覧|Lihat grup harga/tarif khusus agen|Ver grupos de precios y tarifas por agencia
업체 가격·멤버·일괄 요금 관리|Manage agency prices, members and bulk fares|管理旅行社价格、成员及批量票价|代理店価格・メンバー・一括料金を管理|Kelola harga, anggota, dan tarif massal agen|Gestionar precios, miembros y tarifas en lote
공급사 티켓 배치·가용량 조회|View supplier ticket batches/availability|查看供应商票券批次及可用量|仕入先チケットバッチ・残数を閲覧|Lihat batch/ketersediaan tiket pemasok|Ver lotes y disponibilidad de entradas de proveedor
공급사 티켓 템플릿·입고 관리|Manage supplier ticket templates/intake|管理供应商票券模板及入库|仕入先チケット様式・入庫を管理|Kelola templat/penerimaan tiket pemasok|Gestionar plantillas y entradas de proveedor
공급사 원본 코드 조회|View original supplier codes|查看供应商原始代码|仕入先原本コードを閲覧|Lihat kode asli pemasok|Ver códigos originales de proveedor
확정 예약에 공급사 티켓 배정|Assign supplier tickets to confirmed bookings|向已确认预订分配供应商票券|確定予約に仕入先チケットを割当|Tugaskan tiket pemasok ke pemesanan terkonfirmasi|Asignar entradas de proveedor a reservas confirmadas
공급사 티켓 회수·폐기·재사용 검토|Review supplier ticket recall/disposal/reuse|审核供应商票券回收、作废及复用|仕入先チケットの回収・破棄・再利用を確認|Tinjau penarikan, pembuangan, dan pemakaian ulang tiket|Revisar retirada, anulación y reutilización de entradas
패키지 확정·검표·픽업 운영 조건 설정|Configure package confirmation/redemption/pickup|设置套餐确认、核销及接送条件|パッケージ確定・検札・迎車条件を設定|Atur konfirmasi, penukaran, dan penjemputan paket|Configurar confirmación, canje y recogida del paquete
발행 티켓·검표 이력 조회|View issued tickets and redemption history|查看已签发票券及核销记录|発行チケット・検札履歴を閲覧|Lihat tiket terbit dan riwayat penukaran|Ver entradas emitidas e historial de canje
티켓 원본 코드 조회|View original ticket codes|查看票券原始代码|チケット原本コードを閲覧|Lihat kode tiket asli|Ver códigos originales de entradas
티켓 수량 검표|Redeem ticket quantities|按数量核销票券|チケット数量を検札|Tukarkan jumlah tiket|Canjear cantidades de entradas
검표 기록 정정|Correct redemption records|更正核销记录|検札記録を訂正|Koreksi catatan penukaran|Corregir registros de canje
기존 티켓 무효화·재발행|Invalidate/reissue existing tickets|作废并重新签发票券|既存チケットを無効化・再発行|Batalkan/terbitkan ulang tiket|Invalidar y reemitir entradas
예약 검색 결과 CSV·Excel 내보내기|Export booking search to CSV/Excel|导出预订搜索结果为CSV/Excel|予約検索結果をCSV・Excelに出力|Ekspor pencarian pemesanan ke CSV/Excel|Exportar búsqueda de reservas a CSV/Excel
예약 내보내기 양식 관리|Manage booking export templates|管理预订导出模板|予約出力様式を管理|Kelola templat ekspor pemesanan|Gestionar plantillas de exportación de reservas
연락처·예약 메모 내보내기|Export contacts and booking notes|导出联系人及预订备注|連絡先・予約メモを出力|Ekspor kontak dan catatan pemesanan|Exportar contactos y notas de reserva
다른 직원의 예약 내보내기 작업·파일 조회|View other staff export jobs/files|查看其他员工导出任务及文件|他職員の予約出力処理・ファイルを閲覧|Lihat tugas/berkas ekspor staf lain|Ver exportaciones y archivos de otros empleados
원가 포함 재무 통계·CSV 조회|View financial statistics/CSV including costs|查看含成本的财务统计及CSV|原価を含む財務統計・CSVを閲覧|Lihat statistik/CSV keuangan termasuk biaya|Ver estadísticas financieras y CSV con costes
예약·수량·인원 통계 조회|View booking, quantity and traveler statistics|查看预订、数量及人数统计|予約・数量・人数統計を閲覧|Lihat statistik pemesanan, jumlah, dan wisatawan|Ver estadísticas de reservas, cantidades y viajeros
예약 운영 업무함·내부 메모 조회|View booking operations queue/internal notes|查看预订运营任务及内部备注|予約業務一覧・内部メモを閲覧|Lihat antrean operasi/catatan internal|Ver cola operativa y notas internas
담당 OP·업무 메모·표식·기한 편집|Edit operator, work notes, markers and deadlines|编辑操作员、工作备注、标记及期限|担当OP・業務メモ・印・期限を編集|Sunting operator, catatan, penanda, dan tenggat|Editar operador, notas, marcas y plazos
예약 변경 견적·검토|Quote/review booking amendments|预订变更报价及审核|予約変更を見積・確認|Buat penawaran/tinjau perubahan pemesanan|Presupuestar/revisar cambios de reserva
전체 예약 조회|View all bookings|查看全部预订|全予約を閲覧|Lihat semua pemesanan|Ver todas las reservas
내부 예약 접수|Create internal bookings|创建内部预订|内部予約を受付|Buat pemesanan internal|Crear reservas internas
예약 반려·취소|Reject/cancel bookings|拒绝/取消预订|予約を却下・取消|Tolak/batalkan pemesanan|Rechazar/cancelar reservas
예약 문서 조회|View booking documents|查看预订文档|予約文書を閲覧|Lihat dokumen pemesanan|Ver documentos de reserva
예약 문서 재발급|Reissue booking documents|重新签发预订文档|予約文書を再発行|Terbitkan ulang dokumen pemesanan|Reemitir documentos de reserva
예약 문서 이메일 발송|Email booking documents|邮件发送预订文档|予約文書をメール送信|Kirim dokumen pemesanan lewat email|Enviar documentos de reserva por correo
발행사·문서 설정|Configure issuer/documents|设置开具方及文档|発行者・文書を設定|Atur penerbit/dokumen|Configurar emisor/documentos
비공개 상품 조회|View unpublished products|查看未公开商品|非公開商品を閲覧|Lihat produk belum dipublikasikan|Ver productos sin publicar
상품 콘텐츠 편집|Edit product content|编辑商品内容|商品内容を編集|Sunting konten produk|Editar contenido de productos
상품 공개·판매 중지|Publish products/stop sales|公开商品/停售|商品公開・販売停止|Publikasikan produk/hentikan penjualan|Publicar productos/detener ventas
상품 미디어 편집|Edit product media|编辑商品媒体|商品メディアを編集|Sunting media produk|Editar medios de productos
일자 요금 조회|View daily fares|查看每日票价|日別料金を閲覧|Lihat tarif harian|Ver tarifas diarias
요금 편집|Edit fares|编辑票价|料金を編集|Sunting tarif|Editar tarifas
일자 재고 조회|View daily stock|查看每日库存|日別在庫を閲覧|Lihat stok harian|Ver inventario diario
재고·Black-out 편집|Edit stock and blackout dates|编辑库存及停售日期|在庫・販売除外日を編集|Sunting stok dan tanggal blackout|Editar inventario y fechas bloqueadas
프로모션 조회|View promotions|查看促销|プロモーションを閲覧|Lihat promosi|Ver promociones
환율 조회|View exchange rates|查看汇率|為替を閲覧|Lihat kurs|Ver tipos de cambio
환율 편집|Edit exchange rates|编辑汇率|為替を編集|Sunting kurs|Editar tipos de cambio
상품 변경 이력 조회|View product change history|查看商品变更记录|商品変更履歴を閲覧|Lihat riwayat perubahan produk|Ver historial de productos
여행사 가입·승인 관리|Manage agency registration/approval|管理旅行社注册及审批|旅行会社の登録・承認を管理|Kelola registrasi/persetujuan agen|Gestionar registro y aprobación de agencias
전체 정산 조회·내보내기|View/export all settlements|查看/导出全部结算|全精算を閲覧・出力|Lihat/ekspor semua penyelesaian|Ver/exportar todas las liquidaciones
고객 청구 조정·재무 기록·정정|Adjust customer charges/record and correct finances|调整客户账单及记录更正财务|顧客請求調整・財務記録・訂正|Sesuaikan tagihan/catat dan koreksi keuangan|Ajustar cargos y registrar/corregir finanzas
예약 배정·현황 조회|View booking assignments/overview|查看预订分配及概况|予約割当・状況を閲覧|Lihat penugasan/ringkasan pemesanan|Ver asignaciones y resumen de reservas
개별·일괄 배정·날짜 메모 편집|Edit individual/bulk assignments and daily notes|编辑单项/批量分配及每日备注|個別・一括割当・日別メモを編集|Sunting penugasan satuan/massal dan catatan harian|Editar asignaciones individuales/en lote y notas diarias
공급사·공급사 상품 조회|View suppliers and their products|查看供应商及商品|仕入先・仕入先商品を閲覧|Lihat pemasok dan produknya|Ver proveedores y sus productos
공급사·상품 SKU 연결 편집|Edit supplier/product SKU links|编辑供应商/商品SKU关联|仕入先・商品SKUの関連を編集|Sunting tautan SKU pemasok/produk|Editar vínculos SKU de proveedor/producto
공급사 발주·매입 원가 조회|View supplier orders and purchase costs|查看供应商订单及采购成本|仕入先発注・仕入原価を閲覧|Lihat pesanan pemasok dan biaya beli|Ver órdenes a proveedores y costes de compra
발주·공급사 응답·합의 원가 기록|Record orders, supplier responses and agreed costs|记录订单、供应商响应及商定成本|発注・仕入先応答・合意原価を記録|Catat pesanan, respons pemasok, dan biaya disepakati|Registrar órdenes, respuestas y costes acordados
공급사 채무·원장·마진 조회|View supplier payables, ledger and margin|查看供应商应付账款、台账及利润|仕入先債務・元帳・利益を閲覧|Lihat utang, buku besar, dan margin pemasok|Ver deudas, libro y margen de proveedores
공급사 지급·환급·원가 검토 기록|Record supplier payments, refunds and cost reviews|记录供应商付款、退款及成本审核|仕入先支払・返金・原価確認を記録|Catat pembayaran, pengembalian, dan tinjauan biaya pemasok|Registrar pagos, devoluciones y revisiones de costes
파트너 문의 조회|View partner inquiries|查看合作伙伴咨询|パートナー問い合わせを閲覧|Lihat pertanyaan mitra|Ver consultas de socios
연결 상태 조회|View connection status|查看连接状态|接続状態を閲覧|Lihat status koneksi|Ver estado de conexión
CSV 이전·원본·되돌림|Manage CSV migration, originals and rollback|管理CSV迁移、原始数据及回滚|CSV移行・原本・ロールバックを管理|Kelola migrasi CSV, asli, dan pembatalan|Gestionar migración CSV, originales y reversión
내부 직원·역할 관리|Manage internal staff and roles|管理内部员工及角色|内部職員・役割を管理|Kelola staf dan peran internal|Gestionar personal interno y roles
신규 등록|New registration|新增注册|新規登録|Pendaftaran baru|Nuevo registro
저장 결과가 불확실하면 다시 조회해 확인하세요.|If the save outcome is uncertain, reload to verify it.|如保存结果不明确，请重新查询确认。|保存結果が不明な場合は再取得して確認してください。|Jika hasil penyimpanan tidak pasti, muat ulang untuk memastikannya.|Si el resultado del guardado es incierto, recarga para comprobarlo.
`;
