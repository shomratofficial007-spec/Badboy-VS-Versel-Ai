import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { WorkflowAction, WorkflowStep } from '@/lib/assistant/workflowBuilder';

import type { WorkflowColors } from './workflowTheme';

const ACTION_OPTIONS: Array<[WorkflowAction, string]> = [
  ['research.search', 'Web research'],
  ['assistant.ask', 'Ask AI'],
  ['reminder.create', 'Reminder'],
  ['calendar.create', 'Calendar draft'],
  ['telegram.send', 'Telegram send'],
];

interface WorkflowBuilderCardProps {
  colors: WorkflowColors;
  name: string;
  onChangeName: (value: string) => void;
  stepAction: WorkflowAction;
  onChangeStepAction: (action: WorkflowAction) => void;
  stepInput: string;
  onChangeStepInput: (value: string) => void;
  reminderAt: string;
  onChangeReminderAt: (value: string) => void;
  calendarStart: string;
  onChangeCalendarStart: (value: string) => void;
  calendarEnd: string;
  onChangeCalendarEnd: (value: string) => void;
  draftSteps: WorkflowStep[];
  onAddStep: () => void;
  onRemoveStep: (step: WorkflowStep) => void;
  onSave: () => void;
  loading: boolean;
}

/** Manual workflow builder form. */
export function WorkflowBuilderCard({
  colors,
  name,
  onChangeName,
  stepAction,
  onChangeStepAction,
  stepInput,
  onChangeStepInput,
  reminderAt,
  onChangeReminderAt,
  calendarStart,
  onChangeCalendarStart,
  calendarEnd,
  onChangeCalendarEnd,
  draftSteps,
  onAddStep,
  onRemoveStep,
  onSave,
  loading,
}: WorkflowBuilderCardProps) {
  const missingCalendarDates = stepAction === 'calendar.create' && (!calendarStart.trim() || !calendarEnd.trim());
  const addDisabled =
    !stepInput.trim() ||
    draftSteps.length >= 8 ||
    (stepAction === 'reminder.create' && !reminderAt.trim()) ||
    missingCalendarDates;
  const addOpacity =
    !stepInput.trim() ||
    draftSteps.length >= 8 ||
    (stepAction === 'reminder.create' && !reminderAt.trim()) ||
    missingCalendarDates
      ? 0.5
      : 1;
  const saveDisabled = !name.trim() || draftSteps.length < 1 || loading;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Personal Workflow Builder</Text>
      <TextInput
        value={name}
        onChangeText={onChangeName}
        maxLength={80}
        placeholder="Workflow-এর নাম"
        placeholderTextColor={colors.mutedForeground}
        accessibilityLabel="Workflow name"
        style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
      />
      <Text style={[styles.meta, { color: colors.mutedForeground }]}>একটি workflow-তে সর্বোচ্চ ৮টি step যোগ করুন। এখন manual run সমর্থিত।</Text>
      <View style={styles.actionWrap}>
        {ACTION_OPTIONS.map(([action, label]) => (
          <Pressable
            key={action}
            accessibilityRole="button"
            accessibilityState={{ selected: stepAction === action }}
            onPress={() => onChangeStepAction(action)}
            style={[
              styles.actionChip,
              {
                borderColor: stepAction === action ? colors.primary : colors.border,
                backgroundColor: stepAction === action ? colors.secondary : colors.card,
              },
            ]}
          >
            <Text style={[styles.meta, { color: stepAction === action ? colors.primary : colors.foreground }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={stepInput}
        onChangeText={onChangeStepInput}
        maxLength={stepAction === 'research.search' ? 500 : 1000}
        multiline={stepAction === 'assistant.ask' || stepAction === 'telegram.send'}
        placeholder={
          stepAction === 'research.search'
            ? 'কী বিষয়ে research করবে?'
            : stepAction === 'assistant.ask'
              ? 'AI-কে কী করতে বলবে?'
              : stepAction === 'reminder.create'
                ? 'Reminder title'
                : stepAction === 'calendar.create'
                  ? 'Calendar event title'
                  : 'Telegram message'
        }
        placeholderTextColor={colors.mutedForeground}
        accessibilityLabel="Workflow step input"
        style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
      />
      {stepAction === 'reminder.create' ? (
        <TextInput
          value={reminderAt}
          onChangeText={onChangeReminderAt}
          placeholder="Reminder date/time (ISO or local date)"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Reminder date and time"
          style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
        />
      ) : null}
      {stepAction === 'calendar.create' ? (
        <>
          <TextInput
            value={calendarStart}
            onChangeText={onChangeCalendarStart}
            placeholder="Event start (ISO or local date/time)"
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel="Calendar event start"
            style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
          />
          <TextInput
            value={calendarEnd}
            onChangeText={onChangeCalendarEnd}
            placeholder="Event end (ISO or local date/time)"
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel="Calendar event end"
            style={[styles.input, { color: colors.foreground, borderColor: colors.border }]}
          />
        </>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={onAddStep}
        disabled={addDisabled}
        style={[styles.secondaryButton, { borderColor: colors.border, opacity: addOpacity }]}
      >
        <Feather name="plus-circle" size={16} color={colors.primary} />
        <Text style={{ color: colors.foreground, fontWeight: '700' }}>Add step ({draftSteps.length}/8)</Text>
      </Pressable>
      {draftSteps.map((step, index) => (
        <View key={step.id} style={[styles.draftStep, { borderTopColor: colors.border }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[styles.meta, { color: colors.primary }]}>Step {index + 1} · {step.action}</Text>
            <Text style={[styles.meta, { color: colors.foreground }]}>{Object.values(step.input).join(' · ')}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove step ${index + 1}`} onPress={() => onRemoveStep(step)}>
            <Feather name="x-circle" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={onSave}
        disabled={saveDisabled}
        style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: saveDisabled ? 0.5 : 1 }]}
      >
        <Feather name="save" size={16} color={colors.primaryForeground} />
        <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>Save workflow ({draftSteps.length} steps)</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10, marginTop: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  actionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  actionChip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 8 },
  secondaryButton: { minHeight: 40, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  draftStep: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 9, borderTopWidth: 1 },
  primaryButton: { minHeight: 42, borderRadius: 11, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  meta: { fontSize: 12, lineHeight: 18 },
});
