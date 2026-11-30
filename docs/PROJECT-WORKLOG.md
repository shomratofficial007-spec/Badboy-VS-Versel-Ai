# Badboy AI — Project Worklog & Cloudflare-Only Migration

> This file is the durable project handoff and work memory. Update it in every substantial PR so work can resume from repository evidence rather than chat history.
>
> **Repository:** `shomratofficial007-spec/Badboy-VS-Versel-Ai`  
> **Canonical branch:** `main`  
> **Architecture decision (owner-approved, 2026-11-20):** Cloudflare is the only hosting/backend platform. Remove Netlify Functions and the standalone Express API completely. Do not preserve them as fallback deployments.

## 1. Non-negotiable engineering rules

1. Preserve existing working Badboy AI features and user data.
2. No invented code, fake implementations, placeholder success states, or unverified claims.
3. Every defect must have a reproducible observation, root cause, severity, file/path evidence, fix, and regression test.
4. Report build, typecheck, unit, integration, security, and CI results separately. Never treat PR creation or a green partial workflow as proof that the whole app works.
5. Keep this worklog current with verified changes, test evidence, outstanding blockers, and next actions.
6. No production deploy, secret rotation/deletion, or destructive production-data action without separate explicit owner approval. Repository PR/branch work is authorized.
7. The only repository in scope is this repository. Do not switch to `BADBOY-AI-MANAGER-c` or `Voice-Memory-Assistant-net`.

## 2. Canonical target architecture

**One Cloudflare deployment path.** The current root configuration indicates the intended target is a Cloudflare Worker with static Expo web assets and API routes:

- Root config: `wrangler.json`
- Worker entry: `functions/api/[[path]].ts`
- Static asset output: `artifacts/mobile/dist`
- D1 binding: `AGENT_DB`, database name `badboy-agent-db`
- Existing deploy workflow: `.github/workflows/deploy-cloudflare.yml`
- Root deploy script: `pnpm deploy` → `wrangler deploy --config wrangler.json`

The root Worker config and production workflow are the current canonical deployment evidence. Do not create a second Cloudflare Pages deployment path unless a concrete technical requirement proves it necessary and the owner approves it.

## 3. Owner-approved removals

These are explicit requirements, not optional cleanup:

- Remove the Netlify Functions runtime and configuration.
- Remove the standalone Express API service and its deployment/build dependencies.
- Remove Netlify-specific redirects, function routing, environment instructions, and CI references.
- Remove the stale `voice-memory-assistant-net` Pages project reference and obsolete nested Wrangler Pages config.
- Route all frontend API traffic to the canonical Cloudflare Worker API.
- Retain and validate the root Cloudflare Worker, D1, assets, auth, AI provider, voice, memory, and developer-agent functionality.

Do not simply delete files by name. First trace imports, workspace membership, build scripts, lockfile references, CI workflows, docs, API callers, and shared code. Move/reuse shared logic in the Worker where required, then remove the alternate runtime. Regenerate the pnpm lockfile with pnpm and verify the complete workspace.

## Current verified state — 2026-11-30

This section supersedes the 2026-11-29 snapshot and reflects GitHub evidence inspected through approximately 02:26 UTC / 08:26 Bangladesh time on 2026-11-30.

- **Repository/default branch:** private repository `shomratofficial007-spec/Badboy-VS-Versel-Ai`; default branch `main`, latest inspected commit `0d2fa016884f3cc28b154013d03053aacfa0f131`. GitHub reports admin/push access for the connected account. Branch-protection details remain unverified because the endpoint returned 403.
- **Open PR inventory:** [#148](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/148) head `276bf8100cd18872ae9cad013c78d5f76299d1d4`; [#149](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/149) head `1ea1c1261b76f97e2790cf942b6a0a134f7e9f80`; [#150](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/150) head `cf3f27a5a16302253e935e8619d0526f43591b0f`; [#151](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/151) head `f9bd1e7ff01c63753cc92e716a8894573465f4a4`. All remain open and unmerged.
- **Canonical backend:** root `wrangler.json` points to `functions/api/[[path]].ts`, serves `artifacts/mobile/dist`, and binds D1 as `AGENT_DB` to `badboy-agent-db`. The inspected main tree contains no active Netlify Functions or standalone Express API runtime. The root Worker remains the only production backend/hosting path.
- **Main-branch CI:** on exact main SHA `0d2fa016884f3cc28b154013d03053aacfa0f131`, 21 checks were observed: 15 success and 6 failure. Build and Test, Mobile checks, SonarCloud, Android debug APK, OWASP ZAP, and Mobile SBOM passed. Failures were the three CodeQL language jobs, Detekt, Semgrep, and the free-runner release APK job. The APK job log blob was unavailable; its job summary reported failure while the Gradle build step still showed in progress. Its root cause is **unverified**, and no release APK is claimed.
- **PR #148 — Tarmac fresh-install default:**
  - Fix commit `446fd55c222ea0723f403273121fee53d4e4cb81` removed the bootstrap-key literal and startup key provisioning from the current source tree, removed the migration that could silently switch an existing saved `server` provider to Tarmac, and restored the missing `getLocalOmniRouteApiKey` import in `api.ts`.
  - Sync commit `276bf8100cd18872ae9cad013c78d5f76299d1d4` synced the branch with main. The current PR diff is limited to `artifacts/mobile/lib/assistant/types.ts` and `artifacts/mobile/context/AssistantContext.test.ts`.
  - Fresh installs default to Tarmac at `http://127.0.0.1:8000/v1`, model `best`; explicitly persisted providers such as `server` remain authoritative. The key is entered through Provider Manager and stored in Android SecureStore. No key is present in the current source tree.
  - A prior commit still reachable in the private PR branch contained a credential-shaped bootstrap literal. It is absent from the current source tree, but whether it was ever live is unverified. No secret rotation or history rewrite was performed; rotate it before distribution if it was a live credential.
  - Build and Test, Mobile checks, AI SDK validation, SonarCloud Coverage Analysis, PR 102 Backend Validation, OWASP ZAP, Mobile SBOM, API Security Tests, Secret Scan, Authentication Tests, local D1 Migration Validation, Dependency Review, and License Compliance passed on the audited head. Mobile tests reported **336 passed, 0 failed, 0 skipped**; mobile/library typechecks and Expo web build passed; local D1 migrations `0001`–`0003` applied in the local test database.
  - Latest observed check set: **45 success, 14 failure, 3 pending, 2 skipped, 1 cancelled** at the earlier snapshot. Detekt/Semgrep SARIF uploads failed; CodeQL reported Code Scanning disabled; Required Validation failed. A debug APK artifact named `badboy-android-debug-apk` was later verified from successful run [46337807592](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/actions/runs/46337807592) on this same head SHA (48,439,372 bytes; SHA-256 `baf8c529457a37a47197bf5f24db2758a6b543c784a9a4f1e78af41a92993644`). It is a debug build only; no physical-device installation/test is claimed. The free-runner release APK build remains in progress on the newer run; a previous release-build attempt failed with unavailable logs.
- **PR #149 — documentation refresh:**
  - The PR corrects Android build and security-tool documentation for the Worker-only architecture and current CI behavior.
  - Latest observed check set on `1ea1c1261b76f97e2790cf942b6a0a134f7e9f80`: **26 success, 7 failure, 1 pending, 1 skipped, 22 cancelled** (the cancelled entries belong to superseded runs). Build and Test, AI SDK validation, Mobile SBOM, OWASP ZAP, PR 102 Backend Validation, and SonarCloud Coverage Analysis passed. CodeQL remained in progress with JavaScript/Actions upload failures; Detekt, Semgrep, and Required Validation failed. It is not merge-ready.
  - SonarCloud's PR comment reported Quality Gate passed, 0 new issues, and 0 security hotspots; new-code coverage was 0.0% for this documentation-only diff. The scanner log reports `qualityGate.wait=false`, so the scanner job itself does not wait for server-side gate completion.
- **PR #150 — SARIF workflow permission correction:**
  - Adds `actions: read` to Detekt and Semgrep, retains `contents: read` and `security-events: write`, and adds `functions/vitest/securityWorkflowPermissions.test.ts` to guard the permission contract.
  - On earlier head `86fb1e6285ce19893eaf3e9957350053a213f570`, logs confirmed the token now included `Actions: read`; both scanners generated SARIF and then failed because GitHub Code Scanning is not enabled for this private repository. Semgrep ran 151 rules across 359 files with 0 findings. This confirms the metadata permission correction but not successful SARIF publication.
  - Latest head `cf3f27a5a16302253e935e8619d0526f43591b0f` was created by a worklog follow-up. Its new check set had **32 pending and 3 cancelled**, with no completed pass/failure at the snapshot. It is not merge-ready.
- **PR #151 — Tarmac connection diagnostics:** adds Provider Manager status for missing key, untested/checking/connected/failed states; reuses the existing `/v1/models` request and adds actionable local-service/API-key guidance without changing routing or making another request. Unit tests cover status and failure classification. On head `f9bd1e7ff01c63753cc92e716a8894573465f4a4`, the observed check set had **1 success, 2 failures, 1 skipped, 29 pending**. Detekt and Required Validation failed because the base-branch workflow still lacks `actions: read`; Semgrep and CodeQL were still running. Mobile build/test/typecheck checks had not all completed. No physical-device validation is claimed.
- **Security and CI blockers:**
  - The current main Detekt/Semgrep workflows lack `actions: read`. PR #150 adds it, but the PR #150 run confirms the next blocker is repository Code Scanning being disabled. CodeQL is independently blocked by the same repository feature setting. Enabling Code Scanning/Advanced Security is an owner/plan configuration action; it was not changed.
  - Semgrep's zero findings are scan-execution evidence, not a successful SARIF upload. Detekt generated SARIF, but its findings were not independently reviewed from a published report.
  - OWASP ZAP on the audited PR run reported **0 High, 0 Medium, 2 Low, 2 Informational**. Low alerts were Dangerous JS Functions in the generated Expo bundle and Unix timestamp disclosure in that bundle; the configured policy passed because no Medium/High alerts were present. Low alerts remain visible for review.
  - The repository documents one accepted/disputed Low `deepmerge` advisory in `SECURITY-EXCEPTIONS.md`; Dependency Review passed on the audited PR head.
  - `.github/workflows/pr_agent.yml` grants write permissions to a third-party PR agent referenced by mutable `@main` and is triggered by issue comments. Pinning the action and tightening its trigger/permissions require owner review.
  - `.github/workflows/deploy-cloudflare.yml` deploys production on pushes to `main`. The PR #147 merge deployment run `46309874603` completed successfully; this audit did not initiate it. `.github/workflows/initialize-production-d1-migration-tracking.yml` can create the production `d1_migrations` metadata table on a narrowly scoped push; `.github/workflows/migrate-production-d1.yml` is manual and requires explicit confirmation.
- **Access/device limitations:** branch-protection details are unverified (403). No recent read-only remote D1 diagnostic run was found in the inspected run window. No physical Android installation, OnePlus device, Bengali speech-accuracy, microphone, background-audio, or Tarmac/Termux runtime test was performed.
- **Audit actions this run:** PR #150 contains the Detekt/Semgrep workflow permission correction; PR #151 contains Tarmac readiness diagnostics. PR #149 contains the documentation audit. No PR was merged; no production deploy, production D1 migration, release, secret rotation, history rewrite, or repository setting change was performed.
- **Merge policy:** none of #148–#151 is merge-ready. Recheck every required check on the same latest head SHA; pending, failed, skipped, cancelled, or older-SHA checks are not success.

### Follow-up snapshot — 2026-11-30 02:34 UTC

- The open-PR inventory now also includes [#152](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/152), head `506838dc7dbd4e5cf2ac47142b97f64cd9ef9b93`. It proposes hardening `.github/workflows/pr_agent.yml`: owner-only `/review` commands on PR comments, no ordinary issue-comment trigger, `contents: read` instead of `contents: write`, step-scoped Gemini key, and the maintained PR-Agent v0.50.0 image pinned by immutable digest. Static workflow assertions passed in the audit runner. The Docker image pull succeeded in CI; the PR-Agent action step and the remaining checks are still in progress/queued. No CI success is claimed for this PR.
- PR #150 latest head `cf3f27a5a16302253e935e8619d0526f43591b0f`: **17 success, 5 failure, 13 pending, 3 cancelled**. Build and Test and Mobile checks passed; the new SARIF permission regression test is included in the successful root Vitest run. Detekt/Semgrep and CodeQL Actions/JavaScript checks fail because Code Scanning is disabled; Java/Kotlin CodeQL is still running; release APK and Required Validation remain pending/queued.
- PR #151 latest head `f9bd1e7ff01c63753cc92e716a8894573465f4a4`: **17 success, 6 failure, 10 pending, 1 skipped**. Build and Test, SonarCloud, AI SDK, SBOM, ZAP, and PR 102 backend validation passed. Mobile tests report **337 passed, 0 failed**; library and mobile TypeScript checks passed. The production web build, debug APK, and free-runner release APK are still running. Detekt/Semgrep fail on the unmerged main-branch permissions; CodeQL JS/Actions fail because Code Scanning is disabled; Required Validation is blocked upstream; Coverage Validation is skipped.
- PR #149 latest head `5f5496328f8dcee8e27663888ebf355262c19887`: **6 success, 5 failure, 22 pending, 22 cancelled**. The failures are CodeQL Actions/JavaScript, Detekt Kotlin, Detekt, and Semgrep; the remaining required jobs are pending/in progress. It is not merge-ready.
- PR #148 remains at `276bf8100cd18872ae9cad013c78d5f76299d1d4`: **45 success, 14 failure, 3 pending, 2 skipped, 1 cancelled**. Build and Test passed (336 mobile tests in the earlier run), but security upload/CodeQL, Required Validation, and APK checks are not complete. A debug APK artifact is available from run [46337807592](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/actions/runs/46337807592) for the exact PR #148 head; it has not been installed or tested on a physical phone. The release APK remains unverified.
- **Production D1 safety finding:** `.github/workflows/initialize-production-d1-migration-tracking.yml` runs on a push to `main` when that workflow file changes, and its job condition explicitly allows the push path to bypass `confirm_metadata_init`. It sends a production D1 `CREATE TABLE IF NOT EXISTS d1_migrations` request. The job uses the `production` environment, but environment reviewer protection could not be inspected. This workflow-trigger/configuration change is blocked pending the user's separate explicit approval; no change or production call was made.
- **Production deployment:** `.github/workflows/deploy-cloudflare.yml` deploys on every push to `main` and also exposes manual dispatch. No production deploy was triggered in this audit. Main branch protection is unverified: the branch-protection endpoint returned 403 and the rulesets endpoint reported a plan restriction.
- **PR-Agent finding:** the old workflow ran on all issue comments, used a mutable action ref, granted `contents: write`, and exposed the Gemini key at job scope. PR #152 proposes the hardening; until merged and checks pass, the main-branch workflow remains unchanged.
- No PR was merged, no production deployment or D1 write was executed, no secret was rotated, and no repository/environment setting was changed.

## 4. Historical baseline observations (main at audit start, 2026-11-20; superseded)


Baseline commit inspected: `0664e673f145249e0ff2ff9b6d76c8145cb7d2b2`.

| ID | Severity | Verified observation | Evidence | Status |
|---|---|---|---|---|
| ARCH-001 | High | More than one backend/deployment model exists: root Cloudflare Worker, Netlify Functions, and a standalone Express API package. This conflicts with the owner-approved Cloudflare-only target. | `wrangler.json`, `netlify.toml`, `netlify/functions/`, `artifacts/api-server/package.json`, `artifacts/api-server/src/index.ts` | Open — migration required |
| DEP-001 | High | The mobile package deploy script targets Cloudflare Pages project `voice-memory-assistant-net`, while the root deploy script targets a Worker named `badboy-vs-versel-ai`. | `artifacts/mobile/package.json` deploy script; `artifacts/mobile/wrangler.json`; root `package.json`; root `wrangler.json` | Open — consolidate on root Worker |
| DOC-001 | Medium | `PORTABLE-DEPLOYMENT.md` contradicted the Worker-only architecture at the 2026-11-20 baseline. | Historical baseline: `PORTABLE-DEPLOYMENT.md` | Resolved later — the current file documents the root Worker path; separate stale Android-build/security-tool docs are tracked in the 2026-11-30 audit. |
| CI-001 | Medium | The deploy workflow deploys production on every push to `main`. PR merge therefore has production deployment implications. | `.github/workflows/deploy-cloudflare.yml` | Guardrail — do not merge/deploy without considering owner approval |
| SEC-001 | High (needs full trace) | Alternate Netlify/Express assistant routes exist and need security parity checked during migration; do not spend effort hardening runtimes that are being removed. | `netlify/functions/assistant-chat.mts`, `netlify/functions/assistant-voice.mts`, `artifacts/api-server/src/` | Open — migrate required protections to Worker, then remove alternates |

### Baseline configuration facts

- Root `wrangler.json` names the Worker `badboy-vs-versel-ai`, uses `functions/api/[[path]].ts`, serves `artifacts/mobile/dist`, and binds D1 as `AGENT_DB`.
- Root `package.json` has `deploy: wrangler deploy --config wrangler.json`.
- `.github/workflows/deploy-cloudflare.yml` runs `pnpm build` and `wrangler deploy --config wrangler.json` on pushes to `main`.
- `netlify.toml` configures `netlify/functions` and publishes the Expo web build.
- `artifacts/api-server/package.json` defines a separate Express-based Node service.
- `artifacts/mobile/package.json` defines `deploy: wrangler pages deploy ./dist --project-name voice-memory-assistant-net`.
- `artifacts/mobile/wrangler.json` separately names `voice-memory-assistant-net`.
- `PORTABLE-DEPLOYMENT.md` contains conflicting Netlify, Express, Pages, and Worker instructions.

## 5. PR history — verified status

- **PR #122** (`fix(security): require owner token on Netlify and Express APIs`) was closed without merging after the Cloudflare-only architecture decision.
- **PR #123** (Project Worklog & Cloudflare-Only Architecture) merged on 2026-11-21.
- **PRs #139, #142, and #143** merged on 2026-11-29. #139 improved Bengali transcription guidance and 502 fallback tests; #142 added reproducible transcription WER QA; #143 added upstream-abort regression tests to the required suites.
- **PRs #140 and #141** merged on 2026-11-28. #140 added the recorded-audio transcription QA matrix; #141 added exact-SHA changed-line coverage validation.
- **PR #147** (on-device Tarmac AI provider) merged on 2026-11-29. Its production Cloudflare deployment run is recorded in the 2026-11-30 current-state section.
- **PR #148** is the only open PR at the latest audit snapshot. Its current head, fixes, tests, and unresolved checks are recorded above. Do not merge until all required checks on the same latest head SHA are completed successfully and the credential-history follow-up is resolved.

## 6. Historical worklog for the initial audit — 2026-11-20

### Actions completed

- Created draft PR #123 as the durable worklog/architecture decision record: https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/123
- Confirmed the target repository and default branch through GitHub.
- Inspected the root recursive Git tree (446 entries at the inspected baseline).
- Inspected root `package.json`, `pnpm-workspace.yaml`, `wrangler.json`, `.github/workflows/deploy-cloudflare.yml`, `netlify.toml`, `artifacts/api-server/package.json`, `artifacts/api-server/src/index.ts`, `artifacts/mobile/package.json`, `artifacts/mobile/wrangler.json`, and `PORTABLE-DEPLOYMENT.md`.
- Confirmed PR #122 existed and closed it unmerged after the owner's Cloudflare-only direction.
- Created this worklog on a documentation branch for durable project handoff.

### Not yet completed / not yet claimed

- No Netlify or Express code has yet been deleted.
- No API routes have yet been migrated from alternate runtimes.
- No pnpm lockfile regeneration has been run.
- No local clean install, build, typecheck, unit/integration test, Wrangler local runtime test, Android build, or APK installation test has been run in this audit session.
- No production deployment or Cloudflare secret change has been performed.
- Full source-level audit and complete CI failure analysis remain open.

## 7. Historical migration checklist (superseded by the current verified state above)

- [ ] Inventory all Netlify, Express, Pages, old project-name, and host-specific references across source, docs, CI, scripts, lockfile, and environment examples.
- [ ] Map every Netlify/Express route and behavior to an equivalent Cloudflare Worker route or prove it is obsolete.
- [ ] Preserve owner authentication, request validation/body limits, rate limiting, CORS policy, streaming cancellation, error semantics, health checks, and observability in the Worker.
- [ ] Update mobile API base URL/configuration to the Worker URL contract without hardcoding secrets.
- [ ] Remove Netlify Functions/configuration and Express service/package/configuration only after dependencies and callers are migrated.
- [ ] Remove obsolete nested Pages Wrangler config and stale `voice-memory-assistant-net` deployment command/references.
- [ ] Rewrite deployment documentation so Cloudflare Worker is the sole deployment path.
- [ ] Regenerate `pnpm-lock.yaml` with the repository's pinned pnpm version; verify workspace package graph.
- [ ] Add/adjust regression tests for all migrated routes, auth, SSE/stream disconnect, voice, memory, developer-agent, D1, and static assets.
- [ ] Run clean install, full typecheck, lint, unit/integration tests, `pnpm build`, Wrangler local validation/dev smoke tests, and Android build where applicable.
- [ ] Inspect all GitHub Actions checks and SonarCloud results; fix failures and report exact run IDs/links.
- [ ] Review final diff for unintended feature removal, leaked secrets, stale references, and generated-file drift.
- [ ] Only after verified checks and owner-approved deployment, confirm production behavior.

## 8. How to resume work in a new chat

1. Open this file first: `docs/PROJECT-WORKLOG.md`.
2. Check the latest commit on `main`, open PRs, and latest CI runs; this worklog may be older than the current repository state.
3. Update this file in the same PR as each meaningful implementation batch.
4. Continue the checklist from the first unchecked item. Do not assume a checkbox is complete without fresh repository/test evidence.
5. Keep the architecture Cloudflare-only unless the owner explicitly changes that decision.

## 9. Follow-up audit and implementation — 2026-11-20

### Fresh source evidence from the PR branch baseline

- functions/api/[[path]].ts is a real Cloudflare Worker entry with a default fetch handler and an ASSETS binding. It already contains owner-token verification before private API routes and implements the mobile-facing chat, agentic chat, transcription, speech, developer analysis, memory, research, and integration routing.
- The same Worker file also exported legacy PagesFunction adapters (onRequestOptions, onRequestGet, onRequestPost, onRequestDelete). These Pages-specific exports are not needed by the root Worker deployment.
- netlify/functions/assistant-chat.mts has no owner-token authentication; it accepts a chat payload and calls OpenRouter directly. This is a confirmed security parity gap in the obsolete runtime, not a reason to keep or harden Netlify.
- artifacts/api-server/src/app.ts mounts the Express router without an owner-authentication middleware. Its chat route is therefore a second unauthenticated API surface. The Worker already has a protected chat route and is the intended replacement.
- The Express API exposes /api/healthz, /api/assistant/chat, /api/assistant/speech, and /api/assistant/voice (the latter returns 501). The Worker implements health, chat, and speech; mobile code calls the Worker /assistant/speech route. The 501 voice placeholder has no equivalent mobile call in the inspected API client.
- netlify/functions/assistant-voice.mts is also a 501 placeholder. netlify/functions/healthz.mts duplicates the Worker health check.
- Mobile API calls resolve to the current app origin on web and the root Worker domain on native builds (artifacts/mobile/lib/assistant/ownerJsonRequest.ts); no API client reference to the Express or Netlify runtime was found in the inspected files.
- The old Pages config is artifacts/mobile/wrangler.json; the root Worker config is wrangler.json.

### Implementation in this PR branch

- Remove Netlify config/functions, standalone Express API source/package, its Dockerfile, and the nested Pages Wrangler config.
- Remove the obsolete Pages adapter exports and Pages-only declaration file from the Worker entry.
- Remove the mobile Pages deployment script so the only deploy command is the root Worker command.
- Remove the Express workspace importer from pnpm-lock.yaml. Package snapshots may remain until pnpm's canonical lockfile regeneration is run in CI/local tooling; do not claim the dependency graph is fully pruned until that verification completes.
- Rewrite PORTABLE-DEPLOYMENT.md to document only the root Cloudflare Worker architecture.

### Verification status

- Source changes are staged on this PR branch; CI, clean frozen install, lockfile regeneration, build, Worker runtime smoke tests, and Android APK validation are still required.
- No production deployment, Cloudflare secret change, or production D1 migration is performed.
- The implementation is not complete until all CI checks pass and the mobile APK is verified on a physical device.

### Additional Pages-build-path audit finding

- artifacts/mobile/scripts/build.js still invoked `wrangler pages functions build` after Expo web export and wrote a Pages `_worker.js` bundle. This was a hidden Pages deployment dependency missed by the initial filename-only cleanup. It is being removed so the Expo build emits static assets for the root Worker only.
- README-PORTABLE.txt, replit.md, and .env.example contained stale Express/Postgres/PORT deployment instructions; these are being aligned with Cloudflare Worker development and secrets.
- The root TypeScript project references the Cloudflare functions workspace and shared libraries only; no api-server TypeScript project reference was present.

### Worker-native test migration and lockfile evidence

- Removing Pages-specific exports exposed an existing test coupling: functions/functions.test.ts imported onRequestGet/onRequestPost from the Pages adapter. The tests now call the canonical handleApiRequest Worker handler directly and inject a test owner token only for protected routes; /api/auth/verify is exercised without token injection.
- Removed the stale generated functions/functions.test.js file, which still imported the deleted Pages handlers. The maintained source test remains functions/functions.test.ts.
- The repository's pnpm 10.8.1 lockfile refresh workflow was enabled for this branch and completed successfully (workflow run 44625061986). It regenerated the lockfile and removed the artifacts/api-server importer. The package snapshot section still contains some packages formerly used by Express; these are not importer dependencies and will be reviewed separately before claiming all transitive snapshots are pruned.
- The first CI runs were superseded/cancelled by subsequent commits; validation must be read from the latest PR head only.

### Replit post-merge hook safety finding

- .replit configured a post-merge hook that ran scripts/post-merge.sh. That script executed `pnpm --filter db push` after merges, which could mutate a database through DATABASE_URL and is incompatible with the Cloudflare D1-only target. Removed the automatic hook and its script; production D1 migrations remain controlled by the reviewed Cloudflare migration workflow.

### Legacy PostgreSQL package audit

- lib/db was an empty placeholder PostgreSQL package: its schema barrel exported no tables, its runtime opened a pg Pool from DATABASE_URL, and its drizzle config targeted PostgreSQL. The only previously observed consumer was the removed Express API package; the root TypeScript project reference was the remaining workspace reference. The canonical Worker uses Cloudflare D1 through AGENT_DB and migrations/ instead.
- Removing this unused PostgreSQL package and its root TypeScript reference eliminates the second database runtime rather than leaving a dead Postgres connection path beside D1.

### CI and lockfile evidence — 2026-11-20

- Lockfile refresh workflow run 44625061986 completed successfully: pnpm 10.8.1 regenerated pnpm-lock.yaml and its frozen-lockfile verification step passed.
- After removing the unused lib/db PostgreSQL package, the regenerated lockfile has no artifacts/api-server or lib/db importer and no Express, @types/express, cookie-parser, pino-http, pg, drizzle-kit, drizzle-zod, or esbuild-plugin-pino package snapshots.
- A CI run on an earlier PR head reported 151/154 Worker tests passing and a TypeScript failure caused by remaining rawOnRequestGet/rawOnRequestPost test references. The test adapter was corrected to call handleApiRequest directly for both raw unauthenticated cases and authenticated helper cases; the Pages adapter is no longer imported.
- The same build-script change preserves the public/_headers copy into artifacts/mobile/dist while removing the Pages functions bundling command.
- PR validation runs created for the bot-authored lockfile refresh commit concluded action_required with zero jobs. This is not a passing test result; a new PR-synchronizing commit is required to obtain fresh executable checks on the final source head.
- All migration commits remain on this draft PR branch. No production deploy, Worker secret change, or production D1 migration has occurred.
