# Security exception register

No active exceptions.

## Historical: GHSA-gcqx-w48m-w2h4 — deepmerge 4.3.1

- Status: **withdrawn; allowlist removed from Dependency Review**
- Dependency path: Expo configuration tooling (expo → @expo/config → deepmerge); build-time tooling, not shipped as a Badboy runtime dependency.
- The GitHub Advisory Database withdrew this advisory on 2026-11-16: https://github.com/advisories/GHSA-gcqx-w48m-w2h4
- `pnpm audit` now reports zero advisories, so the narrow deepmerge allowlist was removed from `.github/workflows/required-validation.yml`.
- Any future advisory, including a re-listed deepmerge advisory, must fail Dependency Review until it is reviewed and documented here.
