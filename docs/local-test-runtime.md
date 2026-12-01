# 격리된 로컬 검증 실행기

`scripts/local-test-worker.mjs --runtime=api-off`는 소유한 새 `.sites-runtime` fixture만 사용한다. 메일/AI/Cloudflare 자격 환경변수를 제거하고 빈 dev vars, 합성 관리자, LOCAL D1/R2, 루프백 HTTP와 비활성 inspector를 강제한다. 업무 테스트의 인증 표식은 이 로컬 실행기에만 사용한다.

각 fixture의 경로 지문으로 실행기 이름과 별도 dev registry를 구분한다. 최초 애플리케이션 `reloadComplete`를 관찰한 뒤 공개된 config/bundler controller의 teardown으로 파일 감시기를 종료한다. HTTP 프록시와 실제 애플리케이션 runtime은 제어된 종료까지 유지한다. 설치된 Wrangler 4.92.0은 타입에 `dev.watch`를 선언하지만 설정 정규화에서 이를 누락한다. 따라서 옵션 전달만으로 감시가 꺼졌다고 기록하지 않는다. `worker.ready`도 프록시 준비를 뜻하므로 애플리케이션 로딩 완료와 구분한다.

원자적으로 기록하는 runtime manifest에는 임의 runtime ID, PID, fixture/registry, 준비 시각, 감시기 종료 여부와 reload 이벤트 수만 포함한다. 이벤트 payload나 바인딩/자격값은 기록하지 않는다. 연속 회귀의 시작/끝에는 입력 파일 지문뿐 아니라 동일 runtime ID/PID/fixture 및 reload 이벤트 수의 불변성을 검사한다. 관찰 타임아웃만으로 실행기를 재시작하거나 업무 POST를 자동 재전송하지 않는다.

독립 실행 `node scripts/verify-local-worker-runtime.mjs`는 실제 앱 HTTP/인증/SQLite/CSV/JHT 정적 이미지, 격리된 실행기 이름/registry, 로컬 설정 파일 재작성 후 runtime ID와 reload 수 유지, 제어된 종료와 포트 반환, 직접 자식 실행 차단을 검사한다. 이미 실행 중인 검증 Worker가 있으면 시작하지 않는다. 전체 회귀 실행 중에는 별도로 실행하지 않는다.

v0.68 R1은 162개 허용 suite 중 161개 뒤 마지막 동시 예약 검사에서 실패했다. 최초 응답은 201 한 건/200 열여덟 건/503 한 건이었다. 503 본문은 Wrangler ProxyWorker의 `Your worker restarted mid-request`이며 앱 예약번호 오류가 아니었다. 실패 직후 읽기 전용 DB 조회에서 해당 견적의 예약/번호 작업/배정은 각 한 건이었다. 프록시가 중간에 대상을 교체하거나 일시 중지한 계층은 확인했지만, 최초 교체를 유발한 사건은 당시 로그로 확정하지 못했다. 감시 설정 누락을 그 사건의 확정 원인으로 기록하지 않는다. R1은 실패로 보존하고 R2의 새 전체 실행과 합치지 않는다.

최초 보완 검증은 누락된 watch 값을 실제 설정에서 발견해 중단됐다. 다음 시도는 최초 애플리케이션 로딩 전에 감시기를 종료해 HTTP 준비 검사를 통과하지 못했다. 이를 수정한 독립 실행은 14개 검사를 통과했다. 검사 기준이나 예약 원자 거래를 완화하지 않았다. 이 자료는 로컬 실행기 검증이며 운영 복구/SLA/외부 메일 제공자 연동 수용을 대신하지 않는다.

v0.69 R3는 변경 없는 입력·동일 Worker·초기 로딩 1회를 유지한 상태로 54개 검사군 뒤, 이력 준비용 별도 Wrangler 프로세스에서 `SQLITE_BUSY`로 중단됐다. 서비스 완료 이력 검사의 과거 날짜 준비와 보존 비교는 fixture manifest 내부의 D1 폴더에서 정확히 하나의 64자리 해시 `.sqlite` 파일만 열도록 바꿨다. Node SQLite 연결에 5초 잠금 대기를 적용하고 외래 키를 활성화한다. API 작업과 준비 SQL은 순차 실행하며, 업무 POST나 결과가 불명확한 SQL을 자동 재시도하지 않는다. 63개 기존 역할·동의/완료·문서·현금·재고 보존 검사를 유지했다. 이는 소유한 합성 테스트 DB에만 적용하며 운영 DB 접근 경로를 추가하지 않는다. 실패 실행은 보존하고 새 전체 실행으로 검증한다.
