# UI testability: screen splitting (phase গ)

This branch continues the RNTL work from PR #166 (`draft/ui-testability-chat`) by
extracting presentational pieces out of the largest tab screens. The goal is to
keep behavior identical while making each piece independently renderable and
testable without mounting a 2,000-line screen.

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
| `app/(tabs)/memory.tsx` | `components/memory/MemoryNoteCard.tsx` | Saved note with edit/delete actions |

The screens keep all state, storage and navigation logic. The extracted
components receive values and callbacks as props, so labels, styles and
behavior stay unchanged.

## Tests

The RNTL suite now has 22 suites and 100 tests. New component tests cover:

- skill form input/tool toggles and the saved-skill list;
- workflow builder validation, draft steps and the workflow list;
- integration readiness rows and read-only integration cards;
- settings header, category filtering/selection and switch changes;
- memory note rendering and edit/delete actions.

Run locally from `artifacts/mobile`:

```bash
npm run test:ui:coverage
npm test
npm run typecheck
npm run typecheck:test
```

The UI coverage gate passes at 79.66% statements/lines, 77.96% branches and
62.31% functions. The extracted component folders are at or near 100% line
coverage.

## Notes

- This branch is stacked on PR #166 while that PR is still open. Retarget it to
  `main` after #166 merges.
- Maestro flows remain scaffolded; no emulator/device was available to execute
  them locally.
- `settings.tsx` is still the largest screen. Further section-by-section
  extraction can continue without changing this PR's component contracts.
