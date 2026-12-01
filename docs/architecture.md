**v0.76.0 변경**. 일반 상품 목록의 최신 1,000개 범위에서 빠진 기존 상품이 매핑·단건 예약에서 거절되는 오류를 재현해 수정했다. 매핑은 현재 규칙/매핑/검토 대상의 정확한 참조만 조회하고, 단건 예약은 해당 공개 상품을 직접 읽는다. 기존 개정·견적 만료·업체/권한·동의·재고·동일 요청 검사는 유지한다. 상품 데이터는 참조별 핵심 필드와 선택한 옵션만 SQL에서 투영해 본문·미디어·전체 판매 모델을 애플리케이션에 읽지 않는다. 최대 참조 수6,001개는 기존 매핑5,000개·규칙 연결1,000개·검토 대상1개의 합에서 나온다. 현재 전역 개정·업체·권한의 최종 검사와 기존 단건 예약의 거래 조건은 유지한다.

```mermaid
flowchart LR
 A[현재 규칙·매핑·검토 대상] --> B[정확한 상품·옵션 참조]
 B --> C[필요한 상품 필드·선택 옵션 조회]
 C --> D[기존 대상 판정·현재 개정·권한 검사]
 D --> E[운송 대상·준비 상태]
 F[저장된 견적] --> G[해당 공개 상품 직접 조회]
 G --> H[기존 개정·만료·업체·동의·재고 검사]
 H --> I[같은 예약·원가·공유 재고]
 I --> J[프론트·어드민 조회]
```

같은 오래된 차량·패키지 뒤에 새 상품 1,001개가 있어도 100,000원·110,000원 예약이 프론트/어드민에 동일하게 표시되고 두 패키지의 공유 재고가4→3으로 한 번만 차감됐다. 같은 요청 복구와 원래 상품·모델·매핑·규칙 원문 보존을 실제 api-off HTTP18개로 확인했다. 실제 SQLite21·React69·차량 API48을 포함한 관련12개 검사군485개, 타입 검사와 최종 공식 빌드가 통과했다. 68SQL/177개 업무 테이블은 유지한다.182개 검사군을 등록했고 메일 설정 검사군을 제외한 허용 수는181개다. 이번에는 전체 연속 회귀를 새로 실행하지 않았다. 이전 v0.75의179/180개 전체 연속 통과는 해당 이전 커밋의 근거다. 실제 채널/메일/AI 제공자·원본 실거래·운영 부하/전체 UAT와98%는 미완료다. 실153개 CSV 이전은 사이트 완성 후 수행한다. [운영 계약](transfer-vehicle-mapping.md). 아래는 이전 구성과 검증 기록이다.

**v0.75.0 · 채널·국가별 차량 모델 연결**. 기존 판매/예약 계약 위에 내부 채널·매핑 원장과 권한 두 개를 추가한다. 신규68번째 SQL은 상태/불변 작업 이력2개 테이블을 추가하며 총177개 업무 테이블이다. 현재 승인 업체·판매 리비전·상품/옵션/규칙을 전후 검토와 최종 쓰기에서 검사한다. 동일 요청은 기록된 결과만 복구하고 외부 제공자를 호출하지 않는다. [운영 계약](transfer-vehicle-mapping.md).

```mermaid
flowchart LR
 A[승인 업체와 내부 채널] --> B[국가·외부 모델 코드]
 B --> C[기본 차량 또는 패키지·단위 옵션]
 D[현재 운송 규칙] --> C
 C --> E[전후 검토·사유·권한]
 E --> F[업체 개정·판매 개정 원자 검사]
 F --> G[매핑 상태·불변 결과 이력]
 G --> H[현재 참조를 내부 해석]
 H --> I[기존 견적·예약의 상품·패키지·옵션 ID]
 I --> J[같은 금액·공유 재고·프론트/어드민 예약]
 G --> K[외부 제공자 미연결 표시]
```

새68SQL/177개 업무 테이블 격리 DB와 같은 api-off Worker에서 허용된 전체179/180개 검사군을 중간 재개·재기동 없이 연속 통과했다(종료0,1045초). 프로그램·검사·빌드 입력1991개의 지문과 런타임ID·reload1을 유지했다. 실제 제공자·원본 거래 동등성·운영 성능/전체 UAT와98%는 별도 미완료다. 아래 구성도는 이전 릴리스의 근거와 구조를 함께 보존한다.

**v0.74.0 변경**: `components/admin-read.ts`의 계정·권한·화면·요청URL 범위와 요청 순서 검사를 일반 판매 및 패키지 판매 화면이 함께 사용한다. 현재 범위에 맞는 데이터만 편집하고, 모든 조회/저장에 요청 계정을 연결한다. 계정/권한 변경 시 편집기 인스턴스를 교체한다. SQL·도메인 테이블은67/175로 유지한다. 실제React43·관련9개군297·로컬Aside4달력의 응답 순서 검증을 수행했으며 운영 UAT·전체 연속 회귀·110개 계약/98%는 별도 남은 범위다. [세부 동작](admin-sale-read-consistency.md).

```mermaid
flowchart LR
 A[현재 계정·권한] --> B[운영 편집기]
 C[상품·월·옵션·시간대] --> D[범위가 지정된 조회]
 B --> D
 D --> E[요청 계정으로 서버 조회]
 E --> F{현재 범위와 최신 요청인가}
 F -->|예| G[현재 날짜·요금·재고 표시]
 F -->|아니오| H[응답을 화면에 적용하지 않음]
 G --> I[권한·리비전 검사를 거친 저장]
```

# 시스템 아키텍처 · v0.74.0

상품·패키지 관리의 언어는 조작 문구·월/요일·숫자 표시 형식에 적용한다. 입력한 상품/옵션 원문과 원래 ID·요일 번호·ISO 날짜·서버 금액/재고를 같은 API 계약으로 연결한다. 독립 휴일 국가의 색인과 판매일/Black-out 변경을 분리한다. 스키마는67SQL/175개 업무 테이블이다. [운영·검증·남은 범위](admin-catalog-localization.md).

```mermaid
flowchart LR
  Locale[화면 언어6개] --> Labels[편집·검토 문구와 Intl 표시]
  Locale --> DefaultCountry[언어별 기본 휴일 국가]
  Choice[별도 국가 선택] --> Holiday[검토된 휴일 데이터·빨간 날짜/이름]
  DefaultCountry --> Holiday
  Labels --> Form[원래 ID·ISO 날짜·요일 번호·숫자]
  Form --> Preview[권한 검사·일괄 미리보기/적용]
  Preview --> Stored[(상품·옵션·달력·공유 재고)]
  Stored --> Quote[프론트 견적·예약 접수]
  Quote --> Same[어드민/파트너의 같은 예약]
```

실제 UI 저장12,345/일자18,000/아동5,000은 견적과 접수23,000·동일 ID/선택·공유2석 소비/반려 복구로 대조했다. UI에서는6개 구성 언어·24개 달력 조합·조회 전용 잠금을 확인했고, React50·HTTP9·관련7검사군204개가 통과했다. PNG CDP 시간 초과와 원어민/전체 콘텐츠/전체 플랫폼 UAT는 미수용이다. 이번 관련 검증을 전체176개 등록 검사군의 연속 통과로 계산하지 않는다. 아래는 이전 릴리스 구조다.

# 시스템 아키텍처 · v0.72.0

중지된 합성 로컬 D1/R2 전체 저장소를 검증된 스냅샷으로 묶고 새 비활성 경로에 복원한다. SQLite의 확정 WAL·모든 테이블/인덱스/트리거/뷰·행 데이터와 R2 메타데이터/part/blob을 보존한다. READY PDF와 연결 원본 인보이스의 크기/해시도 대조한다. 67SQL/175개 업무 테이블과 프론트·어드민 동작은 유지한다. [절차·검증·남은 운영 범위](local-recovery.md).

```mermaid
flowchart LR
  Stopped[중지된 소유 테스트 서버] --> D1[(D1 데이터와 확정 WAL)]
  Stopped --> R2[(R2 메타데이터·객체·part)]
  D1 --> Capture[스키마·행·파일·문서 참조 대조]
  R2 --> Capture
  Capture --> Sealed[완료 스냅샷·별도 신뢰 해시]
  Sealed --> Verify[분리된 임시 DB에서 재검증]
  Verify --> Isolated[새 폴더에 복원·자동 전환 없음]
  Isolated --> Drill[api-off 예약·정산·PDF·완료 요청 재확인]
  Drill --> Proof[원본/복원본175테이블 불변·정상 종료]
```

778파일/약470MB 전체 복원과 실제 HTTP11개·PDF8회·모든175업무 테이블 전후 일치를 확인했다. 원본은 유지하고 기존 소스/운영 데이터를 덮어쓰지 않는다. 파일/SQLite 실패 검사21개는 별도이며 이전 전체 연속 회귀와 합산하지 않는다. 운영 Cloudflare 복구와 외부 UNKNOWN 결과의 실제 제공자 대사·RPO/RTO·전체 UAT는 미완료다. G-RECOVERY와110개 계약/98% 상태는 유지한다. 아래는 이전 릴리스 구조다.

# 시스템 아키텍처 · v0.71.0

관리자 단건·전체 주문 취소의 자체 미리보기를 기존 상태 변경 거래에 연결한다. 본인 계정·범위·버전·예약 당시 규정·현재 권한·SQL 시각을 검사하고 상태 이벤트/주문 작업과 불변 검토를 같은 거래에 기록한다. 양수 예상액을0원으로 면제할 때만 항목별 내부 사유와 finance.write를 추가 검사한다. 비영 실제 수수료는 기존 파트너 동의 경로를 유지한다.67SQL/175테이블이며 이전173개 테이블은 보존한다. 새 미리보기/검토 두 테이블에는 개인정보를 포함하지 않는 규정 비교 원자료를 사용하고 파트너 이력에서 내부 사유를 제거한다. [흐름도·구체 계약·남은 수용](cancellation-operation-review.md). 최종 R2는 새67SQL/175개 도메인 테이블 격리 DB와 같은 api-off Worker에서 허용된 전체173/174개 검사군을 중간 재개·재기동 없이 연속 통과했다(종료0,975초). 프로그램·검사·빌드 입력1,641개의 지문과 런타임 ID·reload1을 유지했다. 메일 설정이 필요한 기존16개 검사는 이전 자동 승인 검토 거절로 제외했다. 실제 메일·AI·공급사·결제·환급 제공자를 호출하지 않았다. 정확한 소스 커밋·GitHub CI·네이티브 저장/배포는 별도 실행 영수증에서 대조한다. 아래는 이전 릴리스 구조다.

# 시스템 아키텍처 · v0.70

현재66SQL/173테이블이다. 예약 당시 날짜·금액·옵션 규정의 최소 벡터를 현재 역할/소속·버전·유효기간과 대조해 예상 조회를 고정한다. 요청·첫 이벤트·예상 기록과 제안·예외 검토는 각각 같은 SQL 거래로 저장한다. 제안 개정에 동의한 금액으로 기존 최종 취소를 처리하며 수납/환급 예정·공유 재고와 원본 인보이스/감액서를 분리한다. 이력 읽기는 기존 쿼리에 불변 근거를 JOIN하고 파트너 응답에서 내부 사유를 제거한다. [운영·정확한 한계](cancellation-policy.md).

```mermaid
flowchart LR
  Booked[(예약 당시 옵션·규정·시간대·금액)] --> Preview[현재 범위/버전 검사 · 최대5분 예상]
  Preview --> Reviewed[파트너 확인 · 취소 요청]
  Reviewed --> Estimate[(불변 요청 시점 예상)]
  Estimate --> Proposal[OP 제안 · 내부 예외 사유]
  Proposal --> Consent[파트너의 해당 개정 동의]
  Consent --> Approve[최종 승인 · 현재 역할/원자료 재검사]
  Approve --> Ledger[(동의 금액 · 청구 조정 · 환급 예정)]
  Approve --> Stock[(공유 재고 정확히 한 번 복구)]
  Approve --> Docs[원본 보존/이용 제한 · 감액서]
```

직접 관리자/전체 주문의 규정 예외 확인과 원본 경계 동등성은 미완료다. 아래는 이전 릴리스 구조다.

## v0.69 · 템플릿과 내부 보관

현재 작업은65SQL/170테이블이다. 템플릿은 기본값/업체 예외의 현재 헤드와 수정 불가능한 버전·파일 참조·검토 이벤트로 구성한다. 발급/발송/내부 보관은 예약·업체·발급 버전·표시 옵션과 선택된 파일의 크기/해시를 고정하고, SQL 변경/파일 응답 직전 현재 권한과 원자료를 재검사한다. 화면 상태는 계정별로 분리하며 불명확한 결과는 같은 요청 키로 복구한다. [동작·한계](voucher-templates.md). 최종 R4의 전체166개 허용 검사군·1,618개 입력 보존·같은 Worker를 확인했다. 정확한 SHA의 CI와 네이티브 배포는 실행 영수증으로 구분한다.

```mermaid
flowchart LR
  Editor[6언어 관리 화면 · 검토] --> Versions[(대상/업체 헤드 · 불변14프로필 버전)]
  Files[(비공개 파일 · 해시 · 버전 참조)] --> Versions
  Booking[(같은 확정 예약 · 공급사 합의)] --> Freeze[현재 역할/원자료 검사 · 문서 고정]
  Versions --> Freeze
  Freeze --> PDFs[Agent/Supplier · 확정서/인보이스 PDF]
  Versions --> Archive[최대20개 예약 · 내부 보관 합본]
  PDFs --> Download[소속/권한 · 현재/이전 문서 검사]
  PDFs --> Review[수신자/언어/메일/첨부 검토]
  Review --> Delivery[(발송 ID · lease · 결과 원장)]
  Delivery --> Bridge[기존 서명 Google Apps Script 연결]
  Bridge --> Reconcile[확정 실패/성공 · 불명 결과 조회]
  Booking --> Closure[취소/반려 · 알려진 미발송 대기 중지]
  Closure --> Delivery
```

아래는 이전 릴리스 구조다.

# 시스템 아키텍처 · v0.68

공개 설정 조회는 요청별 viewer → 소스/개정 배치 스냅샷 → 참조 상품·요금 투영 → 응답 직전 현재 권한/개정 SELECT로 구성한다. 조회할 업무 쓰기가 없으므로 최종 검사에 임시 mutation_guards INSERT/DELETE를 사용하지 않는다. 예약/설정 변경 등 실제 업무 쓰기의 원자 거래와 기존 파일 다운로드 검증은 유지한다. SITE 임시 지원은 support_grants의 현재 권한·시간·개정·소속 검사를 사용하며 일반 직원 원장으로 치환하지 않는다. [계약·추적·측정](public-site-read.md).

```mermaid
flowchart LR
  Request[공개 설정 GET/HEAD] --> Viewer[현재 사용자 · 승인된 범위]
  Viewer --> Snapshot[(문서 · 파일 메타 · 개정 / 한 배치)]
  Snapshot --> Projection[허용된 상품 · 콘텐츠 투영]
  Projection --> Fence[현재 권한 · 개정 / 최종 읽기 SQL]
  Fence --> Response[같은 응답 · no-store · 추적 헤더]
  Snapshot -. 실패 .-> Diagnostic[고정 단계 · 범주 · 추적 번호]
  Fence -. 실패 .-> Diagnostic
```

63SQL/163테이블이며 새 스키마·제공자 호출은 없다. 익명·일반 공개 조회의 불필요한 임시 쓰기는 제거하지만 임시 기술지원의 필수 ACCESS_CHECK 감사는 유지한다. 아래는 이전 릴리스의 역사적 구조다.

# 시스템 아키텍처 · v0.67

공통 DateInput은 독립적인 날짜 입력·팝오버·휴일 국가 선택을 가진다. 외부 필드에는 div/date-field와 span을 사용하고 입력의 aria-label을 명시한다. 이를 label로 감싸면 내부 휴일 국가 label 및 팝오버의 클릭/포커스와 충돌할 수 있다. 환율·요금·자원·패키지·공급사 티켓·검표의 15개 필드가 같은 규칙을 따른다. 날짜 값은 기존 ISO 문자열과 콜백을 유지하고, 화면 언어와 휴일 국가 선택은 예약·요금·재고 값을 바꾸지 않는다. DB/API 계약과 63SQL/163테이블은 유지한다. [구현 규칙과 검증 범위](date-input-controls.md).

```mermaid
flowchart LR
  Locale[6개 화면 언어] --> Calendar[공통 날짜 팝오버]
  Country[독립 휴일 국가] --> Calendar
  Field[외부 div · 명시적 입력 이름] --> Calendar
  Calendar --> ISO[선택한 ISO 날짜 · 포커스 복귀]
  ISO --> Form[기존 폼 상태와 검증]
  Form --> Review[기존 검토 · 명시적 저장]
```

로고는 프론트·어드민의 공통 Brand가 같은 `/brand/jht-logo.svg`를 읽는다. 원본 PNG를 포함하고 상단 JHT 영역만 클리핑하므로 하단 회사명/장식은 로고 이미지에 포함하지 않는다. 기존 사이트 편집기의 명시적 로고 설정 기능은 유지한다. 아래는 이전 릴리스의 역사적 구조다.

# 시스템 아키텍처 · v0.66

현재63SQL/163테이블. 관리 설정의 현재 규칙·불변 개정 이력과 번호 카운터·작업·할당 이력을 분리한다. 같은 접두어/표시 날짜는 설정 개정과 무관하게 증가하며 기존 숫자 형식의 최댓값 뒤를 따른다. 번호와 ID를 작은 별도 거래로 먼저 고정하고, 기존 접수 거래에서 현재 권한·견적/마감·가격/재고·약관·공급사 조건을 다시 검증한다. 실패한 접수의 미사용 할당은 재사용하지 않는다. [운영·원자성 경계](reference-number-plan.md).

```mermaid
flowchart LR
  Admin[6언어 규칙·전후 검토] --> Rule[직원 권한·개정 CAS]
  Rule --> Rules[(현재 설정·불변 변경 이력)]
  Quote[기존 견적·고정 선택] --> Allocate[실행자·키·견적 / 원자 번호 그룹]
  Rules --> Allocate
  Allocate --> Ledger[(단조 카운터·불변 작업/할당)]
  Ledger --> Intake[현재 계정·마감·가격·재고 재검사]
  Intake --> Booking[같은 예약·주문 ID/번호]
  Intake --> Unused[실패 시 미사용 번호 보존]
  Booking --> Views[프론트·어드민·동일 PDF/CSV]
```

별도 번호 권한은 기존 역할에 자동 부여하지 않는다. 응답 유실은 같은 계정/키의 결과를 읽고 명시적으로 같은 요청을 재시도한다. 번호 변경은 상거래 전역 개정을 올리지 않으며 기존 예약 ID/번호는 SQL 트리거로도 불변이다. 원본 실제 발급·외부 제공자·운영 백업/부하/전체 UAT와 구분한다. 아래는 이전 릴리스의 역사적 구조다.

# 시스템 아키텍처 · v0.65

상품 템플릿은 현재 목록 메타데이터(D1)·불변 콘텐츠 버전/미디어 참조/요청 이벤트(D1)·해시가 검증된 private 콘텐츠 JSON(R2)으로 나눈다. 저장된 템플릿을 현재 원본 상품으로 다시 읽어 대체하지 않는다. 버전별 비공개 파일은 직원 권한을 재검사한다. 원본 파일 정리는 불변 템플릿 참조도 확인한다. 새 초안은 기존 Copy 원자 거래/개정·권한 검증과 동일 편집기를 사용한다. [운영 계약](product-templates.md).

```mermaid
flowchart LR
  Original[검토한 자사 상품] --> Capture[명시적 캡처 / 원본 갱신]
  Capture --> Versions[(D1 불변 버전·파일 참조)]
  Capture --> Content[(R2 private 콘텐츠 / 해시)]
  Versions --> Search[권한별 검색·미리보기·이력]
  Content --> Search
  Search --> Review[사용 검토 / 현재 상태·개정 확인]
  Review --> Copy[기존 원자 Copy 엔진]
  Copy --> Draft[(독립 상품·미디어·SKU 초안)]
  Draft --> Setup[운영일·재고·공급사 설정 / 검토 공개]
  Setup --> Booking[프론트 선택·예약 / 같은 어드민 상세]
```

전체61SQL/158테이블이다. 메타데이터·상태 변경은 상품/견적 전역 개정을 올리지 않으며, 사용의 최종 SQL과 결과 대조는 템플릿 상태·버전을 별도로 확인한다. 캡처/갱신에는 원본 전역 개정·현재 번역 집합도 함께 검사한다. 원본 글로벌 코퍼스/생성 거래·실제 CSV/운영 성능 수용과 구분한다. 아래 v0.64 이후 내용은 역사적 변경이다.

# 시스템 아키텍처 · v0.64

v0.64 상품 원문/번역 흐름은 [운영 계약](product-languages.md)을 따른다. 새 상품 설정 → 명시적13개 sourceLocale/상품 종류 → 상품 초안 저장 → 원문 외12개 대상 언어 편집 → 번역 행 버전·원문 전역 개정·직원 권한의 최종 SQL 검증 → 검토 공개 → 프론트 조회다. CSV v7는 기존6개 언어를, v8은 추가7개 언어가 있는 계획을 보존하며 기존 v1–v7 읽기와 한국어 지문은 유지한다. 프로필2 사전 검증 지문은 이전6언어 캐시와 분리한다. 새 테이블 없이154개 테이블/60개 SQL이다. 제공자 호출·글로벌 템플릿·원본 거래와 전체98%는 미검증이다.

```mermaid
flowchart LR
  Setup[원문 언어·분류 설정] --> Original[(상품 원문 JSON)]
  CSV[CSV 언어 선언 / v7·v8 봉투] --> Original
  Original --> Editor[상품별 대상 언어 / 검토]
  Editor --> CAS[원문·번역 버전·직원 권한 검증]
  CAS --> Text[(언어별 번역 행)]
  Original --> Front[공개 상품 상세]
  Text --> Front
  Front --> Booking[같은 SKU·가격·예약 계약]
```


상품 복제는 현재 원본/파일/모델/번역/분류를 검토한 지문으로 고정한다. 최종 직원 권한·상거래 CAS·번역 개정 집합을 검증하며 새 상품/모델/파일 행/태그/번역/등록자/변경 불가 요청 결과를 한 트랜잭션으로 기록한다. 결과 조회는 같은 사용자/요청과 상거래 개정을 한 DB 스냅샷에서 확인한다. [복제 구조·경계](product-copy.md).

```mermaid
flowchart LR
  Source[현재 상품·파일·SKU·번역·분류] --> Review[직원 검토·원본 지문]
  Review --> Copy[현재 권한·CAS·번역 개정 확인]
  Copy --> Draft[새 초안·미디어 ID·SKU 관계]
  Copy --> Receipt[사용자별 변경 불가 요청 결과]
  Receipt --> Retry[같은 키 재시도·결과 대조]
  Draft --> Setup[새 판매일·재고·운영 연결]
  Setup --> Quote[프론트 견적·예약]
  Quote --> Admin[같은 어드민 예약·스냅샷]
```

공통 POI는 현재 레코드와 변경 불가 버전을 분리한다. 상품 저장은 현재 권한·버전·파일 상태와 함께 POI 사본/언어 사본·상품 전용 미디어 ID를 원자로 기록한다. 조회는 기존 상품/언어 상세·견적·예약 경로를 사용한다. [정확한 계약과 제한](poi-library.md). 운영 반영 여부는 배포 영수증을 따른다.

```mermaid
flowchart LR
  Staff[직원·현재 권한] --> Library[공통 POI 검색·편집]
  Library --> Head[현재 POI]
  Library --> Versions[변경 불가 POI 버전·요청 결과]
  Versions --> Draft[상품 편집본의 선택 버전·파일]
  Draft --> Save[상품 저장·최종 권한/버전 확인]
  Save --> Product[POI·6언어 문구 사본]
  Save --> Media[상품 전용 미디어 ID]
  Media --> R2[같은 R2 파일 바이트]
  Product --> Public[공개 상품 상세·언어]
  Product --> Quote[견적 스냅샷]
  Quote --> Booking[같은 프론트·어드민 예약]
```

공통 정보 변경은 기존 상품/예약을 갱신하지 않는다. 원본 목적지 ID·갤러리 동작·운송 지역의 자동 연결은 미검증이며, 실제 CSV·전체 UAT·운영 성능/복구는 별도 남은 범위다.

# 시스템 아키텍처 · v0.60

관리자 검색과 내부 상품 등록 기록

운영 반영 여부는 정확한 배포 영수증을 따른다. [검색 계약·권한·한도·미확인 범위](admin-catalog-search.md).

```mermaid
flowchart LR
  Search[관리자 검색 URL·6언어] --> API[현재 사용자·직원 권한 확인]
  API --> SQL[최소 필드 SQL·키셋 페이지]
  SQL --> Products[(기존 products)]
  SQL --> Identity[(변경 불가 등록자·원본 Operator)]
  SQL --> OP[(담당 OP·독립 변경 이력)]
  SQL --> Calendar[선택한 경우 기존 판매 달력·공유 점유]
  API --> Editor[같은 상품 ID의 기존 편집기]
  Editor --> CAS[기존 전역 수정 버전·상품 저장]
  CAS --> Products
  CAS -->|신규 상품| Identity
  Editor --> OpCAS[담당 OP 독립 버전·동일 요청 복구]
  OpCAS --> OP
  CSV[CSV 검증·원본 보존] --> Plan[초안·내부 등록 기록의 원자 적용]
  Plan --> Products
  Plan --> Identity
```

공개 상품·견적·예약 스냅샷에 내부 등록자/원본 Operator를 추가하지 않는다. 신규 기본 상품만 실제 로그인 등록자를 기록하며 기존 상품의 수정 이력으로 등록자를 만들어 내지 않는다. 분류 코드 확장은 해당 종류의 전체 업무 흐름 지원과 구분한다.



## v0.59 공개 상품 탐색 구조

v0.59는 상품 문서의 명시적인 종류와 기존 국가·도시·공개 분류를 공통 검색 카드에 투영한다. 번역 전 원문으로 만든 공개 검색 키와 검토된 표시 문구를 분리해 언어 변경·URL·뒤로 가기에서 같은 조건을 유지한다. 프론트 검색·페이지는 현재 공개 카드 집합을 사용하고, 선택 후 상세·견적·예약은 기존 서버 경로로 검증한다. 새 테이블·AI/지도 제공자를 추가하지 않는다. [설정·의미·한계](catalog-discovery.md).

```mermaid
flowchart LR
 Operator[직접 상품 종류·상세 설정] --> Product[D1 상품 문서·전체 판매 개정]
 CSV[products CSV 선택 열 productType] --> Review[원본 보존·행 검증·초안 거래]
 Review --> Product
 Product --> Keys[번역 전 공개 국가·도시·분류 키]
 Product --> Text[원문 지문과 검토된 언어 필드]
 Keys --> Cards[같은 공개 카드·검토 문구 우선]
 Text --> Cards
 Cards --> Search[복수 필터·키워드·조건 칩·10개 페이지]
 URL[URL·언어·뒤로 가기] <--> Search
 Search --> Detail[기존 상세·현재 권한·견적 검증]
 Detail --> Booking[같은 예약·재고·당시 상품 스냅샷]
 Booking --> Views[파트너·어드민의 같은 당시 값과 금액]
```

v0.58.1은 격리 검사의 실행 경로만 보완한다. 비밀 설정 제거 부모 → 검사한 LOCAL 자식 → Wrangler 개발 프록시/사용자 Worker → 별도 합성 D1/R2로 이어지며, 기본 실행은 DevTools 추적과 파일 감시를 끈다. 공식 빌드와 실제 기동/권한/자산/종료 검사를 CI에 연결했다. 운영 Worker의 사업 흐름·스키마는 아래 v0.58과 같다. [실행 구조·측정 범위](local-runtime-verification.md).

v0.58은 도시·영역/제외 구역·공항·경로·기본 VEHICLE/UNIT 연결을 D1의 하나의 개정 문서로 관리한다. 관리자 지도/CSV 검토와 마지막 SQL 권한·상품 소속 검사를 거친 상태만 견적에 사용한다. 프론트는 관리된 공항 또는 본인에게 서버가 확인한 위치 ID를 보내고, 공통 가격 경로가 실제 좌표 판정과 정액/정률·환율을 적용한다. 같은 동결 스냅샷이 단건/전체 주문·주문함·변경·프론트/어드민·PDF/권한별 CSV로 이어진다. 새 주소 제공자와 임의 핀 검증은 미연결이다. [정확한 규칙과 범위](service-areas.md) · [지역 CSV](service-area-migration.md).

```mermaid
flowchart LR
 Admin[직원 지역·공항·경로 지도 편집] --> Review[전후 검토·사유·두 개정 고정]
 CSV[22종 CSV·원본 ID·좌표 선언] --> Import[원본 보존·지역 관계와 영향 검토]
 Import --> Txn[최종 권한·상품/UNIT 소속·개정 검사]
 Review --> Txn
 Txn --> Master[D1 지역 문서·불변 이력·판매 개정]
 Front[프론트의 공항·확인된 위치 ID] --> Scope[공개 상품·업체/계정·원래 예약 범위]
 Scope --> Quote[기존 업체 요금·프로모션·추가상품]
 Master --> Geo[같은 좌표 격자·도형·경로 판정]
 Quote --> Geo
 Geo --> Money[지역 요금·환율·기존 운송·쿠폰]
 Money --> Snapshot[당시 위치·ID·경로·도형 해시·외화/환율]
 Snapshot --> Intake[같은 예약·재고·약관 거래]
 Intake --> Views[프론트·어드민·변경·PDF·권한별 CSV]
```


v0.57은 약관 초안·불변 게시 차수·계정별 읽기 확인·접수 당시 동의를 연결한다. 예약/전체 주문/주문함과 업체 신청/재신청의 마지막 D1 거래에서 현재 요구 개정과 필수 읽기 증적을 대조한다. 초안이나 현재 게시 상태를 수정해도 과거 동의 원문을 덮어쓰지 않는다. 관리자 서식·이미지 편집과 6언어 전후 게시/회수 검토, 계정별 동일 요청 복구 UI까지 연결했다. 허용된123개 회귀 검사군을 네 구간으로 이어 통과했다. 정확한 소스/CI와 운영 적용은 별도 릴리스 영수증으로 확인한다. [구현·검증·남은 범위](agreements.md).

```mermaid
flowchart LR
 Admin[권한이 있는 관리자 화면·API] --> Draft[6언어 초안과 이미지 참조]
 Admin --> Recovery[계정별 동일 요청·업로드 키 복구]
 Recovery --> Draft
 Draft --> Review[개정과 내용·이미지 해시 검토]
 Review --> Edition[불변 게시 차수]
 Edition --> Required[예약·가입별 현재 요구 개정]
 Required --> Quote[고정된 단건·전체 주문 견적]
 Required --> Application[가입·재신청 폼]
 Quote --> Read[계정·대상·언어·차수별 읽기 확인]
 Application --> Read
 Read --> Intake[명시적 동의와 최종 SQL 시각 검사]
 Intake --> Txn[동일 D1 거래로 접수와 동의 기록]
 Txn --> Consent[불변 동의 원장]
 Consent --> Guard[업체 Master·본인 Sub·직원 권한 검사]
 Guard --> History[동의 당시 언어의 원문과 이미지]
 Edition --> Images[R2 바이트 해시·영구 차수 참조]
 Images --> History
```

공급사 포털은 기존 발주·지급 원장을 공유한다. 내부 직원이 허용 필드로 만든 발주 공개본을 검토·발행한 뒤, 공급사 계정의 현재 역할·공급사·상품 범위와 공개 당시 예약/계약 개정을 서버에서 검사한다. 수락·반려는 기존 `editPurchase` 거래에 공개 상태와 감사를 함께 기록하며 고객 예약·판매 재고는 변경하지 않는다. 기술지원은 직원·여행사·공급사 계정과 겸용하지 않는 별도 신분이다. 소유자가 승인한 조회 범위와 고정 기간을 실제 SQL 실행 시각에 검사한다. [계약과 운영 순서](external-access.md).

```mermaid
flowchart LR
 Owner[내부 권한자] --> Review[공개 발주 검토·해시·개정]
 Review --> Shares[D1 vendor_shares 허용 필드 공개본]
 Vendor[인증된 공급사] --> Scope[계정·역할·상품·기한 검사]
 Scope --> Shares
 Shares --> Respond[수락·반려]
 Respond --> Purchase[기존 editPurchase 단일 거래]
 Purchase --> Ledger[발주·합의 채무·지급 원장]
 Purchase --> Audit[공개 상태·외부 접근 감사]
 Request[기술지원 요청] --> Approval[소유자 검토·고정 기간 승인]
 Approval --> Invite[일회성 초대·수신 계정 검증]
 Invite --> Clock[SQL 시각·신분·범위·회수 재검사]
 Clock --> Read[허용된 기존 조회 API]
```

운송 견적 이력은 기존 견적/예약 원장과 분리된 진단 경로다. 실제 단건/전체 주문 요청 전에 영속 추적을 만들고 같은 예약된 견적 ID의 저장 결과로 상태를 판정한다. 조회용 공항/서비스 분류는 판매 버전을 바꾸지 않으며 과거 이력에 고정한다. [정확한 범위·개인정보·결과 대조](quote-history.md).

```mermaid
flowchart LR
 Front[승인된 파트너의 실제 견적 요청] --> Trace[D1 STARTED·이력 ID·예약된 견적 ID]
 Trace --> Price[기존 요금·환율·운송·쿠폰 검증]
 Price --> Offer[기존 quotes 또는 order_quotes 저장]
 Offer --> Booking[기존 접수·같은 예약·재고·문서]
 Trace --> Outcome[허용 필드만 기록·결과 분류]
 Offer --> Outcome
 Outcome --> Search[직원 권한·기간/공항/이용 조건 조회]
 Search --> Review[결과 불명·저장 견적 근거 검토]
 Offer --> Review
 Review --> Reconcile[최종 권한/버전/저장 문서 대조·감사 원자 저장]
```


v0.54는 [기존 상품 운영일 추가](calendar-migration.md) 경로를 분리한다. CSV의 원본 ID → 기존 상품/모델 소속과 버전 → R2 v4 계획 → 검토 → 권한·기존 키·활성 점유량을 확인하는 D1 거래 → 기존 프론트 견적·예약/관리자 상세로 연결한다. 월별 배치가 같은 상품 ID를 재사용하며 되돌림은 인덱스로 이번 배치의 정확한 키만 삭제한다. 신규 DDL·외부 자격증명은 없다.


CSV 검증은 현재 공통 운송 집합의 해시와 원본 ID 참조를 고정한다. 상품/옵션·신규 규칙·명시적 연결·참조·IMPORT 이력·배치 상태·판매 버전을 같은 D1 거래로 적용한다. 되돌림은 새 규칙/연결만 제거하고 이전 집합의 해시를 대조한다. [CSV 계약과 복구](transfer-migration.md).

```mermaid
flowchart LR
 CSV[17종 CSV·원본 ID] --> Stage[관계·시간·요금·현재 해시 검증]
 Stage --> Plan[R2 비공개 버전 계획·전체 해시]
 Plan --> Review[신규/재사용·원본 대사·권한 검토]
 Review --> Tx[D1 단일 거래·판매 버전 비교]
 Tx --> Draft[상품/옵션/운영일 초안]
 Tx --> Rules[공통 운송 규칙·명시적 연결]
 Tx --> Audit[원본 참조·이력·배치·감사]
 Draft --> Publish[검토 후 상품 공개]
 Publish --> Quote[같은 규칙으로 견적·예약·문서]
 Rules --> Quote
 Tx --> Restore[미변경 배치만 되돌림·이전 해시 대조]
```

운송 규칙과 상품/SKU 연결은 검토 해시·판매 버전·직원 권한으로 저장하고 판매 버전을 함께 올린다. 출발·언어·부가 수량과 시간/환율/요금은 서버 견적에서 검증해 주문함·주문·예약/변경·문서의 같은 스냅샷에 보존한다. [독립 실행 정책과 원본 미검수](transfer-rules.md).

```mermaid
flowchart LR
  Rules[운송 규칙·상품/SKU 연결] --> Selection[프론트 출발·언어·카시트/피켓]
  Selection --> Quote[현지 시간·마감·요금·환율 검증]
  Quote --> Cart[동일 선택 주문함·다중 항목 접수]
  Quote --> Booking[고정 예약 스냅샷]
  Cart --> Booking
  Booking --> Review[변경 조건·차액 검토]
  Review --> Booking
  Booking --> PDF[동일 확정서·인보이스]
```

등록한 차량·기사·가이드 인스턴스와 공급사 상품/SKU를 구분한다. 내부 일정 저장은 예약/점유/자원 개정·직원 권한·현재 공급사·충돌 조건을 한 D1 batch에서 검사한다. 예약 스냅샷 변경/반려/취소의 같은 트랜잭션에서 트리거가 점유를 해제하고 REVIEW/RELEASED 이력을 남긴다. 기존 수기 파트너 배정·판매 재고·청구/PDF는 독립 계약을 유지한다. [정확한 운영 계약](physical-resources.md).

```mermaid
flowchart LR
  Master[차량·기사·가이드 자원] --> Policy[시간대·가용/휴무·언어·용량]
  Booking[기존 예약 ID·현재 버전] --> Review[내부 자원 일정 검토]
  Policy --> Guard[현재 개정·직원 권한·시간 충돌 검사]
  Review --> Guard
  Guard --> Holds[원자적 전체 자원 점유·불변 이력]
  Change[예약 변경·반려·취소] --> Trigger[예약 트랜잭션의 해제 트리거]
  Trigger --> Holds
```

v0.50은 공개 진입 코드와 관리자·주문·예약 상세 화면 코드를 분리한다. 선택한 화면의 로딩/실패 안내는6언어이며 계정이 바뀌면 이전 화면 인스턴스를 교체한다. 빌드 플러그인은 최종 브라우저 import와 RSC/SSR 자산을 검사하고, 실제 CSS가 남은 제거된 CSS 전용 JS 힌트만 정리한다. 알 수 없는 누락 JS/CSS/bootstrap은 빌드를 실패시킨다. 데이터/API/권한·124개 테이블/46개 마이그레이션과 환경변수는 유지한다. [처리·측정 범위](browser-assets.md).

```mermaid
flowchart LR
  Entry[공개 포털 공통 코드] --> Menu[선택한 화면]
  Menu --> Lazy[관리자·주문·예약 상세 동적 모듈]
  Lazy --> API[기존 인증·업체·역할 검사 API]
  Menu --> Recovery[6언어 로딩·실패·다시 불러오기]
  Build[Vite CSS 추출] --> Guard[JS import·RSC·SSR 최종 자산 검사]
  Guard --> Assets[실제 JS·CSS와 일치하는 배포 자산]
```

v0.49는 예약 상세 응답에 현재 주체와 `capabilities.sections`를 추가한다. 현재 직원 권한과 실제 승인 업체/본인 범위를 서버가 계산하고, 클라이언트는 인증된 최신 GET 전의 캐시·계정 전환·거절·이전 응답을 숨긴다. 권한 투영이 바뀌면 배정/문서/요청 목록을 새 값으로 교체하며 각 영역 API는 별도 권한 검사를 유지한다. 내부 업무·배정·공급사 원가 UI와 오류는6언어로 표시한다. 새 스키마/환경변수는 없다. [상세 계약](booking-detail-operations.md).

```mermaid
flowchart LR
  DETAIL[프론트 · 어드민 같은 예약 상세] --> GET[현재 계정 GET · 선택적 주체 fence]
  GET --> ACCESS[직원 권한 · 승인 Master/Sub 실제 범위]
  ACCESS --> RESPONSE[viewerSubject · 표시 가능 영역 · 투영 데이터]
  RESPONSE --> UI[최신 주체/버전/조회만 표시]
  UI --> DOMAIN[이용권 · 원본 파일 · Welcome Board · 내부 업무/원가]
  DOMAIN --> CHECK[각 API에서 현재 권한 재검사]
```

2026-11-30 KST. 이 문서는 저장소의 현재 구현을 설명한다. BookingMeta의 원본 소스나 데이터베이스를 복제한 시스템이 아니라, 관찰한 업무 흐름을 바탕으로 새로 작성한 독립 구현이다.

v0.48의 [예약 예외 검토](booking-exceptions.md)는 기존124개 업무 테이블/46개 마이그레이션을 그대로 읽는다. 현재 로그인/직원 역할과 도메인별 읽기 권한, 같은 D1 배치의 예약·기록 당시 필수 입력·경쟁 공유 재고·검토된 원가·변경/이용 결과를 검사한다. 내부 업무와 같은 예약 상세로 연결하며 외부 서비스 동기화는 미연결/확인 불가로 표시한다. 조회 자체는 예약·재고·가격을 변경하지 않는다. 원본 필터 산식과의 동등성·운영 부하는 별도다.

```mermaid
flowchart LR
  REVIEWER[예약 예외 검토 · 6언어] --> AUTH[현재 주체 · exceptions.read · 도메인 권한]
  AUTH --> READ[동일 D1 batch · 후보/크기 상한]
  READ --> BOOKING[(예약 · 당시 입력 조건 · 변경 · 이용 결과)]
  READ --> STOCK[(검색 밖 경쟁 예약 · 기본/추가 공유 점유 · 달력)]
  READ --> COST[(현재 청구 · 매입 원가 · 검토 버전)]
  BOOKING --> FACT[재검토 / 정상 / 확인 불가 / 대상 아님]
  STOCK --> FACT
  COST --> FACT
  FACT --> TOTAL[전체 후보 합계 · 결과 필터 · 50건 페이지]
  TOTAL --> RESOLVE[동일 예약 상세 · 내부 운영 업무]
  RESOLVE --> RECHECK[명시적 최신 조회]
  RECHECK --> AUTH
```

v0.47의 [Welcome Board](welcome-boards.md)는124개 업무 테이블/46개 마이그레이션을 선언한다. 서비스별 양식·기본/다중 선택·업체 로고·표시 항목과 최신 예약·배정으로 생성하는 PDF/HTML을 연결한다. 생성 전후의 예약·배정·업체/역할·양식·로고를 다시 검사하며 예약/가격/재고에는 쓰지 않는다. 원본의 실제 저장/출력과 전체98% 수용은 별도다.

```mermaid
flowchart LR
  EDITOR[양식 관리자 · 6언어] --> REVIEW[서비스별 설정 검토 · 같은 요청 키]
  REVIEW --> TX[권한 · 개정 · 로고/업체 검사 · D1 transaction]
  TX --> TEMPLATE[(양식 JSON · 불변 이력)]
  TX --> LOGOREF[(기존 이미지 참조 · 사용 중지 차단)]
  BOOKING[같은 프론트/어드민 예약 상세] --> SCOPE[확정 · 배정 완료 · 현재 업체/계정 범위]
  TEMPLATE --> GENERATE[최신 이름·이용일·기사·차량 PDF/HTML]
  SCOPE --> GENERATE
  LOGOREF --> HASH[PNG 원본 길이 · SHA-256]
  HASH --> GENERATE
  GENERATE --> FINAL[다시 최신 예약·배정·권한·양식 검사]
  FINAL --> DOWNLOAD[개인별 no-store 다운로드 · 인쇄]
```

v0.46의 [웹·모바일 콘텐츠 관리](site-content.md)는122개 업무 테이블/45개 마이그레이션을 선언한다.0044가 초안/공개본·불변 이력·이미지·참조5개 테이블을 추가한다. 사이트·페이지 관리 UI에서6개 언어 문구, 구성 요소·배너·추천상품·연락처·공지 일정과 이미지를 편집하고, 세션 권한별 저장/발행/철회/복원과 재시도를 같은 API에 연결한다. 공개 페이지는 서버가 선택한 초기 공개본과 클라이언트의 현재 기기·언어 재조회를 사용한다. 원본 거래·실제 상품 이전·운영 부하/수용과 전체98% 완료는 별도이며, 운영 적용은 해당 소스의 실제 배포 기록으로 확인한다. 아래 이전 차수의117개/44개와109개/43개는 각 릴리스의 역사적 구성이다.

```mermaid
flowchart LR
  STAFF[사이트·페이지 관리 · 6언어 UI] --> ROLE[조회 / 초안 편집 / 발행 권한]
  ROLE --> DRAFT[(한 번에 초안 저장 · 같은 요청 키 · 불변 이력)]
  DRAFT --> REVIEW[발행 전후 검토 · 사유]
  REVIEW --> PUBLISH[저장 개정 · 참조 개정 · 공개 상한 검사]
  PUBLISH --> LIVE[(별도 공개 스냅샷 · 참조)]
  STAFF --> UPLOAD[이미지 예약 · 원본 해시 · 응답 유실 복구]
  UPLOAD --> R2[(목적별 불변 이미지)]
  LIVE --> PROJECTION[현재 직원 / 승인 업체 · 언어 · 기기 · 기간]
  R2 --> GRANT[현재 공개 참조 · 상품 판매 범위 검사]
  GRANT --> FRONT[프론트 페이지 · 배너 · 공지 · 같은 상품 상세]
  PROJECTION --> FRONT
  FRONT --> BOOK[기존 상품 선택 · JT/JO 접수 · 같은 예약/문서/정산]
```

v0.45 소스는 [제휴자·추천·수수료](affiliates.md)8개 테이블(총117개/44개 마이그레이션)을 선언한다. 관리 UI/API → 설정·일회용 초대 → 본인 외부 포털, 프론트 추천 URL → HttpOnly 방문 쿠키 → 로그인 주체 연결 → 실제 JT/JO/주문함과 같은 batch의 비공개 귀속을 연결했다. 구성 개정과 방문 순번을 구분하며 뒤늦은 예전 방문의 덮어쓰기를 차단한다. 현재 예약/귀속·검토·지급·Agent 원장 스냅샷을 함께 검사하는 금융 API를 연결했다. 승인액 KRW 차이 비용/환입과 외부 확인 지급/반환 현금을 같은 batch로 기록하고 원본 고객 청구/인보이스를 보존한다. 미검토 수수료는 검토 완료 이익에서 제외한다. 전용 관리자 정산 화면과 본인 외부 포털은 같은 현재 예약/귀속/검토/현금으로 목록·검색·통화별 집계·CSV를 조회한다. 관리자만 금융 미리보기/확인/처리를 하며 본인 API는 내부 메모·직원·원문 계좌·토큰을 제거한다. 공통 환율은38개 정산 통화와9개 판매 통화를 구분한다. 실제 운영 적용은 호스팅 배포 결과를 따르며 전체 수용은 별도다. 아래 이전 v0.44의109개/43개 구성과 구분한다.


v0.44는 [쿠폰](coupons.md)4개 테이블과 어드민 생성/범위/기간/스위치/사용 이력, 프론트 견적/주문함, 실제 JT/JO 접수, 동의한 변경/취소·환급 원장과 명시적인 PDF/바우처/내보내기 명세를 연결한다. 성공 주문 생성 때 사용량 한 번을 소비하며 반려·취소·환급에도 복구하지 않는다. 서비스 공유 재고는 별도로 복구한다. 운영 적용과 전체 검증 범위는 배포 및 릴리스 기록을 따른다.

```mermaid
flowchart LR
  ADMIN[어드민 쿠폰 규칙·기간·대상] --> REVIEW[전후 검토·사유·개정·권한 검사]
  REVIEW --> RULES[(쿠폰 정의·스위치·감사)]
  RULES --> QUOTE[단일/주문함 전체 서버 견적]
  QUOTE --> ALLOCATE[1주문 1쿠폰 · KRW 자식별 배분]
  ALLOCATE --> TX[견적·개정·한도·재고 원자 거래]
  TX --> BOOK[실제 JT / JO 및 자식 예약]
  TX --> USED[(불변 사용 기록 1개)]
  BOOK --> PDF[동일 확정서·인보이스·표시 선택 바우처]
  BOOK --> EXPORT[권한별 CSV / Excel]
  BOOK --> AMEND[변경 동의 · 최초 배분 할인 유지]
  BOOK --> CANCEL[취소 동의 · 재고 복구 · 실제 수납 기준 환급]
  USED --> HISTORY[고객·계정·코드·날짜·주문 이력]
```

## 전체 구성

v0.43은 상품 추가 옵션을 정의·운영일·수량/가격·기본/공유 재고·주문함/주문/변경·문서·예약 내보내기와 연결한다. 추가 옵션 모델/달력/점유/이력5개 테이블과 통합 점유 뷰를 추가하며,15종 CSV로 초안 이전한다. 공급사 원가는 내부 불변 모델 이력에서 조회하고 공개 예약 스냅샷에 넣지 않는다. [구성도·거래·권한·이전 및 남은 차이](addons.md).

v0.42는 기존 가격 정책 JSON에 상품 판매 범위를 확장한다. 서버의 승인 업체 → 활성 가격 그룹 → 공개 범위로 목록/상세/달력과 신규 견적을 검사하고 공통 판매 개정으로 이전 접수를 차단한다. 정책·감사·개정은 원자 저장하며 기존 예약/동일 문서와 재고는 유지한다. [조회·견적·접수 경계와 우선순위](agency-product-sales.md).

v0.44 기준 스키마는109개 테이블·43개 마이그레이션이며 운영 적용은 릴리스 기록을 따른다. v0.41은 독립 가격 정책/감사 원장2개를 추가하고 서버의 승인 업체로 가격을 결정한다. 공개 정책과 업체 정책을 분리하고 단일 견적·주문 전체·원래 예약 업체의 변경 견적에 같은 계산을 사용한다. 정책·구성 업체 변경과 상품/재고/환율은 같은 판매 개정을 사용하며 기존 예약의 가격은 보존한다. [가격 정책 구성도와 거래 계약](agency-pricing.md).

v0.40.1은 부모 주문의 최종 거래 검사를 조회 토큰과 같은 공급사 코드·원본 파일 개정 합계로 통일한다. 자식 원본 변경 후 오래된 검토는 거절하고 최신 검토는 허용하며, 전체 취소의 자식 상태·공유 재고 복구·원본 다운로드 중지를 같은 현재 조건에 연결한다. 데이터 구조와 외부 연결은 추가하지 않는다.

```mermaid
flowchart LR
  CONFIG[패키지 출처·템플릿·단위·유효 구간] --> QUOTE[실제 인원·원본 자격 검사]
  QUOTE --> INTAKE[예약·주문 접수]
  INTAKE --> TX[D1 원자 거래]
  TX --> STOCK[좌석·차량 등의 공유 자원 점유]
  TX --> MANUAL[수동 정책 · 원본 ID 확보]
  TX --> AUTO[자동 정책 · 확정과 원본 배정]
  MANUAL --> CONFIRM[운영자 확정 · 같은 원본 ID 발급]
  AUTO --> DOC[확정서·인보이스 대기]
  CONFIRM --> DOC
  CONFIRM --> VIEW[업체·본인 범위의 동일 현재 원본 코드]
  AUTO --> VIEW
  DOC --> R2DOC[R2 불변 상업 문서 · 코드 비포함]
  CANCEL[반려·취소·교체] --> RELEASE[미노출 확보 해제]
  CANCEL --> REVIEW[노출 코드 격리·재사용 승인 검토]
```

현재 연결 개정은 발급 당시 불변 배정과 분리하며 변경 견적/주문 전체 검토에 포함한다. 관리 화면과 파트너 화면은 같은 확보 자격 SQL을 사용한다. 공급사 승인·입장·외부 취소를 D1 거래에 포함했다고 주장하지 않는다. [거래·실패·CSV 계약](supplier-package-automation.md).

```mermaid
flowchart LR
  PUBLIC --> LOCALE[6개 언어 UI · 언어별 달력 · ISO 날짜]
  LINES --> OUTCOME[이용 완료/No Show · 별도 개정/이력]
  OUTCOME --> LOCK[종료 결과가 있는 예약의 취소/변경 원자 차단]
  OUTCOME --> PUBLICOUTCOME[업체/본인 범위의 공개 안내 · 내부 근거 분리]
  PUBLIC --> CART[주문함 · 최대 20항목]
  CART --> CSAVE[개인별 서버 초안 · CAS · 30일]
  CSAVE --> OQUOTE[항목별 최신 견적 · 원본 보존]
  OQUOTE --> OTX[계정·개정·만료·합산 재고 원자 검사]
  OTX --> ORDER[JO 주문]
  OTX --> CONSUME[같은 DB 트랜잭션 · 초안 비우기/최근 접수]
  CONSUME --> RECOVER[응답 유실 시 기존 주문 복구]
  ORDER --> LINES[명시적 항목별 JT 예약]
  ORDER --> BULK[전체 검토 · 모든 항목 버전 원자 검사]
  BULK --> LINES
  LINES --> ODF[현재 서비스/청구 지문 · 통합 문서 차수]
  ODF --> PDF
  LINES --> AV[확정 예약 · Agent14선택/표시 검토]
  AV --> AVPDF[불변 차수 PDF · 업체/본인 범위]
  AVPDF --> R2
  LINES --> PURCHASE[예약별 공급사 SKU · 합의 원가]
  PURCHASE --> PAYABLE[매입 채무 · 지급/환급/별도 거래 기록]
  PAYABLE --> BILL[수동 정산 선언 · 잔액/개정 대사]
  BILL --> PROOF[불변 증빙 참조 · 역할별 다운로드]
  PURCHASE --> SV[최신 확정/수락 · 표시 항목 검토]
  SV --> SVPDF[서비스 바우처 차수 · PDF/인쇄/복사]
  SVPDF --> R2
  PAYABLE --> REVIEWCOST[전체 원가 검토 · 예약/원가 벡터]
  REVIEWCOST --> MARGIN[검토 완료 예약의 매출총이익]
  LINES --> FSTAT[재무 통계 · 읽기 권한 · 날짜/업체/발주/태그 필터]
  PAYABLE --> FSTAT
  REVIEWCOST --> FSTAT
  FSTAT --> FEXACT[현재 원장 batch · 정수 합계/미확정 이익]
  FEXACT --> FRESULT[그룹/예약/일자 · 같은 필터 CSV]
  LINES --> PORTAL
  PORTAL --> CR[파트너 변경 요청]
  CR --> PROPOSAL[OP 조건·차액 제안]
  PROPOSAL --> CONSENT[해당 버전 동의·여행자 입력]
  CONSENT --> RECHECK[동의 조건 동일성·가격·실재고 재검증]
  RECHECK --> AMEND[원자 변경·이력·새 PDF 차수]
  V[일반 방문자] --> PUBLIC[상품 목록·상세·언어 선택]
  P[파트너 담당자] --> AUTH[Sites 플랫폼 로그인]
  AUTH --> APPLY[업체 가입 신청]
  OP[JHT 소유자] --> ADMIN[어드민]
  OP --> ROLES[직원 초대·업무 역할]
  ROLES --> STAFF[활성 직원 · 기능별 권한]
  STAFF --> ADMIN
  ADMIN --> APPROVE[가입 승인·중지]
  APPROVE --> MASTER[업체 Master]
  MASTER --> INVITE[Sub 초대 · 최대 20개]
  INVITE --> SUB[Sub 계정]
  MASTER --> PORTAL[예약·문서·정산]
  SUB --> PORTAL
  PUBLIC --> UI[React 19 · Vinext]
  PORTAL --> UI
  ADMIN --> UI
  UI --> API[Cloudflare Worker API]
  API --> ACL[서버 권한·업체 범위·입력 검증]
  ACL --> D1[(D1 · 업무 데이터)]
  ACL --> PDF[pdf-lib · Nanum/CJK 글꼴]
  PDF --> R2[(R2 · PDF·이미지·동영상)]
  FONT[공용 고정 해시 CJK 글꼴] --> CACHE[R2 글꼴 캐시 · 고객 정보 없음]
  CACHE --> PDF
  ACL --> TRANSLATE[번역 초안·검토·공개]
  TRANSLATE -. 키 연결 후 .-> OPENAI[OpenAI Responses API]
  ACL --> MAIL[명시적 이메일 발송]
  MAIL -. Google 승인·연결 후 .-> GAS[Apps Script · HMAC 검증]
  GAS -.-> WORKSPACE[ceo Google Workspace 발송]
```

프론트와 어드민은 같은 Worker·D1·R2를 사용한다. 브라우저 저장소에는 언어 선호를, sessionStorage에는 로그인 왕복에 필요한 미수락 초대 토큰을 임시 보관한다. 수락 후 토큰을 제거한다. 업체·권한·예약·입금 기록·번역·문서는 서버가 원본이다.

## 예약 변경과 문서 차수

별도 amendment_quotes가 변경 기준·판매/배정 개정·새 조건·연락·만료를 보존한다. 적용 assertion은 자기 예약 ID만 제외한 가용 재고와 현재 예약/취소/발송/권한을 검사한다. booking_originals가 최초 접수 검증을, booking_amendments가 변경 전후·차액을 보존하며 status_version을 함께 증가시킨다. stock_allocations 교체·배정 DRAFT/비공개·미시작 메일 VOID와 새 문서 PENDING을 같은 트랜잭션으로 저장한다. document_archives는 이전 문서 레코드와 불변 R2 바이트를 참조하고 현재 booking_documents의 edition은 발행 차수를 나타낸다. 기존 입금/환급은 유지하며 새 총액으로 잔액을 계산한다. [변경 계약](amendments.md)을 참고한다.

## 예약 배정

예약 재고와 별도의 booking_assignments에 운영 배정을 저장한다. dispatch_operations는 실행자/요청 키와 제출 지문·결과를, dispatch_events는 예약/날짜별 변경 전후·개정·사유를, dispatch_daynotes는 일자 메모를 보존한다. 여러 예약을 JSON으로 묶어 상태/배정 개정·공급사/상품 개정·옵션 연결·실행자 권한을 같은 트랜잭션에서 확인한다. 반려/취소 트랜잭션에 배정 무효화와 이력을 포함한다. 기존 예약 상세의 업체 범위에 따라 명시적으로 공유한 확정 배정만 파트너에게 축약해 반환한다. [배정 흐름과 미구현 자원 충돌](dispatch.md)을 참고한다.

## 공급사 상품 연결

전용 공급사 API가 공급사/공급사 상품·SKU·JHT 연결·변경 이력 4개 테이블을 사용한다. 상품 연결은 현재 활성 옵션과 카탈로그 개정을 검증하고, 공급사·상품 개정과 직원 권한을 같은 트랜잭션에서 확인한다. 옵션이 바뀌어도 연결을 조용히 바꾸지 않고 재검토 표시를 반환한다. 공급사 연락처는 공개 카탈로그에 포함하지 않는다. 이 모델은 차량/가이드 배정·발주·공급사 정산 실행과 별개다. [공급사 계약](suppliers.md)을 참고한다.

## 원본 미디어 복사·본문 연결

운영자 전용 migration-assets API가 파일별 lease와 개정으로 복사/수동 연결·재시도·저장 검증·본문 주소 교체를 처리한다. 공개 원본 호스트만 서버에서 읽고 쿠키·인증 정보를 전달하거나 리다이렉트를 따라가지 않는다. R2 파일은 고유 키로 보존하고 D1에는 SHA-256·크기·MIME·원본 위치·방법을 기록한다. 본문 전용 미디어는 갤러리 조회에서 제외한다. 검증은 요청당 최대 10개 파일로 나누고 최종 본문 변경은 자산/상품 개정·직원 권한을 같은 트랜잭션에서 확인한다. 실제 파일을 연결하지 않은 이전 상품은 공개할 수 없다. [이전 파일 계약](migration-media.md)을 참고한다.

## 파트너 취소 요청과 정산

예약별 취소 요청과 개정 이력은 cancellation_requests/events에 저장한다. 열린 요청 하나와 예약/요청 버전·직원 권한을 SQL 트랜잭션에서 검사한다. 운영자 제안은 파트너의 명시적 동의를 거쳐 승인되며, 승인 시 예약 취소·동의 취소료·문서 무효화를 함께 반영한다. 원예약 total을 보존하고 정산 청구액은 CONFIRMED의 total 또는 CANCELLED의 cancellation_fee를 사용한다. 실제 공급사 취소/환급은 실행하지 않는다. [요청 상태와 사용자 흐름](cancellations.md)을 참고한다.

## 목록·상세·가용성 조회

포털은 bootstrap의 catalogView=cards로 공개 상품의 요약·시작 가격·대표 이미지·지역/방문지 검색 문자열만 받는다. 상세 창을 열 때 /api/products/detail이 대상 한 건의 정식 상품·판매 모델·검토된 번역을 조회한다. 번역 언어 변경·창 닫기·다른 선택은 오래된 상세 응답을 무시한다. 재고 폴링은 view=calendar로 필요한 일자별 가격·가용성·마감만 받는다. 원본 매핑은 공개 상품 응답에서 제외하고 개인정보와 세션 응답은 no-store를 유지한다. [성능 측정](performance.md)은 전송량과 로컬 읽기 지연에 한정한다.

## 상품 콘텐츠와 운영 시각

상품 JSON은 content(국가·도시·최대 14개 방문지·일정·본문·안내), timezone(IANA), bookingRules를 보존한다. 옵션은 기본 예약 규칙을 상속하거나 별도 규칙을 갖는다. 본문은 최신 sanitize-html의 제한된 요소/속성으로 정리하며 번역은 HTML 구조를 바꾸지 않고 텍스트 노드만 치환한다. 이미지/구조 변경도 번역 지문에 포함한다. 지문은 내부 전체 모델로 계산하고 최종 응답에는 비활성 판매 항목을 제거한다.

예약 마감은 현지 날짜·시각을 UTC instant로 변환한다. 반복 시각은 이른 시각을 사용하고 존재하지 않는 시각은 접수를 막아 재검토하게 한다. 견적 기한은 마감을 넘지 않으며 예약 INSERT는 DB의 실제 UTC 시각을 다시 검사한다. 문서의 서비스 시각은 예약 스냅샷 시간대를 표시한다. 상세 규칙과 미지원 범위는 [상품 설정](product-settings.md)에 있다.

## 여행자·예약 입력

상품과 옵션의 bookingRequirements가 수집 모드·34개 항목 상태·안정적인 지점 ID를 정의한다. 견적은 설정만 포함하며 개인 답변은 받거나 저장하지 않는다. 예약 저장은 원견적의 설정·인원으로 답변을 정규화하고 해당 답변까지 fingerprint에 포함한다. 미수집 기본 설정은 기존 fingerprint 형식을 유지한다. 재시도는 현재 상품이 아니라 원예약 설정으로 검증한다. 답변은 booking.snapshot.bookingAnswers에만 보존하고 금융 응답·상담 컨텍스트에는 전달하지 않는다.

파트너 Master/Sub와 내부 예약 권한의 기존 범위가 목록·상세·PDF에 그대로 적용된다. 필수값·인원 수·형식·미수집 필드·지점 ID를 서버가 확인하며 오류에는 값 대신 항목 경로를 제공한다. [입력 계약](booking-intake.md)을 참고한다.

## 상품 이전

운영자 전용 `/api/admin/migrations`가 10종 CSV 입력 계약을 처리한다. 매핑된 원문과 검증 계획은 R2 비공개 키에 보존하고, `migration_jobs`가 원본/계획 해시·검증 결과·운영 버전·처리 상태를 추적한다. 신규 상품·판매 구조·달력·번역 초안·원본 ID 참조·미디어 대기 목록은 검토 후 같은 D1 batch로 등록한다. 원본 상품은 자동 공개하지 않는다. 이후 변경·예약·견적이 있으면 되돌림을 거절한다. 자세한 범위와 실제 CSV 미검증 항목은 [이전 계약](migration.md)에 있다.

전체 기능 대응은 [110개 계약](bookingmeta-parity.json)과 [98% 판정 기준](parity-plan.md)으로 별도 관리한다. 이 아키텍처가 BookingMeta 전체 기능의 구현 완료를 뜻하지 않는다.

## 인증과 권한

- 플랫폼이 제공하는 안정적인 사용자 ID를 계정에 연결한다. 자체 비밀번호·별도 OAuth 서버를 만들지 않는다.
- `ADMIN_USER_IDS`에 등록된 플랫폼 사용자 ID는 소유자가 된다. 활성 내부 직원은 `staff_accounts`·`staff_roles`의 33개 기능 권한에 따라 어드민에 접근한다. 이메일·클라이언트 role·업체 ID 입력으로 승격되지 않는다. `ADMIN_EMAILS`는 이전 버전 설정이며 운영자 권한 판정에 사용하지 않는다.
- 업체 신청자는 최초 Master 후보가 된다. 업체가 PENDING 또는 REJECTED이면 예약 API를 이용할 수 없으며, APPROVED 이후 Master ID가 표시된다.
- Sub 초대는 32바이트 암호학적 임의 토큰, 서버의 해시, 7일 유효기간으로 관리한다. 토큰은 URL fragment로 전달되며 수락 화면 진입 시 주소창에서 제거한다. 초대받은 이메일의 로그인과 유효한 토큰이 함께 필요하다. 수락 후 플랫폼 사용자 ID로 권한을 판정한다.
- Sub ID 생성은 서버의 단일 조건부 INSERT로 20개를 제한한다. 중지된 Sub도 20개 한도에 포함하며 기존 ID를 재활성화할 수 있다. 초대 재생성 시 이전 링크는 무효화된다.
- 업체 중지 또는 계정 중지는 예약·PDF·챗봇·정산 조회와 신규 예약을 차단한다. 기존 예약과 재고 점유를 임의로 삭제하거나 취소하지 않는다.

| 작업 | 미승인/비로그인 | 승인 Master | 활성 Sub | JHT 운영자 |
| --- | --- | --- | --- | --- |
| 공개 상품·상세·검토 번역 | 가능 | 가능 | 가능 | 가능 |
| 업체 가입 신청 | 로그인 후 가능 | 중복 불가 | 중복 불가 | 승인 관리 |
| 예약 접수 | 불가 | 본인 접수 | 본인 접수 | 가능 |
| 예약·확정서·인보이스 조회 | 불가 | 소속 업체 전체 | 본인 예약 | 전체 |
| 정산·CSV·원장 조회 | 불가 | 소속 업체 전체 | 본인 예약 | 전체 |
| Sub 초대·중지 | 불가 | 최대 20개 | 불가 | 업체 승인·중지 |
| 예약 확정·반려·취소 | 불가 | 불가 | 불가 | 가능 |
| 입금·환급 기록·정정 | 불가 | 불가 | 불가 | 가능 |
| 번역 생성·검토 공개·문서 발송 | 불가 | 불가 | 불가 | 가능 |

업체 ID와 계정 ID는 견적 생성 시 서버에서 결정한다. 예약 접수에서는 견적 소유자·당시 업체·계정·현재 활성 상태를 재검증한다. Master가 Sub의 예약을 열람할 수 있어도 Sub의 견적으로 대신 접수할 수는 없다. 목록뿐 아니라 상세, 변경 이력, PDF, 정산 상세, CSV, 챗봇 조회에 같은 범위를 적용한다.

내부 직원 초대·권한·권한 회수와 저장 경합의 처리는 [직원 권한 설계](staff-permissions.md)를 따른다. 소유자는 모든 기능을 사용하며 직원의 조회·처리·발송은 역할별 권한으로 제한된다.

## 사용자 흐름

```mermaid
sequenceDiagram
  participant Agent as 여행사 담당자
  participant Portal as JHT Portal
  participant Admin as JHT 운영자
  participant DB as D1
  Agent->>Portal: 로그인 후 업체 가입 신청
  Portal->>DB: PENDING 업체·최초 계정 저장
  Admin->>Portal: 신청 내용 검토·승인
  Portal->>DB: APPROVED · 버전 검사·이력
  Portal-->>Agent: Master ID 활성화
  Agent->>Portal: Sub 이름·이메일 등록
  Portal->>DB: 20개 제한·토큰 해시 저장
  Portal-->>Agent: 7일 유효 초대 링크 1회 표시
  Agent->>Portal: 초대받은 담당자가 로그인·수락
  Portal->>DB: 토큰·이메일 검증 후 사용자 ID 연결
  Portal-->>Agent: 활성 Sub · 본인 예약 범위
```

```mermaid
flowchart TD
  CAT[공개 상품·상세] --> LANG[한국어·영어·중국어·일본어·인도네시아어·스페인어]
  LANG --> SELECT[패키지·옵션·날짜·시간·인원 선택]
  SELECT --> CHECK[로그인·업체 승인·계정 활성 검증]
  CHECK --> QUOTE[서버 요금·할인·환율·재고 계산]
  QUOTE --> REQUEST[예약 접수 · 재고 점유]
  REQUEST --> OP[어드민의 같은 예약 목록]
  OP --> CONFIRM[확정]
  OP --> TERMINAL[반려 또는 취소]
  CONFIRM --> DOCS[확정서·인보이스 자동 생성]
  DOCS --> STORE[동일 PDF 원본 R2 저장]
  STORE --> DOWNLOAD[권한별 어드민·프론트 다운로드]
  STORE --> EMAIL[수신자·첨부 검토 후 명시적 발송]
  CONFIRM --> FINANCE[청구·수납·미수 대시보드]
  CONFIRM --> TERMINAL
  TERMINAL --> RELEASE[예약 점유 해제 · PDF 신규 다운로드 차단]
  RELEASE --> REFUND[수납 잔액이 있으면 환급 대기]
```

## 상품·요금·재고

상품의 기본 판매가 방식과 복수 패키지 방식이 공존한다. 패키지별 판매 옵션은 성인·아동·유아 요금 또는 차량·팀 수량 요금을 갖는다. 옵션은 재고 그룹과 시간대를 참조한다. 여러 패키지가 같은 그룹을 사용하면 재고를 공유한다.

시간 공유는 겹치는 시간의 최대 동시 점유량을 검사하고, 하루 공유는 날짜 전체 점유량을 합산한다. 일자별 요금·재고·옵션 한도·Black-out과 기간·요일 bulk를 지원한다. 프로모션은 정률 또는 정액 중 최대 할인 1개를 적용한 뒤 예약 당시 환율로 KRW를 계산한다. 금융 집계는 KRW만 합산한다.

REQUESTED와 CONFIRMED가 재고를 점유한다. REJECTED와 CANCELLED는 점유 합산에서 제외한다. 원래 할당량을 증가시키는 방식이 아니므로 중복 취소에 재고가 과다 복원되지 않는다. 예약 상태·이력·문서 작업 생성은 D1 batch로 처리한다.

## 정산과 인보이스

`settlement_entries`는 실제 금융 실행과 분리된 수동 기록 원장이다. 운영자가 RECEIPT 또는 REFUND를 기록하고, 잘못된 기록은 사유를 남겨 무효화한다. 원본 행은 보존한다. 같은 요청 키는 중복 기록하지 않으며 조건부 SQL로 동시 초과 수납·초과 환급을 방지한다.

| 값 | 계산 |
| --- | --- |
| 청구액 | CONFIRMED 예약의 원래 KRW 금액, 그 외 0 |
| 순수납액 | 유효 RECEIPT 합계 − 유효 REFUND 합계 |
| 미수액 | max(청구액 − 순수납액, 0) |
| 환급 대기 | max(순수납액 − 청구액, 0) |

상태는 NOT_INVOICED, UNPAID, PARTIAL, PAID, REFUND_DUE, CANCELLED다. 예약 취소가 수납 기록을 삭제하거나 실제 환불을 실행하지 않는다. 금액이 남아 있으면 환급 대기로 표시한다. 목록·합계·CSV는 서비스일 기준이며, 원장에는 실제 처리일을 별도로 저장한다. 기간은 최대 366일, 목록은 50건 페이지, 합계는 해당 범위 전체에 대한 SQL 집계다. CSV는 10,000건 초과를 오류로 알려 주며 수식 주입을 방지한다.

PDF는 예약 당시 상품·선택·가격·할인·환율·정책 및 발행사 정보를 고정한 원본이다. 이후 상품·발행사·수납 상태가 바뀌어도 원본 PDF는 덮어쓰지 않는다. 인보이스는 청구 문서이며 수납 완료 증명·세금계산서로 표시하지 않는다. 취소 후 이미 수신한 첨부 파일은 회수되지 않으므로 현재 예약 상태를 확인한다.

## 다국어와 AI 번역

화면 언어는 `ko`, `en`, `zh-CN`(간체), `ja`, `id`, `es`다. 주요 프론트 UI는 정적 사전을 사용하며 언어 선호만 localStorage에 저장한다. 상품 본문·패키지·옵션·포함/불포함·픽업·정책·이미지 설명은 상품별 번역 필드로 관리한다.

```mermaid
flowchart LR
  SOURCE[상품 원문] --> HASH[텍스트 필드 해시]
  HASH --> MANUAL[언어별 수동 입력]
  HASH -. 키·모델 연결 후 .-> AI[AI 번역 초안]
  MANUAL --> DRAFT[DRAFT]
  AI --> AIDRAFT[AI_DRAFT]
  DRAFT --> REVIEW[운영자 원문·조건 검토]
  AIDRAFT --> REVIEW
  REVIEW --> READY[REVIEWED 공개]
  READY --> GUARD{현재 원문 해시 일치?}
  GUARD -->|예| VIEW[프론트 언어별 표시]
  GUARD -->|아니요| STALE[원문 표시·번역 재검토]
```

AI는 서버의 OpenAI Responses API와 엄격한 JSON Schema를 사용한다. 가격·재고·계정·예약 ID를 번역 요청에 포함하지 않는다. 응답의 키·길이·누락과 완료 상태를 검증하고 초안으로 저장한다. 검토 공개된 번역만 방문자에게 제공하며, 원문 텍스트가 변경되면 이전 번역을 숨긴다. API 실패나 키 미연결 시 원문은 보존된다. AI 키 생성의 로컬 저장 승인이 완료되지 않아 현재 실제 AI 호출은 연결 대기다. 수동 번역과 기본 데모의 검토 번역은 동작한다.

공식 계약: [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create), [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs). 실제 API 연결은 승인된 서버 키와 지원 모델을 설정한 뒤 검증해야 한다.

## 파일 저장과 이메일

- D1: 업체·계정·초대 해시·상품·가격·재고·예약·상태 이력·문서 작업·수납 원장·번역.
- R2: 비공개 PDF 원본과 상품 이미지·동영상. 공개 미디어도 상품 공개 상태를 서버에서 검사한다.
- PDF: pdf-lib + 원본 NanumGothic TrueType. 글꼴 라이선스는 `public/licenses`에 보존한다. 글꼴 미지원 문자는 명확한 실패로 표시하며 예약 확정 자체는 보존한다.
- 이메일: Apps Script가 HMAC-SHA256·5분 유효시간·실행 계정·PDF 해시·발송 ID를 검사한다. 불확실한 발송은 자동 재시도하지 않는다. Google 발송 권한·웹 앱 배포·Sites 비밀키 연결은 아직 완료되지 않았다.
- 이메일 플러그인의 연결과 배포된 Worker의 발송 권한은 서로 다르다. 원래 Gmail 받은편지함을 사이트에 노출하지 않는다.

## 구현 경계

지원: 공개 상품/가입, 승인 후 업체 권한, 복수 패키지·공유 재고, 수동 확정·취소, PDF, 파트너 정산 원장, CSV, 6개 UI 언어, 검토 번역 관리, 이메일 발송 코드.

연결 대기: AI 실호출, Google 실제 이메일 발송. 별도 범위: 공급사 실재고·발주 API, 외부 공급사 지급·잔액/증빙·회사 전체 손익 조정, 결제 대행·실제 송금·환불, 세금계산서, 자체 ID/비밀번호 로그인. 현재 예약 한 건은 한 패키지·옵션·시간대를 선택하며 시간은 같은 상품 현지 날짜 안에서 운영한다.

변경 요청의 권한·24시간 제안/10분 견적·조건 동일성·실제 재고·동시 승인 계약은 [변경 요청](change-requests.md)을 따른다.

주문 상태·재고·파생 청구와 계정 편입은 [여러 항목 주문](orders.md)을 따른다. 통합 주문 PDF는 v0.23에 추가했다. 수납 원장은 항목별 원본을 합산하며 공급사 발주·원가·지급 기록은 v0.25의 별도 내부 원장으로 연결하며 외부 거래는 미연결이다.

## 주문 전체 상태와 통합 문서 · v0.23

order-source의 한 D1 읽기 batch가 주문/항목/열린 요청을 같은 관점으로 읽는다. order-workflow는 전 항목 벡터와 요청/발송·권한·발행사 조건을 최종 batch에서 검사해 상태/이력/문서 예약/배정 무효화를 원자 적용한다. PDF/R2 생성은 커밋 뒤 재시도 가능한 별도 단계다. 최대20항목 처리와 문서 발급을 한 번의 분산 트랜잭션이라고 주장하지 않는다. order_documents/order_document_archives가 현재 스냅샷/지문/차수/불변 파일 키를 보존한다. 다운로드 직전에도 주문 벡터를 다시 검사한다. [문서와 상태 계약](orders.md).

CJK 원본 VF에서 Regular400으로 고정·이름 변경·glyph padding4를 적용한 OFL 파생 글꼴은 public 정적 파일이다. Worker JavaScript에 넣지 않으며 최초 준비/필요 시 고정 공개 미러에서 내용 해시를 확인해 비공개 R2에 캐시한다. 기본 Nanum은 유지하고 CJK 필요 문서만 검증된 TTF subset을 사용한다. 원본 OTF subset과 패딩 없는 TTF subset은 실제 렌더 결함이 있어 채택하지 않았다. 한국어 지역 기본 자형/지원 범위·운영 메모리 및 동시 생성 한계는 별도로 관리한다.

## 개인 초안과 접수 · v0.24

cart-types는 입력/짧은 견적 스냅샷·항목 지문을, cart-source는 본인 범위/만료/CAS 소비를, carts는 변경 영수증/최종 판매·계정 단언을 맡는다. carts/cart_mutations는 D1이며 브라우저 localStorage에 여행자/연락처를 복사하지 않는다. UI는 계정 epoch·직렬 변경 큐·동일 본문 재시도·700ms 초안 저장·명시적 충돌 복구를 사용한다. 15초/포커스 동기화는 미저장 입력/작업/결과 불명 접수가 없을 때만 수행한다.

```mermaid
sequenceDiagram
  participant U as 담당자 화면
  participant C as 개인 장바구니 API
  participant D as D1
  participant O as 주문 API
  U->>C: 단건 견적 ID로 추가 / revision / 요청 키
  C->>D: 계정·판매·기한·CAS와 초안/영수증 원자 저장
  U->>C: 전체 재계산 + 초안 저장
  C-->>U: 현재 초안 + 별도 최신 주문 견적
  U->>O: quote / cartRevision / 동일 재시도 키
  O->>D: 주문·모든 항목·재고·초안 비우기·최근 접수 원자 batch
  O-->>U: 기존 또는 새 주문 ID
  opt 응답 유실
    U->>C: 본인 최근 접수 확인
    C-->>U: quoteId에 대응하는 기존 주문
  end
```

최종 주문 DB 커밋과 브라우저 응답 전송은 분산 트랜잭션이 아니므로 last_checkout와 원접수 중복 방지를 함께 사용한다. 초안 보관 기한은 읽기에서 처리하는 lazy expiry이며 주기적 물리 삭제·원본 카트 저장 계약·운영 동시 접수/규모 검수는 별도 미완료다.

## 공급사 원장 · v0.25

procurement-source는 금액/일자·예약/공급사 스냅샷·최종 권한/버전 단언·요청 중복과 감사 커밋을 공통 처리한다. procurement는 발주/응답·원가 합의와 지급/환급/정정, procurement-read는 범위 조회와 원가 검토 벡터, supplier-finance는 원통화 대사·현재 청구·검토 완료 마진과 CSV를 담당한다. 고객 수납 원장과 공급사 지급 원장은 합치지 않는다.

purchase_orders 상태/원가와 supplier_payments의 외부 처리 기록을 구분한다. purchase_events는 PURCHASE 또는 BOOKING 대상별 버전·실행자/요청 키를 고유하게 보존한다. booking_cost_reviews는 현재 예약 버전과 정렬된 발주 원가 벡터에 대한 명시적 전체 검토다. 지급 행만 바뀌면 원가 검토를 유지하고 비용/조건/발주 상태 변경은 무효화한다. 고객 예약 변경 자체는 공급사 채무를 삭제하지 않는다. 내부 직원에게도 원가와 원장/마진 권한을 분리한다. [사용법과 범위](procurement.md).


v0.26은 financial_files/financial_file_links와 billing_records/financial_events, supplier_vouchers를 추가한다. 거래/정산과 증빙 링크는 같은 권한/개정 검사 트랜잭션으로 커밋하고 R2 파일은 불변 키로 보존한다. 수동 정산 선언은 원장 합계와 독립이며 변경 시 검토 표시한다. 공급사 바우처는 고객 PDF와 별도 권한/서비스 자격/차수를 사용한다. [운영·한계](financial-evidence.md).


v0.27 agent_vouchers는 고객 문서 영역이며 공급사 내부 문서/증빙 원장과 접근 범위를 공유하지 않는다. 신규 발급은 기존 documents.generate, 파트너 다운로드는 현재 승인/업체/계정 범위를 검사한다. 작은 Thai OFL 글꼴·위치별 윤곽과 원문 Unicode 층을 로컬에서 생성하며 외부로 고객 텍스트를 보내지 않는다. [바우처 계약](agent-vouchers.md).

## 고객 재무 조정과 현금 분리

```mermaid
flowchart LR
  OP[finance.write + 현재 원장 검토] --> CAS[예약/원장/검토 snapshot CAS]
  CAS --> J[Agent 17분류 원장]
  J -->|청구 증액/감액| C[원본 청구 + 유효 조정]
  J -->|실제 고객 입금/환급| S[기존 settlement_entries 단일 연결]
  J -->|기타 수익/비용| P[검토된 기여 이익]
  J -->|기타 현금| O[독립 현금 기록 · 이익 중복 제외]
  C --> V[동일 JT/JO/정산·권한별 CSV]
  S --> V
  C --> B[예약 변경 시 재무 재검토]
  I[원본 인보이스] --> V
```

원본의 Income/Cost 분류는 원본 계산식 검증을 의미하지 않는다. [JHT 명시적 계약과 미완료 범위](agent-finance.md).

## 주문 재무 배분

주문 내부20항목 → 서버 현재 전체 재무 snapshot → 원본 통화 최소 단위/저장 FX/실제 KRW 배분 previewHash → 동일 입력 재검증 → D1 단일 transaction(부모 배분·자식 원장·기존 수납·예약별 증빙·부모/자식 감사). 이후 개별 정정과 전체 정정 모두 원본 벡터를 유지한다. [세부 흐름·한계](order-agent-finance.md).

```mermaid
flowchart LR
  O[JO 전체 현재 원장 snapshot] --> S[원본 통화 최소 단위 배분]
  S --> F[저장 FX + 전체 KRW 반올림 보존]
  F --> C[실제 확인 KRW 현금 별도 배분]
  C --> P[서버 previewHash / OP 검토]
  P --> T[D1 단일 transaction]
  T --> B[부모 배분 벡터]
  T --> J[JT별 journal / 기존 현금 원장]
  T --> E[예약별 증빙 / 부모·자식 감사]
  J --> V[같은 파트너·어드민 청구 / JO 합계]
```

## 청구 변경과 불변 문서

```mermaid
flowchart LR
  M[원장 저장 / 예약 기본 청구 변경] --> T[D1 transaction: 금액 + 문서 초안]
  T --> O[당시 인보이스 bytes / hash 검증]
  O --> R[lease로 PDF 생성 및 R2 보관]
  R --> P[같은 파일: 어드민 / 승인 파트너]
  O --> W[원본 부재: WAITING_LINK]
  R --> F[실패: 원장은 유지 / 발급만 재시도]
  M --> V[정정: 반대 방향 새 문서]
```

조정서는 청구 변화의 증거이며 현금·세금·서비스 문서를 대체하지 않는다. [발급·권한·복구·한계](financial-notes.md).

## 분류·상품 순서와 예약 보존

```mermaid
flowchart LR
  A[분류·정렬 관리 / CSV13종] --> C[현재 운영 버전 / 직원 권한 검증]
  C --> T[D1: 정의·연결·상품순서·감사]
  T --> P[공개 활성 경로만 카드·검색·번역]
  T --> Q[견적: 선택 상품·패키지 공개 분류]
  Q --> B[예약 transaction]
  B --> S[운영 분류: 공개·내부 별도 보존]
  S --> V[확정·취소: 동일 분류 버전 복사]
  S --> M[상품·패키지 변경: 새 분류 / 과거 보존]
```

이전 배치는 새 정의와 재사용 정의를 구분하며 즉시 되돌릴 때 공유 정의를 유지한다. [권한·규칙·검증 한계](catalog-organization.md).

## 예약 운영 업무·재검토

```mermaid
flowchart LR
  B[예약 상세 / 내부 업무함] --> F[OP·메모·표식·보류·기한 입력]
  F --> C[예약/업무 버전 + 실행자·담당자 권한]
  C --> T[D1 단일 transaction]
  T --> W[현재 업무]
  T --> E[변경 전후·사유·차수 이력]
  W --> Q[미처리/보류/기한·담당 필터 + 전체 합계]
  R[예약 버전 변경] --> V[검토 필요 / 완료 업무도 미처리 재포함]
  V --> B
```

원본 고객 예약·가격·재고와 별도 저장하며 `operations.read/write`로 보호한다. 파트너 응답·문서에는 포함하지 않는다. [규칙·경계](booking-workflow.md).


## 상품별 이용 통계·배정 읽기 모델

```mermaid
flowchart LR
  F[상품 다중 선택 · 주/월 · 상태 · 보존 태그] --> AUTH[statistics.read / dispatch.read]
  AUTH --> B[현재 JT 서비스 날짜·상태·인원·수량]
  B --> O[명시적 JO 연결 · 고유 주문 키]
  B --> C[현재 예약 버전의 보존 분류 · EXISTS]
  O --> SNAP[D1 batch · 전체/일자/상품 집계]
  C --> SNAP
  SNAP --> ZERO[빈 날짜/상품0 · 미기록 별도]
  ZERO --> UI[합계/달력/상품 표 · 필터 유지 기간 이동]
```

새 저장 모델 없이 기존76개 테이블을 사용한다. 예약/주문/수량/기록 인원을 구분하며 연락처·메모·개별 ID·금액을 반환하지 않는다. [산식·권한·한도·원본 미확인](traveler-statistics.md).

## v0.36 예약 파일 생성

목록과 공통 검색 조건 → 현재 직원/필드/양식 정책 → D1 조회 → R2 고정 데이터 → D1 멱등 작업 → 명시적 동기 생성/lease → 불변 CSV/OOXML → 현재 권한·SHA256 검증 다운로드. 외부 Queue/메일 자동 발송과 분리된 내부 작업이다. [구성·복구·제한](booking-exports.md).

## v0.37: 패키지 조건·이용권·검표

```mermaid
flowchart LR
  P[명시적 SYSTEM 패키지 정책] --> Q[견적에 현지 유효기간·인원 고정]
  Q --> TX[D1 예약·공유 재고 거래]
  TX --> M[수동 확정 대기]
  TX --> A[자동 확정]
  M --> A
  A --> TK[불변 코드 차수·PDF 대기행]
  TK --> R2[거래 후 PDF 렌더링·비공개 R2]
  TK --> CAS[예약·코드·검표 개정 CAS]
  CAS --> USE[카테고리별 검표·감독자 정정]
  USE --> AUDIT[이전·이후·요청 키 불변 이력]
  AUDIT --> PORTAL[동일 프론트·어드민 상태]
  R2 --> PORTAL
  TK --> VOID[재발행·취소 시 이전 코드와 PDF 무효]
```

검표는 상업 재고·금전·예약 상태와 독립적이다. 사용 기록은 취소·변경/주문 전체 처리 검토를 차단하며 명시적인 정정이 필요하다. 코드의 실제 관광지 입장 효력, 공급사 사전 매입/주문별 바우처는 별도이며 후속 범위를 유지한다. [운영 계약·권한·API·마이그레이션](package-tickets.md).

신규 6개 테이블과 코드별 시간 인덱스는 0034–0035에 선언했다. 운영 DB의 적용은 배포 기록을 확인한다.

## v0.38 공급사 입장 코드 원장

```mermaid
flowchart LR
  SR[공급사 상품·옵션 연결] --> TEMPLATE[티켓 템플릿·발행 단위]
  CSV[공급사 실제 원본 코드 CSV] --> BATCH[입고 배치·현지 유효기간]
  TEMPLATE --> BATCH
  BATCH --> FREE[미배정·만료·사용 중지 구분]
  BOOK[확정 예약·원본 인원·이용일] --> CAS[계정·공급사·개정·원본·자원 원자 검증]
  FREE --> CAS
  CAS --> ASSIGN[전체 수량 배정·이력]
  ASSIGN --> BOTH[동일 프론트·어드민 코드]
  BOOK --> REVIEW[예약 변경/취소 시 코드 숨김·재검토]
  ASSIGN --> RETIRE[전체 배정 회수]
  RETIRE --> HOLD[회수 검토·자동 재판매 없음]
  HOLD --> APPROVE[감독자·공급사 승인 근거]
  APPROVE --> FREE
```

판매 재고·고객 수납·공급사 채무와 별도 원장이다. v0.39 PRELOADED 자동 점유·발급과 v0.40 PER_ORDER 파일 발행은 연결했다. 실제 공급사 취소/입장 연동은 후속 범위다. [정확한 계약](supplier-tickets.md).


v0.40 주문별 공급사 원본 파일: [운영·데이터·권한·API·검증 계약](supplier-order-files.md). PER_ORDER 패키지, 원본 업로드와 인원 검토 후 불변 차수 발행, 동일 어드민/파트너 다운로드, 변경·취소/공급사 개정 시 재검토, 예약 변경/부모 주문의 단조 개정 토큰을 연결했다. 실제 공급사 입장·취소·메일·매입 자동 연결과 원본 거래 동등성은 별도 검증 범위다.

### 공급사 원본 파일 구성도

```mermaid
flowchart LR
  P[프론트 상품·패키지·옵션 선택] --> B[공통 예약 / 공유 재고]
  B --> C[수동 또는 자동 확정]
  C --> W[원본 발행 대기]
  O[어드민 원본 업로드] --> R[(비공개 R2 원본)]
  R --> M[파일별 인원·예약 조건 검토]
  W --> M
  M --> T[D1 권한·예약·공급사 CAS 거래]
  T --> L[(원본 파일·발행차수·이벤트 원장)]
  L --> G[현재 조건·범위·해시 재검증]
  G --> D[어드민 / 승인 파트너 동일 다운로드]
  X[변경·취소 / 공급사 개정] --> G
  L --> A[예약 변경 견적 / 부모 주문 검토 토큰]
```
