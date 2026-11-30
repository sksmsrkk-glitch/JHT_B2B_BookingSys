import type {AgreementLocale} from './agreement-types';
const rows={
 title:['필수 약관','Required agreements','必需协议','必要な同意事項','Persetujuan wajib','Acuerdos obligatorios'],
 loading:['약관을 확인하고 있습니다.','Checking agreements…','正在检查协议…','同意事項を確認中…','Memeriksa persetujuan…','Comprobando acuerdos…'],
 open:['내용 보기','Read agreement','阅读协议','内容を読む','Baca persetujuan','Leer acuerdo'],
 forced:['내용을 열어 읽기 확인이 필요합니다.','Open the document and confirm you have reviewed it.','请打开文件并确认已阅读。','文書を開き、確認したことを記録してください。','Buka dokumen dan konfirmasikan bahwa Anda telah meninjaunya.','Abra el documento y confirme que lo ha revisado.'],
 accept:['이 약관에 동의합니다.','I agree to these terms.','我同意本协议。','この規約に同意します。','Saya menyetujui ketentuan ini.','Acepto estas condiciones.'],
 reviewed:['읽기 확인 완료','Review recorded','已记录阅读确认','確認を記録しました','Peninjauan tercatat','Revisión registrada'],
 acknowledge:['문서를 확인했습니다','I have reviewed this document','我已阅读本文件','文書を確認しました','Saya telah meninjau dokumen ini','He revisado este documento'],
 scroll:['이미지가 모두 표시된 후 문서 끝까지 내려 확인해 주세요.','Wait for all images to load, then scroll to the end.','请等待所有图片加载完成，然后滚动到文末。','すべての画像の表示後、文末までスクロールしてください。','Tunggu semua gambar dimuat, lalu gulir hingga akhir.','Espere a que carguen las imágenes y desplácese hasta el final.'],
 explicit:['읽기 확인과 약관 동의는 별도입니다. 문서를 검토한 뒤 동의를 선택해 주세요.','Recording a review does not accept the terms. Select the agreement checkbox separately.','阅读确认不代表同意条款。请另行勾选同意。','確認の記録と規約への同意は別です。同意欄を選択してください。','Pencatatan peninjauan tidak berarti menyetujui ketentuan. Pilih kotak persetujuan secara terpisah.','Registrar la revisión no implica aceptar las condiciones. Marque la casilla de aceptación por separado.'],
 retry:['다시 확인','Check again','重新检查','再確認','Periksa lagi','Comprobar de nuevo'],
 close:['닫기','Close','关闭','閉じる','Tutup','Cerrar'],
 edition:['게시 버전','Edition','发布版本','公開版','Edisi','Edición'],
 expired:['읽기 확인이 만료되었습니다. 문서를 다시 확인해 주세요.','Your review has expired. Open and review the document again.','阅读确认已过期。请重新阅读文件。','確認の有効期限が切れました。文書を再度確認してください。','Peninjauan Anda telah kedaluwarsa. Buka dan tinjau dokumen lagi.','Su revisión ha caducado. Abra y revise el documento de nuevo.'],
 imageFailed:['이미지를 표시하지 못했습니다. 문서를 다시 열어 주세요.','An image could not load. Reopen the document.','图片无法加载。请重新打开文件。','画像を表示できませんでした。文書を開き直してください。','Gambar tidak dapat dimuat. Buka kembali dokumen.','No se pudo cargar una imagen. Vuelva a abrir el documento.'],
 history:['약관 동의 이력','Agreement history','协议同意记录','規約同意の履歴','Riwayat persetujuan','Historial de acuerdos'],
 emptyHistory:['저장된 약관 동의 이력이 없습니다.','No agreement history is recorded.','尚无协议同意记录。','同意履歴はありません。','Belum ada riwayat persetujuan.','No hay acuerdos registrados.'],
 acceptedAt:['동의 일시','Accepted at','同意时间','同意日時','Disetujui pada','Fecha de aceptación'],
 originalLanguage:['동의 당시 언어','Original consent language','同意时的语言','同意時の言語','Bahasa persetujuan asli','Idioma original del consentimiento'],
 more:['이전 이력 더 보기','Load older records','加载更早记录','過去の履歴を表示','Muat catatan lebih lama','Cargar registros anteriores'],
 changed:['약관이 변경되었습니다. 최신 조건을 다시 확인해 주세요.','The agreements changed. Check the latest conditions again.','协议已变更。请重新确认最新条件。','規約が変更されました。最新の条件を再確認してください。','Persetujuan berubah. Periksa kembali ketentuan terbaru.','Los acuerdos han cambiado. Revise de nuevo las condiciones actuales.'],
 consentRequired:['각 필수 약관에 동의해 주세요.','Accept each required agreement.','请同意每项必需协议。','必須の規約すべてに同意してください。','Setujui setiap persetujuan wajib.','Acepte cada acuerdo obligatorio.'],
 readRequired:['필수 문서를 열어 읽기 확인을 완료해 주세요.','Open and confirm your review of each required document.','请打开必需文件并完成阅读确认。','必須文書を開き、確認を記録してください。','Buka dan konfirmasikan peninjauan setiap dokumen wajib.','Abra y confirme la revisión de cada documento obligatorio.'],
 signIn:['로그인 계정이 변경되었습니다. 화면을 새로고침해 주세요.','Your signed-in account changed. Reload the page.','登录账号已变更。请刷新页面。','ログインアカウントが変更されました。ページを再読み込みしてください。','Akun masuk Anda berubah. Muat ulang halaman.','Su cuenta ha cambiado. Recargue la página.'],
 forbidden:['이 약관 이력을 볼 권한이 없습니다.','You do not have permission to view this agreement history.','您无权查看此协议记录。','この同意履歴を表示する権限がありません。','Anda tidak memiliki izin untuk melihat riwayat persetujuan ini.','No tiene permiso para ver este historial de acuerdos.'],
 unavailable:['약관을 확인하지 못했습니다. 다시 시도해 주세요.','The agreements could not be checked. Please try again.','无法检查协议。请重试。','規約を確認できませんでした。再試行してください。','Persetujuan tidak dapat diperiksa. Silakan coba lagi.','No se han podido comprobar los acuerdos. Inténtelo de nuevo.'],
 requestConflict:['이미 처리된 요청과 내용이 다릅니다. 저장 결과를 확인해 주세요.','This differs from the previously processed request. Check the saved result.','内容与已处理的请求不同。请检查保存结果。','処理済みのリクエストと内容が異なります。保存結果を確認してください。','Isinya berbeda dari permintaan yang telah diproses. Periksa hasil tersimpan.','El contenido difiere de la solicitud procesada. Compruebe el resultado guardado.'],
 invalid:['약관 입력 내용을 확인해 주세요.','Check the agreement details.','请检查协议内容。','規約の入力内容を確認してください。','Periksa rincian persetujuan.','Compruebe los datos del acuerdo.'],
 tooLarge:['약관 또는 이미지의 용량 한도를 초과했습니다.','The agreement or image exceeds the size limit.','协议或图片超过大小限制。','規約または画像の容量上限を超えています。','Persetujuan atau gambar melebihi batas ukuran.','El acuerdo o la imagen supera el límite de tamaño.'],
 notFound:['해당 약관 문서를 찾을 수 없습니다.','This agreement document could not be found.','找不到此协议文件。','この規約文書が見つかりません。','Dokumen persetujuan ini tidak ditemukan.','No se ha encontrado este documento.'],
 } as const;
export type AgreementMessage=keyof typeof rows;
const indexes:Record<AgreementLocale,number>={ko:0,en:1,'zh-CN':2,ja:3,id:4,es:5};
export function agreementText(locale:AgreementLocale,key:AgreementMessage):string{return rows[key][indexes[locale]??1];}
const errors:Record<string,AgreementMessage>={AGREEMENT_CHANGED:'changed',AGREEMENT_CONSENT_REQUIRED:'consentRequired',AGREEMENT_READING_REQUIRED:'readRequired',AGREEMENT_READING_EXPIRED:'expired',AGREEMENT_SIGN_IN_REQUIRED:'signIn',AGREEMENT_FORBIDDEN:'forbidden',AGREEMENT_REQUEST_CONFLICT:'requestConflict',AGREEMENT_CONTEXT_REQUIRED:'invalid',AGREEMENT_CONTEXT_UNAVAILABLE:'changed',AGREEMENT_INVALID:'invalid',AGREEMENT_SOURCE_INVALID:'unavailable',AGREEMENT_TOO_LARGE:'tooLarge',AGREEMENT_NOT_FOUND:'notFound',AGREEMENT_IMAGE_INVALID:'invalid',AGREEMENT_IMAGE_UNAVAILABLE:'imageFailed',AGREEMENT_SAME_ORIGIN_REQUIRED:'signIn'};
export function agreementProblem(locale:AgreementLocale,code:string):string|undefined{return code.startsWith('AGREEMENT_')?agreementText(locale,errors[code]??'unavailable'):undefined;}
