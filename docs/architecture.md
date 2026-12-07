# JHT B2B 시스템 아키텍처

현재 소스 v0.112.0의 구성이다. 운영 반영 여부와 정확한 소스·CI·배포는 [최신 릴리스 기록](releases/v0.112.0.md)을 따른다.110개 관찰 계약과 중요 게이트는 [기능 원장](bookingmeta-parity.json)에 보존한다. 일부 내부 흐름의 수용을 전체98%나 실제 채널 거래 수용으로 확대하지 않는다.
명시적 수용 기록은12개이며 전체98%는 미완료다. [가입·상품 선택·예약·재고·문서9개 계약 검수](acceptance/core-booking-journey.md). 상담의 과거 예약 검색·현재 권한 문제는 v0.100.0에서 수정하며, AGENT-03의 공식 수용은 별도 검수 전까지 보류한다.


## 배포 구성

기간별 수납·지급은 기존 재무 통계에서 `GET /api/admin/statistics/cash`로 연결한다. 현재 직원 역할/의존 권한 → 같은 D1 batch의 권한 확인·3개 현금 원장 날짜 조회 → 반환 전 권한 재확인 → 원화 정수 합산·6언어 목록/CSV 흐름이다. 별도 원장 저장소나 외부 금융 호출을 추가하지 않는다. `settlement_entries`·`supplier_payments`·`agent_financial_entries`에 6개 날짜 인덱스를 추가한다. [계산과 제외 규칙](cash-movements.md).

```mermaid
flowchart TB
  Visitor[공개 방문자·승인 여행사·내부 직원] --> Hosting[Sites 공개 호스팅·플랫폼 인증]
  Hosting --> UI[React19·Vinext 프론트/어드민]
  UI --> API[app/api 진입점·공통 서비스]
  API --> Identity[현재 사용자·업체·계정·직원 역할/지원 허용]
  Identity --> Domain[견적·판매 재고·예약/주문·업무·문서·원장]
  UI --> Jobs[작업 모니터:4종 메타데이터·상태·권한별 상세 연결]
  Jobs --> Authority[정확한 조회 주체·실시간 직원/지원 개정 재검증]
  Authority --> D1
  Domain --> D1[(D1:72 SQL·183 업무 테이블)]
  Domain --> R2[(R2:상품 미디어·PDF·증빙)]
  Domain -. 설정·별도 수용 필요 .-> AI[OpenAI 상담·검토 번역]
  Domain -. 설정·별도 수용 필요 .-> Mail[메일 브리지·제공자 결과 대사]
  Domain -. 계약·매핑·검증 필요 .-> Channels[공급사·OTA·결제·WeChat]
```

GitHub와 Sites 관리 소스는 별도 원격이다. 공식 helper가 소스를 준비·검사·커밋/푸시·빌드 아카이브로 묶고, 네이티브 Sites 도구가 정확한 SHA/아카이브를 저장·배포한다. GitHub push만으로 운영 배포가 되지 않는다. 공개 범위와 서버 비밀 변수의 개정은 소스 배포와 별도로 보존한다.

## 요청과 권한

플랫폼이 검증한 사용자 ID/이메일을 읽고 현재 직원 계정·역할·지원 허용 및 여행사/계정 상태를 서버에서 판정한다. `ADMIN_USER_IDS`와 활성 기능 권한을 사용하며, 과거 `ADMIN_EMAILS`나 브라우저가 제출한 `role`로 권한을 얻지 못한다. 로컬 합성 헤더 검증은 실제 호스팅에서의 헤더 위조/전체 역할 검수를 대신하지 않는다.

| 주체 | 공개 상품 | 업체/예약 범위 | 내부 업무·원가 |
| --- | --- | --- | --- |
| 익명/미승인 | 공개 자료·신청 안내 | 신규 예약과 비공개 조회 차단 | 차단 |
| 승인 Master | 허용된 공개/업체 상품 | 소속 업체 전체·Sub 최대20개 관리 | 허용된 파트너 안내만 |
| 승인 Sub | 허용된 공개/업체 상품 | 본인 예약·상세·문서·정산/CSV·상담 | 다른 Sub/업체와 내부 자료 차단 |
| 내부 직원 | 현재 기능 권한별 | 역할별 조회·변경·발송·내보내기 | 원가/재무/업무를 별도 검사 |
| 공급사·지원 계정 | 명시적 허용 범위 | 공급사/자원 또는 기간/역할로 제한 | 일반 운영자 권한으로 확대하지 않음 |

POST는 동일 출처·JSON·현재 주체를 검사한다. 최신 읽기 배치/최종 거래에서도 업체·계정·역할·개정을 확인한다. 클라이언트는 계정/권한/선택에 묶인 응답만 채택하고, 늦은 응답·계정 변경·거절 시 이전 비공개 자료를 가린다. [업체 경계](partner-account-boundaries.md) · [직원 권한](staff-permissions.md) · [외부 접근](external-access.md).

## 같은 상품에서 같은 예약으로

```mermaid
flowchart LR
  Product[상품 원문·검토 번역·미디어·분류] --> Model[패키지·옵션·승객 분류·운영 규칙]
  Model --> Calendar[옵션/분류 일자 요금·한도·black-out]
  Model --> Pool[DAY/TIME 공유 풀·시간 구간]
  Calendar --> Quote[서버 견적·환율·할인·약관·입력]
  Pool --> Quote
  Quote --> Guard[만료·판매 개정·주체·동의·재고 최종 검사]
  Guard --> TX[D1 원자적 예약/주문·중복키·점유]
  TX --> Detail[파트너/어드민 공통 예약 원본]
  Detail --> Confirm[확정·문서 발급]
  Detail --> Review[변경/취소 요청·OP 검토·고객 동의]
  Review --> Revision[새 견적·재고/청구 조정·불변 개정 이력]
  Confirm --> PDFs[R2의 버전별 PDF]
  Revision --> PDFs
```

접수 중인 예약도 재고를 점유한다. DAY 풀은 하루 총량, TIME 풀은 겹치는 구간의 최대 점유를 검사한다. 옵션/분류 한도와 물리 공유 총량을 구분한다. 같은 접수 키나 완료된 상태 처리 키를 다시 보내도 재고를 이중 점유·해제하지 않는다. 반려·취소는 자신의 점유를 해제하며 이미 점유한 최대 수량 아래로 총량을 줄이지 못한다. 물리 차량/가이드 가용 시간·정원·언어·이동 버퍼는 판매 재고와 별도 계약이다.

서비스 완료·No Show는 예약 취소와 별도다. 이용 결과만으로 청구·수납·판매 재고를 바꾸지 않는다. 직접/전체 주문 취소도 예약 당시 정책 예상·명시적 처리와 필요한 재무 사유를 검토한다. [취소 검토](cancellation-operation-review.md) · [물리 자원](physical-resources.md) · [서비스 결과](booking-fulfillment.md).

## 불변 원본과 표시 자료

예약에는 당시 상품·패키지/SKU·승객/수량·시간·호텔/픽업·약관/동의·원문·가격/환율를 해당 계약에 맞게 고정한다. 현재 상품 수정이나 화면 언어 변경으로 과거 금액/선택/조건을 덮어쓰지 않는다. 검토 번역의 지문과 원문이 달라지면 최신 번역처럼 공개하지 않는다.

문서 작업은 해당 예약/주문 버전과 원본을 사용해 R2에 저장한다. 프론트/어드민은 권한에 맞게 같은 저장 PDF를 받는다. 재발급/개정은 새 판과 원본 참조를 보존하고, 취소/반려 문서의 다운로드 가능 여부를 서버에서 검사한다. 메일 큐의 접수나 PDF 생성 성공을 실제 전달 성공으로 바꾸지 않는다. [바우처/언어](agent-vouchers.md) · [템플릿](voucher-templates.md) · [표시 자료](reservation-language-display.md).

UI 고정 문구와 담당자/상품 원문을 구분한다. v0.99의 재고 오류는 기존409/오류 문구에 날짜·최대 점유·단위의 구조 필드를 추가한다. 클라이언트는 이를6언어 문장에 대입하며 임의 단위 문자열을 숫자와 함께 역으로 분해하지 않는다. 빈 내부 메모만 번역된 기본값을 사용한다. 기본 상담도 먼저 승인/예약 범위를 결정한 뒤 상태·인원 문구를 번역한다. v0.100은 명시된 과거 예약번호를 현재 Master/Sub 범위에서 먼저 검색하고, 제공자 전달/응답 반환 전 현재 권한을 다시 검사한다. 브라우저 상담 상태도 업체·계정 권한에 묶는다. [상세 계약](support-booking-scope.md).

## 재무와 외부 실행

```mermaid
flowchart LR
  Booking[예약 당시 금액·현재 상태] --> Charges[고객 청구/조정 원장]
  Receipt[확인된 수납·환급 기록] --> Statement[업체/본인 정산·CSV]
  Charges --> Statement
  Procurement[공급사 발주·합의 원가] --> Supplier[공급사 채무/지급·원가 검토]
  Statement --> Stats[기준 시각/통화별 집계]
  Supplier --> Stats
  Provider[실제 은행·PG·공급사 결과] -. 별도 대사 필요 .-> Receipt
```

외화 minor unit·환율 원본·원화 청구/배분을 보존한다. 청구 조정과 실제 수납/지급을 구분하며 취소료·감액/추가 청구는 원본 인보이스와 연결한다. 원가 미검토를 원가0 확정으로 처리하지 않는다. 기록 원장이 실제 결제·송금·환급을 실행한 것으로 표시하지 않는다. [Agent 원장](agent-finance.md) · [전체 주문 배분](order-agent-finance.md).

## CSV 이전과 복구

CSV 원본 열/외부 ID →26종 정규 구조/관계 검증 → 검토 계획 → 현재 권한/판매 개정 검사 → D1 원자 등록 → 미디어 검토/공개 → 예약/문서/정산으로 연결한다. 신규 상품v12와 기존 분류 달력 추가v13을 구분하고 정확한 배치/참조/활성 점유를 검사해 되돌린다. 원본 제출 텍스트와 미매핑 열은 보존하지만 원본 파일 바이너리의 완전한 아카이브라고 설명하지 않는다.

실제153개 상품 이전은 사이트 완성 후 수행한다. [전체 이전](migration.md) · [분류/달력](fare-migration.md) · [미디어](migration-media.md).

소스 아카이브에는 운영 D1/R2 업무 데이터가 없다. 로컬 복구 도구는 중지된 합성 저장소의 테이블·객체·문서 참조를 봉인·검증하고 새 경로에 복원한다. 긴 Windows 경로는 파일 복사 성공 후 Worker 조회가 실패할 수 있어 짧은 경로에서 실제 API까지 확인한다. 운영 백업 권한·보존·RPO/RTO와 제공자 불명 결과 대사는 별도다. [복구 절차](local-recovery.md).

## 검증과 남은 경계

270개 등록 검사군 중 메일 설정 검사군1개(16개 검사)를 제외한269개를 새 격리 DB와 같은 api-off Worker에서 연속 실행한다. 입력/빌드 지문·실제 런타임 ID·reload1·전체 순서·종료/포트 해제와 정확한 소스 CI/네이티브 배포를 각각 확인한다. 기본 상담과 로컬 모의 제공자 검증은 실제 AI/메일/결제 연결의 증거가 아니다.

원본의 관찰 UI/매뉴얼, 자사 독립 규칙, 실제 저장/접수 결과를 구분한다. 실제 OTA/공급사/WeChat 계약·응답/콜백·결과 대사, 전체 호스팅 역할·모바일/픽셀·운영 규모 성능/복구가 남아 있다. 각 기준은 [기능 원장](bookingmeta-parity.json)과 [수용 기록](acceptance/)에서 확인한다.

옛 차수별 설계와 당시 한계는 [v0.98까지의 구성도](https://github.com/sksmsrkk-glitch/JHT_B2B_BookingSys/blob/4932fa51365010d619ab83fa6e27d8de7719c92f/docs/architecture.md)와 [릴리스 이력](releases/)에 보존된다.

## 판매 채널과 외부 SKU 식별자

내부 직원의 `channels.read/write` 권한으로 여행사 소유 채널과 외부 상품/SKU를 연결한다. 매핑은 현재 승인 여행사·판매 대상·상품·패키지·옵션·시간대·선택 승객 분류를 확인한다. 저장은 명시적 검토·사유·미리보기 지문·개별 버전·요청 키를 한 SQL 거래로 기록하며 기존 예약 스냅샷·청구 금액·재고를 수정하지 않는다. [상세 구조와 실제 외부 수신의 미구현 경계](channel-sku-mapping.md).

```mermaid
flowchart LR
 Staff[권한 있는 직원] --> Review[채널·SKU 편집과 전후 검토]
 Review --> Registry[(채널·매핑·불변 변경 이력)]
 Registry --> Resolve[승인·판매 범위·현재 대상 검증]
 Resolve --> IDs[상품·패키지·옵션·시간대·승객 ID]
 IDs --> Quote[기존 파트너 서버 견적]
 Quote --> Book[기존 예약·공유 재고·어드민 동일 상세]
 External[외부 주문 API: 미연결] -. 계약·서명·중복 주문 수용 필요 .-> Resolve
```

## 상품 삭제·복구 경계

상품 관리 → 현재 역할·상품·예약 수 검토 → 같은 SQL 거래의 불변 이벤트·DELETED 문서·전역 개정 → 삭제 목록과 초안 복구 순서다. 기존 예약·공유 재고·원장·PDF는 원래 ID와 스냅샷을 유지한다. 일반 편집 및 기존 CSV 경로의 우회 복구는 tombstone 트리거가 차단한다. 타임아웃 복구는 실행자/요청 키의 GET 영수증을 사용한다. [운영/API/거래 계약](product-lifecycle.md).

## 작업 상태와 운영 검수

[작업 모니터](job-monitor.md)는 기존4종 처리 행을 조회하며 업무 행·메일 발송을 변경하지 않는다. 분류는 대기·실패·임대 만료·결과 대사·현재 예약 재검토·완료 기록·종료로 나누고 현재 사용 가능 여부는 각 상세에서 다시 판정한다.6개 언어와 일치 기록 한도10,000·페이지50·직원 개정 검사를 적용한다. 스키마는72 SQL·183개 업무 테이블이다.

운영 백업·복구는 별도 관리 지원이 필요하다. 로컬 콜드 복구와 합성153/1530 성능 검수는 호스팅 운영 RPO/RTO와 제공자 결과 대사를 대신하지 않는다. [연동 준비 자료](external-integration-readiness.md).

사용자 운영 목표는200명·분당2–3건 예약이다. [200개 합성 승인 업체의 가상 사용자 검수](partner-capacity-validation.md)와 [153/1530개 예약·PDF 성능](booking-pdf-performance.md)을 별도로 기록한다. 가상 사용자 행동 간격·원본 데이터 분포·호스팅 인증/지역/계정 한도와 실제 브라우저 부하는 구분한다.

## v0.106 상품 목록과 이전 복구

상품 ID/공개 상태의 커버링 인덱스는 큰 상품 JSON을 반복 파싱하지 않고50개 ID 커서를 읽는다. 원문과 필요한 검토 문구를 같은 D1 읽기 배치로 가져오며 본문 번역 필드는 전송하지 않는다. 전체 상품 JSON으로 키를 만든 SHA 쌍2,048개·진행32개 메모는 원문 변경 검증만 재사용하고 상품/번역 문구를 저장하지 않는다. 숨김 옵션·미디어·분류·POI·원문 변경은 키가 달라지며 현재 검토 행은 항상 DB에서 읽는다.73개 SQL·183개 업무 테이블이고 새 SQL은 인덱스1개뿐이다.

여러 CSV 배치는 후속 배치가 모두 되돌아갔고 전역 개정 차이가 그 적용/되돌림만으로 정확히 설명될 때 앞 배치 복구를 허용한다. 현재 권한·개별 참조·원래 달력 개정·최종 CAS를 유지한다. 실제153개 이전은 [다음 작업 절차](migration-153-readiness.md)를 따른다.

### 실제 원본 콘텐츠 이전

BookingMeta 원본 → 비공개 원본 추출/해시 → 표준 CSV + 원본 언어 HTML 보관 → 검증 계획 → D1 초안/원본 ID 관계 → 날짜별 추가 배치 → R2 원본 이미지 복사·SHA 검증 → 표시 본문/언어 보관 링크 연결 → 대사. 원본의 -1 재고는 무제한으로 유지하며 임의 수량이나 환율로 대체하지 않는다. 실제 판매 공개는 별도 검토 단계다.

### Browser originals in bounded groups

The migration asset UI validates the full original bundle before submitting sequential groups of at most4 images/16MiB. The server revalidates each group, verifies stable R2 object keys and commits media plus manifest rows in one D1 transaction. Permission, revision, draft, lease and booking/quote guards protect the group; byte checks remain per file. Recovery reuses original-ID filenames and checksums; finalize separately rewrites local image references and retains DRAFT.


## v0.111 업무별 메뉴·예약 유형

```mermaid
flowchart LR
  Codes[BookingMeta 원본의 명시적 유형 코드] --> Review[초안·ID·유형 검토]
  Review --> Tx[권한·개정 재검증 / 원자 매핑]
  Tx --> Product[기존 상품 productType]
  Product --> Snapshot[예약 접수 당시 유형 보존]
  Snapshot --> Query[공통 유형·세부 유형 검색]
  Query --> Admin[11개 업무 그룹 / 유형별 예약]
  Query --> Front[Master·Sub 범위의 내 예약]
  Query --> Export[같은 조건의 CSV·Excel]
```

기존 49개 화면의 section ID와 API/문서/재고 저장소를 유지한다. 분류는 현재 상품이 아닌 예약 당시 스냅샷을 조회한다. 새 스키마나 외부 연동은 추가하지 않는다. [상세 계약](admin-workflow-types.md).
