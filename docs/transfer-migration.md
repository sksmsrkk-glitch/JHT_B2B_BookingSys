# 운송 규칙 CSV 이전 · v0.53

운송 규칙과 상품/옵션 연결을 상품 CSV와 같은 검증 배치에서 초안으로 이전한다. 원본 ID를 JHT ID로 명시적으로 변환하고, 기존 공통 규칙은 같은 원본 ID로 재사용한다. 원본 BookingMeta의 공식 CSV 형식을 확보한 것은 아니며, 아래 두 파일은 JHT 표준 입력 계약이다. 실제 원본 상품 153개·규칙 1개·연결 12개의 대사는 별도로 남아 있다.

## 파일 작성

| 파일 | 필수 헤더 | 용도 |
| --- | --- | --- |
| [transfer_rules.csv](migration-templates/transfer_rules.csv) | externalId, name, status, serviceMode, businessMode, advanceMinutes, nightMode, cancellationMode, driverLanguages, childSeatMode, placardMode | 공통 운송 규칙 정의 |
| [transfer_bindings.csv](migration-templates/transfer_bindings.csv) | productExternalId, ruleExternalId | 같은 배치의 상품·선택 옵션과 규칙 연결 |

모드에 따라 추가 값이 필수다. 일반 CSV 규칙·한도·인코딩·미매핑 열 보존과 미디어 공개 절차는 [전체 이전 안내](migration.md)를 따른다. 표준 유형은 총 17종이며 파일 수 한도 20개를 유지한다.

- `externalId`는 원본 운송 규칙 ID다. 기본 차량 상품은 `optionExternalId`를 비우며, 패키지 상품은 반드시 같은 배치 options의 원본 옵션 ID를 명시한다. 다른 배치 상품이나 PAX 옵션을 암묵적으로 연결하지 않는다.
- `status`: ACTIVE/INACTIVE. 규칙의 상태는 보존하되 상품은 항상 DRAFT다. 비활성 규칙 연결은 경고를 내고, 상품을 공개하더라도 규칙을 명시적으로 활성화하기 전에는 견적을 막는다.
- `serviceMode`, `businessMode`: ALL_DAY/WINDOW. WINDOW는 대응하는 Start/End 열의 24시간 HH:mm이 필수다. 자정을 넘는 구간도 보존한다. ALL_DAY의 비어 있는 경계는 실행에 사용하지 않는 00:00/23:59 메타데이터다.
- `advanceMinutes`는 명시적 정수 분이다. 0은 허용하지만 빈칸을 0으로 바꾸지 않는다. 시간 단위 원본은 먼저 분으로 변환해 검토한다.
- `nightMode`: NONE/AMOUNT/PERCENT. 사용 시 nightStart/nightEnd와 nightValue를 명시한다. AMOUNT의 nightCurrency는 필수다. PERCENT는 기존 실행 정책에 따라 할인 후 기본/추가 옵션 원통화 금액을 기준으로 한다.
- `cancellationMode`: NON_REFUNDABLE/FREE_BEFORE. FREE_BEFORE는 cancellationMinutes를 명시한다. 실제 취소료·공급사 결과·환급은 기존 검토 절차를 유지한다.
- `driverLanguages`는 비어 있지 않은 언어 코드 목록이며, `schedulingLanguages`는 선택이다. `|` 또는 JSON 문자열 배열로 입력한다.
- `childSeatMode`, `placardMode`: UNAVAILABLE/FREE/CHARGE. FREE/CHARGE는 대응 Max가 필수이며 CHARGE는 Currency와 Price도 명시한다. FREE의 요금은 0, UNAVAILABLE의 한도/요금은 0이다. 빈 비실행 통화는 KRW 메타데이터이며 유료 통화를 추정하지 않는다.
- 수량과 분은 정수, 금액은 지원 통화의 소수 단위를 따른다. 필수 숫자 열의 공백·16진수·수식·지원하지 않는 값은 오류다. 이름·언어·가격·경계는 운송 모듈과 같은 정규화 규칙을 사용한다.

## 검토·등록·재사용

1. products와 필요한 패키지/옵션/운영일, 두 운송 CSV를 같은 배치에 선택한다. 기존 JHT 상품 갱신용 업로드가 아니다.
2. 서버 검증은 현재 운송 집합의 해시와 판매 버전을 고정하고 원본/정규화 계획을 비공개 R2에 보존한다. 운영 데이터는 바꾸지 않는다.
3. 검토 화면에서 원본→JHT 규칙/상품/옵션 ID와 이름, 신규/재사용 구분, 상태·시간·접수 마감·야간 요금·통화·언어·추가 서비스·취소 조건을 대조한다. 실행 중에는 파일/매핑 입력을 잠근다.
4. `migrations.manage`와 `transfer.write` 및 의존 권한이 모두 있어야 운송 CSV를 검증·등록·되돌릴 수 있다. 검토 후 권한과 판매 버전은 최종 D1 claim에서 다시 검사한다.
5. 검토 동의 후 상품/옵션/운영일·신규 규칙·연결·원본 참조·IMPORT 이력·감사·배치 완료·판매 버전을 같은 D1 batch에서 저장한다. 중간 실패는 모두 되돌린다. 응답 유실 시 같은 배치를 다시 확인/등록하며 새 배치를 만들 필요가 없다.
6. 다음 배치는 `ruleExternalId`로 먼저 이전한 공통 규칙을 참조할 수 있다. 같은 정의를 다시 포함해도 동일하면 재사용한다. 현재 규칙과 값이 다르면 오류로 막으며 마스터를 덮어쓰지 않는다. 참조가 유실된 규칙은 임의로 재생성하지 않는다.
7. 상품·미디어·언어·판매 규칙을 확인한 후 별도로 상품을 공개한다. 공개 전에는 운송 규칙 연결만으로 외부 예약을 받지 않는다.

공통 한도는 전체 규칙 200개·연결 1,000개·집합 JSON 1.5MB다. 정의만 있고 미연결인 규칙은 경고와 함께 보존하며 다른 상품에 영향을 주지 않는다. 연결 키 중복·잘못된 원본 관계·기존 ID 충돌은 전체 배치를 무효화한다.

## 되돌림·이력

현재 판매 버전이 적용 당시와 같고 이후 변경·예약/견적/번역 작업이 없는 배치만 되돌린다. 이번 배치가 만든 규칙과 연결만 제거하고 이전에 있던 공통 규칙·연결·상품은 보존한다. 제거 후 운송 집합 해시가 이전 해시와 같은지도 검증한다. ROLLBACK 이력과 배치 상태·판매 버전도 같은 거래에 기록한다. 실패하면 적용 상태를 유지하며 동일한 되돌림 요청으로 복구할 수 있다.

0049 마이그레이션은 운송 이력의 허용 작업에 IMPORT/ROLLBACK을 추가하며 기존 행과 고유 인덱스를 보존한다. 외래 키 검사를 끄지 않는다. 전체 스키마는 130개 테이블/50개 마이그레이션이다. 원본 CSV·계획과 감사는 되돌림 후에도 보존한다.

운송 계획은 `JHT_TRANSFER_PLAN_V3` 버전 봉투 안에 보존하며 전체 저장 텍스트의 해시를 검증한다. 일반 상품의 기존 v1/v2 계획은 호환한다. 운송 계획을 구버전의 일반 상품 계획으로 오인해 규칙 없이 적용하는 것을 방지한다. 이전 배포 v0.52의 실제 처리 코드도 이 새 형식에 대해 상품/규칙 변경 SQL을 실행하기 전에 거절하는지 검사한다. 운송 계획의 등록·되돌림은 이를 지원하는 현재 버전에서 진행해야 한다.

## 남은 범위

원본 CSV의 실제 열·패키지/옵션 ID와 12개 연결·환산 단위·산식은 아직 대사하지 않았다. 외부 채널 차량 모델·CRS/OTA 전송·운송 지역/주소 판정·실물 카시트 재고·운영 규모 성능을 이 CSV 기능으로 완료 처리하지 않는다. 일반 상품의 기존 추가 옵션·정책·미디어 이전도 각 검수 절차를 유지한다. [실행 정책과 원본 차이](transfer-rules.md), [릴리스 검증 범위](releases/v0.53.0.md)를 따른다.

