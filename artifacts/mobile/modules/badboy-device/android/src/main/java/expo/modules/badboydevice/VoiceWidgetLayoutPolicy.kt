package expo.modules.badboydevice

internal object VoiceWidgetLayoutPolicy {
  fun widthDp(screenWidthDp: Int): Int = (screenWidthDp.coerceAtLeast(1) - 24).coerceIn(160, 300)

  fun heightDp(fontScale: Float): Int {
    val safeScale = if (fontScale.isFinite()) fontScale.coerceIn(1f, 2f) else 1f
    return (62 * safeScale).toInt().coerceAtLeast(62)
  }

  fun maxOffset(screenSizePx: Int, widgetSizePx: Int, trailingInsetPx: Int = 0): Int =
    (screenSizePx - widgetSizePx - trailingInsetPx).coerceAtLeast(0)
}
