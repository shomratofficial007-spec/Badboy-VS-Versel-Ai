import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { WorkflowList } from '@/components/workflows/WorkflowList';
import type { PersonalWorkflow } from '@/lib/assistant/workflowBuilder';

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

const workflow: PersonalWorkflow = {
  id: 'workflow-1',
  name: 'Daily research',
  enabled: true,
  trigger: 'manual',
  steps: [{ id: 'step-1', action: 'research.search', input: { query: 'AI news' } }],
};

const baseProps = {
  colors,
  workflows: [workflow],
  busyId: null as string | null,
  onRun: jest.fn(),
  onDelete: jest.fn(),
};

describe('WorkflowList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders a saved workflow and its steps', async () => {
    await render(<WorkflowList {...baseProps} />);

    expect(screen.getByText('Daily research')).toBeOnTheScreen();
    expect(screen.getByText('manual · 1 step(s)')).toBeOnTheScreen();
    expect(screen.getByText('research.search')).toBeOnTheScreen();
  });

  it('runs and deletes a workflow', async () => {
    await render(<WorkflowList {...baseProps} />);

    await fireEvent.press(screen.getByText('Run manually'));
    await fireEvent.press(screen.getByLabelText('Daily research delete'));

    expect(baseProps.onRun).toHaveBeenCalledWith(workflow);
    expect(baseProps.onDelete).toHaveBeenCalledWith(workflow);
  });

  it('shows the empty state and the running state', async () => {
    const { rerender } = await render(<WorkflowList {...baseProps} workflows={[]} />);
    expect(
      screen.getByText('এখনো কোনো workflow তৈরি হয়নি। উপরের form দিয়ে শুরু করুন।'),
    ).toBeOnTheScreen();

    await rerender(<WorkflowList {...baseProps} busyId="workflow-1" />);
    expect(screen.getByText('চলছে…')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'চলছে…' })).toBeDisabled();
  });
});
