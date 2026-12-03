const locales=['ko','en','zh-CN','ja','id','es'];
const rows={
 paymentStatus:['입금 상태 · 현재 원장','Receipt status · current ledger','收款状态 · 当前账本','入金状況・現在の元帳','Status penerimaan · buku besar saat ini','Estado de cobro · libro actual'],
 paymentUnpaid:['미입금','Unpaid','未收款','未入金','Belum dibayar','Sin cobrar'],
 paymentPartial:['일부 입금','Partially paid','部分收款','一部入金','Dibayar sebagian','Cobro parcial'],
 paymentPaid:['입금 완료','Paid','已收款','入金済み','Lunas','Cobrado'],
 paymentRefundDue:['환급할 잔액 있음','Refund due','待退款余额','返金残高あり','Perlu pengembalian','Reembolso pendiente'],
 paymentCancelled:['반려·취소 · 청구 없음','Rejected / cancelled · no charge','已拒绝或取消 · 无应收','却下・取消済み・請求なし','Ditolak / dibatalkan · tanpa tagihan','Rechazada / cancelada · sin cargo'],
 paymentNotInvoiced:['확정 전 · 청구 없음','Before confirmation · no charge','确认前 · 无应收','確定前・請求なし','Belum dikonfirmasi · tanpa tagihan','Sin confirmar · sin cargo'],
 paymentReview:['재무 재검토 필요','Financial review required','需财务复核','財務の再確認が必要','Perlu tinjauan keuangan','Revisión financiera necesaria'],
 receiptMethod:['기록된 입금 수단','Recorded receipt method','已记录收款方式','記録済み入金方法','Metode penerimaan tercatat','Método de cobro registrado'],
 bank:['계좌 이체','Bank transfer','银行转账','銀行振込','Transfer bank','Transferencia bancaria'],
 card:['카드','Card','银行卡','カード','Kartu','Tarjeta'],
 cash:['현금','Cash','现金','現金','Tunai','Efectivo'],
 other:['기타','Other','其他','その他','Lainnya','Otro'],
 billingStatus:['수동 정산 상태','Manual billing status','手动结算状态','手動精算状況','Status penagihan manual','Estado de liquidación manual'],
 unsettled:['미정산','Unsettled','未结算','未精算','Belum diselesaikan','Sin liquidar'],
 settled:['정산됨','Settled','已结算','精算済み','Diselesaikan','Liquidado'],
 billingReview:['수동 정산 검토','Manual billing review','手动结算复核','手動精算の確認','Tinjauan penagihan manual','Revisión de liquidación manual'],
 financialCurrent:['현재 원장과 일치','Matches current ledger','与当前账本一致','現在の元帳と一致','Sesuai buku besar saat ini','Coincide con el libro actual'],
 financialStale:['이후 변경됨 · 재검토 필요','Changed since review','复核后已变更','確認後に変更あり','Berubah setelah ditinjau','Cambió desde la revisión'],
 financialUnrecorded:['미기록','Unrecorded','未记录','未記録','Belum dicatat','Sin registrar'],
 financeHint:['입금 상태는 현재 청구액과 정정되지 않은 입금·환급 원장 기준입니다. 입금 수단은 유효한 입금 기록 중 하나라도 일치하면 검색합니다. 외부 결제 진행·실패 상태와 수동 정산 선언은 별개입니다. 파일은 생성 시점의 재무 값을 보존합니다.','Receipt status uses current charges and non-voided receipt/refund entries. The method matches any non-voided receipt. External payment processing or failure and manual billing declarations are separate. Files preserve financial values at creation.','收款状态按当前应收及未作废的收款、退款记录计算。方式匹配任一未作废收款。外部支付处理或失败与手动结算声明分别处理。文件保留生成时的财务值。','入金状況は現在の請求額と取消されていない入金・返金記録に基づきます。入金方法はいずれかの有効な入金に一致します。外部決済の処理・失敗と手動精算の申告は別です。ファイルは作成時の財務値を保持します。','Status memakai tagihan saat ini dan penerimaan/pengembalian yang tidak dibatalkan. Metode cocok dengan salah satu penerimaan aktif. Proses atau kegagalan pembayaran eksternal dan deklarasi penagihan manual terpisah. Berkas menyimpan nilai saat dibuat.','El estado usa cargos actuales y cobros/reembolsos no anulados. El método coincide con cualquier cobro vigente. El procesamiento o fallo externo y la declaración de liquidación manual se tratan por separado. El archivo conserva los valores al crearse.'],
 agentCharge:['현재 고객 청구액 · KRW','Current customer charge · KRW','当前客户应收 · KRW','現在の顧客請求額・KRW','Tagihan pelanggan saat ini · KRW','Cargo actual al cliente · KRW'],
 agentNetReceived:['순입금액 · KRW','Net receipts · KRW','净收款 · KRW','純入金額・KRW','Penerimaan bersih · KRW','Cobros netos · KRW'],
 agentDue:['받을 잔액 · KRW','Amount due · KRW','待收余额 · KRW','未収残高・KRW','Sisa tagihan · KRW','Saldo por cobrar · KRW'],
 agentRefundDue:['환급할 잔액 · KRW','Refund due · KRW','待退余额 · KRW','返金残高・KRW','Sisa pengembalian · KRW','Saldo por reembolsar · KRW'],
 agentBillingOn:['수동 정산 선언일','Manual billing declaration date','手动结算声明日期','手動精算の申告日','Tanggal deklarasi penagihan manual','Fecha de declaración de liquidación']
} as const;
export function bookingFinanceCopy(locale:string){const index=Math.max(0,locales.indexOf(locales.includes(locale)?locale:'en'));return Object.fromEntries(Object.entries(rows).map(([key,values])=>[key,values[index]])) as Record<keyof typeof rows,string>;}
export function bookingFinanceValue(locale:string,key:string,value:string){const S=bookingFinanceCopy(locale),map:Record<string,Record<string,keyof typeof rows>>={paymentStatus:{UNPAID:'paymentUnpaid',PARTIAL:'paymentPartial',PAID:'paymentPaid',REFUND_DUE:'paymentRefundDue',CANCELLED:'paymentCancelled',NOT_INVOICED:'paymentNotInvoiced',REVIEW:'paymentReview'},receiptMethod:{BANK:'bank',CARD:'card',CASH:'cash',OTHER:'other'},billingStatus:{UNSETTLED:'unsettled',SETTLED:'settled'},billingReview:{CURRENT:'financialCurrent',REVIEW:'financialStale',UNRECORDED:'financialUnrecorded'}};const label=Object.hasOwn(map,key)&&Object.hasOwn(map[key],value)?map[key][value]:null;return label?S[label]:undefined;}
