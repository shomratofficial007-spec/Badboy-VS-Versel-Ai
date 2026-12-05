import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';

import SkillsScreen from '@/app/(tabs)/skills';
import type { SkillDefinition } from '@/lib/assistant/skillRegistry';
import {
  deleteCustomSkill,
  getActiveCustomSkillId,
  loadCustomSkills,
  saveCustomSkill,
  setActiveCustomSkill,
} from '@/lib/assistant/skillStorage';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

jest.mock('@/hooks/useColors', () => ({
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
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@/lib/assistant/skillStorage', () => ({
  loadCustomSkills: jest.fn(),
  getActiveCustomSkillId: jest.fn(),
  saveCustomSkill: jest.fn(),
  setActiveCustomSkill: jest.fn(),
  deleteCustomSkill: jest.fn(),
}));

const savedSkill: SkillDefinition = {
  id: 'custom-1',
  name: 'Daily planner',
  description: 'Plan my day',
  instructions: 'List three priorities.',
  tools: ['calculator', 'web_research'],
};

describe('SkillsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadCustomSkills).mockResolvedValue([]);
    jest.mocked(getActiveCustomSkillId).mockResolvedValue(null);
    jest.mocked(saveCustomSkill).mockResolvedValue([savedSkill]);
    jest.mocked(setActiveCustomSkill).mockResolvedValue();
    jest.mocked(deleteCustomSkill).mockResolvedValue([]);
  });

  it('renders the create form and the empty state', async () => {
    await render(<SkillsScreen />);

    expect(screen.getByText('Custom Skills')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Skill name')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('What should this skill do?')).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.getByText('এখনো কোনো Custom Skill তৈরি করা হয়নি।')).toBeOnTheScreen(),
    );
  });

  it('rejects an incomplete skill without writing storage', async () => {
    await render(<SkillsScreen />);

    await fireEvent.press(screen.getByText('Save custom skill'));

    await waitFor(() =>
      expect(
        screen.getByText('Name, description, and instructions are required.'),
      ).toBeOnTheScreen(),
    );
    expect(saveCustomSkill).not.toHaveBeenCalled();
  });

  it('saves a complete skill and clears the form', async () => {
    await render(<SkillsScreen />);

    await fireEvent.changeText(screen.getByPlaceholderText('Skill name'), 'Daily planner');
    await fireEvent.changeText(
      screen.getByPlaceholderText('What should this skill do?'),
      'Plan my day',
    );
    await fireEvent.changeText(
      screen.getByPlaceholderText('Write the skill instructions (max 4,000 characters)'),
      'List three priorities.',
    );
    await fireEvent.press(screen.getByText('Save custom skill'));

    await waitFor(() => expect(screen.getByText('Daily planner')).toBeOnTheScreen());
    expect(saveCustomSkill).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Daily planner',
        description: 'Plan my day',
        instructions: 'List three priorities.',
        tools: ['calculator', 'web_research'],
      }),
    );
    expect(screen.getByPlaceholderText('Skill name').props.value).toBe('');
  });

  it('adds a tool hint to the saved skill', async () => {
    await render(<SkillsScreen />);

    await fireEvent.press(screen.getByText('Date & time'));
    await fireEvent.changeText(screen.getByPlaceholderText('Skill name'), 'Time helper');
    await fireEvent.changeText(
      screen.getByPlaceholderText('What should this skill do?'),
      'Answer date questions',
    );
    await fireEvent.changeText(
      screen.getByPlaceholderText('Write the skill instructions (max 4,000 characters)'),
      'Use the current date.',
    );
    await fireEvent.press(screen.getByText('Save custom skill'));

    await waitFor(() => expect(saveCustomSkill).toHaveBeenCalled());
    expect(saveCustomSkill).toHaveBeenCalledWith(
      expect.objectContaining({
        tools: expect.arrayContaining(['current_datetime']),
      }),
    );
  });

  it('activates and deletes a saved skill', async () => {
    jest.mocked(loadCustomSkills).mockResolvedValue([savedSkill]);
    jest.mocked(getActiveCustomSkillId).mockResolvedValue(null);

    await render(<SkillsScreen />);

    await waitFor(() => expect(screen.getByText('Daily planner')).toBeOnTheScreen());
    await fireEvent.press(screen.getByText('Activate'));
    await waitFor(() => expect(setActiveCustomSkill).toHaveBeenCalledWith('custom-1'));
    await waitFor(() => expect(screen.getByText('Active')).toBeOnTheScreen());

    await fireEvent.press(screen.getByText('Delete'));
    await waitFor(() => expect(deleteCustomSkill).toHaveBeenCalledWith('custom-1'));
    await waitFor(() => expect(screen.queryByText('Daily planner')).not.toBeOnTheScreen());
  });
});
