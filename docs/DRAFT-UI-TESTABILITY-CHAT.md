# UI testability (Chat)

Branch: `draft/ui-testability-chat`
Status: **implemented — do not merge without Owner review + local tests**

## What this branch now does

- Runs the existing logic tests with the built-in `node:test` runner (`pnpm --filter @workspace/mobile test`).
- Adds a separate Jest + `jest-expo` + React Native Testing Library suite (`pnpm --filter @workspace/mobile run test:ui`).
- Wires the extracted `ChatMessageItem` component into `app/(tabs)/index.tsx` so chat bubbles can be tested in isolation.
- Replaces the old SSR chat tests (they imported the real screen and crashed on the `badboy-chat-hero.jpg` asset) with RNTL tests.

## Test files

- `__tests__/ChatMessageItem.rntl.test.tsx` — bubble rendering, actions, attachments, YouTube intent, speaking state.
- `__tests__/chat.screen.rntl.test.tsx` — composer, sending, streaming, Expert Review, error state.
- `__tests__/helpers/assistantContextMock.tsx` — shared Assistant context test double.

## Commands

```bash
pnpm --filter @workspace/mobile run test
pnpm --filter @workspace/mobile run test:ui
pnpm --filter @workspace/mobile run typecheck
pnpm --filter @workspace/mobile run typecheck:test
```

## Out of scope (future)

- Full Settings/Chat screen split
- DEFAULT_SETTINGS tarmac default fix
- cleartext / SYSTEM_ALERT_WINDOW policy fixes
- E2E/device tests and coverage gates
