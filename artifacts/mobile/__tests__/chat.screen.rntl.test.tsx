import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import {
  AssistantMockProvider,
  mockAssistantState,
} from './helpers/assistantContextMock';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
};

const mockColors = {
  background: '#000',
  foreground: '#fff',
  mutedForeground: '#aaa',
  primary: '#00d9ff',
  primaryForeground: '#000',
  card: '#111',
  border: '#333',
  input: '#444',
  destructive: '#f44',
  destructiveForeground: '#fff',
  secondary: '#222',
};

const mockStreamAgenticReply = jest.fn(
  async (
    _text: string,
    _settings: unknown,
    _history: unknown,
    onChunk: (chunk: string) => void,
  ) => {
    onChunk('মক উত্তর');
  },
);

const mockWakeWordLifecycle = {
  activate: jest.fn(() => 1),
  invalidate: jest.fn(() => 1),
  isCurrent: jest.fn(() => true),
  currentGeneration: jest.fn(() => 1),
  enqueue: jest.fn(async (task: () => Promise<unknown>) => task()),
  enqueueStop: jest.fn(async () => {}),
  start: jest.fn(async () => ({ status: 'skipped', reason: 'voice-session' })),
  cleanup: jest.fn(async () => {}),
};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('react-native-keyboard-controller', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');
  return {
    KeyboardAvoidingView: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(View, null, children),
  };
});

jest.mock('expo-audio', () => ({
  RecordingPresets: { HIGH_QUALITY: { android: {} } },
  getRecordingPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestRecordingPermissionsAsync: jest.fn(async () => ({ granted: false })),
  setAudioModeAsync: jest.fn(async () => {}),
  useAudioRecorder: () => ({
    isRecording: false,
    uri: null,
    prepareToRecordAsync: jest.fn(async () => {}),
    record: jest.fn(),
    stop: jest.fn(async () => {}),
  }),
  useAudioRecorderState: () => ({ metering: undefined, isRecording: false }),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true })),
}));

jest.mock('expo-file-system/legacy', () => ({
  readAsStringAsync: jest.fn(async () => ''),
  EncodingType: { Base64: 'base64' },
}));

jest.mock('@expo/vector-icons', () => ({
  Feather: () => null,
}));

jest.mock('@/components/BadboyLogo', () => ({
  BadboyLogo: () => null,
}));

jest.mock('@/hooks/useColors', () => ({
  useColors: () => mockColors,
}));

jest.mock('@/context/AssistantContext', () => require('./helpers/assistantContextMock'));

jest.mock('@/context/OwnerAuthContext', () => ({
  useOwnerAuth: () => ({ signOut: jest.fn(async () => {}) }),
}));

jest.mock('@/lib/assistant/api', () => ({
  streamAgenticReply: (...args: unknown[]) =>
    (mockStreamAgenticReply as (...a: unknown[]) => unknown)(...args),
  streamReply: jest.fn(async () => {}),
  deleteAttachment: jest.fn(async () => {}),
  searchAgentMemory: jest.fn(async () => []),
  uploadAgentAttachment: jest.fn(async () => ({
    id: 'attachment-1',
    name: 'notes.txt',
    mimeType: 'text/plain',
    size: 10,
  })),
  transcribeRecordedAudio: jest.fn(async () => ''),
}));

jest.mock('@/lib/assistant/voice', () => ({
  dictateOnce: jest.fn(() => () => {}),
  getVoiceErrorMessage: jest.fn(() => ''),
  getVoiceLanguageLabel: jest.fn((code: string) => code),
  isDictationAvailable: jest.fn(() => false),
  speak: jest.fn(() => true),
  stopSpeaking: jest.fn(async () => {}),
  shouldStopVoiceRecordingForSilence: jest.fn(() => false),
  toggleQuickVoiceLanguage: jest.fn((code: string) => code),
  updateVoiceRecordingLifecycle: jest.fn(),
  isVoiceActivityFrame: jest.fn(() => false),
  updateVoiceActivityWindow: jest.fn(),
}));

jest.mock('@/lib/assistant/voiceConversation', () => ({
  shouldAutoSubmitVoiceTranscript: jest.fn(() => false),
  shouldAutoSpeakTextReply: jest.fn(() => false),
  shouldContinueVoiceConversation: jest.fn(() => false),
  shouldContinueVoiceSession: jest.fn(() => false),
  shouldSpeakAssistantReply: jest.fn(() => false),
  shouldExpireWakeWordFollowup: jest.fn(() => false),
  VOICE_MAX_RECORDING_MS: 60_000,
  WAKE_WORD_FOLLOWUP_TIMEOUT_MS: 8_000,
  VOICE_STANDBY_NOTIFICATION_TEXT: '',
  getVoiceStandbyNotificationText: jest.fn(() => ''),
  isVoiceTranscriptEligibleForAutoSubmit: jest.fn(() => false),
  resolveVoiceSubmission: jest.fn((text: string) => ({ text, shouldSubmit: false })),
}));

jest.mock('@/lib/assistant/wakeWord', () => ({
  getOfflineWakeWordStatus: jest.fn(async () => ({ listening: false })),
  startOfflineWakeWord: jest.fn(async () => ({ state: 'listening' })),
  stopOfflineWakeWord: jest.fn(async () => {}),
  subscribeToWakeWord: jest.fn(() => ({ remove: jest.fn() })),
  subscribeToWakeWordStatus: jest.fn(() => ({ remove: jest.fn() })),
}));

jest.mock('@/lib/assistant/wakeWordLifecycle', () => ({
  createWakeWordLifecycle: () => mockWakeWordLifecycle,
}));

jest.mock('@/lib/assistant/wakeWordRetry', () => ({
  runWakeWordRetry: jest.fn(async () => ({ status: 'cancelled', reason: 'disabled' })),
}));

jest.mock('@/lib/assistant/chatHistoryScroll', () => ({
  isNearLatestMessageList: jest.fn(() => true),
}));

jest.mock('@/lib/assistant/responsiveLayout', () => ({
  getResponsiveScale: jest.fn(() => 1),
  shouldUseCompactLayout: jest.fn(() => false),
}));

jest.mock('@/lib/assistant/keyboardBehavior', () => ({
  dismissKeyboardOnBack: jest.fn(() => false),
}));

jest.mock('@/lib/assistant/skillStorage', () => ({
  getActiveCustomSkillContext: jest.fn(async () => ''),
}));

jest.mock('@/lib/assistant/pluginStorage', () => ({
  loadEnabledPluginIds: jest.fn(async () => []),
}));

jest.mock('@/lib/assistant/developerModeSkill', () => ({
  getDeveloperModeSkillContext: jest.fn(() => ''),
}));

jest.mock('@/lib/assistant/streamChunkBuffer', () => ({
  createStreamChunkBuffer: (onChunk: (chunk: string) => void) => ({
    push: (chunk: string) => onChunk(chunk),
    flush: () => {},
  }),
}));

jest.mock('@/lib/assistant/chatLatencyMetrics', () => ({
  createChatLatencyTracker: () => ({
    markFirstUiUpdate: jest.fn(),
    markComplete: jest.fn(),
  }),
}));

jest.mock('@/lib/assistant/developerMemoryContext', () => ({
  buildDeveloperMemoryContext: jest.fn(async () => ''),
}));

jest.mock('@/lib/assistant/developerData', () => ({
  listDeveloperProjects: jest.fn(async () => []),
}));

jest.mock('@/lib/assistant/jarvis', () => ({
  readVisibleScreenText: jest.fn(async () => ''),
  setFloatingAssistantStatus: jest.fn(async () => {}),
  showFloatingAssistant: jest.fn(async () => {}),
  subscribeToFloatingAssistantStop: jest.fn(() => ({ remove: jest.fn() })),
}));

jest.mock('@/lib/assistant/screenContextCore', () => ({
  normalizeVisibleScreenText: jest.fn((value: string) => value.trim()),
}));

import ChatScreen from '@/app/(tabs)/index';

describe('ChatScreen UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAssistantState.lastExpertReviewDraft = '';
    mockAssistantState.settingsUpdates = [];
    mockStreamAgenticReply.mockImplementation(
      async (
        _text: string,
        _settings: unknown,
        _history: unknown,
        onChunk: (chunk: string) => void,
      ) => {
        onChunk('মক উত্তর');
      },
    );
  });

  it('renders the composer, side menu and settings entry points', async () => {
    await render(
      <AssistantMockProvider>
        <ChatScreen />
      </AssistantMockProvider>,
    );

    expect(screen.getByLabelText('আপনার প্রশ্ন')).toBeOnTheScreen();
    expect(screen.getByLabelText('সাইড মেনু খুলুন')).toBeOnTheScreen();
    expect(screen.getByLabelText('Settings')).toBeOnTheScreen();
    expect(screen.getByLabelText('ছবি বা ফাইল সংযুক্ত করুন')).toBeOnTheScreen();
  });

  it('sends a typed message and renders the streamed assistant reply', async () => {
    await render(
      <AssistantMockProvider>
        <ChatScreen />
      </AssistantMockProvider>,
    );

    await fireEvent.changeText(screen.getByLabelText('আপনার প্রশ্ন'), 'হ্যালো Badboy');
    await fireEvent.press(screen.getByLabelText('পাঠান'));

    await waitFor(() => {
      expect(screen.getByText('হ্যালো Badboy')).toBeOnTheScreen();
      expect(screen.getByText('মক উত্তর')).toBeOnTheScreen();
    });

    expect(mockStreamAgenticReply).toHaveBeenCalledWith(
      'হ্যালো Badboy',
      expect.anything(),
      expect.any(Array),
      expect.any(Function),
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.any(Array),
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('sends the streamed answer to Expert Review and opens Settings', async () => {
    await render(
      <AssistantMockProvider>
        <ChatScreen />
      </AssistantMockProvider>,
    );

    await fireEvent.changeText(screen.getByLabelText('আপনার প্রশ্ন'), 'দয়া করে ব্যাখ্যা করো');
    await fireEvent.press(screen.getByLabelText('পাঠান'));

    await waitFor(() => screen.getByLabelText('Expert Review-এ পাঠান'));
    await fireEvent.press(screen.getByLabelText('Expert Review-এ পাঠান'));

    expect(mockAssistantState.lastExpertReviewDraft).toBe('মক উত্তর');
    expect(mockRouter.push).toHaveBeenCalledWith('/(tabs)/settings');
  });

  it('shows a readable error and removes the placeholder when streaming fails', async () => {
    mockStreamAgenticReply.mockRejectedValueOnce(new Error('নেটওয়ার্ক সমস্যা'));

    await render(
      <AssistantMockProvider>
        <ChatScreen />
      </AssistantMockProvider>,
    );

    await fireEvent.changeText(screen.getByLabelText('আপনার প্রশ্ন'), 'হ্যালো');
    await fireEvent.press(screen.getByLabelText('পাঠান'));

    await waitFor(() => {
      expect(screen.getByText('নেটওয়ার্ক সমস্যা')).toBeOnTheScreen();
      expect(screen.queryByText('Badboy ভাবছে…')).not.toBeOnTheScreen();
    });
  });
});
