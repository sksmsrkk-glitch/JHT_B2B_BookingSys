import type {Locale} from './i18n-data';
const rows={
 itineraryTitle:['일정 안내','Itinerary','行程说明','日程案内','Jadwal perjalanan','Itinerario'],
 legacyHint:['원문 언어가 없는 상품은 기존 호환 규칙인 한국어로 취급합니다. 가져오기 전에 sourceLocale 열을 검토해 주세요.','Products without an original language use the legacy Korean default. Review the sourceLocale column before importing.','未指定原文语言的商品按旧版规则视为韩文。导入前请核对 sourceLocale 列。','原文言語がない商品は従来どおり韓国語として扱います。インポート前にsourceLocale列を確認してください。','Produk tanpa bahasa asli memakai nilai bawaan Korea lama. Tinjau kolom sourceLocale sebelum mengimpor.','Los productos sin idioma original usan coreano por compatibilidad. Revise la columna sourceLocale antes de importar.'],
 setup:['새 상품 설정','New product setup','新商品设置','新商品の設定','Pengaturan produk baru','Configuración del nuevo producto'],
 intro:['원문을 작성할 언어와 상품 분류를 선택해 주세요.','Choose the language of the original content and the product category.','请选择原文语言及商品分类。','原文を記述する言語と商品分類を選んでください。','Pilih bahasa isi asli dan kategori produk.','Elija el idioma del contenido original y la categoría.'],
 source:['원문 언어','Original language','原文语言','原文の言語','Bahasa asli','Idioma original'],
 sourceHint:['화면 언어·휴일 국가와 별개입니다. 원문 텍스트를 자동 번역하지 않습니다.','Separate from the display language and holiday country. This does not translate the original text.','与界面语言及节假日国家无关。此设置不会翻译原文。','表示言語や祝日の国とは別です。原文の自動翻訳は行いません。','Terpisah dari bahasa tampilan dan negara hari libur. Pengaturan ini tidak menerjemahkan teks asli.','Es independiente del idioma de pantalla y del país de festivos. No traduce el texto original.'],
 sourceReview:['원문이 선택한 언어로 작성되었고 기존 번역을 재검토해야 함을 확인했습니다.','I confirm the original is written in this language and existing translations need review.','我确认原文使用此语言，且现有翻译需要重新核对。','原文がこの言語で記述され、既存の翻訳を再確認する必要があることを確認しました。','Saya memastikan teks asli memakai bahasa ini dan terjemahan yang ada perlu ditinjau ulang.','Confirmo que el original está en este idioma y que las traducciones existentes necesitan revisión.'],
 sourceChanged:['원문 언어 변경을 검토한 뒤 저장해 주세요.','Review the change of original language before saving.','请核对原文语言更改后保存。','原文言語の変更を確認してから保存してください。','Tinjau perubahan bahasa asli sebelum menyimpan.','Revise el cambio del idioma original antes de guardar.'],
 sourceInvalid:['지원하는 원문 언어를 선택해 주세요.','Choose a supported original language.','请选择支持的原文语言。','対応する原文言語を選んでください。','Pilih bahasa asli yang didukung.','Elija un idioma original admitido.'],
 group:['상품군','Product group','商品组','商品グループ','Grup produk','Grupo de productos'],
 type:['세부 종류','Product subtype','商品子类型','商品の種類','Subjenis produk','Subtipo de producto'],
 choose:['선택해 주세요','Please choose','请选择','選択してください','Silakan pilih','Seleccione'],
 next:['상품 내용 작성','Enter product details','填写商品详情','商品内容を入力','Isi rincian produk','Introducir detalles'],
 close:['닫기','Close','关闭','閉じる','Tutup','Cerrar'],
 required:['원문 언어·상품군·세부 종류를 선택해 주세요.','Choose the original language, product group and subtype.','请选择原文语言、商品组及子类型。','原文言語・商品グループ・種類を選んでください。','Pilih bahasa asli, grup, dan subjenis produk.','Elija el idioma original, el grupo y el subtipo.'],
 draftHint:['다음 화면에서 상품명·지역·설명·정책을 입력하고 저장하면 초안이 생성됩니다. 판매일과 재고는 별도로 설정합니다.','Complete the title, region, description and policy on the next screen, then save the draft. Configure selling dates and quantities separately.','在下一页填写名称、地区、说明及政策后保存草稿。销售日期与库存数量另行设置。','次の画面で商品名・地域・説明・ポリシーを入力して下書きを保存します。販売日と在庫数は別途設定します。','Isi judul, wilayah, deskripsi, dan kebijakan di layar berikutnya lalu simpan draf. Atur tanggal penjualan dan jumlah secara terpisah.','Complete título, región, descripción y política en la siguiente pantalla y guarde el borrador. Configure las fechas y cantidades por separado.']
} as const;
export type ProductLanguageText=keyof typeof rows;
const positions:Record<Locale,number>={ko:0,en:1,'zh-CN':2,ja:3,id:4,es:5};
export function productLanguageText(locale:Locale,key:ProductLanguageText){return rows[key][positions[locale]??1]}
export function productLanguageName(language:string,locale:Locale){try{return new Intl.DisplayNames([locale],{type:'language'}).of(language)||language}catch{return language}}
