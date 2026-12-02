export type ComposerPrimaryAction = 'send' | 'live-voice';

/** Keep attachment-only messages sendable; show live voice only for an empty composer. */
export function getComposerPrimaryAction(draft: string, attachmentCount: number): ComposerPrimaryAction {
  return draft.trim().length > 0 || attachmentCount > 0 ? 'send' : 'live-voice';
}
