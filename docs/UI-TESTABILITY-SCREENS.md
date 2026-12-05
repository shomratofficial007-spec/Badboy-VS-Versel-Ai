# UI testability: screen splitting (phase গ)

This branch continues the RNTL work from PR #166 (`draft/ui-testability-chat`) by
extracting presentational pieces out of the largest tab screens. The goal is to
keep behavior identical (apart from the two fixes listed below) while making
each piece independently renderable and testable without mounting a 2,000-line
screen.

## Extracted components

| Screen | Component | Responsibility |
| --- | --- | --- |
| `app/(tabs)/skills.tsx` | `components/skills/SkillFormCard.tsx` | Create-skill form, tool chips and save action |
| `app/(tabs)/skills.tsx` | `components/skills/SkillListCard.tsx` | Saved skills, active state, delete action |
| `app/(tabs)/workflows.tsx` | `components/workflows/IntegrationStatusCard.tsx` | Provider readiness table |
| `app/(tabs)/workflows.tsx` | `components/workflows/ReadOnlyIntegrationCard.tsx` | Shared read-only integration panel |
| `app/(tabs)/workflows.tsx` | `components/workflows/WorkflowBuilderCard.tsx` | Manual workflow builder |
| `app/(tabs)/workflows.tsx` | `components/workflows/WorkflowList.tsx` | Saved workflows, run and delete actions |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsHeader.tsx` | Back button, crown mark and title |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsCategoryList.tsx` | Search plus category list |
| `app/(tabs)/settings.tsx` | `components/settings/SettingSwitch.tsx` | Labelled switch row |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsAccountSection.tsx` | Owner/account access and destructive actions |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsAiSection.tsx` | Provider details and Smart Agent task runner |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsAppearanceSection.tsx` | Theme picker |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsPrivacySection.tsx` | Online AI, personality and auto-improve |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsJarvisSection.tsx` | Floating bubble and screen awareness |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsManagementSection.tsx` | Roadmap preferences and release link |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsTelegramSection.tsx` | Telegram bot token, inbox and approval actions |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsVoiceSection.tsx` | Voice controls, installed voices and device actions |
| `app/(tabs)/settings.tsx` | `components/settings/SettingsDeveloperSection.tsx` | Expert review, developer agent and GitHub tools |
| `app/(tabs)/memory.tsx` | `components/memory/MemoryNoteCard.tsx` | Saved note with edit/delete actions |
| `app/(tabs)/memory.tsx` | `components/memory/MemoryEditorCard.tsx` | Memory editor form and note list |

The screens keep all state, storage and navigation logic. The extracted
components receive values and callbacks as props, so labels, styles and
behavior stay unchanged.

## Tests

The RNTL suite now has 34 suites and 127 tests. New component tests cover:

- skill form input/tool toggles and the saved-skill list;
- workflow builder validation, draft steps and the workflow list;
- integration readiness rows and read-only integration cards;
- settings header, category filtering/selection and switch changes;
- every extracted settings section: account actions, provider/task runner,
  themes, privacy/personality, Jarvis, management/roadmap, Telegram and voice
  controls plus device actions;
- memory note rendering and edit/delete actions;
- the error fallback modal, restart success/failure and reset path.

Run locally from `artifacts/mobile`:

```bash
npm run test:ui:coverage
npm test
npm run typecheck
npm run typecheck:test
```

The UI coverage gate passes at 84.27% statements/lines, 80.53% branches and
73.29% functions. The per-file floor is enforced for extracted component
folders (all current files are above the floor); full tab screens stay covered
by the aggregate floor and their screen-level RNTL suites.

## Fixes found during extraction

- The Advanced Memory roadmap switch is visible again after the roadmap block
  moved into `SettingsManagementSection`, matching `main`; an extraction-only
  filter had hidden it.
- The workflow builder Add button now dims when a calendar step is missing its
  start or end time, matching the existing disabled state.

## Notes

- This branch is rebased on PR #166 (`draft/ui-testability-chat`); after #166
  merges to `main`, this PR will show only its own commits.
- Maestro flows remain scaffolded; no emulator/device was available to execute
  them locally.
- `settings.tsx` keeps the state, storage and navigation handlers; every
  settings section is now rendered by a dedicated component under
  `components/settings/`.
