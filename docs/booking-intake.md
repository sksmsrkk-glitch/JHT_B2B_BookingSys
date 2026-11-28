# 여행자·예약 입력 항목

v0.14.0 · 2026-11-28. 원본 설정 화면에서 여행자 24개·주문 10개 항목과 Required/Optional/Not required, At least one Passenger/Each guest/No guest를 관찰했다. 실제 고객 입력·원본 예약 제출은 시험하지 않았다. 아래는 JHT의 명시적 입력 계약이다.

## 운영자 설정

1. **상품 편집 → 예약 입력 항목**에서 여행자 없음, 최소 1명, 전원 중 선택한다.
2. 각 항목을 필수·선택·미수집으로 지정한다. 미수집은 화면에서 받지 않고 서버도 추가값을 거절한다.
3. 예약 전체 항목과 필요하면 지점 선택지를 설정한다. 지점은 번역 가능한 이름과 변하지 않는 ID를 분리한다.
4. 현장에서 연락할 사람을 따로 받으려면 현장 연락 담당자를 필수로 설정한다. JHT에서는 이름·전화번호가 필수, 이메일은 선택이다. 기존 여행사 담당자 이름·안내 이메일은 별도다.
5. 옵션마다 다르게 받으려면 **패키지·옵션 → 옵션별 예약 입력 항목**에서 개별 설정을 사용한다. 개별 None 설정으로 상품의 수집 설정을 끌 수도 있다.

상품 입력 설정에는 콘텐츠·재고 편집 권한이 함께 필요하다. 옵션 전체 구성 저장은 기존처럼 콘텐츠·요금·재고 편집 권한이 필요하다. 콘텐츠 전용 직원이 개인 정보 수집을 켤 수 없다.

## 파트너 접수

날짜·시간대·인원·옵션을 선택하면 필요한 입력란을 표시한다. 전원은 성인·아동·유아를 합한 실제 인원 모두, 최소 1명은 1명부터 선택 인원까지 입력한다. 여행자 정보는 조건/금액 계산에 보내지 않는다. 최종 접수에서 원견적의 입력 설정으로 확인한 뒤 예약에 저장한다.

총 승객 수는 선택한 여행자 수와 일치하도록 표시하고 서버에서도 검사한다. 일반 차량 상품의 총 수하물 항목은 기존에 정원 검사한 수하물 선택과 일치해야 한다. 패키지의 별도 운영 정보는 자동 운송 배정·추가 요금 실행으로 해석하지 않는다.

필수값·이메일/날짜·인원 수·필드 길이·지점 ID를 검사한다. 잘못된 값은 scope/index/field/code로 표시하고 값 자체를 오류 응답에 넣지 않는다. 오류가 있는 접수는 재고나 요청 키를 소비하지 않는다. 수정 후 같은 키로 제출할 수 있다. 성공한 요청을 그대로 다시 보내면 같은 예약을 반환하고, 답변이 다른 재전송은 거절한다.

## 필드와 CSV 키

| 여행자 필드 | ID | JHT 입력 |
| --- | --- | --- |
| 중문 이름 | nameZh | 텍스트 |
| 영문 이름 | nameEn | 텍스트 |
| 성별 | gender | 텍스트 |
| 생년월일 | birthDate | YYYY-MM-DD |
| 키·체중 | heightCm / weightKg | 숫자, cm/kg |
| 신분증·여권 번호 | identityNumber / passportNumber | 문자열, 앞자리 0 보존 |
| 홍콩·마카오 통행증 | hongKongMacauPermit | 문자열 |
| 대만 입국 허가증 | taiwanEntryPermit | 문자열 |
| 휴대전화·해외 연락처 | mobilePhone / overseasPhone | 문자열 |
| 여행자 이메일 | email | 이메일 |
| WeChat·QQ | wechatId / qq | 문자열 |
| 배송 주소·요청 사항 | deliveryAddress / specialRequirements | 최대 1,000자 |
| 시력·신발·의류 크기 | eyesight / shoeSize / clothingSize | 문자열 |
| 여권 발급 지역·국적 | passportIssuedLocation / nationality | 문자열 |
| 여권 발급일·만료일 | passportIssuedOn / passportExpiresOn | YYYY-MM-DD |

| 예약 전체 필드 | ID | JHT 입력 |
| --- | --- | --- |
| 항공편명 | flightNumber | 문자열 |
| 희망 예약 시각 | reservationTime | 문자열 |
| 항공편 출발·도착 시각 | flightDepartureTime / flightArrivalTime | 문자열 |
| 총 승객·수하물 수 | totalPassengers / totalBags | 정수 |
| 지점 선택 | branch | 설정한 지점 ID |
| 출발 도시 | departureCity | 문자열 |
| 대체 날짜·시각 | alternateDate / alternateTime | 날짜 / 문자열 |

원본 위젯의 국가·전화 코드·성별 선택지·시각 입력 형식은 실제 제출로 확인하지 못했다. JHT의 항공 시각 문자열은 필요한 날짜·시각·시간대 문구를 보존하며 자동 UTC 변환이나 항공편 조회를 하지 않는다. 여권 유효기간의 국가별 입국 규정을 판정하지 않는다. 날짜 형식과 발급일≤만료일 같은 데이터 관계를 검사한다.

상품/옵션 CSV의 `bookingRequirementsJson` 예시:

```json
{
  "travelerMode": "EACH",
  "contactMode": "NONE",
  "travelerFields": {
    "nameEn": "REQUIRED",
    "mobilePhone": "REQUIRED",
    "email": "REQUIRED",
    "passportIssuedLocation": "REQUIRED"
  },
  "orderFields": {},
  "branches": []
}
```

생략한 항목은 NOT_COLLECTED다. `travelerMode`는 NONE/AT_LEAST_ONE/EACH, `contactMode`는 NONE/REQUIRED다. 지점을 수집하면 orderFields.branch를 OPTIONAL 또는 REQUIRED로 설정하고 branches에 `{ "id": "seoul", "name": "서울 지점" }` 같은 선택지를 등록한다. 알 수 없는 키·잘못된 상태·중복 지점 ID는 거절한다. 상품 CSV에는 실제 여행자 답변을 넣지 않는다.

## 저장·조회·문서

- 견적에는 입력 스키마만 저장한다. `bookingAnswers`는 최종 예약 스냅샷에만 저장한다.
- 상품/옵션 설정을 나중에 바꿔도 기존 예약의 질문과 답변을 덮어쓰지 않는다. 재전송도 원예약의 설정으로 검증한다.
- 어드민과 파트너 상세는 같은 답변을 표시한다. Master는 업체 전체, Sub는 본인 예약만 볼 수 있다. 다른 업체·다른 Sub는 읽을 수 없다.
- 정산 응답과 챗봇 상담 컨텍스트에 여행자 답변을 넣지 않는다.
- 확정서는 여행자 이름과 현장 연락처를 표시한다. 여권·신분증 번호를 PDF에 자동 포함하지 않는다. 추가 바우처 템플릿은 후속 범위다.
- 최대 100명, 답변 JSON 최대 60,000자, 지점 선택지 최대 50개다. 필드별 길이는 서버 정의가 기준이다. 여행자 명단 XLSX/CSV 업로드·예약 후 정보 수정·연령별 다른 입력 규칙·개별 검표 코드는 아직 지원하지 않는다.

## 검증

실제 도메인 모듈의 32개 검사와 로컬 Worker/D1/R2의 30개 통합 검사가 통과했다. 필수/미수집·각 인원 모드·지점 ID·앞자리 0·중복 요청·동시 접수·원예약 설정 보존·업체/Sub 격리·금융/상담 제외·CSV 이전/되돌림을 포함한다.

브라우저에서 여행자 2명 입력→예약 접수→파트너/어드민 동일 데이터→확정 상태와 문서를 확인했다. 확정서·인보이스는 어드민/파트너의 바이트가 같고, 4페이지의 Poppler 렌더링과 텍스트를 검사했다. 모두 가상 고객/예약이며 실제 고객 값·메일·AI·공급사·결제는 사용하지 않았다. 브라우저 스크린샷은 Aside CDP 시간 초과로 계속 미검증이다.
