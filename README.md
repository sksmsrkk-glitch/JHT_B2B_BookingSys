# 정호여행사 Partner Desk

상품 선택 → 서버 견적 → 예약 접수 → 본인 예약 내역 → 어드민 예약 목록을 같은 Cloudflare D1 데이터로 연결한 첫 구현입니다. BookingMeta 관찰을 참고한 독립 구현이며 BookingMeta 내부 API에 접속하지 않습니다.

## 사용법

1. 소유자 계정으로 비공개 사이트에 로그인합니다. 현재 Sites 소유자 이메일은 `sksmsrkk@gmail.com`입니다.
2. 상품에서 날짜, 실제 여행자 수, 차량/그룹 수, 필요한 경우 수하물을 입력합니다.
3. **조건 확인·금액 계산**으로 서버 견적을 만든 뒤 담당자 정보와 약관 확인을 완료하고 **예약 요청 접수**를 누릅니다.
4. 접수 결과의 예약번호와 금액은 **예약 내역**, `/admin`의 **예약 목록**에서 동일하게 조회됩니다. 어드민 검색에서 예약번호·상품·담당자를 찾고 상세에서 당시 상품 조건을 확인할 수 있습니다.
5. **파트너 상담**에서 기본 정책을 확인하거나 **담당 OP에게 문의 남기기**로 접수합니다. 문의는 어드민의 **파트너 문의**에 저장됩니다.

사이트: https://jungho-partner-desk.sksmsrkk.chatgpt.site

어드민: https://jungho-partner-desk.sksmsrkk.chatgpt.site/admin

현재 소유자 전용 검토 환경이며 외부 파트너에게 공개되지 않았습니다. 외부 파트너 도입 시 사이트 접근 정책과 조직별 계정/역할 운영을 별도로 연결해야 합니다.

## 연결된 기능

- 공통 서버 카탈로그 4개: 차량당·인당·그룹당 계산, 미가격 상품의 견적 문의 분기
- 견적 유효시간 10분, 서버 가격 계산, 정원·수하물·날짜·연락처 검증
- 예약 당시 상품·가격·정책 스냅샷 보관
- 요청 키와 견적 ID의 고유 제약으로 동시 중복 접수 방지
- 로그인 사용자별 예약 조회, 서버 관리자 이메일 허용 목록
- 어드민 예약 검색·상세, 카탈로그 조회, OP 문의 목록, 연결 상태
- 기본 상담과 OP 문의 접수. AI 공급자 응답 코드는 서버에 준비되어 있으나 비활성 상태

`REQUESTED`는 OP 확인 대기 상태입니다. 이 단계에서는 상태 변경·공급사 확정·결제·취소·바우처·인보이스·Gmail 발송을 실행하지 않습니다. 카탈로그와 금액은 검토용 가상 데이터입니다. 관리자 목록은 최근 300건, 본인 목록은 최근 200건, 문의는 최근 100건을 조회합니다. 통계는 현재 조회된 예약을 기준으로 합니다.

## AI 연결 상태

새 키의 생성 대상 선택은 완료됐으나 로컬 저장 위치 확인이 `not_approved / decline`으로 반환되어 키를 생성하거나 저장하지 않았습니다. 현재 기본 안내와 OP 문의 인계가 작동하며 실제 OpenAI 호출은 검증하지 않았습니다.

향후 승인된 저장 위치에 키를 설정하고, 배포 서버에는 Sites의 비밀 환경변수 `OPENAI_API_KEY`, 서버 모델 변수 `OPENAI_MODEL`을 설정해야 합니다. 클라이언트 코드·Git·문서에 키를 넣지 않습니다. 키와 모델이 모두 있을 때에만 서버의 Responses API 어댑터가 활성화됩니다. 모델 응답은 본인 예약·등록 카탈로그·FAQ만 참고하며 예약/취소/이메일 작업 도구를 제공하지 않습니다. 실패 시 기본 안내로 돌아갑니다.

## 개발 및 검증

Node.js 22.13 이상, npm, Git, Windows tar를 사용합니다. 의존성이 설치된 상태에서는 `npm run dev`를 실행합니다. 로컬 URL은 터미널의 Local 주소를 사용합니다. 루프백 개발 로그인은 `/signin-with-chatgpt?return_to=/`에서 `seedy@sites.test`를 모의 사용하며 프로덕션 빌드에는 포함되지 않습니다.

환경 샘플은 `.env.example`, 호스팅 연결은 `.openai/hosting.json`, 스키마는 `db/schema.ts`, 초기 마이그레이션은 `drizzle/0000_icy_ezekiel.sql`입니다. 운영 관리자 이메일은 서버 환경변수 `ADMIN_EMAILS`에서 관리합니다. 로컬 개발용 관리자 설정은 `vite.config.ts`의 serve 전용 설정에만 있습니다.

검증 기록(2026-11-27):

- TypeScript 검사와 Sites 빌드 통과
- 로컬 프로덕션 Worker 통합 검증 25개 통과: 가격 변조, 정원, 잘못된 날짜·연락처, 교차 출처, 동시 중복 5건의 단일 접수, 변경된 재요청 충돌, 계정별 조회, 관리자 권한, OP 문의 중복 방지, AI 미연결 표시
- Aside 브라우저에서 예약 접수 `JT-20261127-771BFA` / 120,000원 → 어드민 동일 내역 확인, 모바일 상담 확인
- 로컬 서버 재시작 후 위 접수 내역의 D1 보존 확인
- 실제 공급사 예약·실결제·실제 OpenAI 응답·외부 파트너 계정 운영은 미검증

통합 검증 스크립트 `scripts/verify-booking.mjs`는 루프백 주소만 허용하며 로컬 D1에 가상 검증 데이터를 생성합니다. 빌드한 Worker를 `127.0.0.1:8787`에서 실행하고 로컬 `ADMIN_EMAILS=admin@example.test`를 지정한 뒤 `node scripts/verify-booking.mjs`로 확인합니다. 테스트는 로컬 Worker에서 Sites 디스패치를 대신하는 가상 사용자 헤더를 사용합니다. 실제 호스팅 인증은 Sites 디스패치가 담당합니다.

로컬 D1 데이터와 모의 로그인 쿠키는 배포에 포함되지 않습니다. 배포는 Sites의 소유자 전용 접근을 유지하고, 초기 스키마만 적용합니다.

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
