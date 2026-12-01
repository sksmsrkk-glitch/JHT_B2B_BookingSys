# 부킹메타 바우처 설정 관찰 · v0.68

2026-12-01 Aside의 기존 활성 판매상품 탭에서 System Setting → Voucher Setting을 읽기 전용으로 확인했다. 별도 admin 상품 탭의 `Page.enable` 연결은 두 번 실패했지만, 활성 home 탭에서는 정상 조회했다. 연결 실패를 전체 사이트 접근 불가나 기능 부재로 해석하지 않는다.

Agent & Customer 화면에는 Customized Voucher Template, Customize the mail to send the title, Attachment 탭이 있다. 기본 EN/CN 템플릿과 발신자/회신 주소 열, 특정 에이전트별 템플릿 목록이 보였다. 현재 알림 활성화 스위치는 꺼져 있었다. 화면 도움말은 확정/재발송 메일과 발송 기록에 미치는 영향 및 OTA 바우처 반환 예외를 설명한다. 이 내용은 화면 설명이며 실제 발송 결과를 시험하지 않았다.

제목 설정에는 Confirmed, Resend voucher/Assign Resource 행과 예약번호·영문 상품명·체크인·고객명 자리표시자가 보인다. Supplier 화면에는 기본/특정 공급사별 템플릿과 제목 탭이 있으며, 제목 행은 New order/Place order, Confirmed, Resend voucher/Assign Resource로 나뉜다. 내부 정산 화면에는 일괄 인쇄용 Archive Template의 편집/미리보기 링크가 보인다.

Attachment 화면에는 업로드, 파일명/종류 검색, 업로드 시각과 적용 가능 상품 수/판매 상품 수 열이 있으며 현재 목록은 비어 있었다. 공통 경로이므로 이 첨부 목록이 Agent 전용이라고 단정하지 않는다. 편집·미리보기·업로드·새 템플릿·스위치·Save and enable은 실행하지 않았다. 템플릿 본문 편집기, 실제 PDF/메일 출력과 저장 거래는 아직 확인하지 않았다.

조사 뒤 원래 판매상품 URL과 활성 상태로 복구했고 나머지 5개 탭의 URL도 유지했다. 판매상품 목록의 Total 153 items를 다시 확인했다. 원본 상품 생성/변경/예약/다운로드는 수행하지 않았다. 원본 스냅샷과 복구 증거는 저장소 외부 `evidence/2026-12-01/voucher-settings-v068-source`에 보존한다. 연락처 등 원본 계정 정보는 이 문서에 복제하지 않는다.

JHT에는 이미 예약별 고객 바우처 14개 언어/표시 옵션/불변 발급본과 공급사 바우처가 있다. 이번 관찰은 수신 대상 전체에 적용되는 제목·본문·첨부 템플릿 관리가 남았다는 근거를 보강한다. SYS-05의 partial 상태와 전체 110개 계약의 분모는 유지한다.
