import { Feather } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import type { AssistantSettings } from '@/lib/assistant/types';
import { SettingSwitch } from './SettingSwitch';

type Props = {
  colors: any;
  styles: any;
  sectionCard: any;
  settings: AssistantSettings;
  updateSettings: (update: Partial<AssistantSettings>) => void;
  recordSettingsSection: (key: string) => (event: any) => void;
  roadmapItems: ReadonlyArray<readonly [keyof AssistantSettings['roadmap'], string, string]>;
  openExternalLink: (url: string) => void;
};

export function SettingsManagementSection({ colors, styles, sectionCard, settings, updateSettings, recordSettingsSection, roadmapItems, openExternalLink }: Props) {
  const visibleRoadmapItems = roadmapItems.filter(([key]) => key !== 'localMemoryControls');

  return (
    <>
      <Text onLayout={recordSettingsSection('management')} style={[styles.eyebrow, { color: colors.primary }]}>APP MANAGEMENT</Text>
      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="layers" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Future Development Roadmap</Text>
        </View>
        <Text style={[styles.body, { color: colors.mutedForeground, marginBottom: 10 }]}>
          এগুলো ভবিষ্যৎ উন্নয়নের জন্য তোমার পছন্দ সংরক্ষণ করবে। সংশ্লিষ্ট ফিচার তৈরি ও সংযুক্ত না হওয়া পর্যন্ত সুইচ অন করলেই ফিচার চালু হবে না।
        </Text>
        {visibleRoadmapItems.map(([key, title, subtitle]) => (
          <SettingSwitch
            key={key}
            colors={colors}
            title={title}
            subtitle={subtitle}
            value={settings.roadmap[key]}
            onValueChange={(value) => updateSettings({ roadmap: { ...settings.roadmap, [key]: value } })}
          />
        ))}
      </View>

      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="refresh-cw" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>App Updates</Text>
        </View>
        <Text style={[styles.body, { color: colors.mutedForeground, marginBottom: 4 }]}>
          নতুন APK, patch note ও release তথ্য এই ফোনে থাকবে না; এগুলো শুধু Badboy-এর অফিসিয়াল GitHub release পেজ থেকে পাওয়া যাবে।
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Open Badboy Releases" onPress={() => openExternalLink('https://github.com/shomratofficial007-spec/Badboy-VS-Versel-Ai/releases')} style={[styles.accountInfoRow, { borderColor: colors.border }]}> 
          <Feather name="github" size={19} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>GitHub Releases</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>অফিসিয়াল Badboy AI releases খুলুন</Text>
          </View>
          <Feather name="external-link" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </>
  );
}
