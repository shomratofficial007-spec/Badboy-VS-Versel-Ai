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

This section supersedes the 2026-11-29 snapshot and reflects GitHub evidence inspected on 2026-11-30 (approximately 02:04 UTC / 08:04 Bangladesh time).

- **Default branch:** `main`, latest inspected commit `0d2fa016884f3cc28b154013d03053aacfa0f131`.
- **Open PRs:** only [#148](https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/pull/148) was open at this snapshot. Its latest head is `276bf8100cd18872ae9cad013c78d5f76299d1d4`, base `main` at `0d2fa016884f3cc28b154013d03053aacfa0f131`. GitHub reports the branch as mergeable, but the merge state is `unstable` because required checks are not all successful.
- **Recent PR history:** #139, #140, #141, #142, #143 and #147 are merged. PR #147 (on-device Tarmac provider) merged on 2026-11-29 at 21:02 UTC. PRs #122 and #123 retain their previously recorded closed/merged states.
- **Canonical backend:** root `wrangler.json` points to `functions/api/[[path]].ts`, serves `artifacts/mobile/dist`, and binds D1 as `AGENT_DB` to `badboy-agent-db`. The inspected main tree contains the root Worker configuration and no active Netlify Functions or standalone Express API runtime. `PORTABLE-DEPLOYMENT.md` now documents the Worker-only path; the older Android build and security-tool docs were stale and are being corrected in the documentation audit branch.
- **PR #148 — Tarmac fresh-install default:**
  - Fix commit `446fd55c222ea0723f403273121fee53d4e4cb81` removed the bootstrap-key literal and startup key provisioning from the current source tree, removed the migration that could silently switch an existing saved `server` provider to Tarmac, and restored the missing `getLocalOmniRouteApiKey` import in `api.ts`.
  - Merge/sync commit `276bf8100cd18872ae9cad013c78d5f76299d1d4` synced the branch with current `main`. The current PR diff is limited to `artifacts/mobile/lib/assistant/types.ts` and `artifacts/mobile/context/AssistantContext.test.ts`.
  - Fresh installs default to Tarmac at `http://127.0.0.1:8000/v1` with model `best`; explicitly persisted providers such as `server` remain unchanged. The key must be entered through Provider Manager and stored in SecureStore; no key is bundled in the current source tree or APK.
  - A prior commit still reachable in the private PR branch contained a credential-like bootstrap literal. It is absent from the current source tree, but no history rewrite or secret rotation was performed. Verify whether the literal was live and rotate it before distribution if it was. This remains a security follow-up.
  - Regression tests assert the fresh-install default and preservation of an explicitly saved Server AI provider.
- **PR #148 exact-SHA CI evidence:**
  - On the first check set for head `276bf8100cd18872ae9cad013c78d5f76299d1d4`, Build and Test, Mobile checks, SonarCloud Coverage Analysis, AI SDK validation, PR 102 Backend Validation, OWASP ZAP Baseline, Mobile SBOM, API Security Tests, Secret Scan, Authentication Tests, local D1 Migration Validation, Dependency Review, and License Compliance completed successfully.
  - Mobile tests reported **336 passed, 0 failed, 0 skipped**. Mobile typecheck, library typecheck, and Expo web build completed successfully. Local D1 migrations `0001`, `0002`, and `0003` applied successfully in the local test database.
  - Semgrep scanned **358 files with 151 rules and 0 findings**, but SARIF upload failed with `Resource not accessible by integration` while reading workflow-run metadata. Detekt generated SARIF, but its upload failed with the same endpoint error. The current Detekt/Semgrep workflow permission blocks omit `actions: read`; review the least-privilege permissions before treating these checks as successful.
  - CodeQL explicitly reports **Code Scanning is not enabled for this repository**; JavaScript/TypeScript and Actions upload jobs failed. The Java/Kotlin analysis was still running when the first check set was superseded.
  - ZAP reported **0 High, 0 Medium, 2 Low, 2 Informational**. The Low alerts were Dangerous JS Functions in the generated Expo bundle and Unix timestamp disclosure in that bundle; the custom policy passed because no Medium/High alerts were present.
  - Required Validation failed on the first check set because the upstream Detekt workflow concluded failure. A PR metadata edit started a second run set on the same SHA; at this snapshot Mobile SBOM, PR 102 Backend Validation, and AI SDK validation had passed, Detekt and Semgrep had failed again at SARIF upload, and several other checks/APK builds were still pending or in progress. Do not treat pending, cancelled, skipped, or failed checks as success.
  - The SonarCloud scanner log also states `Quality Gate check disabled - skipping`. The exact-SHA `Coverage Validation` job was skipped because the upstream workflow job failed; no Quality Gate or changed-line coverage validation pass is claimed. The workflow's scanner arguments do not enable `sonar.qualitygate.wait=true`, while Required Validation expects a passed SonarCloud Quality Gate check-run. This configuration mismatch remains blocked pending owner approval.
  - Android debug and free-runner release APK workflows were not yet complete on the latest run set. No installable APK from PR #148 is claimed.
- **Main-branch workflow evidence:** Build and Test, Mobile checks, SonarCloud, ZAP, Mobile SBOM, and the Android debug APK workflow completed successfully on the inspected main commit. The free-runner release APK workflow concluded failure, but its job log could not be retrieved; its root cause is unverified. CodeQL reports Code Scanning disabled; Detekt and Semgrep upload checks are not successful.
- **Security findings and operational controls:**
  - The repository documents one accepted/disputed Low deepmerge advisory in `SECURITY-EXCEPTIONS.md`; Dependency Review passed for the audited PR head.
  - CodeQL alert inventory is unavailable while repository Code Scanning is disabled. Semgrep's 0-finding output is not equivalent to a successful SARIF upload; Detekt findings were not independently reviewed from a published artifact.
  - `.github/workflows/pr_agent.yml` grants write permissions to a third-party PR agent referenced by mutable `@main` and is triggered by issue comments. Pinning the action and tightening trigger/permissions needs an owner-approved workflow configuration change.
  - `.github/workflows/deploy-cloudflare.yml` deploys production on pushes to `main`. The Cloudflare deploy workflow for the PR #147 merge completed successfully (run `46309874603`); this audit did not initiate that deployment. Any future merge to `main` has production deployment implications.
  - `.github/workflows/initialize-production-d1-migration-tracking.yml` is push-triggered only when that workflow file changes and creates the production `d1_migrations` metadata table. `.github/workflows/migrate-production-d1.yml` is manual and requires explicit confirmation. No production D1 migration was run by this audit.
- **Access/device limitations:** GitHub branch-protection details previously returned 403 and remain unverified. No recent read-only remote D1 diagnostic run was found in the inspected run window. No physical-device test, Bengali speech-accuracy test, microphone/background test, or OnePlus installation test was performed.
- **Changes made by this audit:** no PR was merged, no production deployment or database migration was initiated, and no secret/config setting was changed. The Tarmac code fixes are in PR #148. Documentation corrections are isolated on branch `docs/audit-refresh-2026-11-30`; no documentation change has been merged.
- **Feature selection:** Tarmac as the fresh-install default is the meaningful improvement already represented by PR #148. No additional standalone feature was selected because Provider Manager already provides secure key entry and model discovery; another connection-status feature would duplicate that behavior without evidence of a separate user need.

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
