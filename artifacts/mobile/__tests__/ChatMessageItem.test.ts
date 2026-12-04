import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const pressables: Array<{ label: string; onPress: () => void; disabled?: boolean }> = [];

const textContent = (node: any): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textContent).join(' ');
  if (React.isValidElement(node)) return textContent((node.props as any).children);
  return '';
};

const host = (tag: string) =>
  function Host({ children, accessibilityLabel, onPress, disabled }: any) {
    if (tag === 'button' && typeof onPress === 'function') {
      pressables.push({
        label: accessibilityLabel ?? textContent(children),
        onPress,
        disabled: Boolean(disabled),
      });
    }
    return React.createElement(
      tag,
      {
        ...(accessibilityLabel ? { 'aria-label': accessibilityLabel } : {}),
        ...(typeof disabled === 'boolean' ? { disabled } : {}),
      },
      children,
    );
  };

mock.module('react-native', {
  namedExports: {
    Pressable: host('button'),
    StyleSheet: { create: (styles: unknown) => styles },
    Text: host('span'),
    View: host('section'),
  },
});
mock.module('@expo/vector-icons', { namedExports: { Feather: () => null } });
mock.module('../components/MarkdownText', {
  namedExports: {
    MarkdownText: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('span', null, children),
  },
});
mock.module('../lib/assistant/youtube', {
  namedExports: {
    extractYouTubeIntent: (content: string) =>
      content.includes('youtube.com/watch?v=demo')
        ? {
            query: 'demo song',
            url: 'https://www.youtube.com/watch?v=demo',
            appUrl: 'vnd.youtube://watch?v=demo',
          }
        : null,
  },
});

const colors = {
  primary: '#00d9ff',
  primaryForeground: '#000',
  card: '#111',
  border: '#333',
  foreground: '#fff',
  mutedForeground: '#aaa',
  secondary: '#222',
  destructive: '#f44',
};

const load = () => import('../components/chat/ChatMessageItem');

test('user message renders content without assistant actions', async () => {
  pressables.length = 0;
  const { ChatMessageItem } = await load();
  const html = renderToStaticMarkup(
    React.createElement(ChatMessageItem, {
      item: {
        id: 'u1',
        role: 'user',
        content: 'হ্যালো Badboy',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      colors,
      busy: false,
      voiceOutputEnabled: true,
      speakingMessageId: null,
      onOpenYouTube: () => {},
      onPlayMessage: () => {},
      onShareMessage: () => {},
      onExpertReview: () => {},
      onRegenerate: () => {},
    }),
  );

  assert.match(html, /হ্যালো Badboy/);
  assert.equal(
    pressables.some((item) => item.label === 'উত্তর শেয়ার করুন'),
    false,
  );
});

test('assistant message exposes share, expert review and regenerate actions', async () => {
  pressables.length = 0;
  const expertCalls: string[] = [];
  const { ChatMessageItem } = await load();
  const html = renderToStaticMarkup(
    React.createElement(ChatMessageItem, {
      item: {
        id: 'a1',
        role: 'assistant',
        content: 'এটি একটি উত্তর',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      colors,
      busy: false,
      voiceOutputEnabled: true,
      speakingMessageId: null,
      onOpenYouTube: () => {},
      onPlayMessage: () => {},
      onShareMessage: () => {},
      onExpertReview: (content: string) => {
        expertCalls.push(content);
      },
      onRegenerate: () => {},
    }),
  );

  assert.match(html, /এটি একটি উত্তর/);
  assert.ok(pressables.some((item) => item.label === 'উত্তর পড়ে শুনুন'));
  assert.ok(pressables.some((item) => item.label === 'উত্তর শেয়ার করুন'));
  assert.ok(pressables.some((item) => item.label === 'Expert Review-এ পাঠান'));
  assert.ok(pressables.some((item) => item.label === 'উত্তর আবার তৈরি করুন'));

  pressables.find((item) => item.label === 'Expert Review-এ পাঠান')?.onPress();
  assert.deepEqual(expertCalls, ['এটি একটি উত্তর']);
});

test('busy assistant placeholder shows thinking text when content is empty', async () => {
  const { ChatMessageItem } = await load();
  const html = renderToStaticMarkup(
    React.createElement(ChatMessageItem, {
      item: {
        id: 'a2',
        role: 'assistant',
        content: '',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      colors,
      busy: true,
      voiceOutputEnabled: false,
      speakingMessageId: null,
      onOpenYouTube: () => {},
      onPlayMessage: () => {},
      onShareMessage: () => {},
      onExpertReview: () => {},
      onRegenerate: () => {},
    }),
  );

  assert.match(html, /Badboy ভাবছে/);
});

test('YouTube intent renders a play action for assistant replies', async () => {
  pressables.length = 0;
  const opened: Array<{ web: string; app: string }> = [];
  const { ChatMessageItem } = await load();
  renderToStaticMarkup(
    React.createElement(ChatMessageItem, {
      item: {
        id: 'a3',
        role: 'assistant',
        content: 'Play this https://www.youtube.com/watch?v=demo',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      colors,
      busy: false,
      voiceOutputEnabled: false,
      speakingMessageId: null,
      onOpenYouTube: (web, app) => {
        opened.push({ web, app });
      },
      onPlayMessage: () => {},
      onShareMessage: () => {},
      onExpertReview: () => {},
      onRegenerate: () => {},
    }),
  );

  const yt = pressables.find((item) => item.label.includes('YouTube-এ'));
  assert.ok(yt, 'YouTube action should be present');
  yt.onPress();
  assert.equal(opened.length, 1);
  assert.match(opened[0].web, /youtube\.com/);
});
