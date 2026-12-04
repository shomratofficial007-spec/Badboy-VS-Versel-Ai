# Device E2E (Maestro)

These flows are **opt-in**: they need an installed debug APK, an Android
emulator/device, and (for chat) a real owner token plus a reachable backend.
They are intentionally not part of PR CI yet so the existing checks stay
deterministic.

## Flows

| Flow | Needs token | What it proves |
| --- | --- | --- |
| `.maestro/login-smoke.yaml` | No | App boots to Owner Login and rejects a malformed token locally. |
| `.maestro/chat-smoke.yaml` | Yes | Owner login succeeds and the first chat message replaces the welcome screen. |

## Prerequisites

- Maestro CLI (`curl -Ls "https://get.maestro.mobile.dev" | bash`)
- Android emulator/device with the app installed:
  ```bash
  pnpm --filter @workspace/mobile exec expo run:android
  ```
- A valid `MAESTRO_OWNER_TOKEN` for the chat flow.

## Run

```bash
cd artifacts/mobile

# No secrets required
maestro test .maestro/login-smoke.yaml

# Requires a real token and backend access
MAESTRO_OWNER_TOKEN=... maestro test .maestro/chat-smoke.yaml
```

## Selector strategy

The chat composer exposes stable test IDs for future Detox/Appium reuse:

- `chat-input`
- `chat-send`
- `chat-attach`
- `chat-message-list`

The current flows use accessibility labels instead, because they are visible in
the Android view hierarchy on every supported RN version. Prefer labels when a
control already has one; add a `testID` only for controls without a stable
label.

## CI follow-up

To run this in CI later, add a `workflow_dispatch` job that builds the debug
APK, boots an emulator (for example `reactivecircus/android-emulator-runner`),
installs the APK, stores `MAESTRO_OWNER_TOKEN` as a repository secret, and runs
the two flows. Keep it out of the required PR checks until the backend used by
CI is stable.
