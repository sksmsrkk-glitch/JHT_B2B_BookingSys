import {productSectionText} from './product-section-messages';
import {productRichSectionKeys,type ProductRichSectionKey} from './product-sections';
import type {Locale} from './i18n-data';
const messages={
 title:['상품 상세 언어별 콘텐츠','Product translations','商品详情翻译','商品詳細の翻訳','Terjemahan produk','Traducciones del producto'],
 intro:['검토 공개된 최신 번역만 프론트에 표시합니다. 원문의 금액·시간·정책을 대조해 주세요.','Only reviewed translations of the current original appear on the storefront. Compare amounts, times and policies.','仅展示已核对且对应当前原文的翻译。请核对金额、时间及政策。','現在の原文に対応する確認済み翻訳のみ公開します。金額・時刻・ポリシーを照合してください。','Hanya terjemahan yang ditinjau dan sesuai teks asli terkini yang ditampilkan. Cocokkan harga, waktu, dan kebijakan.','Solo se muestran traducciones revisadas del original actual. Compare importes, horarios y políticas.'],
 firstSave:['상품을 먼저 저장해 주세요.','Save the product first.','请先保存商品。','先に商品を保存してください。','Simpan produk terlebih dahulu.','Guarde primero el producto.'],
 target:['번역 대상 언어','Translation language','翻译目标语言','翻訳先の言語','Bahasa terjemahan','Idioma de traducción'],
 choose:['다른 언어를 선택해 주세요.','Choose another language.','请选择其他语言。','別の言語を選んでください。','Pilih bahasa lain.','Elija otro idioma.'],
 refresh:['원문·번역 확인','Check original and translation','核对原文与翻译','原文と翻訳を確認','Periksa teks asli dan terjemahan','Consultar original y traducción'],
 generate:['AI 번역 초안 생성','Generate AI draft','生成 AI 翻译草稿','AI翻訳の下書きを作成','Buat draf AI','Generar borrador con IA'],
 unconfigured:['AI 번역 연결이 필요합니다. 수동 입력·저장·검토 공개를 사용할 수 있습니다.','AI translation is not configured. Manual editing, saving and reviewed publication are available.','尚未配置 AI 翻译。可手动编辑、保存并核对发布。','AI翻訳は未設定です。手入力・保存・確認後の公開は利用できます。','Terjemahan AI belum dikonfigurasi. Penyuntingan, penyimpanan, dan penerbitan manual tersedia.','La traducción con IA no está configurada. Puede editar, guardar y publicar tras revisar.'],
 stale:['원문이 변경되었습니다. 기존 번역은 공개되지 않으며 최신 원문과 재검토가 필요합니다.','The original changed. This translation is hidden until reviewed against the current original.','原文已更改。翻译暂不展示，请对照当前原文重新核对。','原文が変更されました。現在の原文を再確認するまで翻訳は公開されません。','Teks asli berubah. Terjemahan disembunyikan sampai ditinjau dengan teks asli terkini.','El original cambió. La traducción se oculta hasta revisarla con el original actual.'],
 mismatch:['변경한 원문 언어를 상품 저장으로 먼저 반영해 주세요.','Save the changed original language on the product first.','请先保存商品的原文语言更改。','変更した原文言語を先に商品へ保存してください。','Simpan perubahan bahasa asli pada produk terlebih dahulu.','Guarde primero el cambio del idioma original del producto.'],
 loading:['번역을 확인하고 있습니다.','Loading translation.','正在读取翻译。','翻訳を読み込み中です。','Memuat terjemahan.','Cargando traducción.'],
 failed:['처리 결과를 확인하지 못했습니다. 다시 확인해 주세요.','Could not verify the result. Check again.','未能确认处理结果，请再次核对。','結果を確認できませんでした。再確認してください。','Hasil belum dapat diverifikasi. Periksa kembali.','No se pudo verificar el resultado. Compruébelo de nuevo.'],
 changed:['원문 또는 번역이 변경되었습니다. 서버 내용을 확인한 뒤 다시 검토해 주세요.','The original or translation changed. Review the server version before continuing.','原文或翻译已更改。请先核对服务器版本。','原文または翻訳が変更されました。サーバーの内容を確認してください。','Teks asli atau terjemahan berubah. Tinjau versi server sebelum melanjutkan.','El original o la traducción cambió. Revise la versión del servidor antes de continuar.'],
 permission:['현재 계정의 번역 권한을 확인해 주세요.','Check translation access for this account.','请检查此账号的翻译权限。','このアカウントの翻訳権限を確認してください。','Periksa izin terjemahan akun ini.','Compruebe los permisos de traducción de esta cuenta.'],
 invalid:['번역 항목과 글자 수를 확인해 주세요. 필수 원문에 대응하는 번역은 비울 수 없습니다.','Check translation fields and lengths. A nonempty original needs a nonempty translation.','请核对翻译字段及长度。原文非空时翻译不能为空。','翻訳項目と文字数を確認してください。原文がある項目は空欄にできません。','Periksa isian dan panjang terjemahan. Teks asli yang terisi membutuhkan terjemahan.','Revise los campos y su longitud. Un original con contenido requiere traducción.'],
 limit:['요청 한도에 도달했습니다. 잠시 후 다시 확인해 주세요.','The request limit was reached. Check again shortly.','已达到请求上限，请稍后再试。','リクエストの上限に達しました。しばらくして再確認してください。','Batas permintaan tercapai. Periksa kembali sebentar lagi.','Se alcanzó el límite de solicitudes. Vuelva a comprobarlo en breve.'],
 pending:['저장 결과를 확인 중입니다. 입력 내용을 유지했습니다. 결과 확인은 저장·AI 생성을 다시 요청하지 않습니다.','The save outcome is unverified. Your text is retained. Checking the result does not repeat the save or AI request.','保存结果尚未确认，输入已保留。核对结果不会重复保存或 AI 请求。','保存結果を確認中です。入力内容は保持されています。結果の確認では保存やAI生成を再実行しません。','Hasil penyimpanan belum terverifikasi. Teks dipertahankan. Pemeriksaan tidak mengulangi penyimpanan atau permintaan AI.','El resultado aún no está verificado. Su texto se conserva. Comprobarlo no repite el guardado ni la solicitud de IA.'],
 check:['저장 결과 확인','Check save result','核对保存结果','保存結果を確認','Periksa hasil penyimpanan','Comprobar resultado'],
 latest:['서버의 최신 내용 열기','Open latest server version','打开服务器最新版本','サーバーの最新内容を開く','Buka versi server terbaru','Abrir versión actual del servidor'],
 latestHint:['입력 내용은 유지했습니다. 최신 내용을 열면 해당 언어의 편집 내용을 서버 버전으로 교체합니다.','Your edits are retained. Opening the latest version replaces this language’s edits with the server version.','输入已保留。打开最新版本会以服务器版本替换此语言的编辑。','入力内容は保持されています。最新内容を開くと、この言語の編集内容をサーバー版に置き換えます。','Suntingan dipertahankan. Membuka versi terbaru mengganti suntingan bahasa ini dengan versi server.','Se conservan sus cambios. Abrir la versión actual reemplaza los cambios de este idioma por los del servidor.'],
 saved:['번역 초안을 저장했습니다.','Translation draft saved.','翻译草稿已保存。','翻訳の下書きを保存しました。','Draf terjemahan disimpan.','Borrador de traducción guardado.'],
 generated:['AI 초안을 저장했습니다. 공개 전에 원문과 대조해 주세요.','AI draft saved. Compare it with the original before publishing.','AI 草稿已保存，请在发布前核对原文。','AIの下書きを保存しました。公開前に原文と照合してください。','Draf AI disimpan. Cocokkan dengan teks asli sebelum diterbitkan.','Borrador de IA guardado. Compárelo con el original antes de publicarlo.'],
 published:['검토한 번역을 공개했습니다.','Reviewed translation published.','已发布核对后的翻译。','確認済みの翻訳を公開しました。','Terjemahan yang ditinjau diterbitkan.','Traducción revisada publicada.'],
 matched:['서버에 저장된 내용이 요청한 내용과 일치합니다.','The stored server content matches your request.','服务器已保存的内容与请求一致。','サーバーの保存内容がリクエストと一致しています。','Isi yang tersimpan di server sesuai dengan permintaan Anda.','El contenido guardado coincide con su solicitud.'],
 review:['금액·날짜·시간·포함 사항·취소 조건의 의미가 원문과 일치함을 검토했습니다.','I checked that amounts, dates, times, inclusions and cancellation terms match the original.','我已核对金额、日期、时间、包含项目及取消条款与原文一致。','金額・日付・時刻・含まれる内容・取消条件が原文と一致することを確認しました。','Saya memastikan harga, tanggal, waktu, fasilitas, dan ketentuan pembatalan sesuai teks asli.','He comprobado que importes, fechas, horarios, servicios incluidos y cancelación coinciden con el original.'],
 save:['초안 저장','Save draft','保存草稿','下書きを保存','Simpan draf','Guardar borrador'],
 publish:['검토 후 프론트 공개','Publish reviewed translation','核对后发布','確認した翻訳を公開','Terbitkan setelah ditinjau','Publicar traducción revisada'],
 state:['상태','Status','状态','状態','Status','Estado'],
 revision:['수정 버전','Revision','修订版本','更新番号','Revisi','Revisión'],
 MISSING:['미등록','Missing','未登记','未登録','Belum ada','Sin registrar'],
 SOURCE:['원문','Original','原文','原文','Asli','Original'],
 DRAFT:['초안','Draft','草稿','下書き','Draf','Borrador'],
 AI_DRAFT:['AI 초안','AI draft','AI 草稿','AI下書き','Draf AI','Borrador de IA'],
 REVIEWED:['검토 공개','Reviewed and published','已核对发布','確認済み・公開中','Ditinjau dan diterbitkan','Revisada y publicada'],
 original:['원문','Original','原文','原文','Asli','Original'],
 translation:['번역','Translation','翻译','翻訳','Terjemahan','Traducción'],
 unsaved:['저장하지 않은 입력 내용을 유지하고 있습니다.','Unsaved edits are retained.','未保存的编辑已保留。','未保存の入力を保持しています。','Suntingan yang belum disimpan dipertahankan.','Se conservan los cambios sin guardar.']
} as const;
const positions:Record<Locale,number>={ko:0,en:1,'zh-CN':2,ja:3,id:4,es:5};
export type TranslationMessage=keyof typeof messages;
export const translationEditorText=(locale:Locale,key:TranslationMessage)=>messages[key][positions[locale]??1];
const labels={
 title:['상품명','Title','名称','商品名','Judul','Título'],subtitle:['부제목','Subtitle','副标题','サブタイトル','Subjudul','Subtítulo'],region:['지역','Region','地区','地域','Wilayah','Región'],category:['분류','Category','分类','分類','Kategori','Categoría'],duration:['소요시간','Duration','时长','所要時間','Durasi','Duración'],description:['설명','Description','说明','説明','Deskripsi','Descripción'],policy:['정책','Policy','政策','ポリシー','Kebijakan','Política'],meetingPoint:['미팅 장소','Meeting point','集合地点','集合場所','Titik pertemuan','Punto de encuentro'],tag:['표시 태그','Display tag','显示标签','表示タグ','Tag tampilan','Etiqueta visible'],country:['국가','Country','国家','国','Negara','País'],city:['도시','City','城市','都市','Kota','Ciudad'],instructions:['이용 안내','Instructions','使用指南','利用案内','Petunjuk','Instrucciones'],bookingInfo:['예약 안내','Booking information','预订说明','予約案内','Informasi pemesanan','Información de reserva'],includes:['포함 사항','Inclusion','包含项目','含まれるもの','Termasuk','Incluido'],excludes:['불포함 사항','Exclusion','不含项目','含まれないもの','Tidak termasuk','No incluido'],paragraph:['본문 문단','Body paragraph','正文段落','本文の段落','Paragraf isi','Párrafo'],image:['이미지 설명','Image description','图片说明','画像の説明','Deskripsi gambar','Descripción de imagen'],package:['패키지','Package','套餐','パッケージ','Paket','Paquete'],option:['옵션','Option','选项','オプション','Opsi','Opción'],pool:['재고 그룹','Inventory pool','库存组','在庫グループ','Grup inventaris','Grupo de inventario'],slot:['시간대','Time slot','时段','時間枠','Slot waktu','Franja horaria'],poi:['방문지','Place','地点','訪問先','Tempat','Lugar'],itinerary:['일정','Itinerary','行程','日程','Jadwal','Itinerario'],branch:['예약 분기','Booking branch','预订分支','予約の分岐','Cabang pemesanan','Rama de reserva'],classification:['공개 분류','Public classification','公开分类','公開分類','Klasifikasi publik','Clasificación pública'],name:['이름','Name','名称','名前','Nama','Nombre'],address:['주소','Address','地址','住所','Alamat','Dirección'],language:['진행 언어','Tour language','服务语言','催行言語','Bahasa tur','Idioma del recorrido'],pickup:['픽업 안내','Pickup instructions','接送说明','送迎案内','Petunjuk penjemputan','Instrucciones de recogida'],transferInstructions:['이동 안내','Transfer instructions','接送指南','移動案内','Petunjuk transfer','Instrucciones de traslado'],unitLabel:['수량 단위','Quantity unit','数量单位','数量単位','Satuan jumlah','Unidad de cantidad']
} as const;
export function translationFieldLabel(locale:Locale,key:string,source:Record<string,string>){const section=key.split('.');if(section[0]==='content'&&section[1]==='richSections'&&productRichSectionKeys.includes(section[2] as ProductRichSectionKey))return productSectionText(locale,section[2] as ProductRichSectionKey)+' · '+(section[3]==='image'?labels.image:labels.paragraph)[positions[locale]]+' '+(Number(section[4])+1);
 const L=(k:keyof typeof labels)=>labels[k][positions[locale]??1],parts=key.split('.');
 if(Object.hasOwn(labels,key))return L(key as keyof typeof labels);
 if(parts[0]==='content'&&Object.hasOwn(labels,parts[1]))return L(parts[1] as keyof typeof labels);
 if(parts[0]==='includes'||parts[0]==='excludes')return L(parts[0])+' '+(Number(parts[1])+1);
 if(key.startsWith('content.rich.'))return L(parts[2]==='text'?'paragraph':'image')+' '+(Number(parts.find(p=>/^\d+$/.test(p)))+1||1);
 const kind=parts[0]==='media'?'image':parts[0]==='requirement'?'branch':parts[0];
 const label=Object.hasOwn(labels,kind)?L(kind as keyof typeof labels):L('description');
 const leaf=parts.at(-1)!,detail=Object.hasOwn(labels,leaf)?L(leaf as keyof typeof labels):L('name');
 const name=source[parts.slice(0,2).join('.')+'.name']||source[parts.slice(0,2).join('.')+'.title'];
 return label+(name?' · '+name:'')+' · '+detail;
}
export function translationErrorMessage(error:any):TranslationMessage{return error?.message==='TRANSLATION_FIELDS'||error?.message==='TRANSLATION_LIMIT'?'invalid':error?.status===403?'permission':error?.status===409?'changed':error?.status===429?'limit':error?.status===503?'unconfigured':'failed'}
