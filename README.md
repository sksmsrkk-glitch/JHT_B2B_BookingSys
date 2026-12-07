# JHT B2B Booking System

정호여행사의 공개 상품·여행사 가입/승인·예약 접수·어드민 운영·문서·정산을 같은 데이터로 연결하는 여행 플랫폼이다.

v0.112.0은 재무 통계 안에 [기간별 수납·지급 내역](docs/cash-movements.md)을 추가한다. 실제 거래/시스템 기록 시각·미상 시각·고객/공급사/기타 현금·무효 기록을 분리하고 6개 언어 CSV와 권한 검증을 제공한다. 공급사 외부 계정 잔액은 현금 합계와 별도다. [릴리스](docs/releases/v0.112.0.md).

v0.111.2는 어드민을 흰색 바탕·검정 글자와 선택 영역 하이라이트로 보완한다. [가독성 보완](docs/releases/v0.111.2.md).

v0.111.1은 원본 유형 매핑 재시도의 현재 권한까지 다시 검사한다. [재시도 권한 보완](docs/releases/v0.111.1.md).

v0.111.0은 기존 49개 화면을 11개 업무 그룹으로 묶고, 원본 코드 기반 153개 상품 유형 매핑과 접수 당시 유형별 예약·내보내기를 연결한다. [메뉴·매핑 사용법](docs/admin-workflow-types.md) · [릴리스](docs/releases/v0.111.0.md). 실제 153개 상품·341개 패키지·454개 원본 SKU·이미지는 초안 이전을 마쳤다. 판매 공개·내용 재분류와 외부 연동/운영 수용은 별도이며 전체98%는 미완료다. 아래 이전 릴리스의 이전 전/연기 설명은 당시 기록이다.
v0.106.0은 [대규모 상품 목록 성능](docs/catalog-performance.md)과 [여러 이전 배치의 역순 복구](docs/migration-153-readiness.md)를 보완한다. 같은 최종 빌드의 고유 본문1,530개·첫 상품5개 검토 번역 일본어 C5 p95는 4.036초에서 1.850초로 줄었다.7,650개 전체 검토 번역의 최종 일본어 C5 p95는 2.666초이며6개 언어 모두3초 개발 목표 이내다. 합성153개/1,530개의 카탈로그·견적/예약/목록·PDF714개 측정과 별도 밀집6언어126개 측정을 통과했다.200개 합성 승인 업체는30초/API 행동 간격·분당3예약·120초 상승/120초 유지에서 1375개 요청·12개 확정/PDF·프론트/어드민 인보이스12쌍·재고 복구를 통과했다. 실제 최대 동시 HTTP는 9개다. 로컬 첫 관찰과 워밍 후 p50/p95이며 실제 호스팅 콜드 시작·비용·SLA 수용은 아니다. v0.106.0 검수 당시 실제 상품 이전은0개였으며 이후 실제 이전은 위의 최신 기록을 따른다. [릴리스](docs/releases/v0.106.0.md). 현재 Aside 공개 목록6언어를 후속 별도 런타임에서 확인했으며 전체 화면·운영 권한 UAT와 구분한다.

v0.105.0은 [작업 상태 모니터](docs/job-monitor.md)와 합성 데이터 예약·PDF 성능 검수를 추가한다. 실패·기한 만료·결과 불명 기록을 모아 권한별 상세로 연결한다. [필요한 외부 문서·계정](docs/external-integration-readiness.md) · [릴리스](docs/releases/v0.105.0.md). 실제153개 이전은 사이트 완성 후 수행한다. [200 가상 사용자·분당3건 예약 검수](docs/partner-capacity-validation.md)는1,375개 요청·12개 예약/PDF·재고 복구를 통과했다. 로컬 행동 간격30초의 HTTP 시나리오이며 운영 수용 보장은 아니다.

v0.104.0은 [재무 패널6언어](docs/financial-localization.md)를 보완한다. 증빙·원장·외화·주문 배분·수동 정산과 오류 안내를 번역하면서 금융 코드·원문·파일·금액·요청 키를 유지한다. [릴리스](docs/releases/v0.104.0.md).

이전 v0.105.0 최종 검수: 최종 R4는 새72 SQL·183개 업무 테이블 격리 DB와 동일 api-off Worker에서 허용289/등록290개 검사군을 처음부터 연속 통과했다(1243.106초). 입력2743개 SHA-256 96f9af71a0d934dbda8bcaacdb4e7ee21b312486bab3375057df4aa9f9fd6559가 전후 동일하다. 같은 Worker에서 실제 Aside8개 조합(6개 언어·데스크톱/모바일·조회 전용 직원·파트너의 모니터 진입 제한)을 확인했다. 각 언어별 달력의 국가 기준·신정과 토요일의 빨강 표시·한글 잔존/컨테이너 넘침을 검수했고 원래 브라우저 탭을 복구했다. 메일 설정16개 검사가 있는1개 검사군은 이전 거절에 따라 제외했다.

v0.103.0은 [정산 응답 권한과 저장 결과 복구](docs/settlement-read-authority.md)를 보완한다. 조회 도중 역할이 바뀌면 기존 범위의 목록·합계·상세·CSV를 반환하지 않으며, 저장 후 재조회 실패는 새 입금으로 제출하지 않는다. [릴리스](docs/releases/v0.103.0.md).

이전 v0.104.0 최종 격리 회귀는 등록287개 중 허용286개 검사군을 연속 통과했다. 같은 서버에서 재무 화면6개 언어와 조회 전용 직원·업체 파트너8개 조합을 확인했다. 별도로 전체150개 화면 컴포넌트의 번역을 거치지 않는 한글 본문·주요 정적 접근성 문구가0개이며, 추가 관리 화면12개 상태×6개 언어73검사를 통과했다. 담당자 입력 원문은 보존한다. 메일 설정16개 검사·전체 픽셀 수용·운영 역할 UAT는 제외한다.

명시적 수용 기록은12개이며 전체98%는 미완료다. [가입·상품 선택·예약·재고·문서9개 계약 검수](docs/acceptance/core-booking-journey.md). 상담의 과거 예약 검색·현재 권한 문제는 v0.100.0에서 수정하며, AGENT-03의 공식 수용은 별도 검수 전까지 보류한다.


- [운영 사이트](https://jungho-partner-desk.sksmsrkk.chatgpt.site) · [어드민](https://jungho-partner-desk.sksmsrkk.chatgpt.site/admin)
- [시스템 구성도](docs/architecture.md) · [데이터 모델](docs/data-model.md) · [API](docs/api.md) · [운영 사용법](docs/operations.md)
- 애플리케이션 **v0.111.2**의 구현·검증과 배포 근거는 [최신 릴리스](docs/releases/v0.111.2.md)를 따른다.

[상품 삭제·초안 복구](docs/product-lifecycle.md): 상품 관리에서 예약 보존 내용을 검토하고 사유를 기록한다. 삭제됨 필터로 찾은 뒤 초안으로 복구하며 별도로 공개한다.

전체98% 목표는 미완료다. [110개 관찰 계약](docs/bookingmeta-parity.json)의 원래 조건과 보안·재고·금액·이전·성능·복구·다국어 게이트를 함께 충족해야 한다. 내부 구현, 실제 로컬 검증, 운영 배포, 원본/제공자 거래 수용을 구분한다. 테스트 수를 기능 완료율로 환산하지 않는다.

[과거 예약 상담과 현재 권한](docs/support-booking-scope.md) · [공식 OpenAPI 추가 조사](docs/source-research-v0100.md)

v0.102.0의 최종 격리 회귀는 등록280개 중 허용279개 검사군을 연속 통과했고, 같은 서버의 실제8개 상품 삭제·복구 화면 조합도 확인했다. 메일 설정이 필요한16개 검사는 이전 거절에 따라 제외했고 설정을 재시도하지 않았다. 스크린샷 CDP 캡처는 시간 초과로 픽셀 검수에 포함하지 않았다. 실제 외부 API·AI/메일 연결, 전체 운영 역할 검수와98% 수용은 별도다.

## 공통 예약 흐름

```mermaid
flowchart LR
  Public[공개 상품·다국어 상세] --> Apply[로그인·업체 신청]
  Apply --> Approve[JHT 승인·최초 Master 활성화]
  Approve --> Team[Sub 최대20개 초대·관리]
  Approve --> Select[상품·패키지·옵션·날짜·시간·승객 선택]
  Team --> Select
  Select --> Quote[서버 요금·환율·약관·입력·재고 검증]
  Quote --> Book[견적/중복키로 예약 접수·재고 점유]
  Book --> Admin[어드민의 동일 예약번호·선택·금액]
  Admin --> Confirm[확정·PDF 자동 발급]
  Admin --> Close[반려·취소 검토·자기 재고 해제]
  Confirm --> Finance[권한별 동일 문서·정산 원장]
```

Master는 소속 업체 전체 예약을 보고 Sub는 본인 예약만 본다. 이 범위는 상세·PDF·정산·CSV·상담에도 적용한다. 업체/계정이 중지되면 서버가 새 요청을 차단한다. 브라우저가 보낸 역할·소속·가격은 권한이나 청구 금액의 근거가 아니다.

견적 유효시간은 최대10분이며 마감·쿠폰 조건에 따라 더 짧아질 수 있다. 접수 당시의 상품·가격·환율·약관·선택·입력을 보존한다. 언어 변경과 이후 상품 수정은 원래 예약 금액과 조건을 덮어쓰지 않는다.

## 구현 영역과 상세 계약

다음은 내부 구현의 범위다. 모든 원본 기능이나 실제 외부 제공자 연동을 수용했다는 목록이 아니다.

| 영역 | 주요 동작 | 상세 문서 |
| --- | --- | --- |
| 상품 | 초안/공개·분류·검색·정렬·POI·일정·서식 본문·이미지/영상·복제·검토 번역 | [상품 내용](docs/acceptance/prod-03-product-information.md), [검색](docs/catalog-discovery.md), [순서 편집](docs/content-order.md) |
| 패키지·요금 | 복수 패키지/SKU,7종 승객 분류·연령, 옵션/일자/요일/시간 요금과 한도·black-out | [승객 요금](docs/fare-categories.md), [서비스 상세](docs/package-service-details.md), [픽업](docs/package-pickup.md) |
| 재고 | DAY/겹치는 TIME 공유, 패키지 간 점유, 병렬 접수·동일 요청·반려/취소 해제 | [판매/재고](docs/product-settings.md), [물리 자원](docs/physical-resources.md) |
| 업체·직원 | 가입 검토, Master/Sub20개·초대 만료/재생성/중지, 역할별 기능 권한·지원 접근 | [업체 권한](docs/partner-account-boundaries.md), [직원](docs/staff-permissions.md), [외부 역할](docs/external-access.md) |
| 예약·주문 | 단건/장바구니 주문, 검색·상세·운영 업무, 변경/취소 요청·동의·개정, 완료/No Show | [상세·운영](docs/booking-detail-operations.md), [취소 규칙](docs/cancellation-policy.md), [취소 검토](docs/cancellation-operation-review.md) |
| 문서 | 확정서·인보이스·Agent/Supplier 바우처·조정 문서, 저장 원본/버전·권한별 다운로드 | [바우처](docs/agent-vouchers.md), [템플릿](docs/voucher-templates.md), [원장](docs/agent-finance.md) |
| 현장 운영 | 자원·배정·픽업 안내·Welcome Board·이용권/검표·공급사 티켓과 주문별 파일 | [Welcome Board](docs/welcome-boards.md), [JHT 이용권](docs/package-tickets.md), [공급사 티켓](docs/supplier-tickets.md) |
| 재무·마케팅 | 고객 청구/수납/미수·환급 예정, 공급사 발주/원가, 외화 원본·정산·통계·내보내기, 쿠폰·제휴 | [주문 재무](docs/order-agent-finance.md), [쿠폰](docs/coupons.md), [제휴](docs/affiliates.md) |
| 콘텐츠·설정 | 웹/모바일 페이지·배너·추천·공지·약관·로고/favicon·예약번호·지역/운송 규칙 | [사이트 콘텐츠](docs/site-content.md), [약관](docs/agreements.md), [지역](docs/service-areas.md), [번호](docs/reference-number-plan.md) |

UI는 한국어·영어·중국어 간체·일본어·인도네시아어·스페인어를 지원한다. 달력의 기본 휴일 국가는 KR/US/CN/JP/ID/ES이며 언어와 별도로 바꿀 수 있다. 주말·공휴일을 빨강으로 구분한다. 상품 콘텐츠의 원문/검토 번역과 UI 문구를 분리하며 미등록/지난 번역을 최신 번역으로 표시하지 않는다. 첨부 원본의 상단 금색 JHT만 공통 로고로 사용한다.

v0.101.0은 [판매 채널·외부 SKU 관리](docs/channel-sku-mapping.md)를 추가한다. 여행사별 채널과 외부 상품/SKU를 실제 상품·패키지·옵션·시간대·승객 분류에 연결하고, 검토·사유·변경 이력·현재 유효성 검사를 제공한다. 실제 외부 주문 수신은 아직 연결하지 않았으며 전체110개 계약의 공식 수용 수는12개로 유지한다. 이 버전의 전체 회귀·배포 근거는 릴리스 기록에 확정된 결과만 따른다.

## CSV 이전 준비

원본 시스템의 CSV 열을 정규 유형에 매핑하고 외부 ID·관계·원문/미매핑 텍스트를 검토하는 구조다. 정규 유형26종, 신규 상품 계획v12와 기존 상품의 승객 분류 달력 추가v13을 구분한다. 미리보기·행 오류·중복 요청·원자 적용·안전한 되돌림·결과 대사와 미디어 연결을 제공한다.

실제153개 상품의 내보내기/업로드·실물 대사·운영 전환은 **사이트 완성 후** 수행한다. 준비용 합성 검증을 실제 상품 이전으로 세지 않는다. [기본 이전](docs/migration.md) · [미디어](docs/migration-media.md) · [분류 요금/달력](docs/fare-migration.md) · [운영일 추가](docs/calendar-migration.md) · [운송](docs/transfer-migration.md).

## 기술과 실행

React19·TypeScript·Vinext/Vite·Cloudflare Worker·D1·R2·Drizzle·pdf-lib/fontkit을 사용한다.71개 SQL(`0000`–`0070`)과182개 업무 테이블을 유지한다. 적용한 SQL을 고치지 않고 새 마이그레이션을 추가한다. 실제 운영 데이터는 소스 배포 아카이브에 포함되지 않는다.

```text
app/                       공개/어드민/업체/정산 화면과 API 진입점
components/                사용자 화면과 계정·권한·선택에 묶인 비동기 처리
lib/                       공통 견적/재고/예약/권한/문서/원장/번역 로직
db/schema.ts · drizzle/    D1 스키마와 순차 마이그레이션
public/ · assets/          공통 JHT 로고·글꼴·공개 자산
scripts/                   빌드·격리 Worker·전체 회귀·합성 이전/복구
docs/                      현재 계약·구성도·운영 절차·릴리스·수용 기록
.openai/hosting.json        기존 Sites 프로젝트와 스토리지 바인딩
```

Node22.13 이상을 사용하며 최근 검증은 Node24에서 실행했다.

```sh
npm run install:ci
npm run check
npm run build
npm run dev
```

소유한8787 서버를 종료한 뒤 새 합성 환경을 준비한다. 기존 테스트/운영 저장소는 초기화하지 않는다.

```sh
npm run test:prepare
npm run test:worker -- --runtime=api-off
# 같은 Worker를 유지한 별도 터미널
npm run test:integration -- --without-mail --trace-suites
```

전체 등록287개 중 허용286개 검사군을 한 서버에서 순서대로 검증한다. `--without-mail`은 별도 메일 설정이 필요한 `verify-documents`16개만 제외한다. 이전 자동 승인 검토 거절로 해당 설정 재시도는 하지 않았다. 다른 검사군의 PDF·권한 검증을 실제 이메일 발송 성공으로 해석하지 않는다. [로컬 실행기](docs/local-runtime-verification.md) · [격리 복구](docs/local-recovery.md).

GitHub push와 운영 배포는 별도다. 공식 Sites 소스/빌드 helper로 검증한 소스를 푸시·패키징하고, 정확한 SHA/아카이브를 저장·배포한다. 네이티브 결과와 CI가 해당 소스를 가리키는지 확인한다. 비밀키·환경 파일·로컬 D1/R2·실제 고객 자료·이메일·원본 화면/문서·비공개 조사 자료는 Git과 배포 아카이브에서 제외한다.

## 연결과 운영 한계

`ADMIN_USER_IDS`와 활성 직원 역할을 서버에서 판정한다. `ADMIN_EMAILS`는 이전 설정이며 운영자 권한 근거가 아니다. 플랫폼 로그인/콜백을 자체 이메일 비밀번호 인증으로 설명하지 않는다. 현재 호스팅 인증과 외부 여행사 전체 역할 검수는 구분한다.

| 선택 서버 변수 | 용도 |
| --- | --- |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | 실제 AI 상담. 없으면 등록 정보의 기본 안내 |
| `TRANSLATION_MODEL` | 별도 번역 모델. 미설정 시 기존 모델 설정을 따름 |
| `MAIL_BRIDGE_URL`, `MAIL_BRIDGE_SECRET`, `MAIL_SENDER_EMAIL` | 별도 승인·설정된 메일 브리지 |

키는 승인된 서버 비밀 변수에만 둔다. 현재 설정 여부는 Connections와 배포 환경에서 확인한다. UI가 있다고 실제 AI/메일이 연결된 것으로 판단하지 않는다. [변수 예시](.env.example).

정산 원장은 확인된 청구·입금·환급 사실을 기록하며 실제 결제·송금·환불을 실행하지 않는다. 인보이스는 수납 증명이나 세금계산서가 아니다. 실제 공급사/채널 API·결제·WeChat·메일/AI 제공자 대사, 운영 규모 성능·복구·전체 역할/모바일/픽셀 검수는 남아 있다. 원본에 없는 산식·응답·고객 리뷰를 만들어 동등성을 주장하지 않는다.

현재 수용 상태는 [계약 원장](docs/bookingmeta-parity.json)과 [수용 문서](docs/acceptance/)를 따른다. 예전 차수별 내용은 [v0.98까지의 README](https://github.com/sksmsrkk-glitch/JHT_B2B_BookingSys/blob/4932fa51365010d619ab83fa6e27d8de7719c92f/README.md)와 [릴리스 이력](docs/releases/)에서 확인한다.

v0.106.0 최종 자동 검수: 최종 R5는 새73 SQL·183개 업무 테이블 격리 DB와 같은 api-off Worker에서 등록294개 중 허용293개 검사군을 처음부터 연속 통과했다(1249.237초). 검사/앱/빌드 입력2755개 SHA-256 31bfad86ea672ba18a40396df5fca85147a4acae656d93710320c639e9461dd4가 전후 동일하다. 메일 설정16개가 있는1개 검사군은 이전 거절에 따라 제외했다. 전체 회귀 중 브라우저는 분리·보류했고 복원/새 Worker 검사 뒤 별도 현재 런타임에서 Aside 공개 목록6언어의153페이지·마지막 상품 검색·검색 해제·뒤로가기·모바일 넘침·범위 내 한글 잔존을 확인했다. 원래 탭/활성 탭/언어 설정을 복원했다. 전체 화면 픽셀·호스팅 역할 UAT와 이전 버전 화면 검수는 별개다. 성능 측정 이후 변경은 검사 기준과 문서뿐이며 앱·DB·설정·의존성·배포 파일은 같다.

현재 이전 호환성: [v0.107.0](docs/releases/v0.107.0.md) · 무제한 재고와 원본 언어별 본문 이미지 보존. 실제 상품은 초안 상태에서 이전·대사하며 원본 자료는 공개 저장소에 포함하지 않습니다.

[원본 이미지 묶음 등록 v0.108.0](docs/releases/v0.108.0.md): 브라우저 원본 바이트·체크섬 검증, 기존 파일 재사용과 중단 후 재개.
