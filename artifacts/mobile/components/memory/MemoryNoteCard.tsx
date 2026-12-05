import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { MemoryNote } from '@/lib/assistant/types';

export interface MemoryColors {
  card: string;
  border: string;
  foreground: string;
  mutedForeground: string;
  primary: string;
}

interface MemoryNoteCardProps {
  colors: MemoryColors;
  note: MemoryNote;
  onEdit: (note: MemoryNote) => void;
  onDelete: (note: MemoryNote) => void;
}

/** Saved private-memory note with edit and delete actions. */
export function MemoryNoteCard({ colors, note, onEdit, onDelete }: MemoryNoteCardProps) {
  return (
    <View style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.noteTop}>
        <Text style={[styles.noteTitle, { color: colors.foreground }]}>{note.title}</Text>
        <View style={styles.actions}>
          <Pressable
            onPress={() => onEdit(note)}
            accessibilityRole="button"
            accessibilityLabel={`${note.title} নোট সম্পাদনা করুন`}
            hitSlop={8}
          >
            <Feather name="edit-2" size={16} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={() => onDelete(note)}
            accessibilityRole="button"
            accessibilityLabel={`${note.title} নোট মুছুন`}
            hitSlop={8}
          >
            <Feather name="trash-2" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </View>
      <Text style={[styles.noteBody, { color: colors.mutedForeground }]}>{note.content}</Text>
      <Text style={[styles.date, { color: colors.mutedForeground }]}>
        সংরক্ষিত: {new Date(note.createdAt).toLocaleDateString('bn-BD')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  noteCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 10 },
  noteTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  noteTitle: { fontSize: 15, fontWeight: '700', flex: 1 },
  actions: { flexDirection: 'row', gap: 12 },
  noteBody: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  date: { fontSize: 11, marginTop: 10 },
});
