# 정호여행사 Partner Desk

v0.6 · 2026-11-28 · 상품·요금·재고 운영 관리

[어드민](https://jungho-partner-desk.sksmsrkk.chatgpt.site/admin?section=products) / [프론트](https://jungho-partner-desk.sksmsrkk.chatgpt.site)

사이트 접근은 기존 소유자 전용 비공개 설정을 유지합니다. 현재 Sites 소유자 계정은 sksmsrkk@gmail.com입니다. 기존 예약과 문의를 보존하며 로컬 검증용 데이터는 배포하지 않습니다.

## 먼저 사용하는 순서

1. **상품 관리 → 새 상품 등록**에서 상품명·지역·분류·요금 기준(인원/그룹/차량)·통화·기본 판매가를 입력합니다. 설명·포함/불포함·미팅 안내·예약/취소 정책을 작성하고 초안으로 저장합니다.
2. **이미지·동영상** 탭에서 파일을 등록하고 이미지 설명·표시 순서를 저장합니다. 첫 번째 이미지가 대표 이미지입니다. YouTube/Vimeo 주소도 저장할 수 있습니다. 파일 등록은 즉시 반영되며 외부 영상 주소는 상품 저장으로 반영됩니다.
3. **요금 관리 / 재고·Black-out**에서 상품과 월을 선택합니다. 날짜 한 칸을 누르면 일자별 변경, **기간·요일 일괄 변경**을 누르면 최대 366일 변경이 가능합니다. 전체/평일/주말 또는 개별 요일을 선택합니다.
4. 변경할 항목(판매가·총 재고·Black-out·운영 메모)만 체크하고 **변경 내용 미리보기 → 검토한 날짜에 적용**으로 저장합니다. 체크하지 않은 항목은 유지됩니다.
5. 필요하면 **프로모션**과 **환율 관리**를 설정한 뒤 상품 상태를 **판매 공개**로 저장합니다.
6. 프론트에서 동일 상품의 날짜별 판매 상태, 일자 요금·할인·적용 환율을 확인하고 예약 요청을 접수합니다. 어드민 예약 목록은 같은 예약번호·금액·상품 조건을 표시합니다.

## 반영한 기능

| 영역 | 기능 |
| --- | --- |
| 상품 | 등록·편집·초안 복제, 공개/초안/보관, 지역·분류·설명·일정·포함/불포함·미팅·정책, 검색·상태 필터 |
| 미디어 | 이미지·동영상 파일 저장, 이미지 설명·순서, 숨기기, 대표 이미지, 외부 동영상 주소 |
| 일자별 요금 | 기본가와 날짜별 우선 요금, 월 캘린더, 날짜·기간·요일 일괄 변경, 일자 요금 해제 |
| 재고 | 날짜별 총 할당량·접수/확정 수량·잔여 수량, 기간·요일 일괄 변경, Black-out 설정/해제, 운영 메모 |
| 프로모션 | 0.01~100% 정률, 예약 1건당 정액, 대상 상품·여행일·접수일·요일·사용/중지 |
| 환율 | 외화 1단위당 KRW, 유효기간·출처·수정 시각, 변경 이력, 환율 미등록/기간 외 외화 견적 차단 |
| 검증·보존 | 동시 예약 초과 판매 방지, 중복 접수 방지, 관리자 동시 편집 충돌 차단, 담당자·시각·작업 이력, 예약 당시 상품·가격·할인·환율 스냅샷 |

## 적용 규칙

- 상품의 요금·재고 기준은 인원/그룹/차량 중 하나입니다. 그룹·차량은 수량과 실제 인원을 따로 검증합니다.
- 일자 판매가가 있으면 기본가보다 우선합니다. 일자 판매가를 빈칸으로 적용하면 기본가로 돌아갑니다. 기본가가 비어 있는 상품은 견적 문의 상품입니다.
- 재고는 **총 할당량**입니다. 접수 대기(REQUESTED)와 확정(CONFIRMED) 수량을 차감합니다. 이미 접수된 수량보다 낮은 재고는 저장되지 않습니다. 미설정 날짜·재고 소진·Black-out은 신규 견적/예약이 차단됩니다.
- Black-out은 기존 예약을 취소하지 않습니다. 기존 예약 금액과 당시 조건은 유지됩니다.
- 프로모션은 중복 적용하지 않고 할인 금액이 가장 큰 1개를 사용합니다. 정액 할인은 상품 합계를 초과하지 않습니다. 외화 상품은 동일 통화의 정액 할인만 적용할 수 있습니다.
- 계산 순서는 **일자 판매가 × 수량 → 프로모션 → KRW 환산 → 원 단위 반올림**입니다. 외화 할인은 해당 통화의 최소 화폐 단위에서 반올림합니다.
- 환율은 수동 설정입니다. 지원 통화는 KRW, USD, EUR, JPY, CNY, THB, SGD, TWD, HKD이며 정산 표시는 KRW입니다. 실제 환율 값을 자동 수집하지 않습니다.
- 상품·요금·프로모션·환율 등 판매 조건 변경 시 기존 미접수 견적은 다시 계산해야 합니다. 견적은 10분간 유효하며 접수 시 재고를 다시 검사합니다.
- 운영일 등록 후 상품 통화와 요금 기준은 바꿀 수 없습니다. 다른 기준은 새 상품으로 등록하여 기존 기록을 보존합니다.

## 파일과 화면

이미지는 JPG/PNG/WebP/AVIF 8MB, 동영상은 MP4/WebM 24MB, 상품당 최대 20개입니다. 브라우저가 지원하는 동영상 코덱을 사용합니다. 외부 영상 주소는 YouTube/Vimeo HTTPS 주소만 받습니다. 긴 영상은 외부 영상 주소를 사용할 수 있습니다. 이미지·동영상은 R2에, 상품·요금·재고·할인·환율·이력은 D1에 저장됩니다. 미디어 숨기기는 원본 파일의 영구 삭제와 별도입니다.

모바일에서는 상품 편집 폼이 한 열로 바뀌고, 요금·재고 캘린더는 읽을 수 있는 글자 크기를 유지하며 가로로 이동합니다.

## 검증 결과

2026-11-28: TypeScript 검사와 Sites 빌드 통과. 로컬 프로덕션 Worker 통합 검증 **59개(신규 34 + 기존 25)** 통과.

- 신규 상품 초안/공개/보관과 콘텐츠 반영
- 미설정 운영일 차단, 요일별 bulk와 미리보기의 비저장, 선택 항목만 변경
- 정률·정액·소수점 할인 계산, 날짜·요일 제한, 단일 최대 할인
- 환율 미등록·만료·유효성, 외화 소수 단위와 KRW 반올림
- 8개의 별도 견적을 동시 접수하여 일자 재고 초과 판매 차단
- 중복 접수, 기접수 수량 이하 재고 변경, 변경 전 견적 접수 차단
- 관리자 동시 편집 충돌, 원래 예약의 가격·환율·정책 보존
- 이미지 R2 저장·조회·바이트 범위 요청, 잘못된 이미지 형식 차단, 관리자 권한
- Aside에서 일괄 재고 3→5 저장과 프론트 280,800원 접수 확인 (가상 예약 JT-20261128-9D6479)

스크립트는 scripts/verify-commerce.mjs, scripts/verify-booking.mjs입니다. 루프백 테스트 Worker와 가상 사용자 헤더만 사용하며 실제 공급사·결제·OpenAI를 호출하지 않습니다. 자동 검증은 코덱별 재생을 포함하지 않으며, 별도 브라우저 점검에서 WebM(VP8) 파일 업로드·재생(48×32, 약 0.76초, 오류 없음)을 확인했습니다. MP4 코덱별 재생과 공급사 실재고 동기화는 미검증입니다.

## 현재 운영 범위

BookingMeta 화면을 참고한 독립 구현입니다. BookingMeta 데이터를 자동 가져오거나 원래 플랫폼 설정을 수정하지 않습니다. 직접 등록한 상품·판매 조건을 이 사이트 안에서 운영합니다. 상품당 하나의 요금/재고 기준을 사용하며 복수 패키지·시간대 사이 자원 공유, 성인/아동 혼합 요금, 공급사 매입가·마진과 외부 실재고 동기화는 아직 연결하지 않았습니다.

예약은 요청 접수 상태이며 공급사 확정·결제·취소/환불·인보이스·메일 발송은 별도 운영 단계입니다. 요청 접수 재고도 점유하므로 실운영 도입 시 확정/반려/취소 상태 전환과 반환 업무를 추가 연결해야 합니다. 관리자 목록은 최근 예약 300건·문의 100건·변경 이력 80건, 상품 조회는 1000개를 대상으로 합니다. 새 API 키는 이전 저장 위치 확인이 미승인되어 생성하지 않았으며 상담은 기본 안내와 OP 문의 접수 상태입니다.

## 개발·배포

Node.js 22.13 이상과 npm·Git·Windows tar를 사용합니다. 기존 설치 상태에서 npm run dev를 실행하면 터미널에 로컬 URL이 표시됩니다. 루프백 개발 로그인은 /signin-with-chatgpt?return_to=/에서 seedy@sites.test를 사용하며 프로덕션 빌드에는 포함되지 않습니다.

.openai/hosting.json의 기존 프로젝트 ID, DB와 BUCKET 바인딩을 유지합니다. 관리자 목록은 서버 환경변수 ADMIN_EMAILS로 관리합니다. 0000/0001/0002 마이그레이션은 순서대로 적용하며 이미 적용한 SQL은 수정하지 않습니다. 0001은 운영 관리 테이블, 0002는 재고 조회용 예약 인덱스를 추가합니다. 기존 예약·문의는 삭제하지 않습니다.

키·.dev.vars·로컬 D1/R2·검증 데이터는 Git과 배포에서 제외합니다. AI 키를 나중에 연결할 때는 승인된 위치와 Sites의 비밀 환경변수를 사용해야 합니다.

---

아래는 채택한 Vinext starter의 개발 참고 기록입니다.

# vinext-starter

A clean full-stack starter running on [vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git and `tar` (including Windows `tar.exe`) are required for publishing; portable publication does not require Bash

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

Publish archives outside the source checkout or under its ignored `outputs/` directory. Local `.env*`, `.dev.vars*`, TypeScript build state, and tool runtime directories are ignored; keep the hosting manifest, migrations, and authored scripts in source control.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For managed Linux browser QA, follow the Sites skill's managed preview reference. The daemon runs the project's Vite dev script with `--host 0.0.0.0 --port 4173 --strictPort`; use the CLI's returned URL. The ignored local profile survives the daemon's cleared environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `worker/index.ts` is the production Worker entrypoint and preserves request-scoped connector bindings
- `scripts/vite/` contains the maintained Vite integrations and the vendored Sites plugin license
- `scripts/connector-preview/` contains the local connector preview Worker and session helpers
- the remaining `scripts/` files select execution profiles and run installation, development, and builds; the plugin's helpers orchestrate the Sites lifecycle
- `dist/` contains generated deployment output; `.vinext/`, `.wrangler/`, and `.sites-runtime/` contain ignored local tool state
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
