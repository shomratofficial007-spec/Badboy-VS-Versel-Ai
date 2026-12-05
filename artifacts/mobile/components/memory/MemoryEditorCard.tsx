import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { MemoryNote } from '@/lib/assistant/types';

import { MemoryNoteCard, type MemoryColors } from './MemoryNoteCard';

type EditorColors = MemoryColors & { input: string; primaryForeground: string; destructive: string };

export type MemoryEditorCardProps = {
  colors: EditorColors;
  editingId: string | null;
  title: string;
  content: string;
  saving: boolean;
  onChangeTitle: (value: string) => void;
  onChangeContent: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
};

export function MemoryEditorCard({
  colors,
  editingId,
  title,
  content,
  saving,
  onChangeTitle,
  onChangeContent,
  onCancel,
  onSave,
}: MemoryEditorCardProps) {
  const disabled = !title.trim() || !content.trim() || saving;

  return (
    <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.formHeader}>
        <Text style={[styles.label, { color: colors.foreground }]}>
          {editingId ? 'মেমোরি নোট সম্পাদনা' : 'নতুন মেমোরি তৈরি'}
        </Text>
        {editingId ? (
          <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="মেমোরি সম্পাদনা বাতিল করুন">
            <Text style={{ color: colors.destructive, fontSize: 13, fontWeight: '600' }}>বাতিল</Text>
          </Pressable>
        ) : null}
      </View>
      <TextInput
        value={title}
        onChangeText={onChangeTitle}
        placeholder="মেমোরির শিরোনাম (যেমন: কাজের তালিকা, ব্যক্তিগত নোট)"
        placeholderTextColor={colors.mutedForeground}
        maxLength={80}
        style={[styles.titleInput, { color: colors.foreground, borderColor: colors.input }]}
        accessibilityLabel="মেমোরির শিরোনাম"
      />
      <TextInput
        value={content}
        onChangeText={onChangeContent}
        placeholder="কী মনে রাখতে চান লিখুন…"
        placeholderTextColor={colors.mutedForeground}
        multiline
        maxLength={2000}
        style={[styles.noteInput, { color: colors.foreground, borderColor: colors.input }]}
        accessibilityLabel="মেমোরির বিষয়বস্তু"
      />
      <Pressable
        onPress={onSave}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={editingId ? 'মেমোরি আপডেট করুন' : 'লোকালে মেমোরি সেভ করুন'}
        style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: disabled ? 0.4 : 1 }]}
      >
        <Feather name="shield" size={16} color={colors.primaryForeground} />
        <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>
          {saving ? 'সংরক্ষণ হচ্ছে…' : editingId ? 'আপডেট করুন' : 'লোকালে সেভ করুন'}
        </Text>
      </Pressable>
    </View>
  );
}

export type MemoryNoteListProps = {
  colors: EditorColors;
  memories: MemoryNote[];
  filteredMemories: MemoryNote[];
  search: string;
  onChangeSearch: (value: string) => void;
  onEdit: (note: MemoryNote) => void;
  onDelete: (note: MemoryNote) => void;
};

export function MemoryNoteList({
  colors,
  memories,
  filteredMemories,
  search,
  onChangeSearch,
  onEdit,
  onDelete,
}: MemoryNoteListProps) {
  return (
    <>
      <View style={styles.listHeading}>
        <Text style={[styles.label, { color: colors.foreground }]}>আপনার সংরক্ষিত নোটসমূহ</Text>
        <Text style={[styles.count, { color: colors.mutedForeground }]}>({filteredMemories.length})</Text>
      </View>
      {memories.length > 0 ? (
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            value={search}
            onChangeText={onChangeSearch}
            placeholder="নোট খুঁজুন…"
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel="মেমোরি নোট খুঁজুন"
            style={[styles.searchInput, { color: colors.foreground }]}
          />
        </View>
      ) : null}
      {filteredMemories.length ? (
        filteredMemories.map((note) => (
          <MemoryNoteCardBridge key={note.id} colors={colors} note={note} onEdit={onEdit} onDelete={onDelete} />
        ))
      ) : (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="info" size={18} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            {search.trim() ? 'আপনার খোঁজা অনুযায়ী কোনো নোট পাওয়া যায়নি।' : 'এখনো কোনো প্রাইভেট মেমোরি সংরক্ষিত হয়নি।'}
          </Text>
        </View>
      )}
    </>
  );
}

function MemoryNoteCardBridge({ colors, note, onEdit, onDelete }: {
  colors: EditorColors;
  note: MemoryNote;
  onEdit: (note: MemoryNote) => void;
  onDelete: (note: MemoryNote) => void;
}) {
  return <MemoryNoteCard colors={colors} note={note} onEdit={onEdit} onDelete={onDelete} />;
}

const styles = StyleSheet.create({
  form: { borderWidth: 1, borderRadius: 18, padding: 14, marginTop: 20 },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 15, fontWeight: '700' },
  titleInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginTop: 12 },
  noteInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, minHeight: 80, textAlignVertical: 'top', marginTop: 8 },
  primaryButton: { minHeight: 44, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 12 },
  listHeading: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 22, marginBottom: 10 },
  count: { fontSize: 13, fontWeight: '600' },
  searchBox: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  empty: { borderWidth: 1, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 13 },
});
