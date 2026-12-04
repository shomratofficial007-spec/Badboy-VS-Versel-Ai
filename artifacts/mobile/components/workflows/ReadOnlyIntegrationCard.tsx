import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { WorkflowColors } from './workflowTheme';

export interface IntegrationRow {
  key: string;
  title: string;
  body: string;
}

interface ReadOnlyIntegrationInput {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  maxLength?: number;
  autoCapitalize?: ComponentProps<typeof TextInput>['autoCapitalize'];
  keyboardType?: ComponentProps<typeof TextInput>['keyboardType'];
}

interface ReadOnlyIntegrationCardProps {
  colors: WorkflowColors;
  title: string;
  icon: ComponentProps<typeof Feather>['name'];
  buttonLabel: string;
  busyLabel: string;
  busy: boolean;
  disabled: boolean;
  onLoad: () => void;
  input?: ReadOnlyIntegrationInput;
  rows: IntegrationRow[];
  note: string;
}

/** Shared card for the read-only integration panels (Home Assistant, Slack, Calendar, Discord). */
export function ReadOnlyIntegrationCard({
  colors,
  title,
  icon,
  buttonLabel,
  busyLabel,
  busy,
  disabled,
  onLoad,
  input,
  rows,
  note,
}: ReadOnlyIntegrationCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {input ? (
        <TextInput
          value={input.value}
          onChangeText={input.onChangeText}
          maxLength={input.maxLength}
          autoCapitalize={input.autoCapitalize}
          keyboardType={input.keyboardType}
          placeholder={input.placeholder}
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel={input.accessibilityLabel}
          style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={onLoad}
        disabled={disabled}
        style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: disabled ? 0.5 : 1 }]}
      >
        {busy ? <ActivityIndicator color={colors.primaryForeground} /> : <Feather name={icon} size={16} color={colors.primaryForeground} />}
        <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>{busy ? busyLabel : buttonLabel}</Text>
      </Pressable>
      {rows.map((row) => (
        <View key={row.key} style={[styles.row, { borderTopColor: colors.border }]}>
          <Text style={[styles.meta, { color: colors.primary }]}>{row.title}</Text>
          <Text style={[styles.meta, { color: colors.foreground }]}>{row.body}</Text>
        </View>
      ))}
      <Text style={[styles.meta, { color: colors.mutedForeground }]}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  primaryButton: { minHeight: 42, borderRadius: 11, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  row: { paddingVertical: 8, borderTopWidth: 1 },
  meta: { fontSize: 12, lineHeight: 18 },
});
