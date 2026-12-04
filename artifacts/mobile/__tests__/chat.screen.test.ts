/**
 * Chat screen smoke tests (existing node:test + mock style).
 * These do NOT replace full RNTL interaction tests; they guard the shell UI
 * (composer labels, empty state markers) without running native voice modules.
 */
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const pressables: Array<{ label: string; onPress: () => void }> = [];
const inputHandlers: Array<{ label: string; placeholder: string }> = [];

const textContent = (node: any): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textContent).join(' ');
  if (React.isValidElement(node)) return textContent((node.props as any).children);
  return '';
};

const host = (tag: string) =>
  function Host({
    children,
    accessibilityLabel,
    placeholder,
    onPress,
    onChangeText,
    value,
    disabled,
  }: any) {
    if (tag === 'button' && typeof onPress === 'function') {
      pressables.push({ label: accessibilityLabel ?? textContent(children), onPress });
    }
    if (typeof onChangeText === 'function' || placeholder) {
      inputHandlers.push({
        label: accessibilityLabel ?? '',
        placeholder: placeholder ?? '',
      });
    }
    return React.createElement(
      tag,
      {
        ...(accessibilityLabel ? { 'aria-label': accessibilityLabel } : {}),
        ...(placeholder ? { placeholder } : {}),
        ...(typeof disabled === 'boolean' ? { disabled } : {}),
        ...(value !== undefined ? { value } : {}),
      },
      children,
    );
  };

const settings = {
  aiProvider: 'server',
  aiModel: 'openrouter/free',
  voiceLanguage: 'bn-BD',
  voiceOutputEnabled: true,
  voiceInputEnabled: true,
  wakeWordEnabled: false,
  floatingAssistantEnabled: false,
  autoSpeakReplies: false,
  autoSubmitVoice: false,
  voiceProcessingConsent: false,
  developerMode: false,
  onlineAI: true,
  personality: '',
  theme: 'badboy',
  voiceIdentifier: null,
};

mock.module('expo-router', {
  namedExports: {
    useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
    useLocalSearchParams: () => ({}),
  },
});
mock.module('react-native-safe-area-context', {
  namedExports: { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
});
mock.module('react-native-keyboard-controller', {
  namedExports: { KeyboardAvoidingView: host('main') },
});
mock.module('expo-document-picker', { namedExports: { getDocumentAsync: async () => ({ canceled: true }) } });
mock.module('expo-file-system/legacy', { namedExports: {} });
mock.module('expo-audio', {
  namedExports: {
    RecordingPresets: { HIGH_QUALITY: { android: {} } },
    getRecordingPermissionsAsync: async () => ({ granted: false }),
    requestRecordingPermissionsAsync: async () => ({ granted: false }),
    setAudioModeAsync: async () => {},
    useAudioRecorder: () => ({}),
    useAudioRecorderState: () => ({ metering: undefined }),
  },
});
mock.module('@expo/vector-icons', { namedExports: { Feather: () => null } });
mock.module('react-native', {
  namedExports: {
    ActivityIndicator: () => React.createElement('span', null, 'loading'),
    AppState: { addEventListener: () => ({ remove: () => {} }) },
    BackHandler: { addEventListener: () => ({ remove: () => {} }) },
    Alert: { alert: () => {} },
    Animated: {
      Value: class {
        setValue() {}
      },
      timing: () => ({ start: () => {}, stop: () => {} }),
      sequence: () => ({ start: () => {}, stop: () => {} }),
      parallel: () => ({ start: () => {}, stop: () => {} }),
      loop: () => ({ start: () => {}, stop: () => {} }),
    },
    FlatList: ({ ListEmptyComponent, ListHeaderComponent }: any) =>
      React.createElement(
        'section',
        null,
        typeof ListHeaderComponent === 'function' ? ListHeaderComponent() : ListHeaderComponent,
        typeof ListEmptyComponent === 'function' ? ListEmptyComponent() : ListEmptyComponent,
      ),
    Keyboard: {
      addListener: () => ({ remove: () => {} }),
      dismiss: () => {},
    },
    Linking: { openURL: async () => {}, canOpenURL: async () => false },
    Image: host('img'),
    Modal: host('dialog'),
    Platform: { OS: 'android' },
    ScrollView: host('main'),
    Pressable: host('button'),
    Share: { share: async () => ({}) },
    StyleSheet: { create: (value: unknown) => value },
    Text: host('span'),
    TextInput: host('input'),
    useWindowDimensions: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
    View: host('section'),
  },
});

mock.module('../components/BadboyLogo', { namedExports: { BadboyLogo: () => null } });
mock.module('../components/MarkdownText', {
  namedExports: { MarkdownText: ({ children }: any) => React.createElement('span', null, children) },
});
mock.module('../components/chat/ChatMessageItem', {
  namedExports: {
    ChatMessageItem: ({ item }: any) => React.createElement('span', null, item?.content ?? ''),
  },
});
mock.module('../context/AssistantContext', {
  namedExports: {
    useAssistant: () => ({
      messages: [],
      setMessages: () => {},
      settings,
      updateSettings: () => {},
      setExpertReviewDraft: () => {},
    }),
  },
});
mock.module('../context/OwnerAuthContext', {
  namedExports: { useOwnerAuth: () => ({ signOut: async () => {} }) },
});
mock.module('../hooks/useColors', {
  namedExports: {
    useColors: () => ({
      background: '#000',
      foreground: '#fff',
      mutedForeground: '#aaa',
      primary: '#00d9ff',
      primaryForeground: '#000',
      card: '#111',
      border: '#333',
      input: '#444',
      destructive: '#f44',
      secondary: '#222',
    }),
  },
});

mock.module('../lib/assistant/youtube', {
  namedExports: {
    cleanSongQuery: (q: string) => q,
    extractYouTubeIntent: () => null,
    getYouTubeUrls: () => ({ webUrl: '', appUrl: '' }),
    isGeneralMusicRequest: () => false,
  },
});
mock.module('../lib/assistant/ownerAuth', {
  namedExports: { isOwnerLoginRequiredError: () => false },
});
mock.module('../lib/assistant/api', {
  namedExports: {
    deleteAttachment: async () => {},
    searchAgentMemory: async () => [],
    streamAgenticReply: async () => {},
    streamReply: async () => {},
    transcribeRecordedAudio: async () => '',
    uploadAgentAttachment: async () => ({ id: 'a', name: 'f', mimeType: 'text/plain', size: 1 }),
  },
});
mock.module('../lib/assistant/voice', {
  namedExports: {
    dictateOnce: async () => '',
    getVoiceErrorMessage: () => '',
    getVoiceLanguageLabel: (code: string) => code,
    isDictationAvailable: async () => false,
    speak: () => false,
    stopSpeaking: async () => {},
    shouldStopVoiceRecordingForSilence: () => false,
    toggleQuickVoiceLanguage: (code: string) => code,
    updateVoiceRecordingLifecycle: () => {},
    isVoiceActivityFrame: () => false,
    updateVoiceActivityWindow: () => {},
  },
});
mock.module('../lib/assistant/chatHistoryScroll', {
  namedExports: { isNearLatestMessageList: () => true },
});
mock.module('../lib/assistant/responsiveLayout', {
  namedExports: {
    getResponsiveScale: () => 1,
    shouldUseCompactLayout: () => false,
  },
});
mock.module('../lib/assistant/composerActions', {
  namedExports: {
    getComposerPrimaryAction: (draft: string, count: number) =>
      draft.trim() || count > 0 ? 'send' : 'live-voice',
  },
});
mock.module('../lib/assistant/keyboardBehavior', {
  namedExports: { dismissKeyboardOnBack: () => false },
});
mock.module('../lib/assistant/wakeWord', {
  namedExports: {
    getOfflineWakeWordStatus: async () => ({ listening: false }),
    startOfflineWakeWord: async () => {},
    stopOfflineWakeWord: async () => {},
    subscribeToWakeWord: () => () => {},
    subscribeToWakeWordStatus: () => () => {},
  },
});
mock.module('../lib/assistant/skillStorage', {
  namedExports: { getActiveCustomSkillContext: async () => '' },
});
mock.module('../lib/assistant/pluginStorage', {
  namedExports: { loadEnabledPluginIds: async () => [] },
});
mock.module('../lib/assistant/developerModeSkill', {
  namedExports: { getDeveloperModeSkillContext: () => '' },
});
mock.module('../lib/assistant/streamChunkBuffer', {
  namedExports: { createStreamChunkBuffer: () => ({ push: () => '', flush: () => '' }) },
});
mock.module('../lib/assistant/wakeWordLifecycle', {
  namedExports: {
    createWakeWordLifecycle: () => ({
      currentGeneration: () => 1,
      enqueue: async (fn: () => Promise<void>) => fn(),
      isCurrent: () => true,
    }),
  },
});
mock.module('../lib/assistant/wakeWordRetry', {
  namedExports: { runWakeWordRetry: async () => ({ status: 'cancelled' }) },
});
mock.module('../lib/assistant/chatLatencyMetrics', {
  namedExports: {
    createChatLatencyTracker: () => ({ mark: () => {}, finish: () => ({}) }),
  },
});
mock.module('../lib/assistant/developerMemoryContext', {
  namedExports: { buildDeveloperMemoryContext: async () => '' },
});
mock.module('../lib/assistant/developerData', {
  namedExports: { listDeveloperProjects: async () => [] },
});
mock.module('../lib/assistant/jarvis', {
  namedExports: {
    readVisibleScreenText: async () => '',
    setFloatingAssistantStatus: async () => {},
    showFloatingAssistant: async () => {},
    subscribeToFloatingAssistantStop: () => () => {},
  },
});
mock.module('../lib/assistant/screenContextCore', {
  namedExports: { normalizeVisibleScreenText: (value: string) => value.trim() },
});
mock.module('../lib/assistant/voiceConversation', {
  namedExports: {
    shouldAutoSubmitVoiceTranscript: () => false,
    shouldAutoSpeakTextReply: () => false,
    shouldContinueVoiceConversation: () => false,
    shouldContinueVoiceSession: () => false,
    shouldSpeakAssistantReply: () => false,
    shouldExpireWakeWordFollowup: () => false,
    VOICE_MAX_RECORDING_MS: 60_000,
    WAKE_WORD_FOLLOWUP_TIMEOUT_MS: 8_000,
    VOICE_STANDBY_NOTIFICATION_TEXT: '',
    getVoiceStandbyNotificationText: () => '',
    isVoiceTranscriptEligibleForAutoSubmit: () => false,
    resolveVoiceSubmission: (text: string) => ({ text, shouldSubmit: false }),
  },
});

const chatScreenPromise = import('../app/(tabs)/index');

test('Chat screen renders composer shell with Badboy prompt placeholder', async () => {
  pressables.length = 0;
  inputHandlers.length = 0;
  const { default: ChatScreen } = await chatScreenPromise;
  const html = renderToStaticMarkup(React.createElement(ChatScreen));

  assert.ok(
    inputHandlers.some((item) => item.placeholder.includes('Badboy')),
    'composer placeholder should mention Badboy',
  );
  assert.ok(
    pressables.some((item) => item.label === 'পাঠান' || item.label.includes('লাইভ ভয়েস')),
    'primary composer action should be present',
  );
  assert.equal(typeof html, 'string');
  assert.ok(html.length > 0);
});

test('Chat screen exposes menu and settings entry points', async () => {
  pressables.length = 0;
  const { default: ChatScreen } = await chatScreenPromise;
  renderToStaticMarkup(React.createElement(ChatScreen));

  assert.ok(pressables.some((item) => item.label === 'সাইড মেনু খুলুন' || item.label.includes('মেনু')));
  assert.ok(pressables.some((item) => item.label === 'Settings' || item.label.includes('Settings')));
});
