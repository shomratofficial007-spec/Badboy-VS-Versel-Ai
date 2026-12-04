# Draft: UI testability (Chat)

Branch: `draft/ui-testability-chat`  
Status: **Draft PR — do not merge without Owner review + local tests**

## Already on this branch

- `artifacts/mobile/components/chat/ChatMessageItem.tsx`
- `artifacts/mobile/__tests__/ChatMessageItem.test.ts`
- `artifacts/mobile/__tests__/chat.screen.test.ts`
- `artifacts/mobile/jest.config.js` (optional future RNTL)

## Still required in `artifacts/mobile/app/(tabs)/index.tsx`

Large-file push of the full Chat screen was deferred. Apply this minimal wire-up locally (behavior unchanged):

1. Add import after MarkdownText:

```ts
import { ChatMessageItem } from '@/components/chat/ChatMessageItem';
```

2. Replace `const renderMessage = ({ item }: { item: ChatMessage }) => { ... };` with:

```ts
const renderMessage = ({ item }: { item: ChatMessage }) => (
  <ChatMessageItem
    item={item}
    colors={colors}
    busy={busy}
    voiceOutputEnabled={settings.voiceOutputEnabled}
    speakingMessageId={speakingMessageId}
    onOpenYouTube={(webUrl, appUrl) => {
      void openYouTubeUrl(webUrl, appUrl);
    }}
    onPlayMessage={(message) => {
      void playMessage(message);
    }}
    onShareMessage={(message) => {
      void shareMessage(message);
    }}
    onExpertReview={(content) => {
      setExpertReviewDraft(content);
      router.push('/(tabs)/settings' as never);
    }}
    onRegenerate={(message) => {
      void regenerateAnswer(message);
    }}
  />
);
```

## Verify

```bash
pnpm --filter @workspace/mobile test
pnpm run typecheck
```

## Out of scope (future, unchanged by this draft)

- Full RNTL migration
- Full Settings/Chat screen split
- DEFAULT_SETTINGS tarmac default fix
- cleartext / SYSTEM_ALERT_WINDOW policy fixes
