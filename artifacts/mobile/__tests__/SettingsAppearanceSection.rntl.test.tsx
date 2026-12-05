import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SettingsAppearanceSection } from '@/components/settings/SettingsAppearanceSection';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  primary: '#00d9ff',
  foreground: '#fff',
  mutedForeground: '#aaa',
  border: '#333',
  background: '#000',
};
const styles = {};
const sectionCard = {};

describe('SettingsAppearanceSection', () => {
  it('renders every theme and forwards the selected theme', async () => {
    const updateSettings = jest.fn();
    const view = await render(
      <SettingsAppearanceSection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        settings={{ theme: 'badboy' } as never}
        updateSettings={updateSettings}
        recordSettingsSection={() => jest.fn()}
      />,
    );

    expect(view.getByText('APPEARANCE')).toBeOnTheScreen();
    expect(view.getByText('Badboy Neon Blue')).toBeOnTheScreen();
    expect(view.getByText('Ocean Blue')).toBeOnTheScreen();
    expect(view.getByText('Light')).toBeOnTheScreen();

    await fireEvent.press(view.getByText('Ocean Blue'));
    expect(updateSettings).toHaveBeenCalledWith({ theme: 'ocean' });

    await fireEvent.press(view.getByText('Light'));
    expect(updateSettings).toHaveBeenCalledWith({ theme: 'light' });
  });
});
