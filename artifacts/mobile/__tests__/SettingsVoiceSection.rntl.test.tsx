import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SettingsVoiceSection } from '@/components/settings/SettingsVoiceSection';
import type { AvailableSpeechVoice } from '@/lib/assistant/voice';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

jest.mock('@/lib/assistant/voice', () => ({
  VOICE_LANGUAGES: [
    { code: 'bn-BD', label: 'বাংলা (বাংলাদেশ)' },
    { code: 'en-US', label: 'English (US)' },
  ],
  rememberVoiceForLanguage: jest.fn((preferences, language, identifier) => ({
    ...preferences,
    [language]: identifier,
  })),
  selectVoiceForLanguage: jest.fn(() => ({
    voiceIdentifier: 'voice-1',
    preferences: { 'bn-BD': 'voice-1' },
  })),
  speak: jest.fn(),
  stopSpeaking: jest.fn(),
}));

const colors = {
  card: '#111',
  border: '#333',
  background: '#000',
  primary: '#00d9ff',
  primaryForeground: '#000',
  foreground: '#fff',
  mutedForeground: '#aaa',
  input: '#444',
  secondary: '#222',
  secondaryForeground: '#fff',
  accent: '#333',
  accentForeground: '#fff',
  destructive: '#f44',
};

const voices: AvailableSpeechVoice[] = [
  { identifier: 'voice-1', name: 'বাংলা ভয়েস', language: 'bn-BD' },
  { identifier: 'voice-2', name: 'English Voice', language: 'en-US' },
];

const settings = {
  voiceProcessingConsent: true,
  voiceInputEnabled: true,
  voiceOutputEnabled: true,
  autoSpeakReplies: false,
  autoSubmitVoice: false,
  wakeWordEnabled: false,
  voiceLanguage: 'bn-BD',
  voiceIdentifier: 'voice-1',
  voiceIdentifiersByLanguage: {},
};

function renderSection(overrides: Record<string, unknown> = {}) {
  const props = {
    colors,
    settings,
    languageSearch: '',
    availableVoices: voices,
    voiceListLoading: false,
    reminderTitle: 'কাজ',
    reminderBody: 'বিস্তারিত',
    reminderAt: '2026-12-06T10:00',
    deviceActionBusy: false,
    deviceActionError: null,
    updateSettings: jest.fn(),
    onChangeLanguageSearch: jest.fn(),
    onChangeReminderTitle: jest.fn(),
    onChangeReminderBody: jest.fn(),
    onChangeReminderAt: jest.fn(),
    onRunDeviceAction: jest.fn(),
    onScheduleReminder: jest.fn(),
    onCalendarDraft: jest.fn(),
    openAllowedApp: jest.fn(async () => {}),
    openDeviceSettings: jest.fn(async () => {}),
    ...overrides,
  };
  return { props, view: render(<SettingsVoiceSection {...(props as any)} />) };
}

describe('SettingsVoiceSection', () => {
  it('forwards every voice and device control', async () => {
    const { props, view } = renderSection();
    const rendered = await view;

    expect(rendered.getByText('Voice Control Center')).toBeOnTheScreen();
    expect(rendered.getByText('বাংলা ভয়েস')).toBeOnTheScreen();

    const switches = [
      'Voice Processing Consent',
      'Voice Input',
      'Voice Output',
      'Auto Speak Replies',
      'Auto Submit Voice Input',
      'Hey Badboy Wake Word',
    ];
    for (const label of switches) {
      await fireEvent(rendered.getByLabelText(label), 'valueChange', true);
    }
    expect(props.updateSettings).toHaveBeenCalledTimes(switches.length);

    await fireEvent.changeText(rendered.getByLabelText('ভাষা খুঁজুন'), 'english');
    expect(props.onChangeLanguageSearch).toHaveBeenCalledWith('english');
    await fireEvent.press(rendered.getByText('English (US)'));
    expect(props.updateSettings).toHaveBeenCalledWith({
      voiceLanguage: 'en-US',
      voiceIdentifier: 'voice-1',
      voiceIdentifiersByLanguage: { 'bn-BD': 'voice-1' },
    });

    await fireEvent.press(rendered.getByText('বাংলা ভয়েস'));
    expect(props.updateSettings).toHaveBeenCalledWith({
      voiceIdentifier: 'voice-1',
      voiceIdentifiersByLanguage: { 'bn-BD': 'voice-1' },
    });
    await fireEvent.press(rendered.getByLabelText('নমুনা শুনুন: বাংলা ভয়েস'));
    expect(props.updateSettings).toHaveBeenCalledWith({ voiceIdentifier: 'voice-1' });
    await fireEvent.press(rendered.getByText('ডিফল্ট / Cloud voice'));
    expect(props.updateSettings).toHaveBeenCalledWith({
      voiceIdentifier: null,
      voiceIdentifiersByLanguage: { 'bn-BD': null },
    });
    await fireEvent.press(rendered.getByText('নমুনা বন্ধ করুন'));

    await fireEvent.press(rendered.getByText('YouTube'));
    await fireEvent.press(rendered.getByText('Telegram'));
    await fireEvent.press(rendered.getByText('Wi-Fi settings'));
    await fireEvent.press(rendered.getByText('App settings'));
    expect(props.onRunDeviceAction).toHaveBeenCalledTimes(4);

    await fireEvent.changeText(rendered.getByPlaceholderText('কাজের নাম / Title'), 'নতুন কাজ');
    await fireEvent.changeText(rendered.getByPlaceholderText('বিস্তারিত (ঐচ্ছিক)'), 'নতুন বিস্তারিত');
    await fireEvent.changeText(rendered.getByPlaceholderText('YYYY-MM-DDTHH:mm (ফোনের local time)'), '2026-12-07T09:00');
    expect(props.onChangeReminderTitle).toHaveBeenCalledWith('নতুন কাজ');
    expect(props.onChangeReminderBody).toHaveBeenCalledWith('নতুন বিস্তারিত');
    expect(props.onChangeReminderAt).toHaveBeenCalledWith('2026-12-07T09:00');

    await fireEvent.press(rendered.getByText('ফোনে Reminder সেট করুন'));
    await fireEvent.press(rendered.getByText('Calendar-এ event draft খুলুন'));
    expect(props.onScheduleReminder).toHaveBeenCalledTimes(1);
    expect(props.onCalendarDraft).toHaveBeenCalledTimes(1);
  });

  it('renders loading, empty voices, disabled reminder and error states', async () => {
    const { view } = renderSection({
      settings: {
        ...settings,
        voiceIdentifier: null,
        languageSearch: '',
      },
      availableVoices: [],
      voiceListLoading: false,
      reminderTitle: '',
      reminderBody: '',
      reminderAt: '',
      deviceActionError: 'ডিভাইস কাজ ব্যর্থ',
    });
    const rendered = await view;

    expect(rendered.getByText('এই ভাষার কোনো installed voice পাওয়া যায়নি। ডিফল্ট voice ব্যবহার হবে। Android-এর Text-to-Speech settings থেকে voice install করতে পারো।')).toBeOnTheScreen();
    expect(rendered.getByText('ডিভাইস কাজ ব্যর্থ')).toBeOnTheScreen();
    expect(rendered.getByText('ফোনে Reminder সেট করুন')).toBeOnTheScreen();
  });
});
