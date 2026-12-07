v0.112: `GET /api/admin/statistics/cash`는 `from/to`(한국 시간·최대366일), `basis=OCCURRED|RECORDED|UNDATED`, `party=ALL|CUSTOMER|SUPPLIER|OTHER`, `state=ACTIVE|ALL|VOIDED`, `q`(최대150자), `page`(50행), `locale`(6개 언어), `format=csv`를 받는다. 현재 사용자와 일치하는 `X-JHT-Subject`, `statistics.financial.read`와 확장 의존 권한을 반환 전까지 검사한다. 중복/미등록 조건·범위 밖 페이지는400, 원본 검토 필요409, 10,000행/합계 한도413이다. CSV는 동일한 전체 선택 결과이며 초과 시 잘라 반환하지 않는다. POST는405다. [계산·미상 시각·외부 잔액·개인정보 계약](cash-movements.md).

v0.102: 상품 상태의 검토 삭제·초안 복구 API `/api/admin/product-lifecycle`을 추가한다. 정확한 subject, `catalog.read`, 쓰기에는 추가로 `catalog.write`와 `catalog.publish`를 요구한다. PREVIEW/HISTORY/OPERATION은 GET이며 적용 POST는 검토 해시·상품/전역 개정·사유·고유 요청 키를 사용한다. [전체 입력·저장·복구 계약](product-lifecycle.md).

v0.55: `/api/admin/quote-logs`는 직원 전용 GET 목록/상세(`id`)/대상 검색(`view=targets`)과 POST `save-mappings`/`reconcile`을 제공한다. 요청 기간 `from/to`(한국 시간, 최대31일), `airport/serviceType/serviceDate/serviceTime/state/agencyId/traceId`, 50행 키 기반 `cursor`를 사용한다. 공항/서비스/이용 조건은 같은 항목에 적용한다. 고정 채널은 `JHT_B2B`뿐이다. 쓰기는 같은 사이트 JSON·최대128KB, 현재 관리 권한·검토·기대 버전을 요구한다. `save-mappings`는1~200행 `{productId,optionId,airportCode,serviceType,revision}`와 `requestKey`, `reviewed:true`; `reconcile`은 상세에서 표시한 안전한 저장 결과 근거의 `evidenceHash`와 `{id,revision,reviewed:true}`다. 성공 견적 응답과 기록된 거절에는 `X-JHT-Quote-Trace`가 같은 저장 견적 ID로 연결된다. 기존 프론트 견적/예약 본문은 유지한다. [전체 상태/개인정보/한계](quote-history.md).

v0.54: `/api/admin/migrations`의 stage 요청에 `mode: "CALENDAR_APPEND"`를 추가한다. 네 종류 달력만 기존 원본 ID에 연결하며 `NEW_PRODUCTS`가 기본이다. mode를 fingerprint에 포함하고, 저장된 v4 계획으로 apply/rollback을 분기한다. stage/배치 GET은 비공개 `calendarRows` 검토 데이터, summary는 mode·현재 상품·counts를 반환한다. 기존 권한에 add-on 달력만 `addons.write`를 더하며 공개 상품의 달력 추가를 허용한다. 기존 키 덮어쓰기·활성 재고 하향·같은 날짜의 예약을 둔 되돌림을 최종 SQL에서 거절한다. [입력·복구 계약](calendar-migration.md).

v0.53: 기존 `/api/admin/migrations`의 표준 유형에 `transfer_rules`·`transfer_bindings`를 추가한다. 운송 CSV의 stage/apply/rollback에는 `migrations.manage`와 `transfer.write` 및 의존 권한이 필요하다. 검토 응답의 `summary.transferReview`는 신규/재사용 규칙의 정규화 조건과 원본→JHT 연결을 제공한다. [전체 열·원자 등록/되돌림·한계](transfer-migration.md). 신규 외부 자격증명은 없다.

v0.52: 운송 규칙 관리 `/api/admin/transfer-rules`의 조회/선택지와 RULE/BINDINGS PREVIEW→APPLY, 공개·원래 예약 업체 범위의 `/api/transfer-rules`를 추가했다. 실제 견적·주문함·예약/변경·문서는 같은 고정 운송 선택·요금/환율을 사용한다. [요청·권한·시간·요금 순서](transfer-rules.md).

# API와 서버 권한

v0.58: `/api/admin/service-areas` GET은 개요, `mode=choices`는 실제 상품/UNIT 선택지, `mode=event&id=...`는 불변 변경 상세를 제공한다. POST는 CITY/AREA/AIRPORT/ROUTE/BINDINGS/DELETE의 PREVIEW→APPLY와 전후 해시·지역/판매 개정·검토·사유·동일 요청 키를 사용한다. `service-areas.read/write`, Origin·현재 주체와 마지막 SQL 권한을 검사한다. 공개 `/api/service-areas?productId=...&optionId=...`는 정확한 상품/옵션 공개 범위를 적용하며 `bookingId` 사용 시 원래 예약 접근 권한을 요구한다. 위치 선택은 `{from,to}`의 공항/서버 확인 위치 ID만 받으며 클라이언트 좌표·요금을 신뢰하지 않는다. `/api/maps/config`는 비밀이 아닌 타일 URL/출처만 반환한다. 기존 `/api/admin/migrations`에는 지역5종과 비공개 검토/원본 권한, v5 계획·같은 거래 등록/되돌림을 추가했다. 내보내기는35개 허용 필드이며 출도착지는 개인정보, 지역 요금은 재무 권한을 요구한다. [한도·계약](service-areas.md) · [CSV 열/권한](service-area-migration.md).

v0.57은 `/api/admin/agreements`의 조회/초안 저장과 6언어·이미지 검토 후 게시/회수, `/image` 업로드와 `/image/resume`의 본인 IMAGE 키 복구를 추가한다. `agreements.read/write/publish`를 분리한다. 공개 `/api/agreements`와 로그인 주체별 `/read`, 실제 대상의 `/consents`·`/archive`·`/image`를 연결한다. 단일/전체 주문 견적의 `agreementRequirements`를 접수 시 `agreementAcceptance`와 대조하며 주문함도 같은 최종 거래를 사용한다. 새 약관이 게시되면 옛 견적을 다시 계산해야 하지만 이미 성공한 접수의 재전송과 원래 동의는 보존한다. Origin·현재 주체, 증적 시각·해시·대상·언어는 서버와 최종 SQL이 검사한다. [요청·권한·이력·한도](agreements.md).

v0.56은 `/api/admin/supplier-access`, `/api/admin/support-access`, `/api/supplier`, `/api/external-invite`를 추가한다. 내부 공급사 API는 GET 역할/공급사/계정 및 `view=orders|share-preview`, POST `save-role|invite|edit-account|renew-invite|publish|revoke-share`를 제공한다. 기술지원 API는 GET 기간/상태/상세와 POST `request|approve|reject|renew-invite|revoke`다. 공급사 본인 API는 계정·공개 발주·허용 상품·지급 잔액 조회와 검토한 발주 응답을 제공한다. 모든 새 POST는 같은 origin의 JSON·최대64KB 본문과 인증 주체에 일치하는 `X-JHT-Subject`를 요구한다. 초대는 fragment의 토큰을 화면 메모리에서 전달하는 `preview`와 검토 해시/동의/요청 키를 포함한 `accept`로 구분한다. 서버는 이메일·현재 신분·개정·권한·SQL 실행 시각을 재검사한다. 원문 토큰은 최초 발급 때만 반환하고 감사/재전송 결과에 남기지 않는다. [정확한 동작·운영 제한](external-access.md).

v0.51은 직원 전용 자원 마스터/예약 점유 API를 추가한다. `resources.read/write`, 기존 `dispatch.read/write`를 구분하고 변경 트랜잭션에서 현재 권한을 재검사한다. [경로·본문·개정·재전송 계약](physical-resources.md).

v0.50은 화면 코드를 분리하며 데이터/API 계약과 서버 권한은 변경하지 않는다. 로딩/실패 안내와 빌드 자산 검사만 추가한다. [브라우저 자산](browser-assets.md).

v0.49 `GET /api/bookings/detail`과 전체 예약 상세를 반환하는 처리 응답은 `viewerSubject` 및 `capabilities.sections`를 제공한다. 현재 주체가 보낸 `X-JHT-Subject`가 있으면 일치 여부를 검사하며, 헤더 없는 기존 GET도 인증/업체 범위를 검사한다. 부속 영역의 표시 안내는 각 영역 API의 권한 검사를 대체하지 않는다. [영역별 계약·겸임 계정·화면 갱신](booking-detail-operations.md).

Sites 플랫폼의 사용자 ID를 인증 주체로 사용한다. POST는 같은 origin의 JSON 요청이어야 한다. 클라이언트 role·업체 ID·가격을 권한이나 요금의 근거로 삼지 않는다. 응답에 요청 fingerprint·초대 해시·서버 키·R2 키를 반환하지 않는다.

| 경로 | 메서드 | 범위·내용 |
| --- | --- | --- |
| /api/admin/site-content | GET, POST | site.read 조회, site.write 초안/복원/이미지 사용 중지/업로드 복구, site.publish 발행/철회. X-JHT-Subject 필수. overview/document/history/choices/assets/preview 및 본인 요청 결과 operation 조회. SAVE는 reviewed:false·요청 키 APPLY로 초안만 한 번에 저장. 발행/철회/복원은 PREVIEW→전후 검토 해시·사유·확인·요청 키 APPLY. [전체 계약](site-content.md) |
| /api/admin/site-assets | POST | site.write, 현재 주체·Origin·목적별 형식/크기·Idempotency-Key. 원본 바이트/SHA와 같은 예약을 재사용하며 UPLOADING→READY 이력 원자 저장 |
| /api/admin/site-assets/:id | GET, HEAD | site.read 직원 전용 READY 이미지. 역할/파일 개정·실제 바이트 SHA 재검사, private/no-store |
| /api/site-content | GET, HEAD | 공개 포털/홈페이지/공지/별도 페이지. locale/surface/slug만 허용하며 실제 계정의 audience/업체 판매 범위는 서버가 결정. 내부 설정·메모 제외 |
| /api/site-assets/:id | GET, HEAD | 현재 공개 참조·정확한 공개 개정·기기/대상/상품 범위가 허용하는 파일만 응답. R2 읽기 후 권한·개정과 바이트 SHA 재검사 |
| /api/admin/affiliates | GET, POST | affiliates.read/write. overview·choices(활성 내부 직원 최소 선택 정보). finance.read 계좌 원문/finance.write 편집 분리. SETTINGS/PROFILE/GROUP/MEMBERS PREVIEW→개정·해시·사유·검토·요청 키 APPLY. 최근 설정 이력80건이며 재무 이력 모드는 미지원. [전체 범위](affiliates.md) |
| /api/admin/affiliates/accounts | POST | affiliates.write. INVITE/REVOKE/REINSTATE PREVIEW→같은 설정/계정 개정·해시·사유/검토·요청 키 APPLY. 원본 초대 링크는 신규 발급 성공 시 한 번 반환. 이메일 전송 없음 |
| /api/affiliates/referral | POST | visit는 공개·동일 origin JSON, 상태/만료만 반환하며 HttpOnly 쿠키 설정. claim은 로그인·X-JHT-Subject·요청 키·서버 쿠키 검사, 내부 직원/자기 추천/만료/이전 방문 차단 |
| /api/affiliates/invitation | POST | 로그인·X-JHT-Subject·일치 이메일. preview 최소 본인 정보, accept는 명시적 검토·요청 키. 계정 연결만 허용하며 직원/업체 승인 권한 부여 없음 |
| /api/affiliates/me | GET | 로그인·X-JHT-Subject. 현재 활성 외부 제휴자 본인 프로필/그룹/추천 스위치만 반환. 임의 제휴자 쿼리 및 내부 직원 접근 차단 |
| /api/admin/affiliates/finance | GET, POST | affiliates.read + finance.read 조회 / finance.write 변경. X-JHT-Subject 필수. GET bookingId의 당시 규칙·현재 금액/검토·지급/반환/정정·수령 계좌. REVIEW/PAYMENT/RETURN/VOID PREVIEW→현재 스냅샷 토큰·해시·사유/검토·요청 키 APPLY, 실제 현금은 actualConfirmed 필수. 비용과 현금을 분리·중복 차단. GET mode=list/csv는 q/affiliateId/from/to/status/currency/review/page/locale의 같은 조건으로 전체 합계·50건 페이지 또는 최대10,000후보 전체 CSV. 실제 송금은 실행하지 않음 |
| /api/affiliates/finance | GET | 현재 CLAIMED/활성 외부 신원과 X-JHT-Subject 필수. mode=list/csv 또는 mode=detail&bookingId. 본인 귀속만, 임의 affiliateId·직원 접근·중복/알 수 없는 필터 차단. 내부 사유·직원·원문 계좌/거래 참조·금융 토큰 미반환, POST 미지원 |
| /api/products/coupons | GET | 공개 boolean `enabled` 한 개. 코드·이름·대상·메모·사용량은 공개하지 않음 |
| /api/admin/coupons | GET, POST | coupons.read/write. history는 coupons.history 추가, choices는 상품/패키지. DEFINITION/SETTINGS PREVIEW→개정/해시/사유/검토/요청 키 APPLY. 고객/계정/날짜/주문 사용 이력 및 실제 JO/JT 링크. [규칙·거래·문서](coupons.md) |
| /api/products/addons | GET | productId/date/packageId/optionId/slotId/locale. 공개 참고가·가능 여부·잔여 수량만 반환. bookingId 지정 시 로그인 및 동일 업체/예약 변경 권한 검사 후 본인 점유만 제외. 공급사/원가 비공개 |
| /api/admin/addons | GET, POST | addons.read/write. mode=choices 또는 productId/from/to/before, bookingId의 당시 원가 조회는bookings.read도 필요. MODEL/CALENDAR PREVIEW→같은 개정·해시·검토/사유/요청 키 APPLY. 기존 예약 보존·합산 재고 검사 |
| /api/admin/agency-pricing | GET, POST | agency-pricing.read/write, catalog.read 의존. 그룹·멤버·업체/상품/SKU/인원/시간/기간 규칙·공개/미지정 요금. PREVIEW → 동일 개정/해시·사유/요청 키/확인으로 APPLY, 최대100가격 규칙 또는 sales-bulk 최대1,000판매 조합(허용/중지/상속), 전체 CAS/권한 검사·재시도·고정 예약 가격 보존. [운영·원자 거래](agency-pricing.md) |
| /api/admin/statistics/financial | GET | statistics.financial.read(8개 조회 의존). mode=choices 또는 현재 원장 필터/그룹/페이지; format=csv&export=bookings/groups/days는 같은 조건 전체 최대10,000후보. RANGE366일/ALL sparse·KRW·private/no-store. POST는405. [세부 계약](financial-statistics.md) |
| /api/bookings/vouchers | GET | bookingId. 내부 documents.read 또는 승인 업체 Master/Sub 범위의 Agent 문서 메타데이터. 생성 token은 documents.generate에만 반환 |
| /api/admin/bookings/vouchers | POST | documents.generate·X-JHT-Subject·requestKey·현재 token·검토/사유.14선택 locale·여행자/금액·수집 명단·참조/안내·선택 reissue |
| /api/bookings/voucher | GET | id, format=pdf/html/copy, 선택 archive=1. 현재 업체/역할·예약/차수·파일 해시/크기 재검사 |
| /api/admin/financial-files | GET/POST | 내부 finance 또는 payables 범위. 대상별 파일 조회/최대1MiB raw 업로드. POST는 Idempotency-Key·X-JHT-Subject·target revision 필수 |
| /api/admin/financial-files/[id] | GET | 같은 내부 범위·현재 권한·원본 해시 검사, attachment/no-store. 고객 차단 |
| /api/admin/financial-files/retire | POST | 같은 범위 write·개정·사유·requestKey. 미참조만 은퇴, 물리 삭제 아님 |
| /api/admin/billing/agent, /api/admin/billing/supplier | GET/POST | finance 또는 payables read/write. 대상/token/revision·검토·상태·처리일·메모/증빙, Agent 수납 계정 참조. 선언은 원장에 금액을 만들지 않음 |
| /api/admin/purchases/vouchers | GET/POST | procurement.read + documents.read / generate. 최신 소스 token·검토·표시 설정·사유·requestKey·선택 reissue |
| /api/admin/purchases/voucher | GET | id, format=pdf/html/copy, 선택 archive=1. 내부 문서 권한·현재 합의/서비스 자격·해시 검사 |
| /api/admin/suppliers | GET/POST | suppliers.read/write. 50건 목록·필터, supplierId 상세/상품/100건 이력, save-supplier/save-resource. 개정·요청 키·SKU 유일성·부모/카탈로그/권한 트랜잭션 검사 |
| /api/admin/dispatch | GET/POST | dispatch.read/write. 날짜별 현황/50건 페이지·최소 공급사 선택지, 개별/일괄 save/clear·day-note. 예약/배정/부모 개정·현재 권한·옵션 연결 원자 검사 |
| /api/admin/amendments | GET/POST | bookings.amend. 공개 판매 선택지/기존 답변, preview. apply·합의 총액 견적은 finance.write도 필요. 자기 점유 보정·버전/권한/재고/메일/배정 검사 후 변경 적용 |
| /api/session | GET | 본인 로그인·직원 권한·파트너 범위만 반환하는 경량 세션 조회 |
| /api/admin/migration-assets | POST | migrations.manage 및 media.write. copy/link/reset/finalize, 파일 lease·자산/상품/권한 CAS·SHA-256·저장 검증 |
| /api/admin/staff | GET/POST | staff.manage. 역할·초대·재발급·역할/상태 변경·이력. 실행자 권한 내 위임 |
| /api/staff/invitations/accept | POST | 유효 토큰·이메일·활성 역할 확인 후 stable subject 연결 |
| /api/bootstrap | GET | 공개 카탈로그·본인 로그인/파트너 상태·locale=ko/en/zh-CN/ja/id/es. catalogView=cards는 본문/설정 없는 요약 목록 |
| /api/products/detail | GET | 공개 상태의 productId 한 건·locale별 전체 상세. 초안/보관은 404 |
| /api/availability | GET | 공개 상품의 일자/시간대 판매 가능 조건. view=calendar는 본문/판매 모델/운영 필드를 제외한 폴링 응답 |
| /api/media/:id | GET | 공개 상품 미디어·형식·범위 요청 검사 |
| /api/partner/account | GET | 본인 업체·역할·활성 상태 |
| /api/partner/apply | POST | 로그인한 최초 업체 신청·반려 후 재신청 |
| /api/partner/team | GET/POST | 활성 Master의 Sub 목록·초대·중지/활성·링크 재생성 |
| /api/partner/invitations/accept | POST | 유효 토큰·초대 이메일 확인 후 로그인 ID에 연결 |
| /api/quotes | POST | 승인/활성 계정. 서버 계산·업체/계정 고정·10분 견적 |
| /api/bookings | GET/POST | Master 업체 전체 / Sub 본인 조회. 접수는 견적 소유자만 |
| /api/bookings/cancellation | GET/POST | 예약 범위별 취소 이력·create/accept/withdraw. 최신 제안 개정과 동의 검사 |
| /api/admin/cancellations | GET/POST | bookings.read 요청 큐. decline은 bookings.cancel, propose/approve는 bookings.cancel 및 finance.write |
| /api/bookings/detail | GET | 같은 업체/소유 범위 상세·상태 이력·문서 상태. 공유한 확정 배정만 파트너 축약 반환, dispatch.read 직원은 내부 배정/이력 |
| /api/bookings/document | GET | 같은 범위. 확정/문서 버전 검사 후 PDF. edition 지정 보관 사본은 같은 예약으로 제한·SUPERSEDED 표시, 취소/반려 시 전체 410 |
| /api/settlements | GET | 같은 범위의 전체 집계·50건 페이지·인보이스 링크 |
| /api/settlements/detail | GET | 같은 범위의 예약별 수납 원장 |
| /api/settlements/csv | GET | 같은 범위 CSV·필터·10,000건 제한 |
| /api/chat | POST | 승인/활성 계정. 조회 가능한 예약만 상담 컨텍스트에 포함 |
| /api/handoff | POST | 승인/활성 계정의 OP 문의 |
| /api/admin/partners | GET/POST | 운영자 신청 목록·버전 검사 승인/반려/중지 |
| /api/admin/bookings | GET | 운영자 예약 목록·검색·상태 필터 |
| /api/admin/bookings/status | POST | 운영자 확정/반려/취소·예상 버전·요청 키 |
| /api/admin/bookings/documents | POST | 운영자 문서 재시도·기존 확정 예약 발급 |
| /api/admin/bookings/email | POST | 운영자 수신자 고정·동일 PDF 2개 명시적 발송 |
| /api/admin/bookings/email/check | POST | 불확실 발송 결과 조회·재전송 없음 |
| /api/admin/settlements | POST | 운영자 수동 입금/환급 기록·잔액·중복 검사 |
| /api/admin/settlements/void | POST | 운영자 사유 있는 정정·원본 보존 |
| /api/admin/translations | GET/POST | 운영자 원문·언어별 초안·AI 생성·검토 공개·버전 |
| /api/admin/commerce | GET/POST | 상품·일자 요금/재고·할인·환율·이력 |
| /api/admin/selling | GET/POST | 패키지·옵션·공유 그룹·시간대·판매일 |
| /api/admin/media | POST | 미디어 저장·형식·크기 검사 |
| /api/admin/document-settings | GET/POST | 발행사 정보·새 문서부터 반영 |
| /api/admin/mail-connection | POST | Google 발송 계정·한도 검사 |
| /api/admin/inquiries | GET | 운영자 문의 목록 |
| /api/admin/settings | GET | 연결 플래그. 비밀 값 제외 |
| /api/admin/migrations | GET/POST | 운영자 CSV 템플릿·이력·비공개 원문·검증 배치·초안 등록·되돌림. 제한된 별도 업로드 경로 |

정산 조회의 `from`, `to`는 서비스일 YYYY-MM-DD이며 최대 366일이다. `agencyId`는 운영자만 업체 필터로 사용한다. `paymentStatus`는 UNPAID/PARTIAL/PAID/REFUND_DUE/CANCELLED/NOT_INVOICED다. `page`는 1부터 시작한다. 모든 합계는 필터 범위 전체의 SQL 집계다.

## 일관성

- 예약: 사용자/요청 키·견적 고유 제약, fingerprint, 판매 버전·활성 계정·현재 재고 검사.
- 상태: 예상 버전·허용 전환·요청 키·상태와 이력을 같은 batch로 저장.
- 초대: 소속 Master, 원자적 20개 제한, 이메일·ID·업체 slot 고유 제약.
- 정산: 요청 키/fingerprint, 잔액 조건부 INSERT, 사유 있는 정정 이력.
- 문서: 예약당 작업 1개, 확정 버전·lease·R2 원본·SHA256.
- 번역: 현재 원문 해시·수정 버전·검토 상태. 지난 원문 번역은 새 원문에 사용하지 않음.
- 이메일: 앱과 Google 브리지에 발송 ID 보존. UNKNOWN은 상태 확인 전에 자동 재발송하지 않음.

## 내부 직원 권한

어드민 경로는 소유자 또는 [업무별 권한](staff-permissions.md)이 필요하다. 가격·재고 달력과 미리보기는 해당 read 권한별로 응답 필드를 제한한다. 문서/메일/정산 처리 버튼은 서버 capability를 따른다. 콘텐츠 저장은 보호된 가격/공개 필드 비교 전에 전역 revision을 검사하고, 실제 저장의 CAS와 직원 계정/역할 revision을 같은 트랜잭션에서 검증한다. 비공개 미디어 조회는 catalog.read, 업로드/정렬/숨김은 media.write가 필요하다.

## 상품 운영 시각·본문

가용성은 운영 timezone과 bookingCutoffAt을 포함하며 마감된 날짜/시간대의 available은 false다. 견적은 현지 규칙·마감 instant·정책을 보존하고 expiresAt을 제한한다. 예약 저장은 실제 DB 시각과 재고·계정·판매 revision을 같은 SQL에서 확인한다. 상품 content/rules는 서버에서 정규화하고 운영 시간대/마감은 catalog.write+inventory.write, 정률 정책은 catalog.write+pricing.write가 필요하다. 본문 HTML은 안전한 서식·이미지 참조로 정리하며 번역 필드에 원본 HTML/이미지 URL을 편집 가능한 값으로 넣지 않는다.

## 여행자·예약 입력

상품/옵션 bookingRequirements와 CSV bookingRequirementsJson은 명시적 24개 여행자·10개 주문 필드, REQUIRED/OPTIONAL/NOT_COLLECTED, NONE/AT_LEAST_ONE/EACH, 현장 연락처·지점 ID를 검증한다. quote는 설정만 반환한다. bookings POST의 bookingAnswers는 원견적의 설정·인원으로 검증하고 값까지 fingerprint에 포함한다. 실패 응답 issues는 scope/index/field/code만 제공하며 개인값을 포함하지 않는다. 전체 답변은 기존 예약 범위에서만 조회하고 금융/상담 응답에서 제외한다. 재전송은 원예약 설정을 사용한다.

취소 요청/제안/동의는 재고와 청구액을 변경하지 않는다. 최종 승인은 동의된 저장 금액만 사용하며 상태 변경·재고 반환·취소료·문서 무효화를 같은 batch로 처리한다. API는 실제 공급사 취소/현금 환급을 실행하지 않는다.

이미지 업로드와 이전은 MIME·파일 시그니처·이미지 10MB/동영상 24MB를 검사한다. placement=RICH_TEXT는 이미지만 받으며 갤러리에 중복 노출하지 않는다. 이전 파일이 READY·linked_revision>0이 되기 전에는 공개/공개 상태 저장을 거절한다.

## v0.21 변경 요청

- GET/POST /api/bookings/changes: 승인 파트너 예약 범위의 이력·mode=choices·create/accept/decline/withdraw.
- GET /api/admin/changes: bookings.read; 상태/검색/페이지 50개 운영 큐.
- POST /api/admin/changes: preview/decline은 bookings.amend, propose/approve는 finance.write 추가. preview 합의 총액도 finance.write 필요. requestId/revision/중복 키를 검사하며 최종 승인은 내부에서 생성한 최신 견적과 저장된 동의 입력만 적용한다. 클라이언트가 내부 요청 문맥이나 동의 지문을 지정할 수 없다.

세부 상태·CAS·만료·원자 적용 계약: [변경 요청](change-requests.md).

## v0.22 여러 항목 주문

- POST /api/orders/quote: 승인 계정/내부 접수 권한, 1~20개 고유 line key와 판매 선택으로 서버 견적.
- POST /api/orders: owner 견적 + 항목별 입력 + 공통 연락처 + requestKey. 새 접수 201/동일 재전송 200. 모든 항목을 한 트랜잭션에서 검사/저장한다.
- GET /api/orders: 본인/업체 범위, 페이지50/검색/파생 상태 필터.
- GET /api/admin/orders: bookings.read 전체 목록.
- GET /api/orders/detail?orderId=: 주문 범위 및 documents.read/finance.read 보호. 내부 전체 예약 조회 권한을 문서·수납 조회로 확대하지 않는다.

개별 booking-detail 응답의 order는 부모 ID/참조/위치/항목 수다. [주문 계약](orders.md)에 남은 통합 처리 범위를 명시했다.

## v0.23 주문 전체 작업과 통합 PDF

- POST /api/admin/orders/status: bookings.confirm(전체 대기 확정) 또는 bookings.cancel(전체 반려/활성 취소). orderId, targetStatus, versionToken, reason, reviewed=true, requestKey 필요. 모든 항목 버전/열린 요청·발송을 같은 최종 트랜잭션에서 검사한다. 충돌409, 권한403; 안전한 동일 요청 재시도는 replay한다.
- POST /api/admin/orders/documents: documents.generate. 대기 없는 발급 가능 주문만 현재 통합 문서를 재시도한다. 문서 읽기 권한을 암묵적으로 부여하지 않는다.
- GET /api/orders/document?orderId=&kind=confirmation|invoice[&edition=]: 승인 파트너 주문 범위 또는 documents.read 내부 직원. 현재 지문/허용 종류/READY/R2 존재/전송 전 버전 검사를 거친다. 보관본은 X-JHT-Document-State=SUPERSEDED, 전체 서비스 종료 시 과거 확정 문서410. 공개 캐시하지 않는다.
- GET /api/orders/detail: versionToken, pendingRequests, 별도 confirm/cancel/generate capabilities, 권한에 따른 통합/항목 문서와 주문 이력을 추가한다.
- GET /api/admin/document-settings: documents.settings, CJK 캐시 준비 메타데이터 추가. POST 같은 API의 op=prepare-cjk-font는 고정 라이선스 글꼴만 검증·캐시하며 발행사 revision/정보를 변경하지 않는다. 기존 op 없는 발행사 저장 계약은 유지한다.

## v0.24 개인 저장 장바구니

- GET /api/cart: 승인 파트너 또는 내부 접수 권한의 본인 초안. X-JHT-Subject는 인증된 subject와 일치해야 한다. 최초 읽기 행 생성 없음. 만료 시 개인정보 초안 제거와 단조 revision 갱신. 다른 owner 지정은 지원하지 않는다.
- POST /api/cart: op=put-line/remove-line/clear/save-draft/requote, revision, requestKey. put-line은 lineKey+본인 단건 quoteId+선택적 bookingAnswers만 받는다. save-draft는 현재 전체 항목 키에 대한 입력과 contact를 정규화한다. 미완성 필수값은 초안에만 허용한다. 같은 정규 초안은 unchanged=true로 revision/기한을 유지한다.
- requote는 저장 선택을 최신 서버 조건으로 다시 계산하며 현재 cart와 별도 quote.id/expiresAt/signature를 반환한다. 재전송된 오래된 quote.signature는 현재 cart와 다를 수 있다. CAS/판매·계정 충돌409, 소속/권한403, 인증 subject 불일치401, 임의 소유자/금액/스냅샷 필드는400.
- POST /api/orders의 선택적 cartRevision은 저장 버전/항목·가격·판매 개정/입력 설정을 최종 SQL에서 검사하고 주문/재고/초안 소비를 원자 적용한다. 과거 클라이언트의 cartRevision 없는 주문 계약은 유지한다. 성공 후 최근 quoteId/orderId 참조를 cart.lastCheckout에 보존한다. 동일 원접수 재전송은 이후 새 초안을 소비하지 않는다.

각 API는 기존 비공개 응답·CSRF·크기 제한을 따른다. 장바구니 자체1.5MB/20항목 상한 이외에 HTTP 입력 한도가 먼저 적용될 수 있다. 30일은 실제 변경부터이며 주기적 물리 삭제 작업은 포함하지 않는다.

## v0.25 공급사 발주·원가·정산

- GET /api/admin/purchases: procurement.read. 서비스일 from/to(최대366일), 검색/공급사/상태/페이지50 목록. mode=bookings는 해당 범위의 활성 예약 최대50개를 선택한다.
- GET 같은 API의 bookingId=: 예약별 최대50발주·현재 예약·과거 원가 스냅샷·처리 이력과 발주 작성자용 정확한 예약 옵션 공급사 선택 목록. payables.read가 있어야 entries/금융 요약/전체 원가 검토를 반환한다.
- POST /api/admin/purchases: procurement.write. save/submit/accept/decline/cancel/revise/review와 요청 키·사유·현재 bookingVersion·발주 revision을 검사한다. 외부 발송·수락 호출이 아닌 담당자 기록이다. 신규/초안/변경은 활성 공급사와 예약 SKU 연결, 최종 예약/공급사/리소스/역할 개정을 같은 batch에서 검사한다.
- GET /api/admin/supplier-finance: payables.read. mode=bookings는 미원가 예약도 포함해 현재 청구/원가·검토 유효성·완료 마진을 반환한다. mode=statement는 발주 채무/원통화 지급·환급을 통화별로 구분한다. supplierId가 있는 예약 마진은 그 공급사가 연결된 예약 전체 기준이다.
- POST 같은 API: payables.write. record는9개 category/채널·방향·원통화 정수 최소단위·실제 정산 원화·방법/참조/날짜/메모, void는 기존 기록/사유를 저장한다. cost-review는 현재 예약 버전/review revision/costToken에 대해 전체 원가 검토를 기록한다.
- GET /api/admin/supplier-finance/export: 같은 권한·필터, 최대10,000행. 문자 필드 수식 주입 보호와 원통화 소수 단위 표시. 실제 송금/게이트웨이·외부 계정 잔액 변경은 없다.

원가/원장의 동시 작업은 발주 revision, 고객 예약 버전, 역할을 최종 트랜잭션에서 검사한다. 같은 실행자/요청 키 재전송은 기존 결과, 다른 입력은409다. 표준 입력/CSRF/no-store 보호를 유지한다. 원장 기록 권한이 없는 원가 조회자는 금융 이벤트도 받지 않는다. [상세 계약](procurement.md).

v0.26 신규 POST는 subject 일치 헤더가 필수이며 기존 인증 POST도 헤더를 제공한 경우 일치해야 한다. 정산/공급사 거래는 선택 attachmentIds·occurredTime·paymentTimezone을 지원하며 관리자 수동 billingStatus 필터/CSV를 실제 잔액과 분리한다. [보관·시간·문서·재시도 계약](financial-evidence.md).

v0.27 Agent 바우처는 고객용 별도 endpoint이며 금액 원장/기존 invoice를 변경하지 않는다. 과거/취소 문서·동시 생성·실패 재시도·권한은 [Agent 문서 계약](agent-vouchers.md)을 따른다.

## Agent 재무 · v0.28

GET /api/admin/agent-finance?bookingId=… 는 finance.read 전용 현재 token/잔액/비공개 원장이다. POST는 finance.write, 같은 Origin/JSON/X-JHT-Subject, requestKey, token, reviewed=true, 내부 reason이 필요하다. op=record/void/review. record는 17분류 중 허용 effect를 직접 고르고 KRW/최소1·최대100억 정수, 날짜/선택 시각·시간대/같은 예약 증빙을 제출한다. 청구 조정은 publicReason이 필수다. void는 entryId가 필수이며 원본·증빙은 보존한다. 고객 조회는 기존 scoped settlement/detail의 공개 청구 조정만 포함한다. 현금·청구·기타 수익·비용의 의미와 한계는 [계약](agent-finance.md)을 따른다.

## 주문 Agent 재무 · v0.29

GET /api/admin/orders/finance?orderId=… 는 finance.read 전용 항목별 현재 token/잔액과 최근50배분 이력이다. POST op=preview는 finance.read의 비저장 계산이며 record/void/review는 finance.write와 같은 Origin·현재 Subject·reviewed/사유/요청 키가 필요하다. record는 token·previewHash·분류/효과·원본 통화/sourceAmountMinor/fxMicros·현금 actualKrw·배분 모드/allocations를 받는다. 직접 배분은 항목별 sourceAmountMinor와 외화 현금 actualKrw 합계를 검증한다. void는 batchId의 남은 유효 자식 전체를 정정하고 review는 선택 자식의 현재 버전을 검토한다. 단일 /api/admin/agent-finance도 같은 외화 원본·확인 원화 입력을 지원하며 기존 KRW amount 요청을 유지한다. [전체 계약](order-agent-finance.md).

## 청구 조정 문서 · v0.30

- `GET /api/financial-notes?bookingId=JT_ID` 또는 `orderId=JO_ID`: 정확히 한 범위. 모든 구성 JT의 현재 권한 검사. 공개 원문·발급 상태·정정/검토 표시와 파일 링크. 최대200개.
- `GET /api/financial-notes/document?id=NOTE_ID`: READY PDF, 크기/SHA 및 읽기 전후 권한 재검사. `invoiceBookingId=JT_ID`를 함께 지정하면 연결된 보관 인보이스. 직원에게 원본은 documents.read 요구. 취소 서비스 문서를 재활성화하지 않는다.
- `POST /api/admin/financial-notes`: noteId/reason/reviewed/requestKey, finance.write 및 X-JHT-Subject. 발급만 재시도. ledger 변경 없음.

재무 record/void 응답의 noteIds는 그 금액 transaction에서 저장한 문서를 가리킨다. PDF 실패도 원장 저장 성공을 유지하며 문서 상태로 노출한다. [계약](financial-notes.md).

## 상품 분류·순서 · v0.31

`GET /api/admin/catalog-organization`는 catalog.read, 원자 조회한 현재 운영 버전·정의·최소 상품/패키지 메타·연결을 반환한다. POST는 catalog.write, save-group/delete-group은 catalog.publish도 요구한다. 동일 출처 JSON·현재 X-JHT-Subject와 revision이 필수다. 작업은 save-group/save-tag/delete-group/delete-tag/assign/sort이며 전체 CAS·직원 권한·감사를 한 transaction으로 처리한다. 공개 catalog DTO에는 공개·활성 경로 및 활성 패키지 태그만 포함한다. `/api/bookings/detail`의 internalClassification은 bookings.read 직원에게만 제공하며 별도 보존 자료에서 조회한다. 고객의 snapshot.classification은 선택한 공개 분류만 포함한다.

새 공개 태그 그룹을 CSV로 적용할 때 migrations.manage와 catalog.publish를 같은 transaction에서 검사한다. 새 CSV 계획v2는 정의 차이와 이전 정의 해시를 보존한다. 소급 예약 분류는 만들지 않는다. [입력·한계](catalog-organization.md).

## 예약 운영 업무 · v0.32

`GET /api/admin/workflows`는 operations.read와 bookings.read가 필요하다. 기본 mode는 업무함이며 q/marker/state/pendingParty/assigneeMode/operatorId/due/needsReview/bookingStatus/from/to/dateBasis/page를 받는다. state=PENDING은 파생 미처리·보류, ALL은 전체다. mode=choices는 활성 담당 후보, mode=detail&bookingId=…는 현재 예약/업무와 이력50개를 반환한다. beforeRevision 커서로 이전 이력을 조회한다. POST op=save는 operations.write·같은 Origin JSON·현재 X-JHT-Subject·bookingId/bookingVersion/revision/operatorId/document/reviewed/reason/requestKey가 필요하다. document는 pendingParty(NONE/AGENT/SUPPLIER/OP)/state/note/markers/nextAction/holdReason/dueAt(절대 ms 또는 null)이다. 담당자 이름·검토 버전·처리자·시각은 서버가 결정한다. 별도 권한이 있는 직원에게만 기존 `/api/bookings/detail`의 internalWorkflow를 제공한다. [제한·상태·충돌·복구](booking-workflow.md).


## 상품별 이용 통계 · v0.33

`GET /api/admin/statistics/travelers`: `statistics.read`(`bookings.read` 의존). `mode=choices`는 최소 상품/태그 선택지, 그 외 `anchor`, `view=WEEK|MONTH`, JSON `productIds`1~200개와 상태/분류 필터의 합계를 반환한다. GET만 조회, POST405. 현재 JT 버전의 보존 분류와 명시적 JO 관계로 집계하며 개인/재무 원문은 반환하지 않는다.

`GET /api/admin/dispatch?mode=tag-choices`: 기존 `dispatch.read`. 통계와 공통인 `tagGroupId`, JSON `tagPath`0~6개, `tagCoverage=ANY|RECORDED|UNTAGGED|UNRECORDED`를 현황 조회에 사용할 수 있다. 현재 카탈로그 조회 권한이 없으면 선택지에 이미 예약에 보존된 내부 분류만 포함한다. 자세한 산식·한도·예외는 [통계 계약](traveler-statistics.md).

## v0.35 이용 결과와 언어 날짜 입력

`GET /api/bookings/fulfillment?bookingId=...`는 업체/본인 범위의 현재 결과와 공개 이력을 반환한다. `beforeRevision`으로 과거 이력을 조회한다. 내부 근거는 `operations.read` 권한에만 제공한다. `POST /api/admin/bookings/fulfillment`는 `bookings.fulfill`(기록), `bookings.fulfillment.correct`(정정/미기록 복귀)와 고정 로그인 주체·예약/이용 개정·멱등 키를 검증한다. 공개 경로 POST는 405다. 목록의 `fulfillment` 필터는 UNRECORDED/COMPLETED/NO_SHOW/REVIEW를 지원한다. [상세](booking-fulfillment.md).

프론트 날짜 선택은 6개 언어로 표시하지만 API 요청은 기존 `YYYY-MM-DD`를 유지한다. UI 로케일이 예약의 운영 시간대·금액·고정 원문을 바꾸지 않는다.

## v0.36 예약 내보내기

`/api/admin/exports`는 전역 직원 `bookings.export`가 필요하다. GET 기본/`before`는 양식·본인 작업(추가 `exports.audit` 시 타 직원 포함), `mode=preview`는 공통 q/status/fulfillment 및 from/to/basis 조건의 건수·첫20개, `mode=history&jobId`는 복합 커서 이력, `mode=template-history&templateId`는 `exports.manage`의 개정 이력, `mode=download&jobId`는 준비된 비공개 파일이다. POST는 동일 Origin·JSON·고정 X-JHT-Subject·80KB/40000자 한도이며 `save-template`, `create`, `run`을 지원한다. `create`는 양식 개정·필터·형식·안정된 requestKey가 필요하고 `run`은 기존 jobId로만 고정 데이터를 생성/복구한다. 파일마다 현재 양식·필드 권한과 소유/감사 범위를 재검증한다. [상세](booking-exports.md).

## v0.37: 이용권과 검표

GET `/api/bookings/tickets?bookingId=...`는 승인 업체/본인 또는 tickets.read 범위의 이용권·검표 이력이다. beforeRevision은 이력 커서다. 원본 코드는 업체 소유 또는 tickets.codes.read에만 반환한다. GET `/api/bookings/tickets/document?setId=...&locale=...`는 현재 유효 차수의 비공개 PDF이며 POST는 bookingId/locale로 현재 파일을 생성·복구한다. 생성과 다운로드에 문서 권한도 필요하고, 승인 업체 소유자는 본인 범위에서 사용할 수 있다.

GET `/api/admin/tickets`는 전역 tickets.read로 필터/50행 페이지, mode=choices는 발행 기록 기준 선택지를 반환한다. POST는 lookup/redeem/reverse/reissue와 각각 tickets.read/verify/correct/issue를 요구한다. 모든 POST는 Origin·JSON·현재 X-JHT-Subject를 검증하고 검표는 최신 개정·검토 동의·처리 사유·안정된 requestKey를 요구한다. 원본 코드 조회 권한과 검표 권한은 구분하며 lookup/전역 이력에는 전체 코드를 반환하지 않는다. [상세 요청 계약·상태·보존 규칙](package-tickets.md).

## v0.38 공급사 원본 티켓

GET/POST /api/admin/supplier-tickets는 템플릿·배치·원본 코드·가용/만료·예약 배정/회수/재사용 원장을 제공한다. supplier-tickets.read/write/codes.read/issue/correct를 분리하고 POST의 현재 X-JHT-Subject를 필수 검사한다. GET /api/bookings/supplier-tickets?bookingId=…는 현재 승인 Master/Sub 또는 별도 내부 권한의 동일 배정을 반환하며, 예약 버전/상태와 배정 변경 시 코드를 숨긴다. 데이터·권한·전체 원본 코드가 다른 업체/공개 응답으로 넘어가지 않는다. [상세 필터·거래](supplier-tickets.md).

## v0.39 패키지 PRELOADED와 공급사 출처

`GET /api/admin/supplier-tickets/templates?productId=…`는 `packages.operations`와 `suppliers.read`를 재검증해 해당 상품/옵션에 매핑된 활성 템플릿을 최대1,000개 반환한다. `GET /api/admin/selling`도 같은 권한에서만 `supplierTemplates`를 제공한다. 역할 없이 템플릿 메타데이터를 공개하지 않는다.

`POST /api/admin/selling`의 `save-model`은 PRELOADED의 `supplierTemplateId`·단위·모든 활성 옵션 연결을 검증한다. 설정 주체를 고정하며 새 공급사 참조에는 공급사 조회 권한이 필요하다. 상품 공개와 공개 상태 저장도 현재 공급사 매핑을 D1 거래 안에서 검증한다. CSV/복제 초안의 미확인 참조로 공개할 수 없다.

`POST /api/admin/supplier-tickets`의 `review-batch-source`는 templateId/batchId/revision/requestKey/reviewed/reason/evidence와 감독자 정정 권한을 요구한다. source가 없고 확보/발급 중인 코드가 없는 배치만 근거로 연결한다. 기존 코드·유효기간·매입 참조를 수정하지 않는다.

`GET /api/bookings/supplier-tickets?bookingId=…`는 현재 `packageSupply`(phase/revision/bookingVersion/counts/paxCounts/quantity/unit/고정 조건)와 scoped allocations를 반환한다. HELD/REVIEW는 파트너에게 원본 코드를 주지 않는다. 기존 수동 배정과 PACKAGE 연결을 구분하고 최종 권한/예약/배정/상태를 다시 검사한다. 공개 POST는405다.

새 수동 예약의 확보, 자동 확정/발급, 반려·취소·변경 및 주문 전체 작업은 기존 예약 API에 연결되며 별도 비원자 예약 엔드포인트를 추가하지 않는다. [상태·오류·마이그레이션·한계](supplier-package-automation.md).


v0.40 주문별 공급사 원본 파일: [운영·데이터·권한·API·검증 계약](supplier-order-files.md). PER_ORDER 패키지, 원본 업로드와 인원 검토 후 불변 차수 발행, 동일 어드민/파트너 다운로드, 변경·취소/공급사 개정 시 재검토, 예약 변경/부모 주문의 단조 개정 토큰을 연결했다. 실제 공급사 입장·취소·메일·매입 자동 연결과 원본 거래 동등성은 별도 검증 범위다.


## Welcome Board (v0.47)

- GET /api/admin/welcome-boards: overview; mode=choices/history/operation/preview. Private JSON reads require the current X-JHT-Subject and welcome.read.
- POST /api/admin/welcome-boards: SAVE/RESTORE with PREVIEW or APPLY, service, revision, document/historyRevision. APPLY requires the reviewed preview hash, reason and actor-bound requestKey; welcome.write and same Origin are rechecked in the D1 transaction. RESUME_UPLOAD uses the same actor and upload key.
- POST /api/admin/welcome-boards?mode=upload&name=...: binary PNG only, <=200 KiB, signed subject, same Origin and Idempotency-Key. The shared immutable site-image storage does not grant public visibility.
- GET/HEAD /api/bookings/welcome-board?bookingId=...&service=PICKUP|DROPOFF|ONE_WAY|CHARTER&templateId=...&format=pdf|html: latest confirmed booking and completed assignment, no open change/cancellation, current agency/account scope; partners require shared assignment. Internal printers require welcome.generate plus booking/dispatch/document read. GET mode=choices also requires the current X-JHT-Subject and strips all other agencies/settings.

Every private result is no-store. Current source, role/scope, template and verified logo are checked before returning generated bytes. [Operation and limits](welcome-boards.md).
## 예약 예외 검토 · v0.48

`GET/HEAD /api/admin/booking-exceptions`는 로그인·현재 `X-JHT-Subject`·`exceptions.read`가 필요하다. `from/to`(최대366일), `dateBasis=SERVICE|BOOKED`, `status=ACTIVE|ALL|REQUESTED|CONFIRMED|CANCELLED|REJECTED`, 리터럴 검색 `q`, `kind=ALL|INFO|BELOW_COST|INVENTORY|MODIFIED|UNASSIGNED|SERVICE_SYNC|NO_SHOW`, `match=ISSUE|UNKNOWN|ALL`, `page`를 받는다. 미등록/중복 파라미터는400, 추가 도메인 권한 없는 항목 지정은403, 후보/재고/스냅샷 상한 초과는413이다. 쓰기 요청은405이며 본문을 정리한다. 응답은 `private, no-store`, HEAD 본문은 비어 있다. 원문 연락처/여권·스냅샷·권한 없는 비용/재고 집계를 반환하지 않는다. [판정·한도·원본 미확인 범위](booking-exceptions.md).

## v0.101.0 판매 채널·외부 SKU (내부 전용)

`GET/POST /api/admin/channel-skus`는 각각 `channels.read/write`와 정확한 `X-JHT-Subject`를 요구한다. 조회는 `mode=CHANNELS/MAPPINGS/AGENCIES/PRODUCTS/TARGET/HISTORY/RESOLVE`로 나뉘며 모드별 허용 필터만 받는다. 목록은 ID 키셋50건, 단일 대상 변경 이력은 버전 내림차순50건이다. `RESOLVE`는 정확한 channelId/externalSkuId와 선택 externalProductId를 받으며 `canAcceptExternalOrders:false`를 반환한다. 이 경로는 외부 판매처 호출/인증 또는 실제 주문 접수 API가 아니다.

POST는 `kind=CHANNEL/MAPPING`, 엄격한 `value`, 현재 개별 `revision`, `phase=PREVIEW`로 지문과 전후 값을 조회한 다음 `phase=APPLY`, previewHash, reviewed:true, reason, requestKey로 저장한다. 미확정 응답은 같은 요청 키·동일 본문으로 확인하며, 저장 후 조회 실패는 조회만 다시 한다. 자세한 필드·불변 식별자·오류와 제한은 [채널 매핑](channel-sku-mapping.md)을 따른다.

### Original image bundle groups

`POST /api/admin/migration-file-bundle`: same-origin owner/staff JSON with migration management and media write permissions. Accepts `JHT_SOURCE_FILES_V1`, maximum4 files and16MiB/request; verifies the entire group before writing, then commits the verified original group atomically under permission, revision, draft, lease and booking/quote guards. Returns done/skipped/total. Replaying a partially committed group reuses matching originals. No publication or provider calls.
