import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { SKILL_TOOL_ALLOWLIST, type SkillTool } from '@/lib/assistant/skillRegistry';

import { SKILL_TOOL_LABELS } from './skillToolLabels';

export interface SkillColors {
  background: string;
  card: string;
  border: string;
  foreground: string;
  mutedForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
}

interface SkillFormCardProps {
  colors: SkillColors;
  name: string;
  description: string;
  instructions: string;
  tools: SkillTool[];
  busy: boolean;
  onChangeName: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onChangeInstructions: (value: string) => void;
  onToggleTool: (tool: SkillTool) => void;
  onSave: () => void;
}

/** Create-skill form; all state stays in the screen so the card is easy to test. */
export function SkillFormCard({
  colors,
  name,
  description,
  instructions,
  tools,
  busy,
  onChangeName,
  onChangeDescription,
  onChangeInstructions,
  onToggleTool,
  onSave,
}: SkillFormCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Create a skill</Text>
      <TextInput
        value={name}
        onChangeText={onChangeName}
        maxLength={80}
        placeholder="Skill name"
        placeholderTextColor={colors.mutedForeground}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
      />
      <TextInput
        value={description}
        onChangeText={onChangeDescription}
        maxLength={300}
        placeholder="What should this skill do?"
        placeholderTextColor={colors.mutedForeground}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
      />
      <TextInput
        value={instructions}
        onChangeText={onChangeInstructions}
        maxLength={4000}
        multiline
        textAlignVertical="top"
        placeholder="Write the skill instructions (max 4,000 characters)"
        placeholderTextColor={colors.mutedForeground}
        style={[styles.input, styles.instructions, { color: colors.foreground, borderColor: colors.border }]}
      />
      <Text style={[styles.meta, { color: colors.mutedForeground }]}>Allowed tool hints</Text>
      <View style={styles.toolWrap}>
        {SKILL_TOOL_ALLOWLIST.map((tool) => {
          const selected = tools.includes(tool);
          return (
            <Pressable
              key={tool}
              onPress={() => onToggleTool(tool)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.toolChip,
                {
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.secondary : colors.card,
                },
              ]}
            >
              <Text style={[styles.meta, { color: selected ? colors.primary : colors.foreground }]}>
                {SKILL_TOOL_LABELS[tool]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onSave}
        disabled={busy}
        style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: busy ? 0.5 : 1 }]}
      >
        {busy ? <ActivityIndicator color={colors.primaryForeground} /> : <Feather name="plus" size={16} color={colors.primaryForeground} />}
        <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>Save custom skill</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  instructions: { minHeight: 130, textAlignVertical: 'top' },
  toolWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toolChip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 8 },
  primaryButton: { minHeight: 44, borderRadius: 11, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  meta: { fontSize: 12, lineHeight: 18 },
});
