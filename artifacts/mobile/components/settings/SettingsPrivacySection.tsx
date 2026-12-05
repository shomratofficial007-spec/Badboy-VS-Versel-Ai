import { Feather } from '@expo/vector-icons';
import { Alert, Platform, Pressable, Text, TextInput, View } from 'react-native';

import type { AssistantSettings } from '@/lib/assistant/types';
import { SettingSwitch } from './SettingSwitch';

type Props = {
  colors: any;
  styles: any;
  sectionCard: any;
  settings: AssistantSettings;
  updateSettings: (update: Partial<AssistantSettings>) => void;
  recordSettingsSection: (key: string) => (event: any) => void;
  personalityDraft: string;
  setPersonalityDraft: (value: string) => void;
};

export function SettingsPrivacySection({ colors, styles, sectionCard, settings, updateSettings, recordSettingsSection, personalityDraft, setPersonalityDraft }: Props) {
  return (
    <>
      <Text onLayout={recordSettingsSection('privacy')} style={[styles.eyebrow, { color: colors.primary }]}>PRIVACY &amp; PERSONALIZATION</Text>
      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="wifi" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>AI ও গোপনীয়তা</Text>
        </View>
        <SettingSwitch
          colors={colors}
          title="অনলাইন AI"
          subtitle={settings.onlineAI ? 'বর্তমান বার্তার সঙ্গে শেষ ৮টি chat message, প্রাসঙ্গিক Cloudflare Project Memory এবং সক্রিয় skill context নির্বাচিত AI provider/Worker-এ পাঠানো হতে পারে। Private Device Memory নোট পাঠানো হয় না।' : 'Online AI request বন্ধ; chat message AI provider/Worker-এ পাঠানো হচ্ছে না।'}
          value={settings.onlineAI}
          onValueChange={(value) => updateSettings({ onlineAI: value })}
        />
        <Text style={[styles.smallNote, { color: colors.mutedForeground, marginTop: 8 }]}>
          {Platform.OS === 'web'
            ? 'Chat history browser storage-এ থাকে; app এটি encrypt করে না। Password বা API key chat-এ লিখো না।'
            : 'Chat history এই app-এর private AsyncStorage-এ থাকে, SecureStore encryption নয়। Password বা API key chat-এ লিখো না; প্রয়োজন হলে Clear Chat ব্যবহার করো।'}
        </Text>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <Text style={[styles.label, { color: colors.foreground }]}>Assistant personality</Text>
        <TextInput
          value={personalityDraft}
          onChangeText={setPersonalityDraft}
          placeholder="কেমনভাবে উত্তর দেবে?"
          placeholderTextColor={colors.mutedForeground}
          multiline
          maxLength={1000}
          style={[styles.personalityInput, { color: colors.foreground, borderColor: colors.input }]}
          accessibilityLabel="Assistant-এর ব্যক্তিত্ব"
        />
        <Pressable
          onPress={() => {
            updateSettings({ personality: personalityDraft.trim() || 'Warm, clear, and practical.' });
            Alert.alert('সংরক্ষিত', 'আপনার assistant personality এই ফোনে সংরক্ষণ করা হয়েছে।');
          }}
          style={[styles.secondaryButton, { backgroundColor: colors.secondary }]}
        >
          <Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>ব্যক্তিত্ব সংরক্ষণ</Text>
        </Pressable>
      </View>

      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="refresh-cw" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Auto-Improve</Text>
        </View>
        <SettingSwitch
          colors={colors}
          title="পরামর্শ দেখান"
          subtitle="শুধু বর্তমান বার্তার ভিত্তিতে পরামর্শ দেবে। আপনার অনুমতি ছাড়া personality বদলাবে না।"
          value={settings.autoImprove}
          onValueChange={(value) => updateSettings({ autoImprove: value })}
        />
      </View>
    </>
  );
}
