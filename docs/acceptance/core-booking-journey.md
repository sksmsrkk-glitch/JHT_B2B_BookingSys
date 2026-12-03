# 가입·상품 선택·예약·재고·문서 핵심 흐름 수용

2026-12-03. v0.99.0의 배포 소스 `8a9864636faef6baf43cec2c5cc616ee11c3dd3b`, 네이티브 저장 버전102와 성공 배포, [정확한 SHA의 CI46개 단계](https://github.com/sksmsrkk-glitch/JHT_B2B_BookingSys/actions/runs/47077471165)를 대조했다.

기존9개 수용 문구를 그대로 유지한다. 다른101개 계약과 중요 게이트를 변경하지 않는다. 상태 초안15 implemented/77 partial/13 missing/5 unverified는 그대로이며 명시적 수용 기록은3개에서12개가 된다. 이를 전체 기능 완료율로 환산하지 않는다. 전체98%는 미완료다.

## SP-01

> 복수 패키지·SKU/옵션을 안정적인 ID로 등록·수정하고 프론트 선택과 예약 스냅샷에 같은 ID·이름이 연결된다.

- Native two-package/three-option edits include a newly created stable option ID; original package/option IDs retained.
- Actual front package/option/time selections match quoted and stored admin/partner IDs and names.
- Current restored model and current DAY/TIME bookings retain those stable relationships.

근거: `v122a-model-proof.json`, `v122a-booking-readback.json`, `v123-inventory-race-proof.json`.

## SP-03

> 옵션·일자·요일·시간대별 가격/한도/black-out을 미리보기 후 일괄 적용하고 기존 예약의 사용량보다 재고를 줄이지 못한다.

- Native weekday-only date/three-slot price and quota preview/apply; Saturday excluded, separately blacked out without overwriting inherited rates.
- Independent current public/admin/calendar readbacks distinguish per-option quota from shared capacity.
- Current six-language native occupied-capacity preview denial; current HTTP pool guards and full current selling regression preserve totals below maximum use.

근거: `v122a-bulk-readback.json`, `v123-inventory-race-proof.json`, `v123-journey-final-proof.json`.

## SP-04

> 서로 다른 패키지에서 하루/겹치는 시간 재고 그룹을 공유하고 접수·취소·반려 및 병렬 요청의 잔여 수량이 일치한다.

- Current concurrent cross-package DAY and overlapping TIME requests accept exactlyone booking and reject the other409.
- Morning/afternoon remaining quantities distinguish DAY sharing from TIME overlap.
- Exact booking and rejection replays neither double-hold nor double-release; native confirmed cancellation and current preserved cancelled record retain released stock.

근거: `v122a-cancel-proof.json`, `v123-inventory-race-proof.json`, `v123-journey-final-proof.json`.

## BOOK-01

> 프론트 예약 접수를 서버 견적·중복 방지 키로 저장하고 어드민에서 같은 예약번호·옵션·인원·금액을 조회한다.

- Actual frontend legacy Master and package Sub1/Sub2 submissions retain one booking reference, selection, passenger counts and amounts in both front/admin.
- Original native idempotency keys replay the same reservations; current authoritative API cross-package submissions reject forged amounts.
- Current full booking/selling regression and restored three original snapshots match the parent native records.

근거: `v122a-booking-readback.json`, `v123-inventory-race-proof.json`, `v123-journey-final-proof.json`.

## BOOK-02

> 사용자가 보낸 가격/업체/역할을 신뢰하지 않고 가격·환율·정책·소속을 서버에서 결정해 만료 있는 견적과 예약 스냅샷으로 고정한다.

- Current commerce tests enforce source-currency precision, applicable FX, promotion order and immutable booking FX/policy snapshots.
- Current quotes/bookings ignore forged price/currency/agency/role fields; server-resolved account and membership remain authoritative.
- Actual fresh owned quote explicitly expired only in local fixture is rejected409; foreign consumption404 and inventory unchanged.

근거: `v123-inventory-race-proof.json`, `v123-journey-final-proof.json`, `v123-full-r1.json`.

## BOOK-05

> 권한 있는 운영자가 확정·반려·취소를 버전/중복 검사와 사유·처리자 이력으로 처리하고 프론트 상태와 재고 점유에 반영한다.

- Actual admin confirm/reject/cancel records versions, bounded reasons and actor history; owning partner states agree.
- Current native Master confirmation and current original cancelled/rejected snapshots retain their amounts and selection.
- Current status regression verifies wrong permissions, stale versions, conflicting decisions, same-key replay and exact own-stock release.

근거: `v122a-status-documents-proof.json`, `v122a-cancel-proof.json`, `v123-inventory-race-proof.json`, `v123-journey-final-proof.json`.

## AGENT-01

> 여행사가 가입 신청하고 운영자가 승인/반려/중지하며 승인 전 예약을 차단하고 최초 신청자를 Master로 활성화한다.

- Actual native application, rejection, same-applicant resubmission and approval; same agency/account activated as Master.
- Pending identities cannot quote/book/read private reservations or settlements.
- Current native agency suspension/reapproval blocks Master and both Subs, then restores the same IDs/codes and original bookings.

근거: `v122a-pending-proof.json`, `v122a-approval-proof.json`, `v123-scope-company-blocked-1796288575209.json`, `v123-journey-final-proof.json`.

## AGENT-02

> Master가 이메일/일회용 초대로 Sub 최대 20개를 관리하고 수락·중지·재활성·만료·링크 재생성을 처리한다.

- Recipient-bound one-time invitation, old-link denial after regeneration, acceptance, used-token denial and explicit local expiry/renewal.
- Actual native20th Sub acceptance and disabled21st control; HTTP21st conflict and exactly20 unique Sub codes.
- Current actual Master Sub suspension/reactivation preserves the same account and other Sub access.

근거: `v122a-team-before20-proof.json`, `v122a-team20-proof.json`, `v123-scope-sub-blocked-1796288567754.json`, `v123-scope-restored-1796288571239.json`.

## FIN-01

> 확정 시 확정서·인보이스 PDF를 발급하고 어드민/파트너가 권한에 맞게 같은 저장 원본과 문서 버전을 내려받는다.

- Confirmation generates stored confirmation/invoice PDFs with edition/version and READY state.
- Current actual visible admin/Master links produce four identical stored downloads; separate four HTTP hashes/sizes match metadata.
- Parent native admin/Master/Sub1 six downloads exercise the same unchanged document implementation; current other Subs/foreign six404 and cancelled documents remain VOID.

근거: `v122a-status-documents-proof.json`, `v123-journey-final-proof.json`, `v123-full-r1.json`.

## 증거 범위와 한계

- Original BookingMeta transaction outcomes and provider algorithms are unverified; original source was read-only.
- Parent v122 native signup/model/bulk/front-submit/cancel was app0.98. Current0.99 actual native/API follow-up is separately identified; twelve unchanged boundary modules and complete current266 regression connect the evidence. Not every parent click was repeated.
- No actual mail/AI/payment/supplier/WeChat execution, hosted representative-role, whole raster/native-language/mobile or operational scale/recovery acceptance.
- Actual153-product export/import and cutover stay after site completion.
- AGENT-03 remains formally unaccepted: basic support currently selects latest10; authorized older-reference lookup/provider-context coverage needs work.
- All110 acceptance texts, denominator/measurement, critical gates and unrelated101 contract objects remain unchanged.

전체 회귀는 새70SQL/179업무 테이블의 같은 api-off Worker에서1312.773초 동안266개 검사군을 연속 통과했다. 런타임/reload1·입력2648개 지문·실행기 지문이 전후 같고 종료0/잔여 프로세스0/포트 해제를 확인했다. 이후 README·구성도·릴리스/조사 문서만 갱신하고 프로그램·검사·빌드1109파일을 봉인 대조했다. CI와 네이티브 저장은 같은 애플리케이션 소스를 가리킨다.

실제 브라우저/HTTP 원본은 비공개 합성 검증 자료에 보존하고, 원본 고객 자료·로그인 정보·초대 토큰을 소스에 넣지 않는다. [현재 릴리스](../releases/v0.99.0.md) · [기능 원장](../bookingmeta-parity.json).
