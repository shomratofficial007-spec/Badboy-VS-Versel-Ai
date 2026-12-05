import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAssistant } from '@/context/AssistantContext';
import { useColors } from '@/hooks/useColors';
import { MemoryEditorCard, MemoryNoteList } from '@/components/memory/MemoryEditorCard';

export default function MemoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { memories, saveMemory, updateMemory, deleteMemory, storageError } = useAssistant();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredMemories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return memories;
    return memories.filter(
      (m) =>
        m.title.toLowerCase().includes(query) ||
        m.content.toLowerCase().includes(query)
    );
  }, [memories, search]);

  const startEditing = (note: { id: string; title: string; content: string }) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
  };

  const confirmSave = () => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent || saving) return;
    Alert.alert(
      editingId ? 'নোট আপডেট করবেন?' : 'মেমোরিতে সংরক্ষণ করবেন?',
      Platform.OS === 'web'
        ? 'এই নোট শুধু এই browser profile-এর local storage-এ থাকবে; app এটি encrypt করে না। এটি AI বা server-এ স্বয়ংক্রিয়ভাবে পাঠানো হবে না।'
        : 'এই নোট Android/iOS SecureStore-এ encrypted অবস্থায় থাকবে। এটি AI prompt বা server-এ স্বয়ংক্রিয়ভাবে পাঠানো হবে না।',
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: editingId ? 'আপডেট' : 'সংরক্ষণ',
          onPress: () => {
            setSaving(true);
            const processAction = async () => {
              if (editingId) {
                await updateMemory(editingId, cleanTitle, cleanContent);
              } else {
                await saveMemory(cleanTitle, cleanContent);
              }
            };
            void processAction()
              .then(() => {
                setEditingId(null);
                setTitle('');
                setContent('');
              })
              .catch((cause) => Alert.alert('সংরক্ষণ ব্যর্থ', cause instanceof Error ? cause.message : 'নিরাপদ স্টোরেজে নোট সংরক্ষণ করা যায়নি।'))
              .finally(() => setSaving(false));
          },
        },
      ],
    );
  };

  const confirmDelete = (id: string, noteTitle: string) => {
    Alert.alert(
      'নোট মুছে ফেলবেন?',
      `"${noteTitle}" নোটটি ফোন থেকে স্থায়ীভাবে মুছে যাবে।`,
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'স্থায়ীভাবে মুছুন',
          style: 'destructive',
          onPress: () => {
            void deleteMemory(id).catch((cause) =>
              Alert.alert('মুছতে সমস্যা হয়েছে', cause instanceof Error ? cause.message : 'পুনরায় চেষ্টা করুন।')
            );
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Math.max(insets.top, 12) + 14,
          paddingBottom: Math.max(insets.bottom, 20) + 90,
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.eyebrow, { color: colors.primary }]}>LOCAL DEVICE STORAGE</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>Private Memory</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        {Platform.OS === 'web'
          ? 'Private Memory এই browser profile-এ থাকে; browser storage app দ্বারা encrypted নয়। এই নোট AI prompt-এ যোগ হয় না। AI-এর Project Memory আলাদা Cloudflare D1-এ থাকে।'
          : 'Private Memory Android/iOS SecureStore-এ encrypted থাকে এবং AI prompt-এ স্বয়ংক্রিয়ভাবে যোগ হয় না। AI-এর Project Memory আলাদা Cloudflare D1-এ থাকে।'}
      </Text>

      <MemoryEditorCard
        colors={colors}
        editingId={editingId}
        title={title}
        content={content}
        saving={saving}
        onChangeTitle={setTitle}
        onChangeContent={setContent}
        onCancel={cancelEditing}
        onSave={confirmSave}
      />

      {storageError ? (
        <Text style={{ color: colors.destructive, fontSize: 13, marginTop: 12 }}>{storageError}</Text>
      ) : null}

      <MemoryNoteList
        colors={colors}
        memories={memories}
        filteredMemories={filteredMemories}
        search={search}
        onChangeSearch={setSearch}
        onEdit={startEditing}
        onDelete={(note) => confirmDelete(note.id, note.title)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '700', letterSpacing: -0.5, marginTop: 4 },
  subtitle: { fontSize: 13, lineHeight: 20, marginTop: 6 },
});
