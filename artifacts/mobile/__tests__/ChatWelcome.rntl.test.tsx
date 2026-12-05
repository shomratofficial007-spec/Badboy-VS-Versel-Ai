import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { ChatWelcome } from '@/components/chat/ChatWelcome';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  primary: '#00d9ff',
  primaryForeground: '#000',
  background: '#000',
  card: '#111',
  border: '#333',
  foreground: '#fff',
  mutedForeground: '#aaa',
  secondary: '#222',
};

describe('ChatWelcome', () => {
  it('renders the hero copy and artwork label', async () => {
    await render(<ChatWelcome colors={colors} onOpenTools={jest.fn()} />);

    expect(screen.getByText('Welcome to')).toBeOnTheScreen();
    expect(screen.getByText(/Ask anything, explore ideas, get help/)).toBeOnTheScreen();
    expect(screen.getByText('Powered by Multi-AI')).toBeOnTheScreen();
    expect(screen.getByLabelText('Badboy AI hooded character artwork')).toBeOnTheScreen();
  });

  it('opens the tools sheet from the launcher', async () => {
    const onOpenTools = jest.fn();
    await render(<ChatWelcome colors={colors} onOpenTools={onOpenTools} />);

    await fireEvent.press(screen.getByLabelText('Open all Badboy AI tools'));

    expect(onOpenTools).toHaveBeenCalledTimes(1);
  });
});
