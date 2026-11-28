# 정호여행사 Partner Desk

v0.9 · 2026-11-28 · 확정서·인보이스 PDF와 파트너 이메일

[예약 어드민](https://jungho-partner-desk.sksmsrkk.chatgpt.site/admin) / [프론트](https://jungho-partner-desk.sksmsrkk.chatgpt.site)

사이트 접근은 기존 소유자 전용 비공개 설정을 유지합니다. 현재 Sites 소유자 계정은 sksmsrkk@gmail.com입니다. 기존 예약과 문의를 보존하며 로컬 검증용 데이터는 배포하지 않습니다.

## 먼저 사용하는 순서

1. **상품 관리**에서 상품 설명·정책·통화를 저장하고 이미지·동영상을 등록합니다. 패키지 상품은 상품 기본가를 비워도 됩니다.
2. **패키지·옵션 → 상품 선택 → 패키지·옵션 구성**에서 패키지 판매를 켭니다. 좌석·가이드·차량 등의 공유 재고 그룹과 시간대를 만듭니다.
3. 패키지를 여러 개 만들고 각 패키지에 판매 옵션을 추가합니다. 옵션마다 성인·아동·유아별 요금 또는 그룹·차량당 요금, 인원 조건·나이 구분·언어·픽업 안내를 설정합니다. 같은 재고 그룹을 연결하면 다른 패키지도 함께 차감됩니다.
4. **구성 저장** 후 **공유 재고 캘린더**에서 날짜별 총 재고를 등록합니다. **옵션별 요금·판매일**에서는 옵션과 시간대를 선택하고 판매일·시간대별 요금·판매 한도·Black-out을 설정합니다. 날짜 한 칸 또는 기간·요일 일괄 등록을 사용하고 미리보기를 확인한 후 적용합니다.
5. 프로모션·환율을 설정하고 상품을 **판매 공개**로 저장합니다. 공유 재고와 옵션 판매일이 모두 등록되어야 예약됩니다.
6. 프론트에서 패키지·판매 옵션·날짜·시간·성인/아동/유아·예약 수량을 선택하고 견적을 계산합니다. 접수 완료 화면, 내 예약, 어드민 예약 목록·상세는 같은 예약번호와 선택 내역·금액을 표시합니다.

기존 기본 상품은 이전 요금 관리 / 재고·Black-out 메뉴를 계속 사용합니다. 미래의 기본 방식 예약이 있는 상품은 바로 전환하지 않고 **초안 복제** 후 패키지를 구성합니다. 복제는 상품 내용과 패키지 구성을 복사하며 판매일·재고·예약은 새로 시작합니다.

## 예약 상태 처리

1. **어드민 → 예약 목록 → 상세**를 엽니다. 상태 필터로 접수 대기·예약 확정·반려·취소를 나눠 볼 수 있습니다.
2. 접수 대기는 **예약 확정 / 예약 반려 / 예약 취소**, 확정 예약은 **예약 취소**를 선택할 수 있습니다.
3. 처리할 내용을 검토하고 사유를 입력한 후 **확정 처리 / 반려 처리 / 취소 처리**를 누릅니다. 반려·취소 사유는 2~1,000자 필수이며 파트너에게 공개됩니다. 확정 사유는 선택입니다.
4. 예약 상세의 변경 이력에서 상태·시간·사유를 확인합니다. 관리자에게만 처리자 이메일을 표시합니다. 프론트 예약 내역·상세도 같은 상태와 사유를 읽으며 15초마다, 또는 화면에 돌아올 때 갱신됩니다.

접수 대기와 확정 예약은 재고를 점유합니다. 반려·취소 시 해당 예약의 점유만 해제하여 공유 재고와 옵션별 판매 한도를 함께 반환합니다. 인원·차량·팀 등 예약 당시 차감 기준을 유지하며 다른 예약의 점유에는 영향을 주지 않습니다. Black-out은 유지됩니다. 총 재고 자체를 증가시키지 않으므로 중복 처리나 재시도에도 재고가 초과 복원되지 않습니다.

상태 변경과 이력 기록은 하나의 D1 트랜잭션으로 처리합니다. 예약별 버전 검사로 동시 처리를 차단하고, 같은 요청은 한 번만 기록합니다. 반려·취소는 종료 상태이며 재개하려면 새 예약을 접수해야 합니다. 원래 예약을 중복 제출해도 종료된 예약이 돌아오며 재고를 다시 점유하지 않습니다. 예약 당시 상품·선택·요금·환율·정책은 보존합니다.

외부 공급사 취소와 결제 취소·환불은 별도 운영 업무입니다. 예약 확정 시 PDF 2개를 자동 발급하며 이메일은 관리자가 내용을 확인하고 발송합니다.

## 확정서·인보이스와 파트너 이메일

1. 어드민 예약 상세에서 **확정 처리**하면 예약 당시 상품·패키지·옵션·시간·성인/아동/유아·요금·할인·환율·정책으로 확정서와 인보이스를 자동 생성합니다.
2. **확정서·인보이스**에서 두 PDF를 다운로드합니다. 프론트 **예약 내역 → 상세**도 같은 문서 ID·파일·해시를 사용합니다. 발급 후 상품·발행사 정보를 수정해도 기존 PDF는 유지됩니다.
3. **연결 상태 → 문서 발행·이메일 설정**에서 회사명·주소·연락처·선택 사업자번호·결제 안내를 저장합니다. 새 문서부터 반영됩니다. 계좌·결제 조건은 기본값에 추정해서 넣지 않았습니다.
4. 이메일 연결 후 예약 상세의 **이메일 발송 내용 확인**에서 수신자·발신자·PDF 2개를 검토하고 발송합니다. 수신자는 예약에 저장된 담당자 이메일이며 임의 수신자 입력으로 변경되지 않습니다. 발송 이력과 결과 확인·명시적 재발송을 제공합니다.
5. 취소·반려 시 문서를 무효화하고 다운로드와 신규 발송을 차단합니다. 이미 상대방이 다운로드하거나 받은 파일은 회수되지 않으므로 예약의 현재 상태를 확인해야 합니다.

문서는 D1의 작업·스냅샷과 비공개 R2 파일로 관리합니다. 동일 확정 요청이나 동시 재발급은 원본을 중복 생성하지 않습니다. 생성 실패는 예약 확정을 되돌리지 않고 재시도 상태와 오류를 보여 줍니다. 한글·영문용 원본 NanumGothic TrueType 글꼴을 서버에서 포함하며 OFL 라이선스는 public/licenses에 보존합니다. 글꼴에 없는 문자(일부 이모지·확장 문자)는 명확한 오류로 표시합니다.

### Google Workspace 발송 연결

현재 사이트의 Gmail 직접 호출 적격성 확인 도구가 제공되지 않아 Gmail 커넥터를 추정 등록하지 않았습니다. public/mail-bridge/Code.gs와 appsscript.json의 Google Apps Script 웹 앱을 사용합니다. **ceo@junghotravel.com의 Google 권한 승인·웹 앱 배포·사이트 환경변수 연결이 완료되기 전에는 실제 발송할 수 없습니다.**

- Apps Script 프로젝트: https://script.google.com/home/projects/1ie8blydKo6zJMNtFmXdxGIZiV5Q1T0J2GbasW5X8G9nprNGZn-3G0UR9/edit
- 계정 권한은 메일 발송(script.send_mail)과 실행 계정 이메일(userinfo.email)만 요청합니다. 받은편지함을 읽지 않습니다.
- Script Properties의 BRIDGE_SECRET과 Sites 비밀 환경변수 MAIL_BRIDGE_SECRET에 같은 32자 이상의 암호학적 임의 값을 저장합니다. EXPECTED_SENDER는 ceo@junghotravel.com입니다. 값을 소스·문서·채팅에 기록하지 않습니다.
- 웹 앱은 ceo 계정으로 실행하고 Sites 서버의 비대화형 요청을 받을 수 있는 접근 설정으로 배포합니다. Google 계정 인증 대신 서버 간 HMAC-SHA256 서명·5분 유효시간으로 요청을 검증하므로 서명 키를 가진 서버만 발송합니다. 메일 권한 승인과 이 접근 설정은 계정 소유자가 확인해야 합니다.
- Sites의 MAIL_BRIDGE_URL에 실제 배포의 script.google.com/macros/s/.../exec 주소, MAIL_SENDER_EMAIL에 ceo@junghotravel.com을 저장하고 배포 후 **메일 연결 검사**로 실제 실행 계정과 잔여 수신자 한도를 확인합니다.
- 발송 ID와 내용 해시를 Apps Script에도 보존합니다. 결과가 불확실하면 자동 재발송하지 않고 **발송 상태 확인**을 먼저 실행합니다. SENT는 Google 발송 API 접수를 뜻하며 상대방 수신·열람 증명은 아닙니다.
- Script Properties 저장 용량·Google 계정별 메일 한도가 적용됩니다. 발송 이력을 임의 삭제하면 중복 방지 근거가 사라지므로 장기 운영 시 별도 영속 원장으로 이전해야 합니다.

## 반영한 기능

| 영역 | 기능 |
| --- | --- |
| 상품 | 등록·편집·초안 복제, 공개/초안/보관, 지역·분류·설명·일정·포함/불포함·미팅·정책, 검색·상태 필터 |
| 미디어 | 이미지·동영상 파일 저장, 이미지 설명·순서, 숨기기, 대표 이미지, 외부 동영상 주소 |
| 패키지·옵션 | 상품별 복수 패키지와 옵션, 복제·사용 중지, 옵션별 성인·아동·유아 요금, 그룹·차량당 수량 요금, 최소/최대 인원·나이·언어·픽업 |
| 공유 재고 | 패키지 간 그룹 공유, 겹치는 시간만 합산/하루 전체 합산, 좌석 인원/차량·팀 수량, 유아 차감 여부, 옵션·시간대별 추가 한도 |
| 일자별 요금 | 기본가와 날짜별 우선 요금, 월 캘린더, 날짜·기간·요일 일괄 변경, 일자 요금 해제 |
| 재고 | 날짜별 총 할당량·접수/확정 수량·잔여 수량, 기간·요일 일괄 변경, Black-out 설정/해제, 운영 메모 |
| 프로모션 | 0.01~100% 정률, 예약 1건당 정액, 대상 상품·여행일·접수일·요일·사용/중지 |
| 환율 | 외화 1단위당 KRW, 유효기간·출처·수정 시각, 변경 이력, 환율 미등록/기간 외 외화 견적 차단 |
| 예약 문서 | 확정 시 PDF 자동 생성·저장, 관리자/파트너 동일 원본 다운로드, 문서 스냅샷, 무효화·재시도, 발행사 설정 |
| 파트너 이메일 | Google Workspace 발송 브리지, PDF 원본 2개 첨부, 수신자 미리보기, 결과·중복 방지·명시적 재발송 (Google 승인·실배포 연결 대기) |
| 예약 운영 | 확정·반려·취소, 공개 사유·처리자·시각·상태 이력, 관리자 권한, 자동 재고 반환, 프론트 상태 갱신 |
| 검증·보존 | 동시 예약 초과 판매 방지, 중복 접수 방지, 관리자 동시 편집 충돌 차단, 담당자·시각·작업 이력, 예약 당시 상품·가격·할인·환율 스냅샷 |

## 적용 규칙

- 패키지 상품은 옵션마다 요금 계산 기준과 연결 재고 그룹이 다를 수 있습니다. 인원 요금은 성인·아동·유아를 따로 합산합니다. 수량 요금은 그룹/차량 수량으로 계산하고 실제 탑승 인원은 별도 보관합니다.
- **시간 공유**는 실제로 겹치는 예약의 최대 동시 점유량을 차감합니다. 09–10시와 10–11시 예약은 자원을 재사용하며, 09–11시 예약은 두 구간 모두 검사합니다. **하루 공유**는 시간대와 관계없이 합산합니다. 공유 총량은 날짜별 설정이며, 옵션 판매 한도는 날짜·시간대별 설정입니다.
- 옵션·시간대 한도와 공유 잔여량 중 작은 수량까지만 판매합니다. 같은 재고 그룹을 쓰는 다른 패키지의 예약도 반영됩니다. 유아의 좌석 차감 여부, 수량형 자원의 예약당 차감량을 설정할 수 있습니다.
- 예약이 있는 그룹·옵션의 재고 의미나 서비스 시간을 변경하지 못하게 막습니다. 이름·가격을 변경해도 이미 접수된 예약의 이름·시간·인원·가격은 접수 당시 값으로 보존됩니다.
- 일자 판매가가 있으면 기본가보다 우선합니다. 일자 판매가를 빈칸으로 적용하면 기본가로 돌아갑니다. 기본가가 비어 있는 상품은 견적 문의 상품입니다.
- 재고는 **총 할당량**입니다. 접수 대기(REQUESTED)와 확정(CONFIRMED) 수량을 차감합니다. 이미 접수된 수량보다 낮은 재고는 저장되지 않습니다. 미설정 날짜·재고 소진·Black-out은 신규 견적/예약이 차단됩니다.
- Black-out은 기존 예약을 취소하지 않습니다. 기존 예약 금액과 당시 조건은 유지됩니다.
- 프로모션은 중복 적용하지 않고 할인 금액이 가장 큰 1개를 사용합니다. 정액 할인은 상품 합계를 초과하지 않습니다. 외화 상품은 동일 통화의 정액 할인만 적용할 수 있습니다.
- 계산 순서는 **옵션의 일자별 인원 요금 합계 또는 수량당 요금 × 수량 → 프로모션 → KRW 환산 → 원 단위 반올림**입니다. 외화 할인은 해당 통화의 최소 화폐 단위에서 반올림합니다.
- 환율은 수동 설정입니다. 지원 통화는 KRW, USD, EUR, JPY, CNY, THB, SGD, TWD, HKD이며 정산 표시는 KRW입니다. 실제 환율 값을 자동 수집하지 않습니다.
- 상품·요금·프로모션·환율 등 판매 조건 변경 시 기존 미접수 견적은 다시 계산해야 합니다. 견적은 10분간 유효하며 접수 시 재고를 다시 검사합니다.
- 운영일 등록 후 상품 통화와 요금 기준은 바꿀 수 없습니다. 다른 기준은 새 상품으로 등록하여 기존 기록을 보존합니다.

## 파일과 화면

이미지는 JPG/PNG/WebP/AVIF 8MB, 동영상은 MP4/WebM 24MB, 상품당 최대 20개입니다. 브라우저가 지원하는 동영상 코덱을 사용합니다. 외부 영상 주소는 YouTube/Vimeo HTTPS 주소만 받습니다. 긴 영상은 외부 영상 주소를 사용할 수 있습니다. 이미지·동영상은 R2에, 상품·요금·재고·할인·환율·이력은 D1에 저장됩니다. 미디어 숨기기는 원본 파일의 영구 삭제와 별도입니다.

모바일에서는 상품 편집 폼이 한 열로 바뀌고, 요금·재고 캘린더는 읽을 수 있는 글자 크기를 유지하며 가로로 이동합니다.

## 검증 결과

2026-11-28: TypeScript 검사와 Sites 빌드 통과. 로컬 프로덕션 Worker 통합 검증 **147개(문서 16 + 실제 브리지 코드 VM 10 + 상태 처리 25 + 패키지 37 + 운영 관리 34 + 예약 25)** 통과. 새 PDF 4종·8페이지를 Poppler로 렌더링해 한글·영문·페이지 나눔을 육안 검토하고 pypdf로 원래 금액·할인·환율·혼합 인원·시간과 긴 설명 끝까지 보존됨을 검사했습니다.

- 상태 처리 권한·잘못된 전환 차단, 상태와 이력의 동시 기록, 파트너별 조회 범위
- 확정 시 점유 유지, 반려·취소 시 공유/시간대/하루/차량/옵션 한도/기존 상품 재고 반환
- 중복 취소 8개 동시 요청, 충돌하는 확정·반려·취소, 취소와 신규 예약의 경쟁 처리
- 복수 패키지·혼합 인원 요금·옵션/시간대 판매 한도·독립 재고 그룹
- 다른 패키지의 동시 접수, 겹치는 시간의 초과 판매 차단, 연속 시간 재사용, 하루 합산
- 인원 요금과 차량/팀 재고 차감의 분리, 패키지 구성 복제, 중지 시간대의 프론트 제외
- 신규 상품 초안/공개/보관과 콘텐츠 반영
- 미설정 운영일 차단, 요일별 bulk와 미리보기의 비저장, 선택 항목만 변경
- 정률·정액·소수점 할인 계산, 날짜·요일 제한, 단일 최대 할인
- 환율 미등록·만료·유효성, 외화 소수 단위와 KRW 반올림
- 8개의 별도 견적을 동시 접수하여 일자 재고 초과 판매 차단
- 중복 접수, 기접수 수량 이하 재고 변경, 변경 전 견적 접수 차단
- 관리자 동시 편집 충돌, 원래 예약의 가격·환율·정책 보존
- 이미지 R2 저장·조회·바이트 범위 요청, 잘못된 이미지 형식 차단, 관리자 권한
- Aside에서 패키지 구성·공유 재고·옵션 판매일 저장 후 성인 2명/아동 1명 320,000원 접수 및 어드민 상세 일치 확인 (가상 예약 JT-20261128-0CE9A3). 동일 공유 그룹의 다른 패키지 오전 잔여 2명, 오후 잔여 5명 확인

새 검증은 scripts/verify-documents.mjs와 scripts/verify-mail-bridge.mjs입니다. 실제 이메일은 보내지 않았으며 발송 API는 로컬 서명 모의 서버와 Google 서비스 모의 객체로 검증했습니다. 기존 스크립트는 scripts/verify-reservation-status.mjs, scripts/verify-selling.mjs, scripts/verify-commerce.mjs, scripts/verify-booking.mjs입니다. 루프백 테스트 Worker와 가상 사용자 헤더만 사용하며 실제 공급사·결제·OpenAI를 호출하지 않습니다. 자동 검증은 코덱별 재생을 포함하지 않으며, 별도 브라우저 점검에서 WebM(VP8) 파일 업로드·재생(48×32, 약 0.76초, 오류 없음)을 확인했습니다. MP4 코덱별 재생과 공급사 실재고 동기화는 미검증입니다.

## 현재 운영 범위

BookingMeta 화면을 참고한 독립 구현입니다. BookingMeta 데이터를 자동 가져오거나 원래 플랫폼 설정을 수정하지 않습니다. 직접 등록한 상품·판매 조건을 이 사이트 안에서 운영합니다. 복수 패키지·시간대 사이 자원 공유와 성인/아동/유아 혼합 요금을 지원합니다. 현재 예약 한 건은 하나의 패키지·판매 옵션·시간대를 선택합니다. 시간대는 한국 시간의 같은 날 시작/종료 기준이며 자정을 넘는 일정은 별도 날짜/옵션으로 구성해야 합니다. 상품당 최대 20개 패키지·100개 옵션·20개 재고 그룹·그룹당 24개 시간대, 일괄 변경 최대 366일·2,000개 날짜/시간대 조합을 지원합니다. 공급사 매입가·마진, 외부 실재고 동기화는 후속 연결 대상입니다.

예약 접수 후 관리자 수동 확정·반려·취소와 자동 재고 반환을 지원합니다. 확정서·인보이스 PDF는 자동 발급하고 이메일 발송 UI와 서버를 구현했습니다. 실제 메일 연결은 Google 계정 승인과 브리지 배포가 남아 있습니다. 공급사 동기화·결제·환불은 별도 운영 단계입니다. 관리자 목록은 최근 예약 300건·문의 100건·변경 이력 80건, 상품 조회는 1000개를 대상으로 합니다. 새 API 키는 이전 저장 위치 확인이 미승인되어 생성하지 않았으며 상담은 기본 안내와 OP 문의 접수 상태입니다.

## 개발·배포

Node.js 22.13 이상과 npm·Git·Windows tar를 사용합니다. 기존 설치 상태에서 npm run dev를 실행하면 터미널에 로컬 URL이 표시됩니다. 루프백 개발 로그인은 /signin-with-chatgpt?return_to=/에서 seedy@sites.test를 사용하며 프로덕션 빌드에는 포함되지 않습니다.

.openai/hosting.json의 기존 프로젝트 ID, DB와 BUCKET 바인딩을 유지합니다. 관리자 목록은 서버 환경변수 ADMIN_EMAILS로 관리합니다. 0000/0001/0002/0003/0004/0005 마이그레이션은 순서대로 적용하며 이미 적용한 SQL은 수정하지 않습니다. 0001은 운영 관리 테이블, 0002는 재고 조회용 예약 인덱스, 0003은 패키지 구성·옵션 판매일·공유 재고·예약 자원 배정 테이블을 추가합니다. 0004는 예약 상태 버전·사유·변경 시각과 변경 이력 테이블을 추가합니다. 0005는 발행사 설정·예약 문서·발송 작업 테이블을 추가합니다. 기존 확정 예약은 상세에서 문서 발급을 실행할 수 있습니다. 기존 예약·문의는 삭제하지 않습니다.

키·.dev.vars·로컬 D1/R2·검증 데이터는 Git과 배포에서 제외합니다. AI 키를 나중에 연결할 때는 승인된 위치와 Sites의 비밀 환경변수를 사용해야 합니다.

---

아래는 채택한 Vinext starter의 개발 참고 기록입니다.

# vinext-starter

A clean full-stack starter running on [vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git and `tar` (including Windows `tar.exe`) are required for publishing; portable publication does not require Bash

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

Publish archives outside the source checkout or under its ignored `outputs/` directory. Local `.env*`, `.dev.vars*`, TypeScript build state, and tool runtime directories are ignored; keep the hosting manifest, migrations, and authored scripts in source control.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For managed Linux browser QA, follow the Sites skill's managed preview reference. The daemon runs the project's Vite dev script with `--host 0.0.0.0 --port 4173 --strictPort`; use the CLI's returned URL. The ignored local profile survives the daemon's cleared environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `worker/index.ts` is the production Worker entrypoint and preserves request-scoped connector bindings
- `scripts/vite/` contains the maintained Vite integrations and the vendored Sites plugin license
- `scripts/connector-preview/` contains the local connector preview Worker and session helpers
- the remaining `scripts/` files select execution profiles and run installation, development, and builds; the plugin's helpers orchestrate the Sites lifecycle
- `dist/` contains generated deployment output; `.vinext/`, `.wrangler/`, and `.sites-runtime/` contain ignored local tool state
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
