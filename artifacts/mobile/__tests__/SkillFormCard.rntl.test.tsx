import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { SkillFormCard, type SkillColors } from '@/components/skills/SkillFormCard';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors: SkillColors = {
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
  name: '',
  description: '',
  instructions: '',
  tools: ['calculator' as const],
  busy: false,
  onChangeName: jest.fn(),
  onChangeDescription: jest.fn(),
  onChangeInstructions: jest.fn(),
  onToggleTool: jest.fn(),
  onSave: jest.fn(),
};

describe('SkillFormCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form and selected tool state', async () => {
    await render(<SkillFormCard {...baseProps} />);

    expect(screen.getByText('Create a skill')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Skill name')).toBeOnTheScreen();
    expect(screen.getByText('Calculator')).toBeOnTheScreen();
    expect(screen.getByText('Web research')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Calculator' }).props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByRole('button', { name: 'Web research' }).props.accessibilityState).toEqual({ selected: false });
  });

  it('forwards every text change and tool toggle', async () => {
    await render(<SkillFormCard {...baseProps} />);

    await fireEvent.changeText(screen.getByPlaceholderText('Skill name'), 'Planner');
    await fireEvent.changeText(screen.getByPlaceholderText('What should this skill do?'), 'Plan');
    await fireEvent.changeText(
      screen.getByPlaceholderText('Write the skill instructions (max 4,000 characters)'),
      'List priorities.',
    );
    await fireEvent.press(screen.getByText('Web research'));

    expect(baseProps.onChangeName).toHaveBeenCalledWith('Planner');
    expect(baseProps.onChangeDescription).toHaveBeenCalledWith('Plan');
    expect(baseProps.onChangeInstructions).toHaveBeenCalledWith('List priorities.');
    expect(baseProps.onToggleTool).toHaveBeenCalledWith('web_research');
  });

  it('saves and disables the action while busy', async () => {
    const { rerender } = await render(<SkillFormCard {...baseProps} />);
    await fireEvent.press(screen.getByText('Save custom skill'));
    expect(baseProps.onSave).toHaveBeenCalledTimes(1);

    await rerender(<SkillFormCard {...baseProps} busy />);
    expect(screen.getByRole('button', { name: 'Save custom skill' })).toBeDisabled();
  });
});
