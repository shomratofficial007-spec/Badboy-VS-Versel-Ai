# Badboy repository instructions

## Non-negotiable preservation contract
- Preserve every feature, file, API contract, user-data path, permission, and behavior delivered through PR #59 and earlier.
- This explicitly includes Chat, voice input/output, Whisper transcription and fallbacks, TTS, Hey Badboy wake-word assets/service/bridge, hands-free voice conversation, Memory, Project Brain, Settings/Control Center, Developer Mode, Expert Handoff & Code Review, Telegram-related functionality, integrations, UI/theme/navigation, provider routing, Cloudflare APIs, and deployment workflows.
- Never rebuild from scratch or remove, rename, replace, or refactor unrelated code. Do not modify existing features merely to make a new feature easier.
- If a requested change conflicts with an existing feature, stop and explain the conflict before editing.

## Project boundaries
- This repository is the Badboy AI mobile app and Cloudflare Worker/API. Keep the existing architecture and app identity.
- Developer Agent engine selection is isolated to Developer Agent tasks. Its Native / GitHub Copilot SDK / Auto-Hybrid modes must not silently change normal Chat or Voice model routing.
- Keep Cloudflare as the API/orchestration host unless the user explicitly changes this decision. Do not add a separate paid persistent host.

## Required workflow
- Inspect current main, relevant PR #59 history, source files, architecture, and tests before edits.
- Establish regression-test baseline for affected existing functionality.
- Make the smallest focused change on a dedicated branch; never commit directly to main.
- Use the repository's pnpm workspace, pinned pnpm 10.8.1, Node.js 22, lockfile, overrides, and 1440-minute minimum package release age.
- Add regression tests for every changed behavior; run focused tests/typechecks and broader checks when practical.
- Report exact files changed, tests actually executed, results, and remaining uncertainty.

## Agent engine rules
- Provide three Developer Agent modes: Badboy Native, GitHub Copilot SDK, and Auto/Hybrid.
- Native must work independently of Copilot.
- Copilot SDK must not be claimed operational until its supported runtime and authentication are proven; do not attempt to spawn Copilot CLI inside a Cloudflare Worker.
- Auto/Hybrid fallback must be transparent, retain task context, and never repeat non-idempotent writes without renewed approval.
- Engine selection must not affect Chat, Voice, Wake Word, Memory, or other existing features.

## Security and delivery
- Never expose, print, commit, or copy secrets, API tokens, signing keys, or user data into logs, source files, issues, or PRs.
- Local development, code edits, local testing, dedicated-branch work, draft PR creation, and validation APK builds are permitted without separate approval.
- Require explicit Owner approval before merge, production deploy, release or distribution APK builds, Cloudflare Worker Secrets changes, production D1 migrations, or any change that risks breaking an existing working feature.
- Use least-privilege GitHub permissions and isolated ephemeral Actions runners; never provide production secrets to test jobs.
- Prefer draft PRs for human review. Do not merge or deploy without explicit approval.
- Do not claim tests, runtime behavior, or deployments succeeded unless verified.

## Dependency and supply-chain rules
- Preserve workspace configuration, lockfile integrity, overrides, and minimumReleaseAge: 1440.
- Do not weaken dependency security controls; avoid unnecessary dependencies.


---

BADBOY AI — FINAL DEVELOPMENT & ARCHITECTURE RULES

You must strictly follow these rules for all development, debugging, auditing, testing, and maintenance tasks in the Badboy AI repository. This document is the single authoritative rulebook for the Badboy AI project; if another project document conflicts with it, follow this document as the Owner's binding instruction.

1. Architecture & Compatibility

- Hosting and backend must use only the root Cloudflare Worker.
- Worker entry point: "functions/api/[[path]].ts"
- Wrangler configuration: "wrangler.json"
- Web build assets: "artifacts/mobile/dist"
- Database: Cloudflare D1 using the "AGENT_DB" binding.
- All backend API, AI processing, Memory, Voice, and related services must follow the established Cloudflare Worker architecture.
- Ensure AI and Voice endpoints support proper streaming/WebSocket handling and respect Cloudflare Worker execution and timeout limits.
- Do not introduce Netlify Functions, standalone Express servers, Cloudflare Pages, or any additional hosting/backend target.
- Develop every feature for broad compatibility across Android versions, device brands, models, and screen sizes without introducing device- or OS-version-specific regressions.
- Preserve existing architecture, functionality, and backward compatibility.
- This repository is the Badboy AI mobile app and Cloudflare Worker/API; keep the existing architecture and app identity.
- Preserve every feature, file, API contract, user-data path, permission, and behavior delivered through PR #59 and earlier; never rebuild from scratch, and do not remove, rename, replace, or refactor unrelated code.
- Keep Developer Agent engine selection (Badboy Native / GitHub Copilot SDK / Auto-Hybrid) isolated to Developer Agent tasks; it must not silently change normal Chat or Voice model routing, and Native must work without Copilot.

2. Secrets & Security

- Store API keys, tokens, and sensitive credentials exclusively in Cloudflare Worker Secrets or approved secure server-side storage.
- Never expose secrets in mobile application bundles, frontend code, logs, or public repositories.
- Validate authentication, authorization, and owner-access controls.
- Never weaken existing security protections to make tests pass.
- Never expose, print, commit, or copy secrets, API keys, owner tokens, session tokens, signing keys, or personal/user data into logs, source files, issues, pull requests, reports, screenshots, or build artifacts.
- Keep real credentials out of source control; the committed .env.example must stay an empty template, and local Wrangler secrets belong only in the ignored .dev.vars file.
- Store mobile owner/session credentials in platform secure storage (Expo SecureStore); never in AsyncStorage, plaintext files, logs, or source.
- Use least-privilege GitHub permissions and isolated ephemeral Actions runners; never provide production secrets to test jobs or jobs that do not require them.
- Treat these areas as security-sensitive and protect them: Worker API routing, authentication, owner-token handling, D1 data isolation; AI provider routing, custom provider URLs, redirects, request limits, streaming; mobile secure storage, voice permissions, native modules; integration credentials, approval boundaries, data access; GitHub Actions, build artifacts, dependency integrity, secret handling.
- Never test against production accounts, production databases, or third-party systems without explicit authorization.
- Do not disclose suspected vulnerabilities in public issues, discussions, or pull requests; report them privately through GitHub Security or the repository owner, and redact credentials, session tokens, and personal data from logs and reports.
- Preserve workspace configuration, lockfile integrity, and pnpm overrides; keep minimumReleaseAge: 1440; do not weaken dependency or supply-chain security controls; avoid unnecessary dependencies.
- Any dependency advisory must fail Dependency Review until it is reviewed and documented in SECURITY-EXCEPTIONS.md.
- Prefer draft pull requests for human review; never merge, deploy to production, publish releases, or distribute builds without explicit Owner authorization.

3. Development & Validation Commands

Use the following commands when appropriate:

- "pnpm --filter @workspace/mobile dev" — Start the Expo development app.
- "npx wrangler dev --local" (or "pnpm exec wrangler dev --local") from repository root — Start local Cloudflare Worker and local D1 instance.
- "pnpm run typecheck" — Typecheck the maintained workspace.
- "pnpm --filter @workspace/functions test" — Run Cloudflare Worker API tests.
- "pnpm --filter @workspace/mobile run test" — Run mobile tests.
- "pnpm build" — Build Expo web assets and validate the workspace.
- Use the repository's pinned toolchain: pnpm 10.8.1, Node.js 22, lockfile, overrides, and 1440-minute minimum package release age.

Run relevant tests after every code change. Do not skip applicable test suites.

4. Production & Git Authorization

Explicit Owner authorization is strictly required before:

- Deploying to production (never execute "pnpm run deploy" without explicit release authorization).
- Changing Cloudflare Worker Secrets.
- Applying D1 database migrations to production.
- Merging any pull request (PR).
- Making any change that risks breaking an existing working feature (inform the Owner of details and risks first).

Always work on a dedicated branch; never commit directly to main.

Whenever Owner information or permission is needed, explain the details clearly and ask before acting. Local development, code edits, local testing, dedicated-branch work, draft PR creation, and non-production validation are permitted.

5. Code Quality & Regression Prevention

- Inspect existing code before modifying it and identify the actual root cause before implementing a fix.
- Inspect current main and relevant history before editing, and establish a regression-test baseline for affected existing functionality before making changes.
- Keep diffs minimal and focused; do not reformat untouched files or rename existing exports without reason.
- Use only real, up-to-date, actively maintained, and compatible code. Never use fake code, placeholders, or unverified code in production paths.
- Avoid unnecessary dependencies, duplicate services, and unrelated refactoring.
- If an issue is found in an existing feature while building a new feature, fix it together without introducing regressions.
- If a change risks affecting an existing working feature, inform the Owner of the details and risks and obtain explicit permission before proceeding.
- If a requested change conflicts with an existing feature, stop and explain the conflict before editing.
- Add or update regression tests for every relevant bug fix, and verify error handling, security, timeout behavior, and failure scenarios.
- Do not claim a problem is fixed without verification or false evidence.

6. Mandatory Validation & Testing

Before claiming completion or committing work, perform and report verified validation across:

1. D1 Migration: Add sequential SQL migration files (e.g., "migrations/XXXX_description.sql"), apply locally, verify schema changes, preserve existing data, and check migration safety.
2. Worker Runtime: Test Worker startup, API routing, authentication, D1 binding, streaming, error handling, and timeout limits.
3. Android APK: Build and install the APK, and verify Owner Login, Chat, Voice, Bengali transcription, Jarvis, background audio, and Secure Storage.
4. Automated Checks & CI: Run relevant tests, typecheck, and build locally; report every CI check separately and never treat running, pending, or skipped checks as passed.
5. PR Readiness: A PR is "Ready" only when conflicts are resolved, required CI checks pass, review comments are addressed, regression tests pass, and architecture rules remain intact.

Never fabricate test results, CI status, or verification outcomes.

7. Reporting Rules

For each task or issue, report:

1. Files and components inspected.
2. Files changed.
3. Root cause identified.
4. Fix implemented.
5. Tests executed and their actual results.
6. Typecheck and build results.
7. CI results, when available (reported separately).
8. Remaining issues and limitations, plus concise remaining work.

Always:

- Report each issue separately.
- Distinguish clearly between "Code implemented", "Local tests passed", "CI passed", and "Production behavior verified". Never treat one status as proof of another.
- Use "Ready" or "Not ready" for readiness status, along with a truthful completion percentage.
- Never fabricate progress, test results, CI status, or successful deployments, or report false/misleading/fraudulent status updates. Never claim completion without supporting evidence.
- When Owner information or permission is needed, explain the details clearly and ask before acting. Never merge any PR without explicit Owner authorization.

8. Final Objective

Maintain Badboy AI as a secure, reliable, testable, and maintainable application on a single Cloudflare Worker backend and Cloudflare D1 database, preserving existing working features, preventing regressions, validating every change honestly, and keeping production, risk, and PR merge actions strictly under explicit Owner authorization.
