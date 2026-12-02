# 2026-12-02 승객 요금 분류 재관찰

현재 운영 배포는 v0.84.0, 저장 버전85이다. 이 문서는 다음 구현을 위한 원본 관찰이며, 새 기능의 배포 수용 증거가 아니다.

Aside의 기존 상품 목록에서153개 표시를 확인하고, 이전에 관찰한 [기존 상품 편집 화면](https://home.bookingmeta.com/product/edit?encryptDtaId=kld24o)을 다시 읽었다. 기존 Adult SKU의 편집 창과 선택 메뉴만 열고 닫았다. 분류·값을 선택하거나 바꾸지 않았으며 Save·Publish·Create·Add Pricing Categories·Return Time Add·예약·AI Order·내보내기를 실행하지 않았다. 마지막에 원래6개 탭의 URL과 활성 상품 목록을 대조해 복원했고 Aside REPL은 종료0이다.

확인한 내용:

| 관찰 위치 | 확인한 사실 | 확인하지 않은 범위 |
| --- | --- | --- |
| 기존 SKU 편집의 Passengers 메뉴 | PAX, Adult, Children, Senior, Youth, Student, Infant 7종 | 원본 숫자 코드의 CSV 계약, 새 분류 생성/저장 결과 |
| Availability의 SKU 행 | `Adult and Children ( 3-99years old)`이라는 사용자 정의 표시명과 별도 Infant SKU | 표시명만으로 실제 허용 연령을 결정할 수 없음 |
| Advanced Settings → Price Type | 같은 표시명의 Adult SKU에서 최소13·최대99를 선택한 상태, Infant는0·2 | 설명의3세를 실제 최소13세 대신 적용하거나 어느 쪽이 운영자의 의도인지 판단하지 않음 |
| 연령 선택 메뉴 | Unlimited,0,1–12 Month,1–99년 값. 메뉴 상단으로 스크롤해 월 단위를 실제 확인 | 원본 접수에서 생년월일 검증이 어떻게 수행되는지 |
| 기존 SKU 편집 | Supplier·Supplier product·Inventory Type 및 SKU별 시간대 입력, 현재 Unlimited | 실제 재고 변경·점유·취소 거래 결과 |

현재 페이지가 로드한 같은 출처의 정적 JavaScript 3개를 GET으로 읽었다. 네트워크 API를 직접 호출하거나 번들 코드를 실행하지 않았다. 원본 UI 코드를 JHT 구현에 복사하지 않고 다음 필드 관계만 연구했다.

- 기본 픽업 시각 컴포넌트는 시작 시/분과 종료 시/분의 두 입력이다. 클라이언트 검증은 종료가 시작보다 이르면 오류를 낸다. 따라서 앞선 빈 두 번째 입력을 샌딩 시각으로 해석하면 안 된다. 서버 저장·예약 결과는 미확인이다.
- SKU Return Time은 `returnRoundList`라는 시간→설명 목록에 연결된다. Add는 편집 중 목록에 빈 항목을 더하므로 실행하지 않았다. 다른 운송 범위 설정의 `returnJourney` 체크박스와 별개이며 혼동하지 않는다. 실제 값 입력·저장·고객 선택 방식·익일 의미는 미확인이다.
- 원본 클라이언트의 무제한/월 단위 숫자 표현을 JHT의 정규 데이터 코드로 재사용하지 않는다. 실제 CSV는 사이트 완성 후 내보낸 자료와 명시적으로 대조한다.

연구 기록은 비공개 `.sites-runtime/source-v088`에 보관했다. 원본 정적 번들 자체는 배포 파일·공개 증빙에 포함하지 않는다. 전체110개 계약 상태와98% 미완료를 유지한다.
