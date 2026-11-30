# 서비스 지역 CSV 이전 · v0.58

v0.58 소스의 검증·검토·등록·되돌림은 실제 SQLite/API28개, CSV 코어39개, 6언어 검토14개와 격리 Worker20개 검사를 통과했다. Worker에서는 등록→일반 차량/UNIT 견적→예약→같은 프론트/어드민 상세→중복 방지·재고를 대조했다. 권한 거절 직후 다음 요청이 지연되던 현상은 거절된 본문을6MB 한도 안에서 마무리한 뒤 재현되지 않았다. 같은 짧은/긴 거절 요청 반복의 후속 조회17–19ms는 로컬 비교 근거이며 운영 성능 수치가 아니다. 브라우저에서는6언어 원본/대상 검토·읽기 전용 지도와 동일 예약을 확인했다. 전체 회귀·정확한 소스/CI·운영 적용은 [릴리스 기록](releases/v0.58.0.md)과 별도 배포 영수증을 따른다.

BookingMeta 공식 내보내기 열·좌표계·원본 지역 데이터는 확보하지 않았다. 이 문서의 파일은 **JHT 표준 입력 계약**이며 원본 CSV를 검증 없이 그대로 실행하는 형식이 아니다. 실제 운영 상품 이전은 0건이다.

## 파일과 참조

신규 상품 이전의 표준 CSV는 기존17종과 지역5종을 합쳐22종이다. 신규 상품 모드는 최대25개 파일·200개 상품·10,000행·원문5MB·계획1.8MB를 받는다. 기존 운영일 추가 모드의20개 파일 한도와 허용 달력4종은 유지한다. 빈 템플릿에는 샘플 운영 데이터를 넣지 않는다.

| 파일 | 원본 관계와 주요 값 |
| --- | --- |
| [service_cities.csv](migration-templates/service_cities.csv) | externalId, 6언어 이름, countryCode, timezone, crs, coordinateOrder, longitude, latitude, status |
| [service_areas.csv](migration-templates/service_areas.csv) | externalId, cityExternalId, 6언어 이름, crs, coordinateOrder, geometryJson, status |
| [service_airports.csv](migration-templates/service_airports.csv) | externalId, cityExternalId, 6언어 이름, iata, 좌표 선언/지점, areaExternalIds, status |
| [service_routes.csv](migration-templates/service_routes.csv) | externalId, 6언어 이름, fromKind/fromExternalIds, toKind/toExternalIds, direction, priority, feeMode와 금액, status |
| [service_area_bindings.csv](migration-templates/service_area_bindings.csv) | productExternalId, optionExternalId, routeExternalIds |

이름 열은 nameKo/nameEn/nameZhCN/nameJa/nameId/nameEs다. 목록은 `|` 또는 문자열 JSON 배열로 작성한다. 같은 종류의 원본 ID와 목록의 중복은 오류다. 도시→영역→공항→경로→상품/옵션 순서로 관계를 해석하므로 파일 선택 순서와 무관하다.

도시·영역·공항·경로는 같은 배치 또는 먼저 이전한 공통 원본 ID를 참조한다. 기존 정의를 함께 보낸 경우 정규화한 값이 같아야 재사용하며, 다른 값이나 유실된 기존 참조는 덮어쓰거나 재생성하지 않는다. 상품·옵션은 **같은 배치**의 원본 ID만 허용한다. optionExternalId를 비우면 기본 VEHICLE 상품이어야 하며, 옵션을 지정하면 해당 상품에 실제로 속한 UNIT 옵션이어야 한다. PAX 옵션을 차량 요금으로 해석하지 않는다.

## 좌표와 요금

- crs는 `OGC:CRS84` 또는 `EPSG:4326`, coordinateOrder는 명시적인 `LON_LAT`다. 미확인 좌표계·투영 미터 좌표·축 순서 추정/자동 뒤집기를 허용하지 않는다. geometryJson은 같은 경도·위도 순서의 Polygon/MultiPolygon이다.
- 기존 지역 엔진과 같은 소수6자리 정규화, 외곽/제외 경계, 교차·제외 구역·날짜변경선 규칙을 적용한다. 공항은 같은 도시의 지정 판정 영역 안에 있어야 한다. 실제 국가 경계나 IATA 할당을 인증하는 것은 아니다.
- feeMode는 NONE/FIXED/PERCENT다. FIXED는 feeCurrency와 **정수 최소 통화 단위** feeMinor를 요구한다(USD25는2500). PERCENT는 basisPoints를 요구한다(100은1%). NONE에 금액을 숨기거나 정액·정률 열을 혼용하면 오류다. 빈 숫자를0으로 추정하지 않는다.
- 지역 CSV는 환율을 새로 만들지 않는다. 실제 견적은 서버의 현재 유효 환율과 기존 상품/업체 요금·프로모션·추가상품·운송 규칙·쿠폰 순서를 사용한다. 새 주소 제공자도 활성화하지 않는다.

## 검토·권한·등록

1. 신규 상품/패키지/옵션·운영일과 필요한 지역 CSV를 같은 배치로 선택한다. 기존 상품을 덮어쓰는 업로드가 아니다.
2. 검증은 현재 지역 해시·자체 지역 개정·판매 개정과 원본 참조를 고정한다. 원본 파일과 정규화 계획은 기존 비공개 저장소에 보존하며 검증만으로 운영 지역이나 재고를 바꾸지 않는다.
3. 6언어 지역 검토에서 원본/JHT ID, 신규/기존 재사용, 경계·지점·경로·정액/정률을 대조한다. 필요한 지도는 직접 열어 읽기 전용으로 확인한다. 기존 영역을 사용하는 신규 공항은 기존 상품의 공항 선택에 영향을 줄 수 있어 해당 상품/옵션을 검토에 표시한다.
4. 검증·등록·되돌림은 migrations.manage와 service-areas.write를 요구한다. 지역 배치의 목록·상세·원본 조회는 migrations.manage와 service-areas.read로 제한한다. 원본 저장/조회 뒤에도 현재 직원 권한을 재확인한다. 사이트 소유자의 환경 권한은 기존 관리자 정책을 따른다.
5. 검토한 배치의 상품/옵션·운영일·지역 상태·원본 참조·IMPORT 이력·감사·배치 상태·판매 개정을 같은 D1 거래로 저장한다. 마지막 거래에서 지역 개정과 실제 상품/UNIT 소속을 다시 검사하며 충돌하면 앞선 상품 쓰기도 함께 취소한다. 상품은 DRAFT로 남는다.
6. 응답이 끊기면 저장된 동일 배치 상태를 확인한다. 이미 APPLIED인 배치를 다시 등록해도 지역 개정이나 이벤트를 중복 생성하지 않는다. 운영 자료·판매 조건이 바뀐 미적용 배치는 다시 검증한다.

## 되돌림·호환성·검증 범위

다른 운영 변경이나 이 배치 상품의 예약/견적/번역 변경이 없는 경우에만 되돌린다. 이번 배치가 새로 만든 지역/연결과 상품만 제거하고, 먼저 이전한 공통 지역을 보존한다. 새 항목이 변경·유실됐거나 되돌린 그래프의 해시가 이전 기준과 다르면 중단한다. ROLLBACK 이력·배치 상태·판매/지역 개정도 같은 거래에 기록한다. 원본과 감사 이력은 남는다.

계획은 `JHT_SERVICE_AREA_PLAN_V5` 봉투로 보존한다. 지역과 기존 운송 규칙을 같은 신규 상품 배치에 포함할 수 있으나 운영일 추가 계획과 섞지 않는다. 기존 v1/v2 일반 상품, v3 운송, v4 운영일 계획의 해석을 유지하며, 지역을 구형 계획으로 위장한 입력은 거절한다. 정확한 v0.57 디코더의 내용 해시를 고정한 호환성 자료로 새 봉투의 거절을 검사한다.

0055는 지역 이력의 허용 작업에 IMPORT/ROLLBACK을 추가하고 불변 트리거와 기존 행을 보존한다. 외래 키를 끄지 않는다. 전체는147개 테이블·56개 SQL이다. 현재 코어39개, 실제 SQLite/API 처리28개, 6언어 React 검토14개, 실제 Worker20개와 타입/공식 빌드가 통과했다. 빈 DB 첫 등록, 기존 행 보존, 공통 재사용/선택 되돌림, 권한 회수·지역 버전 충돌의 전체 취소, 거절된 본문의 한도·취소를 포함한다. Worker에서는 USD25·환율1400의 지역 요금35000원이 기본 차량135000원·UNIT 옵션85000원에 같은 원본 ID로 고정되며, 같은 예약의 프론트·어드민 값을 대조했다. 격리 D1의0055 추가 시 기존 지역 이벤트36개를 바이트 해시로 대조했다. 템플릿5종은 Artifact Tool로 작성·렌더 확인하고 실제 파서/헤더와 대조했다.

이 검사는 실제 BookingMeta 원본 자료 대사, Worker·브라우저 전체 흐름, 운영 성능이나 전체110개 계약의98% 수용을 대신하지 않는다. 남은 실제 주소 검색 제공자·원본 데이터·검사/배포 상태는 [서비스 지역 진행 문서](service-areas.md)를 따른다.
