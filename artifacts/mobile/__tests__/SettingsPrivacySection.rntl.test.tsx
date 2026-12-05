import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

import { SettingsPrivacySection } from '@/components/settings/SettingsPrivacySection';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = {
  primary: '#00d9ff',
  foreground: '#fff',
  mutedForeground: '#aaa',
  border: '#333',
  input: '#444',
  secondary: '#222',
  secondaryForeground: '#fff',
};
const styles = {};
const sectionCard = {};

describe('SettingsPrivacySection', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('renders privacy copy and forwards online AI, auto-improve and personality changes', async () => {
    const updateSettings = jest.fn();
    const setPersonalityDraft = jest.fn();
    const view = await render(
      <SettingsPrivacySection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        settings={{ onlineAI: true, autoImprove: false } as never}
        updateSettings={updateSettings}
        recordSettingsSection={() => jest.fn()}
        personalityDraft="  নতুন ব্যক্তিত্ব  "
        setPersonalityDraft={setPersonalityDraft}
      />,
    );

    expect(view.getByText('PRIVACY & PERSONALIZATION')).toBeOnTheScreen();
    expect(view.getByText('AI ও গোপনীয়তা')).toBeOnTheScreen();

    await fireEvent(view.getByLabelText('অনলাইন AI'), 'valueChange', false);
    expect(updateSettings).toHaveBeenCalledWith({ onlineAI: false });

    await fireEvent(view.getByLabelText('পরামর্শ দেখান'), 'valueChange', true);
    expect(updateSettings).toHaveBeenCalledWith({ autoImprove: true });

    await fireEvent.changeText(view.getByLabelText('Assistant-এর ব্যক্তিত্ব'), 'নতুন কথা');
    expect(setPersonalityDraft).toHaveBeenCalledWith('নতুন কথা');

    await fireEvent.press(view.getByText('ব্যক্তিত্ব সংরক্ষণ'));
    expect(updateSettings).toHaveBeenCalledWith({ personality: 'নতুন ব্যক্তিত্ব' });
    expect(Alert.alert).toHaveBeenCalledWith('সংরক্ষিত', 'আপনার assistant personality এই ফোনে সংরক্ষণ করা হয়েছে।');
  });

  it('uses the safe personality fallback for whitespace-only drafts', async () => {
    const updateSettings = jest.fn();
    const view = await render(
      <SettingsPrivacySection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        settings={{ onlineAI: false, autoImprove: true } as never}
        updateSettings={updateSettings}
        recordSettingsSection={() => jest.fn()}
        personalityDraft="   "
        setPersonalityDraft={jest.fn()}
      />,
    );

    expect(view.getByText('Online AI request বন্ধ; chat message AI provider/Worker-এ পাঠানো হচ্ছে না।')).toBeOnTheScreen();

    await fireEvent.press(view.getByText('ব্যক্তিত্ব সংরক্ষণ'));
    expect(updateSettings).toHaveBeenCalledWith({ personality: 'Warm, clear, and practical.' });
  });
});
