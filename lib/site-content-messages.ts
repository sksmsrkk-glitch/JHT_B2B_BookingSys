import type {Locale} from './i18n-data';
const messages={
 notices:['공지','Notices','公告','お知らせ','Pengumuman','Avisos'],
 previous:['이전','Previous','上一个','前へ','Sebelumnya','Anterior'],next:['다음','Next','下一个','次へ','Berikutnya','Siguiente'],
 pause:['자동 전환 일시 정지','Pause automatic rotation','暂停自动轮播','自動切替を一時停止','Jeda rotasi otomatis','Pausar rotación automática'],play:['자동 전환 재개','Resume automatic rotation','恢复自动轮播','自動切替を再開','Lanjutkan rotasi otomatis','Reanudar rotación automática'],
 image:['여행 이미지','Travel image','旅行图片','旅行画像','Gambar perjalanan','Imagen de viaje'],viewProduct:['상품 상세','Product details','商品详情','商品詳細','Detail produk','Detalles del producto'],
 allProducts:['전체 상품 보기','View all products','查看全部商品','すべての商品を見る','Lihat semua produk','Ver todos los productos'],
 featured:['추천 상품','Featured tours','推荐商品','おすすめ商品','Tur pilihan','Viajes destacados'],
 home:['홈','Home','首页','ホーム','Beranda','Inicio'],loading:['페이지를 불러오는 중입니다.','Loading the page.','正在加载页面。','ページを読み込んでいます。','Memuat halaman.','Cargando la página.'],
 unavailable:['이 페이지를 확인할 수 없습니다.','This page is unavailable.','此页面暂不可用。','このページは利用できません。','Halaman ini tidak tersedia.','Esta página no está disponible.'],
 reload:['다시 불러오기','Reload','重新加载','再読み込み','Muat ulang','Volver a cargar'],
 contact:['연락처','Contact','联系方式','お問い合わせ','Kontak','Contacto'],
 description:['정호여행사 파트너 상품 선택, 예약 접수와 운영 관리','Jung Ho Travel partner products, booking requests and operations','Jung Ho Travel 合作伙伴商品、预订申请与运营管理','Jung Ho Travel のパートナー商品・予約受付・運営管理','Produk mitra, permintaan pemesanan, dan operasional Jung Ho Travel','Productos, solicitudes de reserva y operaciones de Jung Ho Travel'],
 siteTitle:['사이트 콘텐츠','Site content','网站内容','サイトコンテンツ','Konten situs','Contenido del sitio'],
 readPermission:['사이트 콘텐츠·초안 조회','Read site content and drafts','查看网站内容和草稿','サイトコンテンツと下書きを閲覧','Baca konten situs dan draf','Consultar contenido y borradores'],
 writePermission:['사이트 콘텐츠·이미지 초안 편집','Edit site content and image drafts','编辑网站内容和图片草稿','コンテンツと画像の下書きを編集','Edit konten situs dan draf gambar','Editar contenido e imágenes en borrador'],
 publishPermission:['사이트 콘텐츠 발행·철회','Publish and withdraw site content','发布和撤回网站内容','サイトコンテンツの公開と取り下げ','Terbitkan dan tarik konten situs','Publicar y retirar contenido del sitio'],
} as const;
export type SiteContentMessage=keyof typeof messages;
export function siteContentText(locale:Locale,key:SiteContentMessage){return messages[key][(['ko','en','zh-CN','ja','id','es'] as const).indexOf(locale)];}
