# 2026-12-02 픽업 설정 재관찰

기존 Aside 탭의 BookingMeta 상품 목록에서 출발해 이미 확인한 상품 편집 주소와 공개 Jeju 상품을 읽었다. 추가로 열린 공개 상품 탭만 닫고 기존6개 탭과 활성 상품 목록을 복원했다. 마지막 목록에서153개 표시를 재확인했다. 저장·발행·신규 예약·AI Order·내보내기·업로드·외부 발송은 실행하지 않았다.

- 기존 편집: https://home.bookingmeta.com/product/edit?encryptDtaId=kld24o
- 공개 상품: https://junghotravel.bookingmeta.com/search/P4k9xn04k

Advanced Settings → Service Detail의 Pick-up Setting에 패키지6행이 있다. 각 행은 `pickup hotel`, `dropoff hotel` 체크박스, 동일 주소/다른 주소 라디오와 `Default Pick-up time(local time)` 입력을 제공한다. 이번 상품은 두 호텔 수집과 동일 주소가 선택되어 있다. 첫 시각09:00과 빈 두 번째 시각이 같은 칸에 있으며 DOM에도 두 번째 입력을 설명하는 별도 이름·제목이 없었다. 이를 귀환 시각이나 범위로 해석하지 않는다. 원본 실제 입력·저장·예약 결과는 확인하지 않았다.

공개 상품의 호텔 픽업 안내는 “픽업지점 보기” 영역에서 전 도시 호텔 픽업, 왕복9–11인승 차량과 `passenger's preferred place in Jeju` 설명을 제공한다. 공개 표의10시 표시는 이전에 관찰한 관리자10Hour 값과 함께 기록하며 번역 오류를 JHT에 복제하지 않는다. 호텔 입력의 실제 위젯·주소 검색/서비스 권역 판정 결과는 이번 범위에 포함되지 않는다.

JHT 후보 구현은 확인한 호텔 수집/동일 주소/첫 기본 시각을 명시적인 자체 계약으로 연결한다. 필수 호텔 문자열의 길이, 서버 검증, 예정 시간과 최종 배정 구분, CSV boolean 형식은 JHT 설계이다. 원본의 미관찰 동작과 동등하다고 주장하지 않는다. 원본 연구 파일은 비공개 `.sites-runtime/source-pickup-v087`에 보관하며 실제 원본 CSV153개 내보내기/가져오기는 하지 않았다. 전체110개 계약의 상태를 승격하지 않는다.
