# JHT B2B Booking System

정호여행사 파트너 포털 · **v0.11.0 · 2026-11-28 KST**

[프론트](https://jungho-partner-desk.sksmsrkk.chatgpt.site) · [가입·계정](https://jungho-partner-desk.sksmsrkk.chatgpt.site/partner) · [정산·인보이스](https://jungho-partner-desk.sksmsrkk.chatgpt.site/settlements) · [어드민](https://jungho-partner-desk.sksmsrkk.chatgpt.site/admin) · [GitHub](https://github.com/sksmsrkk-glitch/JHT_B2B_BookingSys)

상품 선택부터 예약 접수, 운영자 확정·반려·취소, PDF, 파트너 정산을 같은 서버 데이터로 연결한다. 업체 가입 승인, Master/Sub 권한, 복수 패키지·공유 재고와 다국어 프론트를 지원한다.

## 문서와 구성도

- [시스템 아키텍처·구성도·사용자 흐름·권한](docs/architecture.md)
- [전체 데이터 모델·테이블·관계도](docs/data-model.md)
- [API와 서버 권한 경계](docs/api.md)
- [운영자·Master·Sub 사용 순서](docs/operations.md)
- [BookingMeta 관찰과 구현 대응](docs/benchmark.md)
- [CSV 이전 계약·10종 템플릿·현재 한계](docs/migration.md)
- [98% 목표의 검증 기준과 구현 순서](docs/parity-plan.md) · [109개 기능 계약 원장](docs/bookingmeta-parity.json)

## v0.11 추가 내용

어드민 **CSV 상품 이전**에서 여러 CSV의 유형·열을 매핑하고, 원문 보존·서버 사전 검증·관계/통화/날짜 검사·검토 후 초안 등록·중복 방지·변경 전 되돌림을 제공한다. 상품·패키지·옵션·시간대·공유 재고·달력·번역·미디어 원본 목록의 10종 입력 계약을 준비했다. 실제 BookingMeta CSV 형식과 153개 상품의 대사는 아직 미검증이며, 실제 상품을 운영 DB에 가져온 상태가 아니다. 미디어 URL은 이전 대기로 보존하고 파일 자체는 별도 등록한다.

BookingMeta 17개 영역을 109개 업무 계약으로 분해했다. 현재 전체 98% 달성 상태가 아니며, 부분·미확인·외부 연결 대기를 숨기지 않는다. 추가 구현·검증·배포 결과를 이 원장에 연결한다. 미공개 미디어의 운영자 판정도 플랫폼 사용자 ID로 통일했고, 카탈로그 결합은 상품별 반복 검색 대신 Map을 사용하도록 개선했다. 원본 대비 성능 동등성은 아직 측정하지 않았다.

## 기능

| 영역 | 구현 |
| --- | --- |
| 상품 | 등록·편집·초안 복제·공개/초안/보관, 설명·일정·포함/불포함·픽업·정책 |
| CSV 이전 | 10종 표준 입력·열 매핑·원문/미매핑 보존·검증 보고·새 상품 초안 등록·원본 ID 참조·되돌림 |
| 미디어 | 이미지·동영상 R2 저장, 설명·순서·숨기기, 외부 YouTube/Vimeo 주소 |
| 패키지·옵션 | 복수 패키지·판매 옵션, 성인·아동·유아 요금, 차량·팀 수량 요금, 인원·나이·언어 조건 |
| 요금·재고 | 일자별·기간/요일 bulk, 옵션/시간대 한도, Black-out, 패키지 간 시간/하루 공유 재고 |
| 할인·환율 | 정률·정액 프로모션, 최대 할인 1개, 예약 당시 환율로 KRW 환산·스냅샷 |
| 가입 | 로그인 후 업체 신청, JHT 승인/반려/중지, 최초 계정 Master ID |
| Sub | 업체당 최대 20개, 이메일과 일회용 초대 링크, 활성/중지·링크 재생성 |
| 예약 권한 | Master는 업체 전체, Sub는 본인 예약. 상세·PDF·정산·CSV·챗봇에 같은 범위 적용 |
| 예약 운영 | 확정·반려·취소, 공개 사유·처리자·시각·이력, 버전·중복 요청 검사 |
| 재고 반환 | 반려·취소 시 해당 예약의 점유만 해제, 공유 재고·옵션 한도에 자동 반영 |
| PDF | 확정 시 확정서·인보이스 자동 발급, 어드민/프론트 동일 원본·SHA256, 취소 시 무효화 |
| 정산 | 서비스일·업체·수납 상태 필터, 청구·순수납·미수·환급 대기, 원장·인보이스·CSV |
| 수납 원장 | 운영자 입금·환급 기록·사유 있는 정정, 초과 수납·초과 환급·중복 기록 방지 |
| 화면 언어 | 한국어·영어·중국어 간체·일본어·인도네시아어·스페인어. 기본 영어, 선택 언어 저장 |
| 상세 번역 | 상품·패키지·옵션·이미지 설명·정책의 언어별 초안·검토 공개, 원문 해시 변경 시 무효화 |
| AI 번역 | 서버 Responses API·엄격한 JSON Schema·초안 검토 흐름. 실제 키·모델 연결 대기 |
| 이메일 | 수신자·PDF 2개 검토 후 발송, 결과·재발송·불확실 상태 확인 코드. Google 실제 연결 대기 |

**실제 연결 상태:** AI 키의 로컬 저장 승인이 완료되지 않아 새 키를 생성하지 않았다. AI 번역은 연결 대기로 표시하며 수동 번역은 저장·공개할 수 있다. 기본 데모 상품은 검토한 5개 외국어 번역을 포함한다. Google 이메일은 Apps Script 코드가 준비되었으며 계정 승인·웹 앱 배포·사이트 비밀키 연결이 남아 있다. 검증에서 실제 이메일·결제·송금·환급·AI 요청을 실행하지 않았다.

## 주요 흐름

```mermaid
flowchart LR
 A[공개 상품·다국어 상세] --> B[로그인·업체 신청]
 B --> C[JHT 승인·Master ID]
 C --> D[Sub 최대 20개 초대]
 C --> E[패키지·옵션·날짜·시간 선택]
 D --> E
 E --> F[서버 견적·재고 검증]
 F --> G[예약 접수·재고 점유]
 G --> H[어드민의 같은 예약]
 H --> I[확정·PDF 자동 발급]
 H --> J[반려·취소·재고 반환]
 I --> K[권한별 문서·정산]
```

역할은 서버가 플랫폼 사용자 ID와 소속 업체로 판정한다. 브라우저의 role·업체 ID·가격을 신뢰하지 않는다. 운영자는 ADMIN_USER_IDS만으로 판정하며 이메일 일치로 권한을 얻을 수 없다.

## 기술·저장소

React 19 · TypeScript · Vinext/Vite · Cloudflare Worker · D1 · R2 · Drizzle · pdf-lib/fontkit/NanumGothic. 선택 연결은 OpenAI Responses API와 Google Apps Script MailApp이다.

```text
app/                      프론트·어드민·가입·정산·API routes
components/               예약·상품·계정·정산·번역·언어 UI
lib/                      권한·업체 범위·예약·요금·재고·문서·정산·번역
 db/schema.ts             D1 테이블 정의
 drizzle/                 순차 SQL·스냅샷·저널
assets/pdf-font.ts        서버 PDF용 원본 글꼴
public/                   자산·글꼴 라이선스·메일 브리지
scripts/                  빌드·로컬 통합 검증
 docs/                    현재 아키텍처·구성도·API·운영·벤치마킹
.openai/hosting.json       기존 Sites 프로젝트·DB/R2 바인딩
```

이 GitHub 저장소와 Sites 관리 소스는 별도 원격이다. GitHub push 자체가 운영 배포를 실행하지 않는다. 검증한 동일 소스를 Sites에 저장·배포한다. 비밀키·환경 파일·로컬 D1/R2·빌드 산출물·실제 고객 예약·이메일·PDF·원본 화면·비공개 조사 자료는 Git에 포함하지 않는다. 이전 구현은 Git 이력에 보존한다.

## 개발·배포

Node.js 22.13 이상, npm, Git을 사용한다.

```sh
npm run install:ci
npm run check
npm run build
npm run dev
```

로컬 개발 로그인과 운영 인증은 구분된다. 로그인 후 본인 /api/bootstrap의 user.id로 로컬 ADMIN_USER_IDS를 설정한다. 운영에는 해당 사이트에서 확인한 운영자 ID를 Sites 서버 변수로 등록한다. 다른 사이트의 ID를 재사용하지 않는다. 인증 경로 /signin-with-chatgpt, /signout-with-chatgpt, /callback은 플랫폼이 처리한다.

| 서버 변수 | 용도 |
| --- | --- |
| ADMIN_USER_IDS | 쉼표로 구분한 운영자 플랫폼 ID. 없으면 운영자 권한 없음 |
| OPENAI_API_KEY | 선택 AI 서버 키. 승인된 위치와 Sites 비밀 변수만 사용 |
| OPENAI_MODEL | 선택 상담 모델 |
| TRANSLATION_MODEL | 선택 별도 번역 모델. 없으면 OPENAI_MODEL 사용 |
| MAIL_BRIDGE_URL | Apps Script 실제 /exec 주소 |
| MAIL_BRIDGE_SECRET | Apps Script와 공유하는 HMAC 비밀키 |
| MAIL_SENDER_EMAIL | 기본 ceo@junghotravel.com |

변수 이름은 .env.example을 참고한다. 키는 브라우저·hosting.json·Git에 넣지 않는다. ADMIN_EMAILS는 이전 버전 설정이며 운영자 권한 판정에 사용하지 않는다.

D1 마이그레이션은 0000–0008 순서로 유지한다. 적용된 SQL은 수정하지 않는다. Sites가 Worker 업로드 전에 미적용 스키마를 적용한다. 로컬 DB와 운영 DB는 별개이며 가상 검증 데이터를 운영에 배포하지 않는다.

## 검증

로컬 Worker+D1+R2에서 **224개 검사**: 예약 25, 운영 관리 35, 패키지 37, 상태 처리 25, 문서 16, 메일 브리지 VM 10, 업체/정산/번역 권한 22, 다국어 11, CSV 이전 43. TypeScript와 빌드도 확인한다. 자체 검사 수는 원본 기능 완료율이 아니다.

```sh
# 로컬 합성 Worker를 먼저 실행. ADMIN_USER_IDS=qa-admin
# 메일 검증은 8899 포트의 서명 모의 브리지를 사용
npm run test:integration
```

scripts/test-partners.mjs가 로컬 가상 업체를 신청·승인한다. 스크립트는 로컬 주소만 허용하며 실제 고객·메일·결제·공급사·AI를 호출하지 않는다. 동시 초대 20개 제한·업체 격리·PDF 동일 원본·동시 초과 수납 방지·번역 원문 변경을 검증한다. PDF 4종·9페이지는 텍스트 추출과 Poppler 렌더링으로 검토했다.

## 운영 범위

정산 원장은 확인된 입금·환급 사실을 기록하는 기능이며 실제 결제·송금·환불을 실행하지 않는다. 인보이스는 청구 문서이고 수납 완료 증명·세금계산서가 아니다. 공급사 실재고·발주 API, 매입·마진·공급사 지급 정산, 결제 대행은 후속 연결 대상이다.

예약 1건은 패키지·옵션·시간대 하나를 선택한다. 시간대는 같은 한국 날짜 안에서 시작·종료한다. 화면 언어는 가격·재고·예약 원본을 바꾸지 않는다. 번역은 원문·정책을 검토한 뒤 공개한다. 지원 파일: JPG/PNG/WebP/AVIF 8MB, MP4/WebM 24MB, 상품당 20개. 정산 조회 최대 366일·CSV 최대 10,000건. 상세한 한도와 동작은 설계·운영 문서를 참고한다.
