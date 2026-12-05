import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SettingsManagementSection } from '@/components/settings/SettingsManagementSection';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = { primary: '#00d9ff', foreground: '#fff', mutedForeground: '#aaa', border: '#333', card: '#111', secondary: '#222', primaryForeground: '#000', background: '#000', input: '#444' };
const styles = { eyebrow: {}, section: {}, sectionTitleRow: {}, sectionTitle: {}, body: {}, accountInfoRow: {}, label: {} };

describe('SettingsManagementSection', () => {
  it('renders roadmap switches and opens release link', async () => {
    const updateSettings = jest.fn();
    const openExternalLink = jest.fn();
    const view = await render(
      <SettingsManagementSection
        colors={colors}
        styles={styles}
        sectionCard={{}}
        settings={{ roadmap: { webDevelopment: false, appDevelopment: false, selfDevelopment: false, autonomousAgent: false, projectBrain: false, autoQA: false, pluginMarketplace: false, providerManager: false, automationHub: false, releaseRecovery: false, integrations: false, localMemoryControls: true } } as any}
        updateSettings={updateSettings}
        recordSettingsSection={() => () => {}}
        roadmapItems={[['webDevelopment', 'Web Development', 'desc']] as any}
        openExternalLink={openExternalLink}
      />,
    );

    expect(view.getByText('Future Development Roadmap')).toBeOnTheScreen();
    await fireEvent(view.getByLabelText('Web Development'), 'valueChange', true);
    expect(updateSettings).toHaveBeenCalled();
    await fireEvent.press(view.getByLabelText('Open Badboy Releases'));
    expect(openExternalLink).toHaveBeenCalledWith('https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/releases');
  });
});
