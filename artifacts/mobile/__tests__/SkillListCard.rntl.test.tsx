import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { SkillListCard } from '@/components/skills/SkillListCard';
import type { SkillDefinition } from '@/lib/assistant/skillRegistry';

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

const savedSkill: SkillDefinition = {
  id: 'custom-1',
  name: 'Daily planner',
  description: 'Plan my day',
  instructions: 'List three priorities.',
  tools: ['calculator', 'web_research'],
};

const baseProps = {
  colors,
  skills: [savedSkill],
  activeSkillId: null as string | null,
  loading: false,
  busy: false,
  onToggleActive: jest.fn(),
  onDelete: jest.fn(),
};

describe('SkillListCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the saved skill and its tool labels', async () => {
    await render(<SkillListCard {...baseProps} />);

    expect(screen.getByText('Saved skills (1)')).toBeOnTheScreen();
    expect(screen.getByText('Daily planner')).toBeOnTheScreen();
    expect(screen.getByText('Plan my day')).toBeOnTheScreen();
    expect(screen.getByText('Tools: Calculator, Web research')).toBeOnTheScreen();
  });

  it('shows the empty state when nothing is saved', async () => {
    await render(<SkillListCard {...baseProps} skills={[]} />);

    expect(screen.getByText('Saved skills (0)')).toBeOnTheScreen();
    expect(screen.getByText('এখনো কোনো Custom Skill তৈরি করা হয়নি।')).toBeOnTheScreen();
  });

  it('activates and deletes a saved skill', async () => {
    await render(<SkillListCard {...baseProps} />);

    await fireEvent.press(screen.getByText('Activate'));
    await fireEvent.press(screen.getByText('Delete'));

    expect(baseProps.onToggleActive).toHaveBeenCalledWith(savedSkill);
    expect(baseProps.onDelete).toHaveBeenCalledWith(savedSkill);
  });

  it('shows the active state and disables actions while busy', async () => {
    const { rerender } = await render(<SkillListCard {...baseProps} activeSkillId="custom-1" />);
    expect(screen.getByRole('button', { name: 'Active' })).toBeOnTheScreen();

    await rerender(<SkillListCard {...baseProps} activeSkillId="custom-1" busy />);
    expect(screen.getByRole('button', { name: 'Active' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });
});
