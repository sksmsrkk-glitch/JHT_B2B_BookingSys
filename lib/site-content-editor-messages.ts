import type {Locale} from './i18n-data';
export const siteEditorRows=String.raw`
siteTitle|사이트·페이지 관리|Site and page management|网站和页面管理|サイト・ページ管理|Pengelolaan situs dan halaman|Gestión del sitio y páginas
previous|이전|Previous|上一页|前へ|Sebelumnya|Anterior
next|다음|Next|下一页|次へ|Berikutnya|Siguiente
siteEditor|사이트 초안 편집자|Site draft editor|网站草稿编辑员|サイト下書き編集者|Editor draf situs|Editor de borradores del sitio
sitePublisher|사이트 발행 담당자|Site publisher|网站发布员|サイト公開担当者|Penerbit situs|Responsable de publicación
site.read|사이트 콘텐츠·초안 조회|View site content and drafts|查看网站内容和草稿|サイト内容・下書きの閲覧|Lihat konten dan draf situs|Ver contenido y borradores del sitio
site.write|사이트 콘텐츠·이미지 초안 편집|Edit site content and image drafts|编辑网站内容和图片草稿|サイト内容・画像下書きの編集|Edit konten dan draf gambar situs|Editar contenido y borradores de imágenes
site.publish|사이트 콘텐츠 발행·철회|Publish and withdraw site content|发布和撤回网站内容|サイト内容の公開・取り下げ|Terbitkan dan tarik konten situs|Publicar y retirar contenido del sitio
previewPricing|미리보기에는 공개 상품·공개 요금을 사용합니다. 업체별 판매 조건·요금은 실제 파트너 화면에서 확인하세요.|Preview uses public products and prices. Check company-specific availability and prices in the partner portal.|预览使用公开商品和价格，请在合作伙伴门户核对公司专属销售条件和价格。|プレビューは公開商品・公開料金を使用します。会社別の販売条件・料金はパートナーポータルで確認してください。|Pratinjau memakai produk dan harga publik. Periksa ketersediaan dan harga khusus perusahaan di portal mitra.|La vista previa usa productos y precios públicos. Consulta la disponibilidad y los precios de cada empresa en el portal de socios.
id|식별자|Identifier|标识符|識別子|Identitas|Identificador
kind|문서 유형|Document type|文档类型|文書の種類|Jenis dokumen|Tipo de documento
pageType|페이지 유형|Page type|页面类型|ページ種別|Jenis halaman|Tipo de página
logoAssetId|로고 이미지|Logo image|标志图片|ロゴ画像|Gambar logo|Imagen del logotipo
faviconAssetId|브라우저 아이콘 이미지|Browser icon image|浏览器图标图片|ブラウザーアイコン画像|Gambar ikon peramban|Imagen del icono del navegador
assetId|이미지|Image|图片|画像|Gambar|Imagen
imageAssetId|상품 대체 이미지|Product image override|商品替代图片|商品差し替え画像|Gambar pengganti produk|Imagen alternativa del producto
url|HTTPS 주소|HTTPS address|HTTPS地址|HTTPSアドレス|Alamat HTTPS|Dirección HTTPS
mime|파일 형식|File type|文件格式|ファイル形式|Jenis berkas|Tipo de archivo
bytes|파일 크기|File size|文件大小|ファイルサイズ|Ukuran berkas|Tamaño del archivo
createdAt|등록 시각|Created at|创建时间|登録日時|Waktu dibuat|Fecha de creación
updatedAt|변경 시각|Updated at|更新时间|更新日時|Waktu diperbarui|Fecha de actualización
intro|웹·모바일 포털과 페이지, 공지의 초안과 공개본을 관리합니다.|Manage desktop/mobile portals, pages and notices as drafts and published editions.|管理桌面/移动门户、页面和公告的草稿与发布版本。|PC・モバイルのポータル、ページ、お知らせの下書きと公開版を管理します。|Kelola portal desktop/seluler, halaman, dan pengumuman sebagai draf dan versi terbit.|Gestiona portales de escritorio/móvil, páginas y avisos como borradores y versiones publicadas.
portal|포털 설정|Portal settings|门户设置|ポータル設定|Pengaturan portal|Ajustes del portal
pages|페이지|Pages|页面|ページ|Halaman|Páginas
notices|공지|Notices|公告|お知らせ|Pengumuman|Avisos
assets|이미지 보관함|Image library|图片库|画像ライブラリ|Pustaka gambar|Biblioteca de imágenes
desktop|웹·태블릿|Desktop / tablet|桌面/平板|PC・タブレット|Desktop / tablet|Escritorio / tableta
mobile|모바일|Mobile|移动端|モバイル|Seluler|Móvil
both|웹·모바일 공통|Both devices|两种设备|両デバイス|Kedua perangkat|Ambos dispositivos
surface|표시 기기|Device|显示设备|表示デバイス|Perangkat|Dispositivo
newPage|페이지 만들기|Create page|创建页面|ページを作成|Buat halaman|Crear página
newNotice|공지 만들기|Create notice|创建公告|お知らせを作成|Buat pengumuman|Crear aviso
name|내부 이름|Internal name|内部名称|管理名|Nama internal|Nombre interno
remarks|내부 메모|Internal notes|内部备注|内部メモ|Catatan internal|Notas internas
title|표시 제목|Display title|显示标题|表示タイトル|Judul tampilan|Título visible
subtitle|보조 문구|Subtitle|副标题|補足文|Subjudul|Subtítulo
slug|페이지 주소|Page address|页面地址|ページアドレス|Alamat halaman|Dirección de la página
identityLocked|최초 발행 후 주소와 표시 기기는 고정됩니다.|The address and device are fixed after first publication.|首次发布后地址和设备将固定。|初回公開後はアドレスとデバイスを固定します。|Alamat dan perangkat tetap setelah publikasi pertama.|La dirección y el dispositivo quedan fijados tras la primera publicación.
enabled|표시 사용|Enable display|启用显示|表示を有効にする|Aktifkan tampilan|Activar visualización
audience|표시 대상|Audience|显示对象|表示対象|Audiens|Público
PUBLIC|모든 방문자|All visitors|所有访客|すべての訪問者|Semua pengunjung|Todos los visitantes
PARTNER|승인된 파트너·직원|Approved partners and staff|已批准合作伙伴和员工|承認済みパートナーとスタッフ|Mitra disetujui dan staf|Socios aprobados y personal
STAFF|활성 직원|Active staff|有效员工|有効なスタッフ|Staf aktif|Personal activo
contentLanguage|내용 편집 언어|Content language|内容编辑语言|コンテンツの編集言語|Bahasa konten|Idioma del contenido
languageHint|공개할 제목·본문·이미지 설명은 6개 언어를 모두 입력하세요.|Complete published titles, body text and image descriptions in all six languages.|请以六种语言填写发布标题、正文和图片说明。|公開するタイトル・本文・画像説明は6言語すべて入力してください。|Lengkapi judul, isi, dan deskripsi gambar dalam keenam bahasa.|Completa los títulos, el texto y las descripciones de imágenes en los seis idiomas.
save|초안 저장|Save draft|保存草稿|下書きを保存|Simpan draf|Guardar borrador
publish|발행 검토|Review publication|审核发布|公開を確認|Tinjau publikasi|Revisar publicación
withdraw|공개 철회 검토|Review withdrawal|审核撤回|公開取り下げを確認|Tinjau penarikan|Revisar retirada
preview|저장된 초안 미리보기|Preview saved draft|预览已保存草稿|保存済み下書きをプレビュー|Pratinjau draf tersimpan|Vista previa del borrador guardado
unsaved|저장되지 않은 변경 사항이 있습니다.|There are unsaved changes.|有未保存的更改。|未保存の変更があります。|Ada perubahan yang belum disimpan.|Hay cambios sin guardar.
discard|변경 사항 버리기|Discard changes|放弃更改|変更を破棄|Buang perubahan|Descartar cambios
discardHint|문서를 바꾸려면 먼저 저장하거나 변경 사항을 버리세요.|Save or discard changes before switching documents.|切换文档前请先保存或放弃更改。|別の文書へ移る前に保存するか変更を破棄してください。|Simpan atau buang perubahan sebelum beralih dokumen.|Guarda o descarta los cambios antes de cambiar de documento.
review|변경 내용 검토|Review changes|审核更改|変更内容を確認|Tinjau perubahan|Revisar cambios
before|변경 전|Before|更改前|変更前|Sebelum|Antes
after|변경 후|After|更改后|変更後|Sesudah|Después
field|항목|Field|项目|項目|Kolom|Campo
reason|처리 사유|Reason|处理原因|処理理由|Alasan|Motivo
confirmReview|변경 전후와 공개 범위를 확인했습니다.|I reviewed the changes and publication scope.|我已核对更改内容和发布范围。|変更内容と公開範囲を確認しました。|Saya telah meninjau perubahan dan cakupan publikasi.|He revisado los cambios y su alcance público.
apply|검토 내용 적용|Apply reviewed changes|应用已审核更改|確認した変更を適用|Terapkan perubahan ditinjau|Aplicar cambios revisados
cancel|취소|Cancel|取消|キャンセル|Batal|Cancelar
busy|처리 중…|Processing…|处理中…|処理中…|Memproses…|Procesando…
saved|변경 사항을 기록했습니다.|Changes were recorded.|更改已记录。|変更を記録しました。|Perubahan telah dicatat.|Se han registrado los cambios.
uncertain|처리 결과를 확인하지 못했습니다. 같은 요청으로 다시 확인하세요.|The result is uncertain. Check again using the same request.|无法确认处理结果，请使用同一请求再次确认。|処理結果が不明です。同じリクエストで再確認してください。|Hasil belum pasti. Periksa lagi dengan permintaan yang sama.|El resultado es incierto. Compruébalo con la misma solicitud.
retry|같은 요청으로 결과 확인|Check the same request|确认同一请求结果|同じリクエストで結果を確認|Periksa permintaan yang sama|Comprobar la misma solicitud
resume|이전 작업의 결과 확인이 필요합니다.|A previous operation needs a result check.|需要确认上次操作的结果。|前の操作の結果確認が必要です。|Operasi sebelumnya perlu diperiksa hasilnya.|Es necesario comprobar el resultado de una operación anterior.
reload|새로고침|Refresh|刷新|更新|Muat ulang|Actualizar
permission|현재 계정의 권한을 확인한 뒤 다시 불러오세요.|Check this account's permissions and reload.|请确认当前账户权限后重新加载。|現在のアカウントの権限を確認して再読み込みしてください。|Periksa izin akun ini lalu muat ulang.|Comprueba los permisos de esta cuenta y vuelve a cargar.
changed|문서·참조·권한이 변경되었습니다. 다시 불러와 검토하세요.|Content, references or permissions changed. Reload and review.|文档、引用或权限已更改，请重新加载并审核。|文書・参照・権限が変わりました。再読み込みして確認してください。|Konten, referensi, atau izin berubah. Muat ulang dan tinjau.|El contenido, las referencias o los permisos han cambiado. Vuelve a cargar y revisar.
validation|필수 항목·언어·날짜·연결 대상을 확인하세요.|Check required fields, languages, dates and linked items.|请核对必填项、语言、日期和关联对象。|必須項目・言語・日時・リンク先を確認してください。|Periksa kolom wajib, bahasa, tanggal, dan tautan.|Comprueba los campos obligatorios, idiomas, fechas y enlaces.
loadError|콘텐츠를 불러오지 못했습니다.|Could not load content.|无法加载内容。|コンテンツを読み込めませんでした。|Tidak dapat memuat konten.|No se pudo cargar el contenido.
noData|등록된 항목이 없습니다.|No items yet.|暂无项目。|登録項目はありません。|Belum ada item.|Aún no hay elementos.
search|이름·상품 검색|Search names or products|搜索名称或商品|名前・商品を検索|Cari nama atau produk|Buscar nombres o productos
draft|초안|Draft|草稿|下書き|Draf|Borrador
published|공개본 있음|Published edition|已有发布版本|公開版あり|Versi terbit|Versión publicada
unpublished|미공개|Unpublished|未发布|未公開|Belum diterbitkan|Sin publicar
revision|개정|Revision|修订|改訂|Revisi|Revisión
history|변경 이력|Change history|更改历史|変更履歴|Riwayat perubahan|Historial de cambios
earlier|이전 이력|Earlier history|更早记录|以前の履歴|Riwayat sebelumnya|Historial anterior
restoreDraft|이 버전을 초안으로 복원|Restore as draft|恢复为草稿|この版を下書きに復元|Pulihkan sebagai draf|Restaurar como borrador
restorePublished|당시 공개본을 초안으로 복원|Restore its published edition as draft|将当时发布版恢复为草稿|当時の公開版を下書きに復元|Pulihkan versi terbitnya sebagai draf|Restaurar su versión publicada como borrador
SAVE|초안 저장|Draft saved|保存草稿|下書き保存|Draf disimpan|Borrador guardado
PUBLISH|발행|Published|发布|公開|Diterbitkan|Publicado
UNPUBLISH|공개 철회|Withdrawn|撤回|公開取り下げ|Ditarik|Retirado
RESTORE_DRAFT|초안 복원|Draft restored|恢复草稿|下書き復元|Draf dipulihkan|Borrador restaurado
RETIRE|이미지 사용 중지|Retire image|停用图片|画像の使用停止|Nonaktifkan gambar|Retirar imagen
READY|사용 가능|Ready|可用|使用可能|Siap|Disponible
UPLOADING|업로드 확인 중|Upload pending|上传待确认|アップロード確認中|Unggahan tertunda|Carga pendiente
RETIRED|사용 중지|Retired|已停用|使用停止|Dinonaktifkan|Retirada
all|전체|All|全部|すべて|Semua|Todos
add|추가|Add|添加|追加|Tambah|Añadir
remove|삭제|Remove|移除|削除|Hapus|Eliminar
moveUp|위로 이동|Move up|上移|上へ移動|Pindah ke atas|Subir
moveDown|아래로 이동|Move down|下移|下へ移動|Pindah ke bawah|Bajar
components|페이지 구성 요소|Page components|页面组件|ページ構成要素|Komponen halaman|Componentes de página
TITLE|제목|Title|标题|タイトル|Judul|Título
IMAGES|이미지|Images|图片|画像|Gambar|Imágenes
PRODUCTS|상품|Products|商品|商品|Produk|Productos
RICH_TEXT|서식 본문|Rich text|格式文本|書式付き本文|Teks berformat|Texto con formato
align|제목 정렬|Title alignment|标题对齐|タイトル配置|Perataan judul|Alineación del título
LEFT|왼쪽|Left|左对齐|左揃え|Kiri|Izquierda
CENTER|가운데|Center|居中|中央|Tengah|Centro
RIGHT|오른쪽|Right|右对齐|右揃え|Kanan|Derecha
accent|왼쪽 강조색|Left accent color|左侧强调色|左側の強調色|Warna aksen kiri|Color de acento izquierdo
background|페이지 배경색|Page background|页面背景色|ページ背景色|Latar halaman|Fondo de página
default|기본값|Default|默认|既定|Default|Predeterminado
layout|배치|Layout|布局|配置|Tata letak|Diseño
SINGLE|한 항목|Single item|单项|単一項目|Satu item|Un elemento
GRID|여러 행·열|Rows and columns|多行多列|複数行・列|Baris dan kolom|Filas y columnas
CAROUSEL|자동 회전|Automatic rotation|自动轮播|自動切替|Rotasi otomatis|Rotación automática
SLIDE|가로 슬라이드|Horizontal sliding|横向滑动|横スライド|Geser horizontal|Deslizamiento horizontal
columns|한 화면의 항목 수|Items across|每行项目数|横に並べる数|Item per baris|Elementos por fila
intervalSeconds|회전 간격(초)|Rotation interval (seconds)|轮播间隔（秒）|切替間隔（秒）|Interval rotasi (detik)|Intervalo de rotación (segundos)
images|이미지 목록|Image list|图片列表|画像一覧|Daftar gambar|Lista de imágenes
alt|이미지 설명|Image description|图片说明|画像の説明|Deskripsi gambar|Descripción de la imagen
chooseImage|이미지 선택|Choose image|选择图片|画像を選択|Pilih gambar|Elegir imagen
clearImage|선택 해제|Clear selection|清除选择|選択を解除|Hapus pilihan|Quitar selección
upload|이미지 업로드|Upload image|上传图片|画像をアップロード|Unggah gambar|Subir imagen
uploadHint|로고는 PNG·200KB, 그 외 이미지는 JPG/PNG·1MB까지 등록합니다.|Logos: PNG up to 200 KiB. Other images: JPG/PNG up to 1 MiB.|标志：PNG，最大200KB。其他图片：JPG/PNG，最大1MB。|ロゴはPNG・200KB、その他はJPG/PNG・1MBまでです。|Logo: PNG hingga 200 KiB. Gambar lain: JPG/PNG hingga 1 MiB.|Logotipos: PNG hasta 200 KiB. Otras imágenes: JPG/PNG hasta 1 MiB.
chooseFile|파일 선택|Choose file|选择文件|ファイルを選択|Pilih berkas|Elegir archivo
uploadAgain|같은 파일을 다시 선택하세요.|Select the same file again.|请重新选择同一文件。|同じファイルを選び直してください。|Pilih kembali berkas yang sama.|Vuelve a seleccionar el mismo archivo.
fileMismatch|이전 요청과 파일 이름·형식·내용이 다릅니다.|The filename, type or content differs from the previous request.|文件名、格式或内容与上次请求不同。|前のリクエストとファイル名・形式・内容が異なります。|Nama, jenis, atau isi berkas berbeda dari permintaan sebelumnya.|El nombre, tipo o contenido del archivo difiere de la solicitud anterior.
fileError|파일 형식·크기·업로드 상태를 확인하세요.|Check the file type, size and upload state.|请检查文件格式、大小和上传状态。|ファイル形式・サイズ・アップロード状態を確認してください。|Periksa jenis, ukuran, dan status unggahan berkas.|Comprueba el tipo, tamaño y estado de carga del archivo.
imageInUse|초안과 공개본에서 이미지를 먼저 제거하세요.|Remove this image from drafts and published content first.|请先从草稿和已发布内容中移除此图片。|下書きと公開版から先に画像を削除してください。|Hapus gambar ini dari draf dan konten terbit terlebih dahulu.|Elimina primero la imagen de los borradores y del contenido publicado.
purpose|이미지 용도|Image purpose|图片用途|画像の用途|Tujuan gambar|Uso de la imagen
LOGO|로고|Logo|标志|ロゴ|Logo|Logotipo
FAVICON|브라우저 아이콘|Browser icon|浏览器图标|ブラウザーアイコン|Ikon peramban|Icono del navegador
IMAGE|일반 이미지|General image|普通图片|一般画像|Gambar umum|Imagen general
imageDefault|기본 JHT 사용|Use default JHT|使用默认JHT|既定のJHTを使用|Gunakan JHT default|Usar JHT predeterminado
link|이동 대상|Link destination|跳转目标|リンク先|Tujuan tautan|Destino del enlace
NONE|연결 없음|No link|无链接|リンクなし|Tanpa tautan|Sin enlace
URL|외부 HTTPS 주소|External HTTPS URL|外部HTTPS地址|外部HTTPSアドレス|URL HTTPS eksternal|URL HTTPS externa
PRODUCT|상품 상세|Product details|商品详情|商品詳細|Detail produk|Detalles del producto
PAGE|별도 페이지|Secondary page|独立页面|別ページ|Halaman tambahan|Página secundaria
PORTAL|포털|Portal|门户|ポータル|Portal|Portal
NOTICE|공지|Notice|公告|お知らせ|Pengumuman|Aviso
HOME|홈페이지|Homepage|首页|ホームページ|Beranda|Página de inicio
CUSTOM|별도 페이지|Secondary page|独立页面|別ページ|Halaman tambahan|Página secundaria
productId|상품|Product|商品|商品|Produk|Producto
items|선택 상품|Selected products|已选商品|選択商品|Produk terpilih|Productos seleccionados
description|상품 보조 문구|Product caption|商品说明|商品補足文|Keterangan produk|Texto del producto
addProducts|선택한 상품 추가|Add selected products|添加所选商品|選択した商品を追加|Tambahkan produk terpilih|Añadir productos seleccionados
unavailableItem|현재 선택 불가|Currently unavailable|当前不可选|現在選択不可|Saat ini tidak tersedia|Actualmente no disponible
banners|배너(최대 3개)|Banners (up to 3)|横幅（最多3个）|バナー（最大3件）|Banner (maksimal 3)|Banners (hasta 3)
featured|추천 상품(최대 12개)|Featured products (up to 12)|推荐商品（最多12个）|おすすめ商品（最大12件）|Produk pilihan (maksimal 12)|Productos destacados (hasta 12)
featuredEnabled|추천 상품 표시|Show featured products|显示推荐商品|おすすめ商品を表示|Tampilkan produk pilihan|Mostrar productos destacados
slogan|슬로건|Slogan|标语|スローガン|Slogan|Eslogan
copyright|저작권 표시|Copyright text|版权信息|著作権表記|Teks hak cipta|Texto de derechos de autor
certification|인증·사업 정보|Certification / business details|认证/企业信息|認証・事業者情報|Sertifikasi / detail usaha|Certificación / datos empresariales
requestedDomain|도메인 요청(연결 별도)|Requested domain (connection separate)|申请域名（另行连接）|希望ドメイン（接続は別途）|Domain diminta (koneksi terpisah)|Dominio solicitado (conexión aparte)
domainHint|요청 정보만 저장합니다. 실제 도메인 연결은 별도로 확인하세요.|This saves the request only. Domain connection must be verified separately.|此处仅保存申请信息，域名连接需另行确认。|希望内容のみ保存します。実際のドメイン接続は別途確認してください。|Ini hanya menyimpan permintaan. Koneksi domain harus diverifikasi terpisah.|Solo se guarda la solicitud. La conexión del dominio debe verificarse por separado.
phonePrefix|국가 전화 코드|Calling code|国际区号|国番号|Kode telepon|Prefijo telefónico
phone|서비스 전화|Service phone|服务电话|サービス電話|Telepon layanan|Teléfono de atención
email|서비스 이메일|Service email|服务邮箱|サービスメール|Email layanan|Correo de atención
otherType|기타 연락 방식|Other contact method|其他联系方式|その他の連絡方法|Metode kontak lain|Otro método de contacto
otherValue|연락처 값|Contact value|联系信息|連絡先|Nilai kontak|Dato de contacto
contacts|연락 채널|Contact channels|联系渠道|連絡チャネル|Saluran kontak|Canales de contacto
type|유형|Type|类型|種類|Jenis|Tipo
value|연락처·계정|Contact / account|联系方式/账号|連絡先・アカウント|Kontak / akun|Contacto / cuenta
qrAssetId|QR 이미지|QR image|二维码图片|QR画像|Gambar QR|Imagen QR
navigationPageIds|메뉴에 표시할 페이지 순서|Navigation page order|导航页面顺序|メニューのページ順|Urutan halaman navigasi|Orden de páginas del menú
noticeScrolling|공지 표시 방식|Notice display|公告显示方式|お知らせの表示方式|Tampilan pengumuman|Visualización de avisos
AUTO|자동 전환|Automatic rotation|自动切换|自動切替|Rotasi otomatis|Rotación automática
NO_SCROLL|전체 목록|Full list|完整列表|全件表示|Daftar lengkap|Lista completa
startsAt|표시 시작 시각|Visible from|显示开始时间|表示開始日時|Tampil mulai|Visible desde
endsAt|표시 종료 시각|Hidden from|显示结束时间|非表示開始日時|Disembunyikan mulai|Oculto desde
scheduleHint|서울 시간 기준입니다. 시작 시각은 포함하고 종료 시각부터 숨깁니다.|Times use Asia/Seoul. The start is inclusive; content is hidden at the end time.|时间以首尔时区为准，包含开始时刻，结束时刻起隐藏。|ソウル時間です。開始時刻を含み、終了時刻から非表示になります。|Waktu memakai Asia/Seoul. Awal termasuk; konten disembunyikan pada waktu akhir.|Se usa Asia/Seoul. El inicio está incluido; el contenido se oculta a la hora de fin.
date|날짜|Date|日期|日付|Tanggal|Fecha
time|시각(HH:mm:ss)|Time (HH:mm:ss)|时间（HH:mm:ss）|時刻（HH:mm:ss）|Waktu (HH:mm:ss)|Hora (HH:mm:ss)
noSchedule|시각 지정 안 함|No time limit|不限时间|日時指定なし|Tanpa batas waktu|Sin límite de tiempo
html|본문|Body text|正文|本文|Isi teks|Texto del contenido
bold|굵게|Bold|粗体|太字|Tebal|Negrita
italic|기울임|Italic|斜体|斜体|Miring|Cursiva
heading|소제목|Heading|小标题|見出し|Judul bagian|Encabezado
paragraph|문단 추가|Add paragraph|添加段落|段落を追加|Tambah paragraf|Añadir párrafo
previewHint|저장된 초안의 표시 결과입니다. 미저장 변경은 포함하지 않습니다.|This shows the saved draft. Unsaved changes are not included.|此处显示已保存草稿，不包含未保存的更改。|保存済み下書きの表示です。未保存の変更は含みません。|Ini menampilkan draf tersimpan. Perubahan belum disimpan tidak disertakan.|Se muestra el borrador guardado. No incluye cambios sin guardar.
notVisible|이 기기·대상·시각에는 표시되지 않습니다.|Not visible for this device, audience or time.|当前设备、对象或时间下不可见。|このデバイス・対象・時刻では表示されません。|Tidak terlihat untuk perangkat, audiens, atau waktu ini.|No es visible para este dispositivo, público u hora.
changes|변경 항목|Changed fields|更改项目|変更項目|Kolom berubah|Campos modificados
empty|없음|None|无|なし|Tidak ada|Ninguno
true|사용|Enabled|启用|有効|Aktif|Activado
false|중지|Disabled|停用|無効|Nonaktif|Desactivado
reselect|다시 선택|Reselect|重新选择|選び直す|Pilih ulang|Volver a seleccionar
close|닫기|Close|关闭|閉じる|Tutup|Cerrar
size|크기|Size|大小|サイズ|Ukuran|Tamaño
status|상태|Status|状态|状態|Status|Estado
select|선택|Select|选择|選択|Pilih|Seleccionar
count|개|items|项|件|item|elementos
noChanges|변경 사항이 없습니다.|No changes.|没有更改。|変更はありません。|Tidak ada perubahan.|No hay cambios.
storageError|브라우저에 재시도 정보를 보관할 수 없습니다. 저장 공간을 확인하세요.|Retry information cannot be saved in this browser. Check browser storage.|无法在浏览器保存重试信息，请检查存储空间。|再試行情報をブラウザーに保存できません。保存領域を確認してください。|Informasi percobaan ulang tidak dapat disimpan. Periksa penyimpanan peramban.|No se puede guardar la información de reintento. Comprueba el almacenamiento del navegador.
`;
const entries=Object.fromEntries(siteEditorRows.trim().split('\n').map(line=>{const [key,...values]=line.split('|');return [key,values];}));
export const siteEditorKeys=Object.keys(entries);
export function siteEditorText(locale:Locale,key:string){return (entries[key]??entries[({DESKTOP:'desktop',MOBILE:'mobile',BOTH:'both'} as Record<string,string>)[key]])?.[(['ko','en','zh-CN','ja','id','es'] as const).indexOf(locale)]??key;}
