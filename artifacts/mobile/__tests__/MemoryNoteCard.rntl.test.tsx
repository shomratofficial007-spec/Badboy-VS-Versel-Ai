import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { MemoryNoteCard } from '@/components/memory/MemoryNoteCard';
import type { MemoryNote } from '@/lib/assistant/types';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  card: '#111',
  border: '#333',
  foreground: '#fff',
  mutedForeground: '#aaa',
  primary: '#00d9ff',
};

const note: MemoryNote = {
  id: 'note-1',
  title: 'Groceries',
  content: 'Milk, eggs, rice',
  createdAt: '2026-01-02T10:00:00.000Z',
};

const baseProps = {
  colors,
  note,
  onEdit: jest.fn(),
  onDelete: jest.fn(),
};

describe('MemoryNoteCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the note and its saved date', async () => {
    await render(<MemoryNoteCard {...baseProps} />);

    expect(screen.getByText('Groceries')).toBeOnTheScreen();
    expect(screen.getByText('Milk, eggs, rice')).toBeOnTheScreen();
    expect(
      screen.getByText(`সংরক্ষিত: ${new Date(note.createdAt).toLocaleDateString('bn-BD')}`),
    ).toBeOnTheScreen();
  });

  it('forwards edit and delete actions', async () => {
    await render(<MemoryNoteCard {...baseProps} />);

    await fireEvent.press(screen.getByLabelText('Groceries নোট সম্পাদনা করুন'));
    await fireEvent.press(screen.getByLabelText('Groceries নোট মুছুন'));

    expect(baseProps.onEdit).toHaveBeenCalledWith(note);
    expect(baseProps.onDelete).toHaveBeenCalledWith(note);
  });
});
