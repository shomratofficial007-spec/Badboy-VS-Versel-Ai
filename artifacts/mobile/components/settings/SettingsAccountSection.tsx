import { Feather } from '@expo/vector-icons';
import { Alert, Pressable, Text, View } from 'react-native';

type Props = {
  colors: any;
  styles: any;
  sectionCard: any;
  recordSettingsSection: (key: string) => (event: any) => void;
  onOpenOwnerPanel: () => void;
  onRequestOwnerReauthentication: () => void;
  onOpenLoginSecurity: () => void;
  onClearChat: () => void;
  onSignOut: () => void;
};

export function SettingsAccountSection({
  colors,
  styles,
  sectionCard,
  recordSettingsSection,
  onOpenOwnerPanel,
  onRequestOwnerReauthentication,
  onOpenLoginSecurity,
  onClearChat,
  onSignOut,
}: Props) {
  return (
    <>
      <Text onLayout={recordSettingsSection('account')} style={[styles.eyebrow, { color: colors.primary }]}>ACCOUNT &amp; ACCESS</Text>
      <View style={[styles.section, sectionCard]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open Owner Panel" onPress={onOpenOwnerPanel} style={styles.sectionTitleRow}>
          <Feather name="user" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground, flex: 1 }]}>Owner Panel</Text>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>Manage owner features & access</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Token Management" onPress={onRequestOwnerReauthentication} style={[styles.accountInfoRow, { borderColor: colors.border }]}>
          <Feather name="key" size={19} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>Token Management</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>Replace the owner token through verified Owner Login</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Login Security" onPress={onOpenLoginSecurity} style={[styles.accountInfoRow, { borderColor: colors.border }]}>
          <Feather name="lock" size={19} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>Login Security</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>Owner login is mandatory and cannot be disabled</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>
      <Pressable
        onPress={() => Alert.alert('চ্যাট ইতিহাস মুছবেন?', 'এই ফোনে সংরক্ষিত সব chat history মুছে যাবে।', [
          { text: 'বাতিল', style: 'cancel' },
          { text: 'মুছুন', style: 'destructive', onPress: onClearChat },
        ])}
        style={[styles.dangerButton, { borderColor: colors.border }]}
      >
        <Feather name="trash-2" size={16} color={colors.destructive} />
        <Text style={{ color: colors.destructive, fontWeight: '700' }}>চ্যাট ইতিহাস মুছুন</Text>
      </Pressable>

      <Pressable
        onPress={() => Alert.alert('Owner Login থেকে বের হবেন?', 'আবার Badboy ব্যবহার করতে Owner Token দিতে হবে। ফোনের Chat History ও Memory মুছবে না।', [
          { text: 'বাতিল', style: 'cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: onSignOut },
        ])}
        style={[styles.dangerButton, { borderColor: colors.border }]}
      >
        <Feather name="log-out" size={16} color={colors.destructive} />
        <Text style={{ color: colors.destructive, fontWeight: '700' }}>Owner Sign Out</Text>
      </Pressable>
    </>
  );
}
