# 로컬 개발 프록시의 대기 요청 진단

1,530개 상품과 검토 번역7,650행의 일본어 공개 목록에서 동시5 요청10회 중2회가60초를 넘었다. 세 HTTP 클라이언트에서도 실패했고, DB·R2·지문·외부 제공자가 없는 대조군의 유한 CPU 연산과1,365,328바이트 응답 조합에서도11회 중1회가 대기했다. 작은 응답 대조군과 큰 응답만 보내는 대조군은 각각11/11회였다. 진단 요청을 추가하면 대기가 풀리는 결과는 실제 성능 수용으로 사용하지 않았다.

설치된 Wrangler4.92.0의 프록시는 경로와 쿼리가 포함된 URL을 원점 URL과 비교했다. 공식 수정은 다음과 같다.

- [URL 비교와 대기 요청 수정 PR14593](https://github.com/cloudflare/workers-sdk/pull/14593): 같은 Worker의 연결 오류를 재시작으로 잘못 분류하는 비교를 수정한다. 2026-07-23 병합.
- [연결 유휴 경합과 제한된 재시도 PR15252](https://github.com/cloudflare/workers-sdk/pull/15252): 로컬 연결 풀의 유휴 종료 경합을 다룬다. 2026-09-07 병합.
- [재시도 큐 즉시 처리 PR16862](https://github.com/cloudflare/workers-sdk/pull/16862): 다음 요청이나 재시작을 기다리지 않고 대기 큐를 처리한다. 2026-11-12 병합.

공식 Wrangler4.170.0, @cloudflare/vite-plugin1.70.2와 @cloudflare/workers-types5.20261129.1로 갱신했다. 실제 Wrangler에서 해석되는 실행 의존성은 Miniflare5.20261129.0-beta와 workerd1.20261129.1이다. 루트 모듈의 버전을 실제 실행 버전으로 대신하지 않는다. 기존 Vite8.0.13·Vinext를 유지하고 호환 날짜2026-05-15를 명시했다. 새 플러그인은 폐지된 legacy_env를 생성하지 않는다. 임의 SDK 패치나 클라이언트 재시도·검사 시간 연장으로 결과를 바꾸지 않았다.

같은 대조군은 갱신 후33/33회 통과했다. 이후 진단 경로와 추적을 제거하고 공식 도구로 다시 빌드한 뒤 같은4개 성장 프로필을 전부 반복했다. 각252회 읽기와12개 별도 예약 기능 항목, 총1,008회와48개가 통과했다. 대조군 통과만으로 상품 문제의 해결을 주장하지 않는다. [측정 조건과 아직 남은 성능 목표](catalog-growth-performance.md).

Miniflare5의 공개 convertV4MiniflareOptions를 사용하는 scripts/local-miniflare.mjs는 격리 저장소의 폰트 준비와 작은 Request 옵션 검사에만 사용한다. 저장 경로는 해당 합성 환경의 state/v3이며 cf:false·telemetry 비활성화를 유지한다. 애플리케이션 Worker는 기존 scripts/local-test-worker.mjs의 api-off 모드로만 시작하고 inspector·메일·AI 연결을 끈다. 기존70SQL/179업무 테이블과 운영 접근 범위·환경 변수는 바꾸지 않는다.

이 진단은 로컬 개발 실행의 근거다. 운영 플랫폼의 동일 원인·SLA·메모리·비용·격리 cold start를 검증한 결과가 아니며, 전체 연속 회귀와 정확한 SHA의 CI/게시를 대체하지 않는다. 이전 실패 로그는 그대로 보존한다.
