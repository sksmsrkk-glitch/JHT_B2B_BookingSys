# 차량 모델 연결 원본 재관찰 · 2026-12-01

BookingMeta의 열려 있던 어드민/프론트6개 탭에서 원본을 읽기 전용으로 조사했다. 이번에는 Transfer management → Model matching의 /transfer/match 안내를 재확인했다. 저장·생성·태그 변경·내보내기·외부 견적/주문을 실행하지 않았으며6개 URL과 원래 활성 탭을 복원했다.

현재 안내는 Transfer API 태그가 있는 agent 생성이 선행되어야 한다고 설명한다. 해당 agent/채널 모델을 BookingMeta 모델에 일대일 연결하고 국가마다 다른 모델을 선택할 수 있다고 설명한다. Matched 이후 견적과 규칙 설정, 개별 SKU의 규칙 연결/활성화, 채널 견적 동기화, 온라인 시뮬레이터와 Transfer Log를 안내한다. 현재 선택 가능한 agent와 매핑 데이터/실제 입력 폼은 노출되지 않았다.

실제 안내에서 연결된 [Car Management Overview](https://helpcenter.bookingmeta.com/hc/en-001/articles/18498066166809-Overview)를 열었으나 현재 페이지를 찾을 수 없다는 화면이 표시됐다. HTTP 상태/삭제 여부를 검증한 것은 아니며 이동·로그인/지역별 가용 여부는 미확인이다. 다른 규칙 도움말의 링크는 관찰했지만 본문은 열어 확인하지 않았다.

따라서 외부 모델 목록·국가 코드 의미·유일성·필드별 제약·제공자 인증/요청·매핑 저장 거래·운영 부하/성능은 미확인이다. JHT의 승인 업체 프로필·두 글자 국가 형식·불변 코드·현재 규칙 검사는 독립 설계이며 원본 프로토콜을 검증한 결과가 아니다. 내부 준비 상태를 외부 연결 성공으로 표시하지 않는다.

근거는 워크스페이스 evidence/2026-12-01/vehicle-mapping-source-v075의 before-tabs.json, after-source-tabs.json, transfer-navigation.txt, model-matching-overview.txt, model-overview-help.txt다. 실제 UI 검증 기록은 vehicle-mapping-ui-r1/artifacts30개와 vehicle-mapping-ui-r2/artifacts23개에 따로 보존했다. 원본 조사와 합성 JHT 저장/예약 검증은 구분한다. TRANS-01의 원본 거래 검증은 false이며 내부 구현만 partial로 기록한다.
