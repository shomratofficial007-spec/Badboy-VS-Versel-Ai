import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { WorkflowBuilderCard } from '@/components/workflows/WorkflowBuilderCard';
import type { WorkflowStep } from '@/lib/assistant/workflowBuilder';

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

const step: WorkflowStep = {
  id: 'step-1',
  action: 'research.search',
  input: { query: 'AI news' },
};

const baseProps = {
  colors,
  name: '',
  onChangeName: jest.fn(),
  stepAction: 'research.search' as const,
  onChangeStepAction: jest.fn(),
  stepInput: '',
  onChangeStepInput: jest.fn(),
  reminderAt: '',
  onChangeReminderAt: jest.fn(),
  calendarStart: '',
  onChangeCalendarStart: jest.fn(),
  calendarEnd: '',
  onChangeCalendarEnd: jest.fn(),
  draftSteps: [] as WorkflowStep[],
  onAddStep: jest.fn(),
  onRemoveStep: jest.fn(),
  onSave: jest.fn(),
  loading: false,
};

describe('WorkflowBuilderCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the builder and forwards text changes', async () => {
    await render(<WorkflowBuilderCard {...baseProps} />);

    await fireEvent.changeText(screen.getByLabelText('Workflow name'), 'Daily research');
    await fireEvent.changeText(screen.getByLabelText('Workflow step input'), 'AI news');

    expect(baseProps.onChangeName).toHaveBeenCalledWith('Daily research');
    expect(baseProps.onChangeStepInput).toHaveBeenCalledWith('AI news');
  });

  it('selects an action and shows its date fields', async () => {
    const { rerender } = await render(<WorkflowBuilderCard {...baseProps} />);
    await fireEvent.press(screen.getByText('Reminder'));
    expect(baseProps.onChangeStepAction).toHaveBeenCalledWith('reminder.create');

    await rerender(<WorkflowBuilderCard {...baseProps} stepAction="reminder.create" />);
    expect(screen.getByLabelText('Reminder date and time')).toBeOnTheScreen();

    await rerender(<WorkflowBuilderCard {...baseProps} stepAction="calendar.create" />);
    expect(screen.getByLabelText('Calendar event start')).toBeOnTheScreen();
    expect(screen.getByLabelText('Calendar event end')).toBeOnTheScreen();
  });

  it('adds and removes draft steps', async () => {
    const { rerender } = await render(
      <WorkflowBuilderCard {...baseProps} stepInput="AI news" />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Add step (0/8)' }));
    expect(baseProps.onAddStep).toHaveBeenCalledTimes(1);

    await rerender(<WorkflowBuilderCard {...baseProps} draftSteps={[step]} />);
    expect(screen.getByText('Step 1 · research.search')).toBeOnTheScreen();
    expect(screen.getByText('AI news')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Remove step 1'));
    expect(baseProps.onRemoveStep).toHaveBeenCalledWith(step);
  });

  it('enables save only with a name and a step', async () => {
    const { rerender } = await render(<WorkflowBuilderCard {...baseProps} />);
    expect(screen.getByRole('button', { name: 'Save workflow (0 steps)' })).toBeDisabled();

    await rerender(
      <WorkflowBuilderCard {...baseProps} name="Daily research" draftSteps={[step]} />,
    );
    const save = screen.getByRole('button', { name: 'Save workflow (1 steps)' });
    expect(save).not.toBeDisabled();
    await fireEvent.press(save);
    expect(baseProps.onSave).toHaveBeenCalledTimes(1);
  });
});
