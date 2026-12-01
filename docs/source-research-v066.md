# 예약번호 규칙 재관찰 · 2026-12-01 KST

사용자가 열어 둔 Aside의 Smart Product 탭에서 System Setting → Booking No.를 읽기 전용으로 확인했다. On·라디오·Save를 변경하거나 예약을 발급하지 않았다. 별도 기존 admin 탭의 최초 연결은 Page.enable 시간 초과였고, 이를 사이트 기능 부재로 해석하지 않았다. 이후 현재 home 탭에서 정상 조회했다.

| 근거 | 관찰 | 미검증 범위 |
| --- | --- | --- |
| F6601 | `/sys/bookingnumber`의 제목은 BookingMeta-Booking No.다. On은 켜져 있으며 날짜 기준 Booking Time / Service date 중 Service date가 선택되어 있다. Save 버튼이 있다. | 켜기/끄기·날짜 변경의 실제 저장/예약 발급 결과 |
| F6602 | 표는 Day tour D, Activity E, Attractions T, Show and Sport Events S, Food F, Private Transfer TC, Transportation Ticket TT와 Year Month Day + Today order serial number를 설명한다. 예시는 D20261201001 등이다. | 실제 일련번호의 카운터 범위·날짜 변경/리셋·999 이후 자릿수·동시 발급/중복·재시도 처리 |
| F6603 | Hotel 행의 접두어와 예시가 `undefined`로 표시된다. | 실제 호텔 예약번호도 그렇게 발급된다는 증거는 아니다. 원본 버그/미설정 원인을 확정하지 않는다. |

해당 화면에서 사용자 정의 접두어·채널별 규칙·임의 서식 편집기는 관찰하지 못했다. 과거 SYS-08의 메뉴 기반 메모를 이 구체적인 On/날짜 기준/상품군 표 관찰로 보완한다. 화면 밖 전체 기능 부재를 주장하지 않는다. 원본 실제 발급 거래는 미검증으로 유지한다.

관찰을 시작한 v0.65 당시 JHT는 단건/주문 자식의 JT-발급일-UUID6자리와 주문 부모의 JO-발급일-UUID8자리 경로에 번호를 생성했다. v0.66은 아래 독립 계약의 불변 원장/일련번호로 신규 발급을 연결하며 과거 번호를 유지한다. 이 사실은 원본 산식 동등성의 증거가 아니다. 이전 R3 공급사 중복 접수의 최초 응답 불명 원인도 이 관찰로 확정하거나 해결됐다고 주장하지 않는다. [독립 구현 계약](reference-number-plan.md).
