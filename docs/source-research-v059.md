# 상품 탐색 추가 관찰 · 2026-11-30

Aside의 기존 BookingMeta 탭에서 상품 검색과 조회용 필터만 조작했다. 원본 상품·예약·계정·설정 저장, 내보내기·업로드·유료 기능 실행은 하지 않았다. 원본 여섯 탭의 URL과 첫 탭 활성 상태를 복원했다. 원본 스냅샷은 별도 비공개 증거 폴더에 보존하며 계정·연락처를 공개 저장소에 복제하지 않는다.

[프론트 검색](https://junghotravel.bookingmeta.com/search)은 목적지에 국가와 도시를, 상품 종류에 상위 상품군과 복수 선택 체크박스를 제공했다. 당시 전체 표시 수는153개·16페이지였다. 선택 조건과 개별 해제, 클리어, 페이지 이동을 확인했다. 국가 아래의 도시 Seoul을 선택하면 주소에 regionIds가, Full-day Tour를 선택하면 productSubTypes가 추가됐다. 코드441/101은 해당 화면의 실제 선택 결과이며 다른 국가/종류 코드로 일반화하지 않는다.

| 상위 상품군 | 열어 확인한 세부 선택지 |
| --- | --- |
| Transfer | Airport Pickup, Private Transfer |
| Sightseeing Tour | Multi-day Tour, Full-day Tour, Half-day Tour |
| Scenic Spot Ticket | Attraction Tickets |
| Activity | Classes/Courses, SPA |
| Show and Sport Events | Shows |

Show and Sport Events라는 상위 이름만으로 별도 Sports 세부 코드나 처리 동작을 만들어 넣지 않는다. 원본의 상품 등록 시 종류 제한·복수 분류·표시 순서 저장·자동 분류와 미노출 항목은 별도 미확인이다.

FE5901은5개 상품군/9개 세부 선택지, FE5902는 국가/도시 선택, FE5903은 복합 조건·페이지·초기화 관찰이다. F5901은 Smart Product 검색 양식의 재관찰이다.

조회 화면은 Full-day Tour 선택 시51개, Seoul과 함께 선택 시34개를 표시했다. 두 번째 페이지에서 상품 행이 바뀌면서 조건과 표시 수를 유지했고 클리어 후153개로 돌아갔다. 페이지 이동 시 주소에 명시적인 페이지 값이 붙는 것은 확인하지 못했다. 일부 스냅샷에는 Loading 문구가 함께 있었으므로 UI 표시 수·행 관찰과 실제 전체 상품 대사·서버 검색 산식 검증을 구분한다.

[Smart Product](https://home.bookingmeta.com/product/onsale)는 상품명/ID,2단계 Category, Supplier, Operator와 재고 부족/다음 달 미판매 조건을 표시했다. 이 기록은 검색 양식 관찰이며 공급사·담당·재고 필터의 실제 결과나 저장 동작을 검증한 자료가 아니다. 해당 어드민 전체 검색 기능은 후속이다.

F5902의 추가 읽기 전용 조회에서는 원본 상품 ID 한 개를 검색해 해당 상품 한 행을 확인했다. 같은 ID와 Activity/SPA를 조합하면 해당 행을 유지하고 Day tour/Full-day Tour와 조합하면 No data yet가 됐다. 상위 종류를 바꾸면 이전 하위 선택이 비워졌고 Reset 후 검색어·두 종류 선택과 주소 매개변수가 없어지며153개/15개 단위 목록으로 복원됐다. URL에서 관찰한 productType=2/productSubType=201(SPA)와1/101(Full-day Tour)은 이 선택의 결과이며 아직 실제 CSV 열과 대조한 코드가 아니다. 공급사·담당자·재고 조건의 산식이나 실제 저장 효과까지 검증한 것은 아니다.

관리자 상위 선택지는 Day tour, Activity, Attractions, Show and Sport Events, Food, Private Transfer, Transportation Ticket, Hotel의8개였다. Day tour 하위는 Full-day Tour/Half-day Tour/Multi day tour였고 Activity 하위 메뉴에는44개가 표시됐다. 현재 프론트에 노출된5개 상품군/9개 세부 종류보다 관리자 전체 선택 범위가 넓다는 관찰이다. 이를 별개의 내부 DB 체계라고 단정하거나 모든 관리자 세부 종류가 현재 판매 상품/프론트에 있다고 가정하지 않는다. 하위 전체 목록은 비공개 관찰 증거에 보존했으며 미관찰 상위의 하위 메뉴·저장 의미는 남아 있다. v0.59의 검색용 명시 코드9개는 현재 프론트 관찰 범위이며 관리자 전체 분류 마스터를 복제한 결과가 아니다. 전체 분류/원본 코드의 명시 매핑과 검색 운영은 후속이다.

현재 JHT 소스에는 이미 국가·도시·최대14개 방문지·좌표·최대50개 단순 일정과 언어 필드가 있었다. v0.59는 이를 없는 기능으로 다시 만들지 않고 검색용 키·명시적인 상품 종류와 프론트 조건/페이지에 연결한다. 관리되는 전역 국가·도시·POI 마스터, 다일 일정 구조와 전체 원본 CSV의 관계 대사는 여전히 남아 있다. [구현 계약과 한계](catalog-discovery.md).
