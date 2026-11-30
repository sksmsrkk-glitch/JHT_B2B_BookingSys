# 원본 상품 생성·템플릿 재관찰 · 2026-12-01 KST

사용자가 열어 둔 Aside의 Smart Product 원본 탭에서 읽기 전용으로 관찰했다. 기존 상품 값 저장·템플릿 선택·Next·내보내기·업로드·AI 주문·예약 생성은 실행하지 않았다. 관찰 후 기존6개 URL과 첫 Smart Product 활성 탭을 복구하고 REPL 종료 전에9개 텍스트 근거와 해시 목록을 비공개 evidence 폴더에 복사했다.

| 근거 | 실제 관찰 | 아직 확인하지 않은 내용 |
| --- | --- | --- |
| F6201 | Smart Product 목록은 Total153. Add product의 링크는 `/product/search?onsale=true` | 원본 전체 상품 CSV 내용·153개 이관 대사 |
| F6202 | 시스템 템플릿 화면에 필수 Keyword, City 선택, Search, Blank Template, 켜진 Starter Mode 표시 | Starter Mode의 저장/요금 효과·도시 코드·전체 글로벌 라이브러리 |
| F6203 | Keyword에 Seoul을 입력하고 Search를 누르면 Total13,10/page,2페이지. Nami Island·N Seoul Tower·Seoul 시내버스 등 제목 링크와 각각 Select this template 버튼 표시 | 템플릿 선택 후 원본 생성 거래·그 데이터 소유권·수정/게시 결과 |
| F6204 | Blank Template 링크는 `/product/create?wizardType=true&onsale=true`. 필수 Category 두 선택 상자, 필수 Language, Next 표시. 상위8개는 Day tour, Activity, Attractions, Show and Sport Events, Food, Private Transfer, Transportation Ticket, Hotel | 분류/언어 선택 후 Next가 수행하는 거래·기본 필드/미디어/SKU 복제 의미 |
| F6205 | Language 목록13개: 간체 중국어·영어·일본어·태국어·베트남어·번체 중국어·인도네시아어·스페인어·한국어·이탈리아어·프랑스어·포르투갈어·말레이어 | 원문/번역 판정·언어별 템플릿 범위·AI 번역 품질 |

기존 F095 관찰의 **No Data**는 빈 초기 화면이었다. 이번 검색 결과로 “원본에 템플릿이 없다/항상 빈 결과”라는 해석을 폐기한다. 화면의 동남아90% 관련 문구는 마케팅 문구로만 관찰했으며 범위/성능을 입증하는 자료로 쓰지 않는다.

사용자가 소유권을 밝힌 대상은 현재 프론트의 정호여행사 상품이다. 글로벌 시스템 템플릿 전체를 정호여행사 소유로 간주하거나 자동 복사하지 않는다. 원본의 Select this template/Next 거래는 실행하지 않고 미검증으로 남긴다. JHT의 기존 상품 복제는 [명시한 별도 계약](product-copy.md)과 실제 합성 DB/API 검증을 사용한다. PROD-12는 시스템 템플릿·신규 언어/분류 마법사가 남아 있어 partial을 유지한다.
