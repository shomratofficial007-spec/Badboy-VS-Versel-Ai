/** Consume Android Back only when the keyboard is visible; otherwise let navigation proceed. */
export function dismissKeyboardOnBack(
  keyboardVisible: boolean,
  dismiss: () => void,
): boolean {
  if (!keyboardVisible) return false;
  dismiss();
  return true;
}
