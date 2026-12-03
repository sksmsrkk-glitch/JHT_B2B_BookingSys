# 데이터 모델 · v0.102.0

현재 소스는 **72개 SQL 마이그레이션(`0000`–`0071`),183개 업무 테이블**이다. 기존182개 테이블의 정의와 행을 유지하고 상품 삭제·복구 이벤트 테이블을 추가한다. [실제 스키마](../db/schema.ts), [마이그레이션](../drizzle), [아키텍처](architecture.md), [검증·배포 상태](releases/v0.102.0.md)를 함께 확인한다. 아래 이전 릴리스의 테이블 수는 해당 시점의 역사적 수치다.

## 상품 삭제·복구

`product_lifecycle_events`는 actor/request_key와 product_id/product_revision이 각각 유일하다. 상태 전이·사유·전후 상태·개정·문서 해시·결과를 불변 기록한다. products의 DELETED 문서는 같은 ID로 유지하며 복구는 새 이벤트와 일치하는 DRAFT 전이만 허용한다. 기존 업무 행과 파일을 정리하거나 재작성하지 않는다. [거래·API 경계](product-lifecycle.md).

## 판매 채널과 외부 SKU
`0070_channel_sku_registry.sql`은 기존179개 테이블을 보존하고 `sales_channels`, `channel_sku_mappings`, `channel_mapping_events`를 추가한다(총182개, SQL71개). 채널은 여행사와 채널 코드가 불변이며 조합이 유일하다. 매핑의 외부 식별자는 `(channel_id, external_product_id, external_sku_id)`로 유일하고 대소문자·유니코드 원문을 보존한다. 외부 상품 ID를 생략한 해석은 중지된 과거 연결까지 포함해 중복이 있으면 거부한다.

매핑은 로컬 상품·패키지·옵션·시간대와 선택 요금 분류 ID를 저장한다. 대상 삭제/중지 후에도 과거 매핑을 중지할 수 있도록 대상 FK로 강제 삭제하지 않으며, 현재 검증은 사라지거나 판매 불가인 대상을 차단한다. 기존 예약은 자신의 저장 스냅샷을 유지한다. 개별 버전 CAS와 직원/업체/상품/모델 개정이 저장과 최종 해석을 보호한다. 변경 이력은 actor/request key 및 entity/revision이 유일하고 SQL에서 수정·삭제를 금지한다.

---

## 이전 데이터 모델 · v0.66

0061_reference_numbers.sql과0062_reference_history_index.sql을 포함해63SQL/163테이블이다. 기존61SQL/158테이블의 정의와 과거 거래 행을 유지한다.

| 테이블 | 보존 계약 |
| --- | --- |
| reference_rules | 전역 현재 정책·단조 revision·변경자/시각 |
| reference_rule_events | 실행자/요청 키 및 revision 유일·지문·정규화 요청·전후 결과, 변경/삭제 금지 |
| reference_counters | 표시 접두어+날짜별1–999999999999 단조 카운터, 감소/삭제 금지 |
| reference_operations | 실행자+종류+요청 키 및 실행자+종류+견적 유일·불변 작업/지문 |
| reference_assignments | 영속 entity_id·작업 내 순서/행 키·유일 번호·카운터/일련번호·규칙 개정/정책·시각, 변경/삭제 금지 |

부모와 최대20개 자식은 한 할당 거래에 속한다. 최근 이력은 created_at/entity_id 복합 인덱스로30행 키셋 페이지를 읽으며 실제 예약/주문과 왼쪽 조인해 UNUSED를 구분한다. 이 API에는 실행자·견적·지문·내부 entity_id를 노출하지 않는다. 추가 트리거는 기존/신규 bookings와 orders의 ID/번호 변경을 막는다. 기존 재고·금융·R2 문서를 복제하는 테이블을 만들지 않는다. [자세한 운영·실패 경계](reference-number-plan.md). 아래는 이전 릴리스다.

## 이전 데이터 모델 · v0.65

0060_product_templates.sql이4개 테이블을 추가해 전체61SQL/158테이블이다. product_templates는 현재 revision/current_version/status·검색 메타데이터, product_template_versions는 불변 버전별 출처/언어·R2 키/해시/바이트/메타데이터, product_template_media_refs는 버전별 파일 참조, product_template_events는 실행자/요청 키 유일 이력·지문·정규화 요청·전후/결과를 보존한다. 버전/파일 참조/이벤트는 변경·삭제 방지 트리거를 가진다. 현재 템플릿 ID/출처 ID/생성 시각은 고정하며 삭제 대신 보관한다. 이전 원본 상품의 존속에 의존하는 외래 키를 만들지 않는다.

콘텐츠/판매 모델/번역 전체는8MiB 이하 private R2 JSON으로 보존하고 각 읽기에서 크기/해시/출처를 검증한다. 파일의 실제 객체 키는 클라이언트에 노출하지 않는다. 기존 미디어 객체 정리는 모든 템플릿 버전의 파일 참조를 확인한다. [현재 운영 계약](product-templates.md). 기존60SQL/154테이블의 모든 정의와 비어 있지 않은 거래/권한 행을 보존하는 실제 SQLite 업그레이드 검증을 추가한다. 아래 수치들은 이전 릴리스의 역사적 구조다.

## 이전 데이터 모델 · v0.63

v0.64도 새 DDL 없이154개 테이블/60개 SQL을 유지한다. `products.document.sourceLocale`과 `product_translations.locale`은13개 콘텐츠 언어를 받는다. 기존 한국어 지문과6개 화면 언어는 보존한다. v8은 추가 언어를 포함한 새 CSV 계획만 격리하며 v1–v7 읽기를 유지한다. 복제 서비스는12개 현재 번역을 모두 독립 초안으로 생성한다. [운영·호환성](product-languages.md).

v0.63은 새 테이블을 추가하지 않는다. `products.document.sourceLocale`은 선택적인6개 언어 코드이고 누락 시 기존 한국어로 해석한다. 한국어의 기존 번역 지문 입력을 유지하고 다른 언어는 `{sourceLocale, source}`를 지문화한다. `product_translations`의 기존 상품/언어 유일 키·revision·source_hash·status를 사용한다. 번역 최종 SQL에 commerce_state 전역 개정 검사를 더해 마지막 원문 재조회 뒤의 경쟁을 막는다. CSV v7는 원문 언어를 보존하고 기존 디코더에서 거절한다. 총154개 테이블/60개 SQL이다. [상태·호환성·정확한 검증 범위](product-languages.md).


**154개 테이블/60개 SQL(0000–0059)**. 0059의 `product_copy_operations`는 사용자/요청 키 기본 키·새 상품 ID 유일 키·지문/원본/요청/시각과 변경/삭제 방지 트리거를 추가한다. 실제 상품·미디어·모델·분류·번역·등록자와 같은 원자 거래로 기록한다. 과거 POI/예약 스냅샷은 유지한다. [복제 계약](product-copy.md). 아래153개/59개 설명은 이전 v0.61 변경이다.

**153개 테이블/59개 SQL(0000–0058)**.0058은 `poi_library`(현재 정보·개정), `poi_library_versions`(POI/개정별 변경 불가 문서), `poi_library_events`(사용자/요청 키·지문·처리 결과·사유)를 추가한다. 상품 JSON은 선택한 POI의 `{id,revision}`와 언어별 이름/주소 사본을 저장하며, 상품 갤러리는 별도 ID로 같은 R2 파일을 재사용한다. 원본 상품의 삭제 표시와 독립적이며, 파일 정리는 과거 POI 버전 참조도 확인한다. 기존 예약 스냅샷/금액은 갱신하지 않는다. [규칙·CSV 경계](poi-library.md). 배포 상태는 릴리스 영수증을 따른다.

## 이전 데이터 모델 · v0.60

v0.60 소스: **150개 테이블/58개 SQL(0000–0057)**. 0056은 독립 담당 OP의 현재 상태와 같은 요청·개정별 변경 이력을, 0057은 변경 불가 등록자·원본 Operator·등록 배치의 내부 기록을 추가한다. 공개 상품과 예약 스냅샷을 확장하지 않는다. [검색·원자 CSV 적용과 되돌림](admin-catalog-search.md). 운영 반영은 배포 영수증을 따른다.



v0.55 소스: **133개 테이블/51개 마이그레이션**. 0050은 `quote_logs`(추적/예약 견적 ID·주체/업체·상태·허용된 요청/결과 요약·시각·버전), `quote_log_items`(같은 항목별 상품/옵션/슬롯·고정 공항/서비스·이용 조건), `quote_log_mappings`(현재 조회용 분류·버전)만 추가한다. 기존130개 테이블과 과거 견적/예약은 보존한다. 인덱스는 요청 일시/ID, 업체/요청 일시, 상태/요청 일시, 항목 공항/이용일·상품/이용일이다. 개인정보 원문·쿠폰 코드·인증 헤더·오류 원문을 보관하지 않는다. 분류/결과 대조 감사는 기존 `commerce_audit`를 사용하고 판매/재고 버전을 바꾸지 않는다. [상태·소급 범위·대조·보존 경계](quote-history.md).

v0.54 소스: **130개 테이블/50개 마이그레이션**, 새 DDL 없음. 기존 `migration_jobs`의 summary/R2 v4 계획에 운영일 추가 모드·대상 모델 버전·원본 ID 참조를 보존하고, 기존 다섯 달력 테이블에 새 키만 추가한다. 같은 거래의 감사·배치 상태·판매 버전과 정확한 키별 되돌림을 사용한다. 상품/판매 구조/운송/원본 참조/예약 스냅샷은 보존한다. [운영일 추가](calendar-migration.md).

v0.53 소스: **130개 테이블/50개 마이그레이션**. 0049는 운송 이력의 IMPORT/ROLLBACK 허용 작업만 확장하며 기존 행·고유 인덱스·외래 키 검사 상태를 보존한다. CSV의 원본 참조·배치·감사와 같은 D1 거래에 규칙 집합과 변경 이력을 기록한다. [이전 계약](transfer-migration.md).

v0.52 소스: **130개 테이블/49개 마이그레이션**. `transfer_rule_state`의 전체 규칙/연결 문서와 `transfer_rule_events`의 실행자/요청 키·고유 개정·이전/이후 변경을 추가한다. 0048의 실제 SQLite DDL을 검증한다. 예약 당시 운송 조건·비용/환율·선택은 기존 예약/주문/문서 스냅샷에 보존하며 별도 판매 재고를 만들지 않는다.

## 기존 모델·이전 버전 기록

v0.58 소스는 **147개 테이블/56개 마이그레이션(0000–0055)**이다. 0053의 `service_area_state`는 도시·영역·공항·경로·상품/UNIT 연결의 개정 문서를, `service_area_events`는 실행자·동일 요청 키·전후 변경·지역/판매 개정을 보존한다. 0054의 `service_area_places`는 실제 서버 제공자가 확인한 위치를 계정·업체·만료일에 묶는 불변 캐시이며 공용 임의 좌표 등록 API는 없다. 0055는 기존 이벤트 행·인덱스·불변 트리거와 외래 키 검사를 유지하며 IMPORT/ROLLBACK 허용 작업을 확장한다. 지역 CSV는 기존 `migration_jobs`·R2 원본/해시 계획·`migration_references`와 같은 D1 등록/되돌림 거래를 사용한다. 기존 예약에는 당시 위치·경로·도형 해시·외화 요금/환율을 스냅샷으로 고정하고 현재 설정으로 소급 덮어쓰지 않는다. [규칙](service-areas.md) · [CSV 거래](service-area-migration.md).

v0.57 소스는 **144개 테이블/53개 마이그레이션(0000–0052)**이다. 0052는 `agreement_states`(예약/가입 요구 개정), `agreements`(비공개 6언어 초안), `agreement_editions`(메모를 제외한 불변 원문/해시), `agreement_events`(실행자/요청 키별 기록), `agreement_reads`(계정·견적/신청·언어·차수·해시별 한시적 열람), `agreement_consents`(실제 예약/주문/신청 개정의 원래 동의)를 추가한다. 이미 적용된 0000–0051 SQL은 보존했다. 동의는 기존 예약/재고 또는 업체 신청과 같은 최종 D1 거래에 저장한다. 기존 `site_assets` IMAGE 자산을 재사용하며 과거 원문/이미지 참조를 유지한다. 운영 적용은 배포 영수증으로 확인한다. [약관 계약과 검증](agreements.md).

다음은 논리 연결이며 물리 외래 키를 뜻하지 않는다.

```mermaid
erDiagram
  AGREEMENTS ||--o{ AGREEMENT_EDITIONS : immutable_publications
  AGREEMENTS ||--o{ AGREEMENT_EVENTS : reviewed_operations
  AGREEMENT_STATES ||--o{ AGREEMENT_CONSENTS : frozen_requirements
  AGREEMENT_EDITIONS ||--o{ AGREEMENT_READS : subject_locale_context
  AGREEMENT_READS ||--o{ AGREEMENT_CONSENTS : original_receipts
  AGREEMENT_EDITIONS }o--o{ SITE_ASSETS : preserved_images
```

v0.56 소스는 **138개 테이블/52개 마이그레이션(0000–0051)**이다. 0051은 `vendor_roles`(독립 공급사 권한·개정), `vendor_accounts`(공급사/이메일·인증 주체·역할·상품 범위·기한·초대 해시), `vendor_shares`(기존 발주별 공개 객체·원본 개정 벡터·공개 상태), `support_grants`(요청/소유자 승인·고정 조회 범위·시작/종료·초대 해시·인증 주체), `external_access_events`(실행자/요청 키·결과·감사)을 추가한다. 기존 발주·예약·지급 테이블을 복제하지 않는다. 수락·반려는 기존 원장과 외부 접근 감사를 같은 D1 거래로 저장한다. 이미 적용한 0050까지의 SQL은 수정하지 않는다. [초대·격리·기한·감사 계약](external-access.md).

v0.51 소스는128개 업무 테이블·48개 마이그레이션(0000–0047)을 선언한다. 이전 v0.47~v0.50은124개/46개였다. 운영 DB의 실제 적용은 배포 기록과 구분해 확인한다. `db/schema.ts`와 `drizzle` SQL이 기준이며 적용된 마이그레이션은 수정하지 않고 후속 파일을 추가한다. 로컬 DB, 운영 DB, GitHub 저장소는 별개다.

0046/0047은 `physical_resources`(마스터 JSON·개정·정규 차량번호 유일성), `physical_reservations`(예약별 ACTIVE/REVIEW/RELEASED·불변 자원 스냅샷), `physical_holds`(예약/자원별 버퍼 포함 UTC 구간), `physical_events`(요청 키·불변 전후/결과·예약 시스템 이력)를 추가한다. 조회는 작업 유형으로 마스터/예약 이력을 구분하므로 두 종류의 원시 ID가 같아도 혼합하지 않는다. 예약 변경/종료 트리거와0047의 교정된 JSON expression 인덱스는 실제 SQLite/D1 검증 대상이다. [스키마·운영·제한](physical-resources.md).

0045는 `welcome_boards`(서비스별 정규 양식 JSON·단조 개정)와 `welcome_board_events`(actor/request key·개정별 불변 전후 설정)를 추가한다. 로고 참조는 기존 `site_content_refs`의 WELCOME/PUBLISHED 영역에 같은 batch로 저장하며 기존 이미지 사용 중지 검사에 참여한다. 출력물은 현재 예약/배정으로 요청마다 생성하며 예약/요금/재고·기존 확정서/인보이스 테이블은 수정하지 않는다.

## v0.46 사이트 콘텐츠

0044는 기존 업무 테이블을 변경하지 않고 `site_documents`(정규 초안·공개 JSON/각 개정·최초 발행 시 고정 식별 정보), `site_content_events`(작업자/요청 키별 불변 전후 이력), `site_assets`(용도·파일 해시·UPLOADING/READY/RETIRED 상태), `site_asset_events`(READY/사용 중지 이력), `site_content_refs`(초안/공개본·정확한 개정별 상품/페이지/이미지 참조)를 추가한다. 기존 격리 로컬 DB에 추가 적용한 후 예약838건과 판매 개정670은 유지됐다. 아래는 논리 참조이며 모든 연결이 물리 외래 키라는 뜻은 아니다.

```mermaid
erDiagram
  SITE_DOCUMENTS ||--o{ SITE_CONTENT_EVENTS : revisions
  SITE_DOCUMENTS ||--o{ SITE_CONTENT_REFS : draft_and_public_editions
  SITE_ASSETS ||--o{ SITE_ASSET_EVENTS : immutable_lifecycle
  SITE_ASSETS ||--o{ SITE_CONTENT_REFS : image_references
```

문서 복원은 새 초안을 만들고 공개 상태는 유지한다. 이미지 사용 중지는 초안과 공개 참조 모두 없어야 가능하며 불명확한 업로드 결과 때문에 저장 객체를 삭제하지 않는다. 공개 응답에는 내부 이름·메모·요청 키·R2 키를 포함하지 않는다. [거래·권한·상한·운영 순서](site-content.md).

## v0.45 제휴자와 수수료

drizzle/0043_affiliates.sql의8개 테이블은 제휴 설정/프로필/그룹, 명령별 이력, 계정/초대 해시, 익명 방문 해시와 단일 소유자 claim, 사용자 연결, 예약별 비공개 귀속, 검토, 지급/반환을 분리한다. 설정 revision과 별도의 capture_seq가 방문 순서를 보장하며 binding에 원래 만료를 보존한다. 초대·방문·실제 JT/JO/주문함 귀속을 같은 저장 거래에 연결했고 고객 예약 스냅샷에 수수료를 추가하지 않는다. affiliate_reviews의 현재 상태/버전/금액/수량·승인 원화/차이와 affiliate_payments의 원본 통화/실제 원화·저장 환율/차이·수령 계좌·증빙·정정을 기존 Agent 원장/financial_events와 같은 batch로 연결했다. 관리된 원장은 affiliate: 이벤트 출처로 일반 개별 정정·중복을 차단한다. 이 연결과 정산 목록/집계/CSV/본인 조회에는 추가 DDL이 없다. 목록은 실제 귀속/예약/최신 검토와 연결 현금을 읽고, 통화별 정수 합계를 계산하며 현재 설정/권한·본인 신원을 같은 읽기 거래에서 재검사한다. exchange_rates는38개 정산 통화를 저장하되 판매 상품 통화는9개로 유지한다. 운영 적용은 실제 호스팅 배포 결과를 따른다. 이전0000–0042는 수정하지 않았고 이번0043만 배포 전 재생성했다. [검증·현재 범위](affiliates.md).

## v0.44 쿠폰

0042의 `coupons`는 대소문자를 구분하는 유일 코드·정규 규칙·개정, `coupon_settings`는 전역 사용 스위치, `coupon_events`는 작업자/요청 키별 불변 전후 검토, `coupon_redemptions`는 실제 JT/JO 생성과 같은 거래에서 소비한 사용량과 자식별 KRW 배분을 보존한다. 정상 주문 생성당 한 번이며 취소/환급에도 삭제하거나 복원하지 않는다. 서비스 재고 복구와 별개다. 공통 판매 개정과 권한·구성·금액을 같은 거래에서 확인하며 기존 예약을 재작성하지 않는다. [전체 구조·문서·변경 정책](coupons.md).

v0.41의 `agency_pricing_state`는 검증된 그룹·멤버·업체/상품/SKU 전용·공개/미지정 정책을 한 문서에 보관한다. `agency_pricing_events`는 작업자별 요청 키/지문과 단조 개정·사유·변경 전후 정책을 보존한다. 두 원장의 저장과 `commerce_state` 증가를 한 D1 거래로 처리한다. 예약·주문은 선택된 단가·정책 조정·프로모션·환율을 당시 스냅샷에 보존하며 현재 정책 변경으로 덮어쓰지 않는다. [상세 구조·한도·검증](agency-pricing.md).

v0.42는 가격 정책 JSON의 선택적 `sales` 배열에 `{target,targetId,productId,enabled}`를 보관한다. 이전 문서의 배열 누락은 제한 없음이며 null 입력은 해당 설정 제거다. 테이블/SQL 마이그레이션은 추가하지 않고 같은 감사·판매 개정 원자 거래를 사용한다. [형식·우선순위·한도](agency-product-sales.md).

## v0.43 추가 옵션

0041의 `product_addon_models`는 내부 공급사/원가를 포함한 현재 정의, `addon_calendar`는 운영일·가격 상속·판매 중지, `addon_pool_calendar`는 독립 일자별 총량, `addon_allocations`는 예약/추가 옵션별 점유, `addon_events`는 모델/달력/IMPORT 작업의 불변 전후 원본을 보존한다. `all_stock_allocations` 뷰는 기존 점유와 추가 옵션 점유를 UNION ALL로 합친다. 기존 테이블/예약을 재작성하지 않는다. 기존 예약의 모델 개정은 원가 조회의 당시 원본이며 공개 스냅샷에는 원가를 포함하지 않는다. [전체 계약](addons.md).

```mermaid
erDiagram
  PRODUCTS ||--o| PRODUCT_ADDON_MODELS : current_definition
  PRODUCTS ||--o{ ADDON_CALENDAR : operating_dates
  PRODUCTS ||--o{ ADDON_POOL_CALENDAR : independent_daily_stock
  PRODUCTS ||--o{ ADDON_EVENTS : immutable_revisions
  BOOKINGS ||--o{ ADDON_ALLOCATIONS : selected_stock
```

논리 관계를 표시한 구성도이며 모든 선이 SQL 외래키 선언을 의미하지는 않는다. 기존 점유와 추가 옵션 점유는 통합 뷰를 통해 같은 활성 예약/시간 경계로 조회한다.

## v0.39 공급사 패키지 연결과 확보

0037의 `booking_supplier_ticket_states`는 예약별 현재 개정·연결 예약 버전·템플릿·HELD/ISSUED/REVIEW/NONE·고정 binding/itemIds·현재 allocation ID를 보존한다. `supplier_ticket_holds.item_id`는 유일하며 일반 FREE 원본의 중복 배정을 막는다. 원본 코드나 과거 allocation 문서를 수정하지 않는다. 0038은 `amendment_quotes.supplier_ticket_revision`의 초기값0을 추가해 회수·재확보 ABA를 차단한다. 기존 예약·견적 값은 보존하고 확보를 만들어 넣지 않는다.

```mermaid
erDiagram
  BOOKINGS ||--o| BOOKING_SUPPLIER_TICKET_STATES : current_binding_revision
  BOOKINGS ||--o{ SUPPLIER_TICKET_HOLDS : unexposed_claim
  SUPPLIER_TICKET_ITEMS ||--o| SUPPLIER_TICKET_HOLDS : unique_item_claim
  SUPPLIER_TICKET_TEMPLATES ||--o{ BOOKING_SUPPLIER_TICKET_STATES : policy_source
  SUPPLIER_TICKET_ALLOCATIONS ||--o| BOOKING_SUPPLIER_TICKET_STATES : current_immutable_issuance
```

입고 배치 문서의 source는 매입 당시 공급사 상품·공급사·SKU·상품 코드다. 기존 source 누락은 감독자 근거로 한 번만 확인한다. [상태·거래·현재 연결](supplier-package-automation.md).

## v0.37 선언 모델

```mermaid
erDiagram
  BOOKINGS ||--o| BOOKING_TICKET_STATES : independent_revision
  BOOKINGS ||--o{ TICKET_SETS : immutable_editions
  TICKET_SETS ||--o{ TICKET_CODES : random_group_or_traveler_codes
  TICKET_SETS ||--o{ TICKET_DOCUMENTS : locale_pdf_variants
  TICKET_CODES ||--o{ TICKET_EVENTS : redeem_or_reverse
  TICKET_CODES ||--o{ TICKET_LOOKUPS : search_or_scan
  BOOKINGS ||--o{ AMENDMENT_QUOTES : reviewed_ticket_revision
```

예약별 현재 검표 개정/집계, 불변 발행 차수, 카테고리별 코드/사용 수량, 불변 발행·검표·정정 이력, 별도 조회 이력, 차수·언어별 PDF lease/해시를 저장한다. 이전 코드는 덮어쓰지 않고 VOID로 보존한다. amendment_quotes.ticket_revision은 기존 행에 0으로 추가된다. 0035는 ticket_events와 ticket_lookups의 code_id/created_at 인덱스다. [상세](package-tickets.md).


v0.35의 `booking_fulfillments`는 예약별 이용 결과 현재 상태·독립 개정·참조 예약 버전·실제 시각·공개 안내·내부 근거를 저장한다. `booking_fulfillment_events`는 이전/이후 값·처리자·사유·멱등 키를 보존한다. 이용 결과 기록은 예약 상태/버전·재고·청구·PDF를 변경하지 않는다. `amendment_quotes.fulfillment_revision`은 견적 시점의 이용 기록 개정을 고정하므로 결과 기록 후 되돌린 경우에도 이전 변경 견적을 재사용할 수 없다. [상세 계약](booking-fulfillment.md).

```mermaid
erDiagram
  BOOKINGS ||--o| BOOKING_FULFILLMENTS : independent_service_outcome
  BOOKINGS ||--o{ BOOKING_FULFILLMENT_EVENTS : immutable_outcome_history
  BOOKINGS ||--o| BOOKING_WORKFLOWS : internal_current_work
  BOOKINGS ||--o{ BOOKING_WORKFLOW_EVENTS : immutable_revision_audit
  PURCHASE_ORDERS ||--o{ SUPPLIER_VOUCHERS : immutable_service_editions
  BOOKINGS ||--o{ AGENT_VOUCHERS : localized_service_editions
  BOOKINGS ||--o{ FINANCIAL_FILES : target_scoped_evidence
  FINANCIAL_FILES ||--o{ FINANCIAL_FILE_LINKS : immutable_reference
  BILLING_RECORDS ||--o{ FINANCIAL_EVENTS : manual_status_history
  BOOKINGS ||--o{ PURCHASE_ORDERS : procures
  PURCHASE_ORDERS ||--o{ SUPPLIER_PAYMENTS : records_external
  BOOKINGS ||--o| BOOKING_COST_REVIEWS : complete_cost_review
  CARTS ||--o{ CART_MUTATIONS : owner_scoped_receipts
  ORDER_QUOTES ||--o| ORDERS : submitted_once
  ORDERS ||--|{ ORDER_ITEMS : contains
  BOOKINGS ||--o| ORDER_ITEMS : explicit_line
  BOOKINGS ||--o{ CHANGE_REQUESTS : requests
  CHANGE_REQUESTS ||--|{ CHANGE_EVENTS : versioned_consent
  BOOKINGS ||--o| BOOKING_ORIGINALS : first_submission
  BOOKINGS ||--o{ AMENDMENT_QUOTES : previews
  AMENDMENT_QUOTES ||--o| BOOKING_AMENDMENTS : applies_once
  BOOKINGS ||--o{ BOOKING_AMENDMENTS : revisions
  BOOKINGS ||--o{ DOCUMENT_ARCHIVES : prior_editions
  BOOKINGS ||--o| BOOKING_ASSIGNMENTS : operates
  DISPATCH_OPERATIONS ||--|{ DISPATCH_EVENTS : audits
  DISPATCH_DAYNOTES ||--o{ DISPATCH_EVENTS : revisions
  SUPPLIERS ||--o{ BOOKING_ASSIGNMENTS : referenced_by
  SUPPLIERS ||--o{ SUPPLIER_RESOURCES : contains
  SUPPLIERS ||--o{ SUPPLIER_EVENTS : audits
  SUPPLIER_RESOURCES ||--o{ SUPPLIER_RESOURCE_LINKS : maps
  PRODUCTS ||--o{ SUPPLIER_RESOURCE_LINKS : referenced_by
  STAFF_ROLES ||--o{ STAFF_ACCOUNTS : authorizes
  STAFF_ACCOUNTS ||--o{ STAFF_EVENTS : audits
  PARTNER_AGENCIES ||--|{ PARTNER_ACCOUNTS : contains
  PARTNER_AGENCIES ||--o{ PARTNER_EVENTS : records
  PARTNER_AGENCIES ||--o{ BOOKINGS : owns
  PARTNER_ACCOUNTS ||--o{ QUOTES : creates
  PARTNER_ACCOUNTS ||--o{ BOOKINGS : submits
  QUOTES ||--o| BOOKINGS : accepted_as
  PRODUCTS ||--o{ BOOKINGS : snapshots
  BOOKINGS ||--o{ CANCELLATION_REQUESTS : requests
  CANCELLATION_REQUESTS ||--o{ CANCELLATION_EVENTS : audits
  BOOKINGS ||--o{ BOOKING_STATUS_EVENTS : changes
  BOOKINGS ||--o| BOOKING_DOCUMENTS : issues
  BOOKINGS ||--o{ BOOKING_EMAILS : sends
  BOOKINGS ||--o{ SETTLEMENT_ENTRIES : records
  BOOKINGS ||--o{ STOCK_ALLOCATIONS : reserves
  PRODUCTS ||--o{ PRODUCT_TRANSLATIONS : translates
  PRODUCTS ||--o{ PRODUCT_MEDIA : displays
  PRODUCTS ||--o{ PRODUCT_CALENDAR : prices_and_stock
  PRODUCTS ||--o| SELLING_MODELS : configures
  SELLING_MODELS ||--o{ OPTION_CALENDAR : schedules
  SELLING_MODELS ||--o{ POOL_CALENDAR : shares
  MIGRATION_JOBS ||--o{ MIGRATION_REFERENCES : maps
  MIGRATION_JOBS ||--o{ MIGRATION_ASSETS : preserves
  MIGRATION_REFERENCES }o--|| PRODUCTS : identifies
```

위 관계는 논리적인 업무 관계이며 모두 SQL 외래 키로 선언한 것은 아니다. 업무 API와 조건부 트랜잭션에서 무결성을 검사한다.

| 테이블 | 주요 내용·무결성 |
| --- | --- |
| purchase_orders | 예약/공급사/SKU, 합의 상태/revision/예약 버전, 원통화·원가·채무·고정 환율 원화, 지급 예정일, 불변 이전 감사와 현재 스냅샷 |
| purchase_events | 실행자/요청 키 고유, PURCHASE/BOOKING 대상별 revision 고유, 작업/사유/전후/재시도 결과 |
| supplier_payments | 발주별9분류/지급·수령 방향/처리 경로/원통화 최소단위·실제 정산 원화액/증빙 참조/처리일/사유 있는 무효 표시 |
| booking_cost_reviews | 예약별 현재 버전, 발주 원가 벡터, 검토 revision·사유·실행자·시각 |
| carts | owner_id PK, 짧은 선택/입력 JSON, 단조 revision, 만료/갱신 시각, 제거 사유, 최근 접수 참조 |
| cart_mutations | owner+request_key 고유, 입력 지문/작업/결과, 최근200개 영수증 |
| staff_roles | 역할명·설명·권한 목록·ACTIVE/INACTIVE·CAS revision. 필요한 조회 권한 검증 |
| staff_accounts | 로그인 subject·이메일 고유·역할·INVITED/ACTIVE/SUSPENDED·초대 해시/만료·버전·중복 요청 키 |
| staff_events | 직원·역할 변경/초대/수락 이력. 실행자와 대상의 조건 검사를 통과한 변경만 기록 |
| mutation_guards | CHECK(valid=1) 트랜잭션 권한 단언. 성공하면 같은 batch에서 제거, 실패하면 전체 롤백 |
| partner_agencies | 업체·신청자·국가·상태·사유·버전. 신청자 ID와 업체 코드 고유 |
| partner_accounts | MASTER/SUB·플랫폼 사용자 ID·이메일·고유 계정 코드·활성 상태·초대 해시/기한. 업체/slot 고유 |
| partner_events | 가입·승인·중지 이력 |
| quotes | 소유자·업체/계정·상품/가격 스냅샷·10분 기한 |
| bookings | 예약번호·소유자·업체/계정·원래 견적·금액·상태 버전·연락처·선택/입력 스키마/답변 스냅샷. owner/요청 키 및 quote 고유 |
| booking_status_events | 예약/버전·예약/요청 키 고유. 상태 변경과 같은 batch |
| booking_documents | 예약당 작업 1개·확정 버전·문서 ID·발행사/예약 스냅샷·R2 키·SHA256·생성 lease |
| booking_emails | 문서 발송 요청·수신자·본문·작업 lease·SENT/FAILED/UNKNOWN. 예약/요청 키 및 순번 고유 |
| document_settings | 새 문서의 발행사 정보·수정 버전 |
| settlement_entries | 입금/환급·KRW 금액·처리일·방법·참조·메모·요청 fingerprint·정정 이력 |
| product_translations | 상품/언어 고유·원문 해시·텍스트 필드·초안/검토 상태·수정 버전 |
| products | 정규화한 상품 콘텐츠 JSON·수정 버전 |
| product_media | R2 미디어·형식·설명·순서·공개 상태 |
| product_calendar | 기본 상품의 일자 요금·총 재고·Black-out |
| selling_models | 상품별 패키지·옵션·재고 그룹·시간대·옵션별 예약 규칙·입력 스키마 JSON |
| pool_calendar | 공유 그룹의 일자 총량·Black-out |
| option_calendar | 옵션/날짜/시간별 요금·판매 한도·Black-out |
| stock_allocations | 예약 당시 그룹·차감량·시간 구간. 취소 후에도 기록 유지 |
| promotions | 정률/정액·대상·기간·요일·사용 여부 |
| exchange_rates | 외화 1단위당 KRW·유효기간·출처 |
| commerce_state | 전역 판매 조건 버전 |
| commerce_audit | 상품·판매 조건·미디어 변경 이력 |
| inquiries | 담당자 문의·요청 키·상태 |
| chat_limits | 챗봇·번역 API 요청 제한 |
| migration_jobs | 원본/계획 R2 키·계획 해시·검증 요약·상태·처리자·판매 버전·등록/되돌림 시각 |
| migration_references | source/entity/external key 고유·내부 대상 ID·이전 배치 |
| migration_assets | GALLERY/RICH_TEXT 위치를 구분하는 placement· 미디어 원본 URL·종류·설명·순서·PENDING 상태. 실제 미디어 저장과 구분 |

`agency_id`와 `agent_account_id`는 기존 예약을 위해 nullable로 추가했다. 업체 승인·초대 수락 시 해당 로그인 ID의 기존 미연결 예약만 업체에 연결한다. 다른 업체의 예약을 이전하지 않는다. 조회 시 미연결 기존 예약은 본인 소유 범위만 허용한다.

인덱스는 업체/서비스일/상태, 소유자/생성일, 재고 그룹/일자/시간, 정산 예약/유효 여부, 번역 상품/언어를 포함한다. 가격은 소수 단위 계산 후 확정 KRW 정수로 보존한다. 민감한 토큰·원장·DB 파일은 Git에 저장하지 않는다.

취소 승인 시 원 total과 스냅샷은 유지하고 별도 cancellation_fee에 동의된 KRW 금액을 보존한다. cancellation_requests의 부분 고유 인덱스가 예약별 열린 요청 하나를 보장한다. 기준 예약 버전과 개정 번호는 동의 이후 조건 변경·경합을 막는다. 상세는 [취소 요청 계약](cancellations.md)에 있다.

미디어 이전은 migration_assets의 revision/lease/error·sha256/bytes/mime/method·verified_at/linked_revision으로 진행 상태를 보존한다. migration_jobs.assets_finalized_at은 배치 전체 파일의 연결 완료 시각이다. product_media.placement는 갤러리/본문 전용 파일을 구분하며 파일 접근 권한은 같은 상품 공개 상태를 따른다.

## 공급사 · v0.18

`suppliers`는 고정 코드·명칭·계약명·통화·위치·연락처 JSON·메모·상태·개정을, `supplier_resources`는 공급사 상품과 외부 SKU·상품 코드·상태·개정을 보존한다. `supplier_resource_links`의 resource/product/option 조합은 유일하며 빈 option은 기본 상품이다. `supplier_events`는 실행자/요청 키 유일성·제출 지문·사유·전후 JSON을 기록한다. FK 선언 대신 같은 트랜잭션에서 부모·카탈로그·개정을 확인하며 기존 연결이 상품 변경 후 무효가 되면 조회 시 재검토 표시한다. 차량/기사 자원 모델이나 실제 매입 원장이 아니다.

## 운영 배정 · v0.19

booking_assignments는 예약당 현재 배정/개정·정규화 정보·공급사/상품 ID를 저장한다. dispatch_operations의 actor/request_key는 유일하고 결과 JSON을 재현한다. dispatch_events의 kind/target_id/revision은 유일하며 BOOKING/DAY 변경 사유와 전후 정보를 보존한다. 예약 종료 이벤트는 예약 상태 이벤트 ID를 operation_id로 참조하는 시스템 이벤트다(별도 dispatch_operations 행은 없으므로 ER 선은 논리 관계이며 물리 FK가 아니다). dispatch_daynotes는 날짜별 최대 200자 메모와 개정을 저장한다. 기사/차량 물리 가용성과 재고 할당 테이블은 아니다.

## 변경/문서 버전 · v0.20

booking_originals는 최초 변경 시 원접수 행을 비공개로 보존하고, 최초 접수 재전송의 입력/여행자 스키마 검증에만 사용한다. amendment_quotes는 기준 예약 버전·판매/배정 개정·새 스냅샷/연락·만료를, booking_amendments는 견적 ID 유일성·실행자/요청 키 유일성·기준 이후 버전·전후 JSON·차액을 기록한다. booking_status_events에 operation과 amendment_id, booking_documents에 edition을 추가했다. document_archives는 이전 레코드·R2 키/해시를 보존하고 같은 예약/차수는 유일하다. 이력 API는 raw 원본/지문/소유자 키 대신 업무 차이만 반환한다.

## 변경 요청 · v0.21

change_requests는 최초 요청 조건·예약 기준 버전·현재 제안·조건 해시·유효기간·동의 입력을 저장한다. 열린 요청은 예약당 하나이고 생성 키는 사용자별 유일하다. change_events는 요청별 버전/키가 유일하며 각 제안의 당시 내용·동의 작업·최종 amendmentId를 기록한다. 0018_sad_bloodaxe.sql은 두 테이블과 조회/유일 인덱스를 추가한다.

## 여러 항목 주문 · v0.22

order_quotes는 소유자·업체/계정·개정·만료와 항목별 원본 견적을 보존한다. orders는 JO 참조·소유자/업체·원본 합계·공통 연락처·소유자별 중복 키/견적 유일성을 저장한다. order_items는 주문 내 position/line key와 유일한 자식 booking ID를 연결한다. 주문 상태/현재합계/청구/수납은 자식에서 파생하고 이중 원장을 만들지 않는다. 0019_bored_starjammers.sql에 3개 테이블과 유일/조회 인덱스를 추가했다.

## 주문 전체 작업과 통합 문서 · v0.23

0020_needy_trauma.sql은 order_operations(actor+request_key 유일, 검토 지문/작업/사유/전 항목 버전/result), order_documents(order_id 현재 행, 내용 지문/차수/발행사·주문 스냅샷/허용 문서 종류/lease/해시/불변 R2 키), order_document_archives(대체된 행 전체·차수 유일)를 추가한다. 자식 예약·기존 수납 원장이 업무/금액의 원본이며 부모 합계나 R2에 이중 수납 원장을 만들지 않는다. 글꼴 캐시는 D1 업무 테이블을 추가하지 않는다.

## 개인 장바구니 · v0.24

0021_productive_mimic.sql은 carts/cart_mutations 두 테이블을 추가한다. 장바구니는 업체 공유 관계가 아니라 인증 subject 소유다. 미접수 개인 입력은 다른 Master/Sub에게 공개하지 않는다. 최초 읽기는 행을 만들지 않으며 실제 변경 때 초기화한다. cart_mutations는 금융/예약 감사 원장이 아닌 제한된 변경 영수증이다. 만료·비우기·접수 후 개인정보 초안을 제거하고 revision을 증가시켜 과거 클라이언트 요청을 거절한다. 최근 접수는 주문/견적 ID·참조·시각만 보존해 응답 유실을 복구한다. 운영 테이블 수는 마이그레이션과 실제 쿼리로 대사해야 하며 일부 관리 API의 첫50행 목록을 전체 개수로 해석하지 않는다.

0022_wet_maddog.sql은 공급사 발주·거래 원장·감사·예약 전체 원가 검토의4테이블을 추가한다. 기존 고객 예약/재고/수납 테이블과 마이그레이션은 변경하지 않는다. 실제 계정 잔액이나 은행 송금 원장을 자동 생성하는 테이블은 아니다.

## 증빙·수동 정산·공급사 바우처 · v0.26

0023_strong_sebastian_shaw.sql은5테이블을 추가하고 settlement_entries/supplier_payments에 attachment_ids·occurred_at·payment_timezone을 추가한다. financial_files는 대상 종류/ID·예약 ID·불변 R2키/해시/크기·업로드 요청 키·개정/은퇴 상태를, financial_file_links는 파일/참조 종류/이벤트의 유일 연결을 보존한다. billing_records는 대상별 수동 상태·현재 재무 스냅샷·메모/증빙을 저장하고 financial_events는 실행자/요청 키 유일성과 사유·전후/결과를 보존한다. supplier_vouchers는 발주/지문 유일성·차수 유일성·표시 variant·원본 스냅샷·lease·불변 바이트 해시를 저장한다. 수동 선언/증빙 링크는 별도 입출금 금액을 만들지 않는다. [계약](financial-evidence.md).

## 고객 Agent 바우처 · v0.27

0024_many_jigsaw.sql은 agent_vouchers를 추가한다. 예약+fingerprint와 예약+edition이 유일하며 언어/variant·원본 스냅샷·표시/발행사 presentation·상태/개정/lease·R2키/바이트/해시를 저장한다. 생성 request의 actor+request_key 유일성/사유는 기존 financial_events의 agent-voucher-request 이력에 기록하되 수납·지급·청구 금액은 변경하지 않는다. [저장·권한·서비스 자격](agent-vouchers.md).

## Agent 재무 원장 · v0.28

0025_chief_whiplash.sql은 agent_financial_entries(예약·당시 버전·분류·명시적 회계 영향·KRW·공개 사유/내부 메모·상대방·시각·증빙·수납 연결·원본 보존 정정)와 agent_financial_reviews(예약 현재 버전의 기존 조정 검토)를 추가한다. settlement_entries.journal_id는 분류된 현금 기록의 연결이며 독립 정정을 막는다. financial_events가 actor+requestKey의 불변 기록/검토/정정 이력을 보존한다. booking.total, 원본 인보이스와 재고는 변경하지 않는다. [회계 영향·상태 계약](agent-finance.md).

## 주문 Agent 배분 · v0.29

0026_foamy_screwball.sql은 agent_financial_batches와 agent_financial_entries의 batch_id/source_currency/source_minor/fx_micros/converted_krw·배분 조회 index를 추가한다. 기존 KRW 기록의 원본/환산 값을 amount로 채우되 원래 값·정정 이력을 보존한다. 부모/자식별 financial_events 및 기존 수납 연결과 함께 원자 저장하며 배분 상태는 유효 자식에서 파생한다. [저장 계약](order-agent-finance.md).

## 청구 조정 문서 · v0.30

`financial_notes`는 예약/주문별 순번·유일 이벤트·공개 원문/발행사·서명 금액·PDF lease/hash를 보존한다. `financial_note_items`는 원본 재무 entry의 유일 대응과 JT 버전을 연결한다. `financial_note_invoice_links`는 실제 발행 인보이스 파일의 불변 참조다. 예약 기본 청구 변경은 같은 booking transaction의 trigger로 초안을 생성한다. 기존 원장은 소급 변경하지 않는다. [동작·한계](financial-notes.md).

## 상품 분류 · v0.31

`catalog_taxonomy`는 검증한6단계 정의/경로를 저장한다. `catalog_tag_links`는 상품/패키지/태그의 유일 연결이며 `booking_classifications`는 예약ID/버전의 불변 운영 분류다. INSERT 및 예약 버전 trigger가 생성/복사하고 상품·패키지 변경 시에만 새 현재 분류를 캡처한다. 기존 예약은 소급 생성하지 않는다. 제품JSON의 sortOrder는 순서를 고정한다. [모델·이전·권한](catalog-organization.md).

## 예약 운영 업무 · v0.32

`booking_workflows`는 예약PK·현재 차수·OP subject·업무 상태·기한·검토한 예약 버전·JSON·수정자/시각이다. `booking_workflow_events`는 처리자/요청 키 고유·예약/차수 고유이며 원본/수정 문서·사유·당시 예약 버전을 보존한다. 기존 예약에는 임의의 업무/이력을 생성하지 않는다. 예약 버전 변화의 재검토·미처리 표시는 원본 업무를 덮어쓰지 않는 파생 상태다. [권한·보관·충돌](booking-workflow.md).


## 통계 읽기 모델 · v0.33

새 테이블·마이그레이션은 추가하지 않는다(76개/0000~0029). `bookings` 현재 서비스 날짜/상태/인원/스냅샷, `order_items`의 유일한 booking_id→JO 관계, `booking_classifications`의 현재 예약 버전만 읽는다. 그룹/태그 JSON은 EXISTS 조건으로 사용해 연결 수에 의한 행 증식을 피한다. 일자/상품/전체를 같은 D1 batch에서 집계하며 주문 수의 비가산성과 수량/연령/분류 미기록을 명시한다. [상세 계약](traveler-statistics.md).


0030은 bookings의 `booking_service_status(service_date,status)`, `booking_created_status(created_at,status)` 인덱스만 추가한다.31개 마이그레이션/76개 테이블이며 재무 통계용 복제 원장·역사 snapshot을 만들지 않는다. [현재 원장 집계 계약](financial-statistics.md).

## v0.36 내보내기 저장 모델

`export_templates`는 현재 양식·정책, `export_template_versions`는 불변 개정·변경 사유·처리자·멱등 요청을 저장한다. `booking_exports`는 생성자·양식 버전·고정 조건·R2 snapshot 해시·상태·lease·시도 수·출력 해시·30일 접근 만료를 저장한다. `booking_export_events`는 생성/실패/다운로드 시작 이력이다. 예약·재고·원장을 변경하지 않으며 접수 데이터와 결과는 비공개R2에 저장한다. [계약](booking-exports.md).

## v0.38 공급사 티켓 모델

```mermaid
erDiagram
  SUPPLIERS ||--o{ SUPPLIER_RESOURCES : provides
  SUPPLIER_RESOURCES ||--o{ SUPPLIER_TICKET_TEMPLATES : inventory_unit
  SUPPLIER_TICKET_TEMPLATES ||--o{ SUPPLIER_TICKET_BATCHES : intake
  SUPPLIER_TICKET_BATCHES ||--o{ SUPPLIER_TICKET_ITEMS : original_codes
  SUPPLIER_TICKET_TEMPLATES ||--o{ SUPPLIER_TICKET_ALLOCATIONS : history
  BOOKINGS ||--o{ SUPPLIER_TICKET_ALLOCATIONS : versioned_assignment
  SUPPLIER_TICKET_ALLOCATIONS ||--o{ SUPPLIER_TICKET_ITEMS : current_assignment
  SUPPLIER_TICKET_TEMPLATES ||--o{ SUPPLIER_TICKET_EVENTS : immutable_audit
```

0036은 위5개 supplier_ticket 테이블과 공급사별 코드 해시/활성 배정 유일 제약을 추가한다. 배정의 불변 itemIds가 과거 이력을 보존하고, 현재 item allocation_id는 배정 중인 관계만 나타낸다. 회수 시 행을 삭제하지 않는다. [상태·정책](supplier-tickets.md).


v0.40 주문별 공급사 원본 파일: [운영·데이터·권한·API·검증 계약](supplier-order-files.md). PER_ORDER 패키지, 원본 업로드와 인원 검토 후 불변 차수 발행, 동일 어드민/파트너 다운로드, 변경·취소/공급사 개정 시 재검토, 예약 변경/부모 주문의 단조 개정 토큰을 연결했다. 실제 공급사 입장·취소·메일·매입 자동 연결과 원본 거래 동등성은 별도 검증 범위다.
