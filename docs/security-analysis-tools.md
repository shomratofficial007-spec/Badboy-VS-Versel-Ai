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

- **CodeQL:** the current workflow logs explicitly report that GitHub Code Scanning is not enabled for this repository. Analysis results cannot be uploaded or reviewed in the repository's Code Scanning alert inventory. Enablement requires an owner-approved repository setting change.
- **Detekt and Semgrep:** SARIF generation completed, but the upload steps failed with `Resource not accessible by integration` while accessing workflow-run metadata. The current workflow permission blocks grant `contents: read` and `security-events: write`; they do not grant `actions: read`. Review the least-privilege workflow permissions and repository Code Scanning availability before treating these checks as successful. No workflow permission was changed by this audit.
- **Semgrep evidence:** the 2026-11-30 PR scan ran 151 rules over 358 files and reported 0 findings. The SARIF upload still failed, so this is scan output, not a successful GitHub code-scanning check.
- **Detekt evidence:** SARIF was generated, but the upload failed. The findings were not independently reviewed from a published report.
- **OWASP ZAP evidence:** the 2026-11-30 PR scan reported 0 High, 0 Medium, 2 Low, and 2 Informational alert types. The Low alerts were Dangerous JS Functions in the generated Expo web bundle and Unix timestamp disclosure in that bundle. The policy passed because there were no Medium/High alerts; the Low findings remain for review.
- **SonarCloud:** the coverage workflow completed and imported LCOV, but the scanner log says `Quality Gate check disabled - skipping`. The exact-SHA Coverage Validation job was skipped because upstream workflows failed. No Quality Gate pass is claimed. The workflow does not set `sonar.qualitygate.wait=true`, while Required Validation expects a successful Quality Gate check-run; this is an additional configuration mismatch requiring owner approval.

Until the repository setting and workflow permissions are corrected and the same latest commit SHA has successful checks, CodeQL/Detekt/Semgrep are **blocked**, not clean. Do not bypass the gates or treat a skipped, missing, queued, or failed upload as success.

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
