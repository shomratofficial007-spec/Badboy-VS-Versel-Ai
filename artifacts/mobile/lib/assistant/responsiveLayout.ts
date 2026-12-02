/** Bounded width-based scale for large visual elements and spacing. React Native
 * still applies the user's accessibility font scale to Text and TextInput. */
export function getResponsiveScale(width: number, baseWidth = 390): number {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(baseWidth) || baseWidth <= 0) return 1;
  return Math.max(0.82, Math.min(1.16, width / baseWidth));
}

export function shouldUseCompactLayout(width: number, fontScale = 1): boolean {
  return !Number.isFinite(width) || width < 380 || (Number.isFinite(fontScale) && fontScale >= 1.3);
}

export function getResponsiveContentWidth(width: number, horizontalPadding: number, maxWidth = 960): number {
  if (!Number.isFinite(width) || width <= 0) return maxWidth;
  return Math.max(0, Math.min(width - Math.max(0, horizontalPadding) * 2, maxWidth));
}
