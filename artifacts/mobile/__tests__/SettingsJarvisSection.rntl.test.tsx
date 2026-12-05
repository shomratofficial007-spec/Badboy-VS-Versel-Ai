import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SettingsJarvisSection } from '@/components/settings/SettingsJarvisSection';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  primary: '#00d9ff',
  foreground: '#fff',
  mutedForeground: '#aaa',
  border: '#333',
  secondary: '#222',
  secondaryForeground: '#fff',
};
const styles = {};
const sectionCard = {};

describe('SettingsJarvisSection', () => {
  it('forwards bubble and screen-awareness actions for enabled state', async () => {
    const onStartBubble = jest.fn();
    const onStopBubble = jest.fn();
    const onConfigureScreenAwareness = jest.fn();
    const view = await render(
      <SettingsJarvisSection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        settings={{ floatingAssistantEnabled: true } as never}
        screenAwarenessEnabled
        recordSettingsSection={() => jest.fn()}
        onStartBubble={onStartBubble}
        onStopBubble={onStopBubble}
        onConfigureScreenAwareness={onConfigureScreenAwareness}
      />,
    );

    expect(view.getByText('Screen Awareness · Enabled')).toBeOnTheScreen();
    expect(view.getByText(/Floating bubble: On/)).toBeOnTheScreen();

    await fireEvent.press(view.getByText('Start Bubble'));
    await fireEvent.press(view.getByText('Stop Bubble'));
    await fireEvent.press(view.getByText('Configure Screen Awareness'));
    expect(onStartBubble).toHaveBeenCalledTimes(1);
    expect(onStopBubble).toHaveBeenCalledTimes(1);
    expect(onConfigureScreenAwareness).toHaveBeenCalledTimes(1);
  });

  it('renders disabled screen awareness and floating bubble state', async () => {
    const view = await render(
      <SettingsJarvisSection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        settings={{ floatingAssistantEnabled: false } as never}
        screenAwarenessEnabled={false}
        recordSettingsSection={() => jest.fn()}
        onStartBubble={jest.fn()}
        onStopBubble={jest.fn()}
        onConfigureScreenAwareness={jest.fn()}
      />,
    );

    expect(view.getByText('Screen Awareness · Not enabled')).toBeOnTheScreen();
    expect(view.getByText(/Floating bubble: Off/)).toBeOnTheScreen();
  });
});
