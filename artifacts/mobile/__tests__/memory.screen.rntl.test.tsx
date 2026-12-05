import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

const mockSaveMemory = jest.fn(async () => {});
const mockUpdateMemory = jest.fn(async () => {});
const mockDeleteMemory = jest.fn(async () => {});
const mockAlert = jest.fn();

jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  return { ...actual, Platform: { OS: 'web' }, Alert: { alert: mockAlert } };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));
jest.mock('@/hooks/useColors', () => ({
  useColors: () => ({
    background: '#000', foreground: '#fff', mutedForeground: '#aaa', primary: '#00d9ff',
    primaryForeground: '#000', card: '#111', border: '#333', input: '#444', destructive: '#f44',
  }),
}));

let mockMemories: Array<{ id: string; title: string; content: string; createdAt: string }> = [];
jest.mock('@/context/AssistantContext', () => ({
  useAssistant: () => ({ memories: mockMemories, saveMemory: mockSaveMemory, updateMemory: mockUpdateMemory, deleteMemory: mockDeleteMemory, storageError: null }),
}));

import MemoryScreen from '@/app/(tabs)/memory';

describe('MemoryScreen', () => {
  beforeEach(() => {
    mockMemories = [];
    jest.clearAllMocks();
  });

  it('renders the private-memory empty state and editor', async () => {
    const view = await render(<MemoryScreen />);

    expect(view.getByText('Private Memory')).toBeOnTheScreen();
    expect(view.getByLabelText('মেমোরির শিরোনাম')).toBeOnTheScreen();
    expect(view.getByText('এখনো কোনো প্রাইভেট মেমোরি সংরক্ষিত হয়নি।')).toBeOnTheScreen();
  });

  it('renders searchable notes and starts editing from the note card', async () => {
    mockMemories = [{ id: 'note-1', title: 'কাজের নোট', content: 'আগামীকাল কাজ শেষ করব', createdAt: '2026-01-01T00:00:00.000Z' }];
    const view = await render(<MemoryScreen />);

    expect(view.getByText('কাজের নোট')).toBeOnTheScreen();
    expect(view.getByLabelText('মেমোরি নোট খুঁজুন')).toBeOnTheScreen();
    fireEvent.press(view.getByLabelText('কাজের নোট নোট সম্পাদনা করুন'));
    expect(view.getByText('মেমোরি নোট সম্পাদনা')).toBeOnTheScreen();
    expect(view.getByDisplayValue('কাজের নোট')).toBeOnTheScreen();
  });
});
