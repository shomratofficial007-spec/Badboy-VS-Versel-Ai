import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SettingsColors } from './settingsTheme';

interface SettingsHeaderProps {
  colors: SettingsColors;
  onBack: () => void;
}

/** Back button, crown mark and screen title for the Settings screen. */
export function SettingsHeader({ colors, onBack }: SettingsHeaderProps) {
  return (
    <View style={styles.settingsHeading}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back to chat"
        style={[styles.backButton, { borderColor: colors.border, backgroundColor: colors.card }]}
      >
        <Feather name="arrow-left" size={21} color={colors.foreground} />
      </Pressable>
      <View style={[styles.crownMark, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Feather name="award" size={18} color={colors.primary} />
      </View>
      <View style={styles.brandCopy}>
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Customize your Badboy AI experience</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  settingsHeading: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 0, marginBottom: 2 },
  backButton: { width: 36, height: 36, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  crownMark: { width: 36, height: 36, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  brandCopy: { flex: 1, gap: 3 },
  title: { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
  subtitle: { fontSize: 12, lineHeight: 16, marginTop: 1 },
});
