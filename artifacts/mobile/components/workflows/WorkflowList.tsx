import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { PersonalWorkflow } from '@/lib/assistant/workflowBuilder';

import type { WorkflowColors } from './workflowTheme';

interface WorkflowListProps {
  colors: WorkflowColors;
  workflows: PersonalWorkflow[];
  busyId: string | null;
  onRun: (workflow: PersonalWorkflow) => void;
  onDelete: (workflow: PersonalWorkflow) => void;
}

/** Saved workflows with manual run and delete actions. */
export function WorkflowList({ colors, workflows, busyId, onRun, onDelete }: WorkflowListProps) {
  if (workflows.length === 0) {
    return (
      <Text style={[styles.meta, { color: colors.mutedForeground, marginTop: 10 }]}>
        এখনো কোনো workflow তৈরি হয়নি। উপরের form দিয়ে শুরু করুন।
      </Text>
    );
  }

  return (
    <>
      {workflows.map((workflow) => (
        <View key={workflow.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.workflowName, { color: colors.foreground }]}>{workflow.name}</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{workflow.trigger} · {workflow.steps.length} step(s)</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${workflow.name} delete`}
              onPress={() => onDelete(workflow)}
            >
              <Feather name="trash-2" size={17} color={colors.mutedForeground} />
            </Pressable>
          </View>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>{workflow.steps.map((step) => step.action).join(' → ')}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busyId !== null || !workflow.enabled}
            onPress={() => onRun(workflow)}
            style={[styles.primaryButton, { backgroundColor: colors.secondary, opacity: busyId !== null || !workflow.enabled ? 0.5 : 1 }]}
          >
            {busyId === workflow.id ? <ActivityIndicator color={colors.primary} /> : <Feather name="play" size={15} color={colors.primary} />}
            <Text style={{ color: colors.foreground, fontWeight: '700' }}>{busyId === workflow.id ? 'চলছে…' : 'Run manually'}</Text>
          </Pressable>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  workflowName: { fontSize: 15, fontWeight: '700' },
  primaryButton: { minHeight: 42, borderRadius: 11, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  meta: { fontSize: 12, lineHeight: 18 },
});
