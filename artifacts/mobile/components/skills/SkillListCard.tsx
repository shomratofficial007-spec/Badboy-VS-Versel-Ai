import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { SkillDefinition } from '@/lib/assistant/skillRegistry';

import { SKILL_TOOL_LABELS } from './skillToolLabels';
import type { SkillColors } from './SkillFormCard';

interface SkillListCardProps {
  colors: SkillColors;
  skills: SkillDefinition[];
  activeSkillId: string | null;
  loading: boolean;
  busy: boolean;
  onToggleActive: (skill: SkillDefinition) => void;
  onDelete: (skill: SkillDefinition) => void;
}

/** Saved-skill list with activate/delete actions. */
export function SkillListCard({
  colors,
  skills,
  activeSkillId,
  loading,
  busy,
  onToggleActive,
  onDelete,
}: SkillListCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Saved skills ({skills.length})</Text>
      {loading ? <ActivityIndicator color={colors.primary} /> : null}
      {!loading && skills.length === 0 ? (
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>এখনো কোনো Custom Skill তৈরি করা হয়নি।</Text>
      ) : null}
      {skills.map((skill) => (
        <View key={skill.id} style={[styles.skillRow, { borderTopColor: colors.border }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.skillName, { color: colors.foreground }]}>{skill.name}</Text>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{skill.description}</Text>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Tools: {skill.tools.map((tool) => SKILL_TOOL_LABELS[tool]).join(', ') || 'None'}
            </Text>
          </View>
          <View style={{ gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onToggleActive(skill)}
              disabled={busy}
              style={[styles.smallButton, { backgroundColor: activeSkillId === skill.id ? colors.secondary : colors.primary }]}
            >
              <Text style={{ color: activeSkillId === skill.id ? colors.foreground : colors.primaryForeground, fontWeight: '700', fontSize: 11 }}>
                {activeSkillId === skill.id ? 'Active' : 'Activate'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onDelete(skill)}
              disabled={busy}
              style={[styles.smallButton, { borderWidth: 1, borderColor: colors.border }]}
            >
              <Text style={{ color: colors.mutedForeground, fontWeight: '700', fontSize: 11 }}>Delete</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  skillRow: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingTop: 12, borderTopWidth: 1 },
  skillName: { fontSize: 14, fontWeight: '800' },
  smallButton: { minWidth: 68, minHeight: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  meta: { fontSize: 12, lineHeight: 18 },
});
