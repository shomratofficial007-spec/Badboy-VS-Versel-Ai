import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

import WorkflowsScreen from '@/app/(tabs)/workflows';
import {
  getIntegrationStatus,
  type AssistantIntegrationStatus,
} from '@/lib/assistant/api';
import { executePersonalWorkflow } from '@/lib/assistant/workflowEngine';
import type { PersonalWorkflow } from '@/lib/assistant/workflowBuilder';
import {
  deletePersonalWorkflow,
  loadPersonalWorkflows,
  savePersonalWorkflow,
} from '@/lib/assistant/workflowStorage';

import { AssistantMockProvider } from './helpers/assistantContextMock';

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

jest.mock('@/context/AssistantContext', () => require('./helpers/assistantContextMock'));

jest.mock('@/lib/assistant/api', () => ({
  getIntegrationStatus: jest.fn(),
  getCalendarEvents: jest.fn(async () => []),
  getDiscordMessages: jest.fn(async () => []),
  getHomeAssistantStates: jest.fn(async () => []),
  getSlackMessages: jest.fn(async () => []),
  searchWebResearch: jest.fn(async () => ({ summary: 'research result' })),
  streamReply: jest.fn(async () => {}),
}));

jest.mock('@/lib/assistant/workflowStorage', () => ({
  loadPersonalWorkflows: jest.fn(),
  savePersonalWorkflow: jest.fn(),
  deletePersonalWorkflow: jest.fn(),
}));

jest.mock('@/lib/assistant/workflowEngine', () => ({
  executePersonalWorkflow: jest.fn(),
}));

jest.mock('@/lib/assistant/deviceControl', () => ({
  openCalendarDraft: jest.fn(async () => true),
  scheduleLocalReminder: jest.fn(async () => ({ scheduled: true })),
}));

jest.mock('@/lib/assistant/telegram', () => ({
  sendTelegramMessage: jest.fn(async () => {}),
}));

const integrationStatus: AssistantIntegrationStatus = {
  research: { configured: true, mode: 'ready' },
  homeAssistant: { configured: false, mode: 'unconfigured' },
  slack: { configured: false, mode: 'unconfigured' },
  discord: { configured: false, mode: 'unconfigured' },
  googleCalendar: { configured: false, mode: 'unconfigured' },
  telegram: { configured: false, mode: 'unconfigured' },
  writesRequireOwnerApproval: true,
  providerSecretsStayServerSide: true,
};

const readOnlyWorkflow: PersonalWorkflow = {
  id: 'workflow-1',
  name: 'Daily research',
  enabled: true,
  trigger: 'manual',
  steps: [{ id: 'step-1', action: 'research.search', input: { query: 'AI news' } }],
};

const sideEffectWorkflow: PersonalWorkflow = {
  id: 'workflow-2',
  name: 'Send update',
  enabled: true,
  trigger: 'manual',
  steps: [{ id: 'step-2', action: 'telegram.send', input: { text: 'hello' } }],
};

describe('WorkflowsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadPersonalWorkflows).mockResolvedValue([]);
    jest.mocked(savePersonalWorkflow).mockResolvedValue([readOnlyWorkflow]);
    jest.mocked(deletePersonalWorkflow).mockResolvedValue([]);
    jest.mocked(executePersonalWorkflow).mockResolvedValue({
      status: 'completed',
      results: [],
    } as never);
    jest
      .mocked(getIntegrationStatus)
      .mockResolvedValue(integrationStatus);
  });

  it('renders the builder and the empty workflow state', async () => {
    await render(
      <AssistantMockProvider>
        <WorkflowsScreen />
      </AssistantMockProvider>,
    );

    expect(screen.getByText('Workflow Builder')).toBeOnTheScreen();
    expect(screen.getByLabelText('Workflow name')).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.getByText('এখনো কোনো workflow তৈরি হয়নি। উপরের form দিয়ে শুরু করুন।')).toBeOnTheScreen(),
    );
  });

  it('adds a step and saves a workflow', async () => {
    await render(
      <AssistantMockProvider>
        <WorkflowsScreen />
      </AssistantMockProvider>,
    );

    await fireEvent.changeText(screen.getByLabelText('Workflow name'), 'Daily research');
    await fireEvent.changeText(screen.getByLabelText('Workflow step input'), 'AI news');
    await fireEvent.press(screen.getByText('Add step (0/8)'));

    expect(screen.getByText('Step 1 · research.search')).toBeOnTheScreen();
    expect(screen.getByText('AI news')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Save workflow (1 steps)'));

    await waitFor(() =>
      expect(savePersonalWorkflow).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Daily research',
          trigger: 'manual',
          steps: [expect.objectContaining({ action: 'research.search' })],
        }),
      ),
    );
    await waitFor(() => expect(screen.getByText('Daily research')).toBeOnTheScreen());
  });

  it('runs a read-only workflow and shows the result', async () => {
    jest.mocked(loadPersonalWorkflows).mockResolvedValue([readOnlyWorkflow]);

    await render(
      <AssistantMockProvider>
        <WorkflowsScreen />
      </AssistantMockProvider>,
    );

    await waitFor(() => expect(screen.getByText('Daily research')).toBeOnTheScreen());
    await fireEvent.press(screen.getByText('Run manually'));

    await waitFor(() => expect(executePersonalWorkflow).toHaveBeenCalled());
    expect(executePersonalWorkflow).toHaveBeenCalledWith(
      readOnlyWorkflow,
      expect.objectContaining({
        'research.search': expect.any(Function),
      }),
      { approvedStepIds: [] },
    );
    await waitFor(() =>
      expect(screen.getByText('সর্বশেষ Run Result')).toBeOnTheScreen(),
    );
  });

  it('requires owner approval before running a side-effecting workflow', async () => {
    jest.mocked(loadPersonalWorkflows).mockResolvedValue([sideEffectWorkflow]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(((
      _title: string,
      _message?: string,
      buttons?: Array<{ text?: string; onPress?: () => void }>,
    ) => {
      buttons?.find((button) => button.text === 'অনুমতি দিয়ে চালান')?.onPress?.();
    }) as never);

    await render(
      <AssistantMockProvider>
        <WorkflowsScreen />
      </AssistantMockProvider>,
    );

    await waitFor(() => expect(screen.getByText('Send update')).toBeOnTheScreen());
    await fireEvent.press(screen.getByText('Run manually'));

    expect(alertSpy).toHaveBeenCalledWith(
      'Owner approval required',
      expect.any(String),
      expect.any(Array),
    );
    await waitFor(() =>
      expect(executePersonalWorkflow).toHaveBeenCalledWith(
        sideEffectWorkflow,
        expect.any(Object),
        { approvedStepIds: ['step-2'] },
      ),
    );
  });

  it('deletes a workflow only after confirmation', async () => {
    jest.mocked(loadPersonalWorkflows).mockResolvedValue([readOnlyWorkflow]);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(((
      _title: string,
      _message?: string,
      buttons?: Array<{ text?: string; onPress?: () => void }>,
    ) => {
      buttons?.find((button) => button.text === 'মুছুন')?.onPress?.();
    }) as never);

    await render(
      <AssistantMockProvider>
        <WorkflowsScreen />
      </AssistantMockProvider>,
    );

    await waitFor(() => expect(screen.getByText('Daily research')).toBeOnTheScreen());
    await fireEvent.press(screen.getByLabelText('Daily research delete'));

    expect(alertSpy).toHaveBeenCalled();
    await waitFor(() => expect(deletePersonalWorkflow).toHaveBeenCalledWith('workflow-1'));
    await waitFor(() => expect(screen.queryByText('Daily research')).not.toBeOnTheScreen());
  });
});
