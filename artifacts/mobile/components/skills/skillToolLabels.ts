import type { SkillTool } from '@/lib/assistant/skillRegistry';

export const SKILL_TOOL_LABELS: Record<SkillTool, string> = {
  calculator: 'Calculator',
  current_datetime: 'Date & time',
  count_words: 'Word count',
  web_research: 'Web research',
};
