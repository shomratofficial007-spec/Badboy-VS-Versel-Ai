import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { SettingsHeader } from '@/components/settings/SettingsHeader';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  foreground: '#fff',
  mutedForeground: '#aaa',
  border: '#333',
  card: '#111',
  primary: '#00d9ff',
  secondary: '#222',
  input: '#444',
};

describe('SettingsHeader', () => {
  it('renders the title and subtitle', async () => {
    await render(<SettingsHeader colors={colors} onBack={jest.fn()} />);

    expect(screen.getByText('Settings')).toBeOnTheScreen();
    expect(screen.getByText('Customize your Badboy AI experience')).toBeOnTheScreen();
  });

  it('calls onBack when the back button is pressed', async () => {
    const onBack = jest.fn();
    await render(<SettingsHeader colors={colors} onBack={onBack} />);

    await fireEvent.press(screen.getByLabelText('Back to chat'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
