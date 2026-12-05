import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

import { SettingsAccountSection } from '@/components/settings/SettingsAccountSection';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  primary: '#00d9ff',
  foreground: '#fff',
  mutedForeground: '#aaa',
  border: '#333',
  destructive: '#f44',
};
const styles = {};
const sectionCard = {};

describe('SettingsAccountSection', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('forwards account entry points and destructive actions', async () => {
    const callbacks = {
      onOpenOwnerPanel: jest.fn(),
      onRequestOwnerReauthentication: jest.fn(),
      onOpenLoginSecurity: jest.fn(),
      onClearChat: jest.fn(),
      onSignOut: jest.fn(),
    };
    const view = await render(
      <SettingsAccountSection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        recordSettingsSection={() => jest.fn()}
        {...callbacks}
      />,
    );

    expect(view.getByText('ACCOUNT & ACCESS')).toBeOnTheScreen();
    expect(view.getByText('Owner Panel')).toBeOnTheScreen();

    await fireEvent.press(view.getByLabelText('Open Owner Panel'));
    await fireEvent.press(view.getByLabelText('Token Management'));
    await fireEvent.press(view.getByLabelText('Login Security'));
    expect(callbacks.onOpenOwnerPanel).toHaveBeenCalledTimes(1);
    expect(callbacks.onRequestOwnerReauthentication).toHaveBeenCalledTimes(1);
    expect(callbacks.onOpenLoginSecurity).toHaveBeenCalledTimes(1);

    await fireEvent.press(view.getByText('চ্যাট ইতিহাস মুছুন'));
    const clearButtons = jest.mocked(Alert.alert).mock.calls[0][2];
    clearButtons?.[1]?.onPress?.();
    expect(callbacks.onClearChat).toHaveBeenCalledTimes(1);

    await fireEvent.press(view.getByText('Owner Sign Out'));
    const signOutButtons = jest.mocked(Alert.alert).mock.calls[1][2];
    signOutButtons?.[1]?.onPress?.();
    expect(callbacks.onSignOut).toHaveBeenCalledTimes(1);
  });
});
