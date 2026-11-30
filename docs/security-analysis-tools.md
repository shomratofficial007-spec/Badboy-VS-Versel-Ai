# Static analysis and security tooling

This repository uses complementary scanners; none of them guarantees that the application is secure.

## CI tools

| Tool | Scope | How it runs |
| --- | --- | --- |
| CodeQL Advanced | Java/Kotlin, JavaScript/TypeScript, GitHub Actions | `.github/workflows/codeql.yml`; Android Kotlin sources are generated/compiled through Expo Prebuild in CI. |
| SonarCloud | Maintainability, supported-language analysis, and test coverage | `.github/workflows/sonarcloud.yml` runs workspace tests, creates `coverage/lcov.info`, validates it, and submits analysis on pull requests and pushes to `main`. |
| Semgrep Community Edition | Security patterns and secret detection | `.github/workflows/semgrep.yml`; the workflow generates SARIF and attempts to upload it to GitHub code scanning. |
| Detekt | Kotlin static analysis | `.github/workflows/detekt.yml`; the workflow generates SARIF and attempts to upload it to GitHub code scanning. |
| OWASP ZAP Baseline | Local Cloudflare Worker and static web assets | `.github/workflows/ethicalcheck.yml`; the policy step fails on any Medium or High alert. |

### Current repository limitation — 2026-11-30

The security workflows must not be reported as passed merely because the scanner process ran:

- **CodeQL:** workflow logs explicitly report that GitHub Code Scanning is not enabled for this private repository. Analysis results cannot be uploaded or reviewed in the repository's Code Scanning alert inventory. Enablement is an owner/plan repository-setting action and was not changed.
- **Detekt and Semgrep on main:** the current main-branch workflow permission blocks grant `contents: read` and `security-events: write`, but omit `actions: read`. The SARIF upload action therefore cannot read workflow-run metadata. PR #150 proposes the least-privilege `actions: read` correction and a regression test; it has not been merged.
- **Detekt and Semgrep after the permission correction:** PR #150's earlier head log confirms the token included `Actions: read` and both scanners generated SARIF. Upload then failed because Code Scanning is disabled for the repository. This is a separate owner-side blocker; the workflow permission correction alone cannot publish SARIF until Code Scanning is enabled.
- **Semgrep evidence:** the PR #150 run applied 151 rules to 359 files and reported 0 findings. This is scanner output only, not a successful SARIF upload or a clean GitHub Code Scanning result.
- **Detekt evidence:** the scanner generated SARIF, but the report was not published to GitHub Code Scanning and was not independently reviewed from an accessible artifact.
- **OWASP ZAP evidence:** the 2026-11-30 PR scan reported 0 High, 0 Medium, 2 Low, and 2 Informational alert types. The Low alerts were Dangerous JS Functions in the generated Expo web bundle and Unix timestamp disclosure in that bundle. The policy passed because there were no Medium/High alerts; the Low findings remain for review.
- **SonarCloud:** on PR #149, the scanner analysis and coverage workflow completed successfully; the SonarCloud PR comment reported Quality Gate passed, 0 new issues, and 0 security hotspots. New-code coverage was 0.0% for the documentation-only diff. The scanner log records `qualityGate.wait=false`, so the scanner job itself does not wait for the server-side gate result.

Until the repository Code Scanning setting is enabled and the corrected workflow permissions are present on main, CodeQL/Detekt/Semgrep are **blocked**, not clean. Do not bypass the gates or treat a skipped, missing, queued, cancelled, or failed upload as success.

### SonarCloud setup

Add the SonarCloud access token to the repository's Actions secrets as `SONAR_TOKEN`. The organization and project keys are committed in `sonar-project.properties`; never commit the token. The workflow skips fork pull requests because GitHub does not expose repository secrets to them.

The SonarCloud workflow installs the locked workspace dependencies, runs workspace test scripts under the pinned `c8` coverage runner, verifies that the LCOV report is non-empty, and then runs the SonarCloud scanner. Coverage is reported only for executed, instrumented source lines; untested files remain uncovered and the percentage is not a claim of complete test coverage.

### Detekt baseline

Detekt currently runs with an existing generous issue threshold so legacy Kotlin findings can be inventoried. This is not proof of zero findings. Review the generated report and establish an evidence-based baseline before any threshold change; do not lower thresholds to make a workflow green.

### SonarLint / SonarQube for IDE

- **VS Code:** this repository recommends the official `SonarSource.sonarlint-vscode` extension through `.vscode/extensions.json`. Open Extensions and install the recommended SonarQube for IDE extension.
- **Android Studio:** open Settings/Preferences → Plugins → Marketplace, search for **SonarQube for IDE** (formerly SonarLint), install it, and restart the IDE.
- For connected mode, configure the SonarQube Cloud connection using the user's own IDE sign-in/token flow and bind the IDE project to the SonarCloud project. Do not put personal IDE tokens in repository files or commit them.

## SpotBugs and FindSecBugs

SpotBugs analyzes compiled JVM bytecode, and FindSecBugs extends it with security-focused detectors. The current repository's custom native module contains Kotlin sources only; there is no checked-in Android Gradle project (Expo Prebuild generates it during CI) and no maintained Java source module. A generic SpotBugs job against generated Android/dependency bytecode would produce misleading or noisy results.

For now, CodeQL is intended to cover the compiled Java/Kotlin path, but its upload remains blocked by the repository Code Scanning setting. Add SpotBugs + FindSecBugs when a maintained Java module or a stable, explicitly scoped bytecode target exists; do not run it against all generated Android dependency classes and call that complete coverage.
