# Android and Cloudflare Worker build verification

This repository uses one production hosting/backend path: the root Cloudflare Worker. Replit remains an optional development environment; it is not a production host. The checked-in GitHub Actions APK workflows build Android artifacts directly with Expo Prebuild and Gradle; they do not invoke EAS.

## Local development

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @workspace/mobile run dev
```

The development script uses Replit's optional login only when a Replit session secret is present. Outside Replit it starts Expo without constructing URLs from missing Replit environment variables. Set `PORT` only when your environment requires a specific port.

## Cloudflare Worker static asset build

From the repository root:

```sh
pnpm --filter @workspace/mobile run build
```

`artifacts/mobile/scripts/build.js` performs an Expo web export into `artifacts/mobile/dist` and copies `public/_headers` to the exported asset directory. It does not bundle Pages Functions or create a Pages `_worker.js` output.

The root `wrangler.json` is the canonical Worker configuration:

- Worker: `badboy-vs-versel-ai`
- Entry point: `functions/api/[[path]].ts`
- Static assets: `artifacts/mobile/dist`
- D1 binding: `AGENT_DB` → `badboy-agent-db`

The root CI build runs typechecking, workspace builds/tests, a Wrangler deployment dry-run, and local D1 migration validation. A green dry-run is not a production deployment and does not verify live provider credentials.

## Production Worker deployment

The root command is:

```sh
pnpm run deploy
```

It builds the workspace and executes `wrangler deploy --config wrangler.json`. The `.github/workflows/deploy-cloudflare.yml` workflow also deploys on pushes to `main` and supports manual dispatch. Therefore, merging a PR to `main` has production deployment implications. Do not merge, dispatch, or run a production deployment without the separate release authorization required by the project.

Configure provider credentials as Cloudflare Worker secrets. Never place real keys in repository files, Expo public variables, APK assets, or test notes.

## Android APK workflows

- `.github/workflows/android-apk.yml` generates the native project with Expo Prebuild, runs the TFLite wake-word smoke test and Android native unit tests, builds an installable **debug APK** with Gradle, verifies the uncompressed wake-word model and embedded JavaScript bundle, then uploads the APK as a GitHub Actions artifact.
- `.github/workflows/android-apk-free.yml` generates the native project and builds a **release APK** with Gradle on a GitHub-hosted runner, then uploads it as an artifact.
- `artifacts/mobile/eas.json` retains development, preview, and production profiles, but the checked-in GitHub Actions workflows do not invoke `eas build` or `eas submit`. The `submit.production` object is empty; no store publishing is configured.

A successful APK workflow proves that the build and its scripted package checks completed. It does not prove installation or runtime behavior on a physical Android device.

## Checks versus live-device verification

CI covers workspace tests, mobile unit tests, typechecking, the Expo web export, local Worker/D1 validation, security scans, and APK packaging. It does not prove that a generated APK installs on the target phone, that microphone permissions behave correctly, that Bengali speech recognition is accurate, or that a deployed Worker can reach a live AI provider.

After the intended commit is deployed and the APK is installed on a real device, verify:

1. `GET /api/healthz` returns JSON; inspect `status`, `aiConfigured`, and `model`.
2. Send a real Bangla prompt to the implemented chat endpoint and verify the actual provider response, HTTP status, and sanitized failure behavior.
3. Test text chat, microphone permission granted/denied, Bengali (`bn-BD`) and English (`en-US`) recognition, speech output, wake-word behavior, and app lifecycle.
4. Test lock-screen/background behavior separately; a passing unit test or APK build does not establish background microphone operation.

Do not report a live test as passed unless it was actually run.