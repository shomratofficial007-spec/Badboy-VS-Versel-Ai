import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { ReadOnlyIntegrationCard } from '@/components/workflows/ReadOnlyIntegrationCard';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  background: '#000',
  card: '#111',
  border: '#333',
  foreground: '#fff',
  mutedForeground: '#aaa',
  primary: '#00d9ff',
  primaryForeground: '#000',
  secondary: '#222',
};

const baseProps = {
  colors,
  title: 'Slack channel history (read-only)',
  icon: 'message-square' as const,
  buttonLabel: 'Load Slack messages',
  busyLabel: 'Loading…',
  busy: false,
  disabled: false,
  onLoad: jest.fn(),
  input: {
    value: '',
    onChangeText: jest.fn(),
    placeholder: 'Slack channel ID (e.g. C123456)',
    accessibilityLabel: 'Slack channel ID',
    maxLength: 32,
  },
  rows: [{ key: '1', title: 'user · 10:00', body: 'hello' }],
  note: 'Read-only history.',
};

describe('ReadOnlyIntegrationCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the input, rows and note', async () => {
    await render(<ReadOnlyIntegrationCard {...baseProps} />);

    expect(screen.getByText('Slack channel history (read-only)')).toBeOnTheScreen();
    expect(screen.getByLabelText('Slack channel ID')).toBeOnTheScreen();
    expect(screen.getByText('user · 10:00')).toBeOnTheScreen();
    expect(screen.getByText('hello')).toBeOnTheScreen();
    expect(screen.getByText('Read-only history.')).toBeOnTheScreen();
  });

  it('forwards input changes and the load action', async () => {
    await render(<ReadOnlyIntegrationCard {...baseProps} />);

    await fireEvent.changeText(screen.getByLabelText('Slack channel ID'), 'C123456');
    await fireEvent.press(screen.getByText('Load Slack messages'));

    expect(baseProps.input.onChangeText).toHaveBeenCalledWith('C123456');
    expect(baseProps.onLoad).toHaveBeenCalledTimes(1);
  });

  it('shows the busy label and disables the action', async () => {
    const { rerender } = await render(<ReadOnlyIntegrationCard {...baseProps} busy disabled />);

    expect(screen.getByText('Loading…')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Loading…' })).toBeDisabled();

    await rerender(<ReadOnlyIntegrationCard {...baseProps} />);
    expect(screen.getByRole('button', { name: 'Load Slack messages' })).not.toBeDisabled();
  });
});
