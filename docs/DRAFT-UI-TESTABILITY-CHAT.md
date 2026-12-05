# UI testability (Chat)

Branch: `ui-testability-chat`
Status: **implemented — ready for review**

## What this branch now does

- Runs the existing logic tests with the built-in `node:test` runner (`pnpm --filter @workspace/mobile test`).
- Adds a separate Jest + `jest-expo` + React Native Testing Library suite (`pnpm --filter @workspace/mobile run test:ui`).
- Wires the extracted `ChatMessageItem` component into `app/(tabs)/index.tsx` so chat bubbles can be tested in isolation.
- Splits the chat screen into `ChatHeader`, `ChatComposer`, `ChatWelcome`, `ChatDrawer`, and `ChatModal`, each with its own RNTL suite.
- Replaces the old SSR chat tests (they imported the real screen and crashed on the `badboy-chat-hero.jpg` asset) with RNTL tests.
- Adds stable test IDs to the chat composer and message list for device E2E.
- Enforces a coverage floor for the files the RNTL suite owns.
- Scaffolds opt-in Maestro device flows (see `docs/E2E-MAESTRO.md`).

## Test files

- `__tests__/ChatMessageItem.rntl.test.tsx` — bubble rendering, actions, attachments, YouTube intent, speaking state.
- `__tests__/ChatHeader.rntl.test.tsx` — brand bar, provider/model strip, language toggle, every header action.
- `__tests__/ChatComposer.rntl.test.tsx` — draft input, send, attachments, dictation, live voice, disabled states.
- `__tests__/ChatWelcome.rntl.test.tsx` — hero copy, artwork label, tools launcher.
- `__tests__/ChatDrawer.rntl.test.tsx` — navigation items, close actions, closed state.
- `__tests__/ChatModal.rntl.test.tsx` — tools, options, new-chat confirmation, search filter, history.
- `__tests__/chat.screen.rntl.test.tsx` — composer, sending, streaming, Expert Review, error state, share, attachments, clear chat, voice consent, test IDs, drawer/search/tools/language integration.
- `__tests__/skills.screen.rntl.test.tsx` — custom skill validation, save, tool selection, activate/delete.
- `__tests__/plugins.screen.rntl.test.tsx` — built-in plugin list, enable/persist, storage error.
- `__tests__/workflows.screen.rntl.test.tsx` — builder, save, run, owner approval, delete confirmation.
- `__tests__/MarkdownText.rntl.test.tsx` — inline Markdown tokens and selectable root.
- `__tests__/ErrorBoundary.rntl.test.tsx` — child rendering, fallback, error reporting, reset.
- `__tests__/helpers/assistantContextMock.tsx` — shared Assistant context test double.
- `.maestro/*.yaml` — opt-in device smoke flows.

## Commands

```bash
pnpm --filter @workspace/mobile run test
pnpm --filter @workspace/mobile run test:ui
pnpm --filter @workspace/mobile run test:ui:coverage
pnpm --filter @workspace/mobile run typecheck
pnpm --filter @workspace/mobile run typecheck:test
```

The coverage gate is scoped to the files covered by the RNTL suite:
`app/(tabs)/index.tsx`, `skills.tsx`, `plugins.tsx`, `workflows.tsx`,
`components/chat/*.tsx`, `components/MarkdownText.tsx`,
`components/ErrorBoundary.tsx`, and `components/ErrorFallback.tsx`.
Current floor: statements/lines 65%, branches 60%, functions 40%.

## Out of scope (future)

- Settings screen split and RNTL migration of the remaining legacy screen tests
- DEFAULT_SETTINGS tarmac default fix
- cleartext / SYSTEM_ALERT_WINDOW policy fixes
- Running Maestro in required PR CI (needs an emulator + owner secret)
