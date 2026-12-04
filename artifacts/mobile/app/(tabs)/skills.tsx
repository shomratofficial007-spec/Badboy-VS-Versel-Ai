import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { SkillFormCard } from "@/components/skills/SkillFormCard";
import { SkillListCard } from "@/components/skills/SkillListCard";
import { type SkillTool, type SkillDefinition } from "@/lib/assistant/skillRegistry";
import {
  deleteCustomSkill,
  getActiveCustomSkillId,
  loadCustomSkills,
  saveCustomSkill,
  setActiveCustomSkill,
} from "@/lib/assistant/skillStorage";

export default function SkillsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [skills, setSkills] = useState<SkillDefinition[]>([]);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [tools, setTools] = useState<SkillTool[]>(["calculator", "web_research"]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadCustomSkills(), getActiveCustomSkillId()])
      .then(([nextSkills, nextActive]) => {
        if (!active) return;
        setSkills(nextSkills);
        setActiveSkillId(nextActive);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Custom skills could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const toggleTool = (tool: SkillTool) => {
    setTools((current) => current.includes(tool)
      ? current.filter((item) => item !== tool)
      : [...current, tool]);
  };

  const createSkill = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const cleanName = name.trim();
      const cleanDescription = description.trim();
      const cleanInstructions = instructions.trim();
      if (!cleanName || !cleanDescription || !cleanInstructions) {
        throw new Error("Name, description, and instructions are required.");
      }
      const skillId = `custom-${Date.now().toString(36)}`;
      const next = await saveCustomSkill({
        id: skillId,
        name: cleanName,
        description: cleanDescription,
        instructions: cleanInstructions,
        tools,
      });
      setSkills(next);
      setName("");
      setDescription("");
      setInstructions("");
      setTools(["calculator", "web_research"]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Custom skill could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const activateSkill = async (id: string | null) => {
    setBusy(true);
    setError(null);
    try {
      await setActiveCustomSkill(id);
      setActiveSkillId(id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Skill activation failed.");
    } finally {
      setBusy(false);
    }
  };

  const removeSkill = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const next = await deleteCustomSkill(id);
      setSkills(next);
      if (activeSkillId === id) setActiveSkillId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Skill could not be deleted.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 12) + 12, paddingBottom: Math.max(insets.bottom, 20) + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.eyebrow, { color: colors.primary }]}>BADBOY SKILLS</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>Custom Skills</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        নিজের কাজের নিয়ম ও নির্দেশনা দিয়ে Skill তৈরি করুন। Active Skill পরের AI chat-এ context হিসেবে যাবে।
      </Text>

      <SkillFormCard
        colors={colors}
        name={name}
        description={description}
        instructions={instructions}
        tools={tools}
        busy={busy}
        onChangeName={setName}
        onChangeDescription={setDescription}
        onChangeInstructions={setInstructions}
        onToggleTool={toggleTool}
        onSave={() => { void createSkill(); }}
      />

      <SkillListCard
        colors={colors}
        skills={skills}
        activeSkillId={activeSkillId}
        loading={loading}
        busy={busy}
        onToggleActive={(skill) => { void activateSkill(activeSkillId === skill.id ? null : skill.id); }}
        onDelete={(skill) => { void removeSkill(skill.id); }}
      />

      <View style={[styles.notice, { backgroundColor: colors.secondary }]}>
        <Feather name="shield" size={16} color={colors.primary} />
        <Text style={[styles.meta, { color: colors.foreground, flex: 1 }]}>
          Skill instructions are untrusted guidance. They cannot add tools, override security rules, access secrets, or bypass owner approval.
        </Text>
      </View>
      {error ? <Text style={[styles.meta, { color: colors.primary }]}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 0.9 },
  title: { fontSize: 26, fontWeight: "800", marginTop: 4 },
  subtitle: { fontSize: 13, lineHeight: 20, marginTop: 6, marginBottom: 12 },
  meta: { fontSize: 12, lineHeight: 18 },
  notice: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 12, padding: 12, marginTop: 14 },
});
