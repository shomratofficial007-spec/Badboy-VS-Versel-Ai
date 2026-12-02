package expo.modules.badboydevice

import org.junit.Assert.assertEquals
import org.junit.Test

class VoiceWidgetLayoutPolicyTest {
  @Test
  fun widgetWidthLeavesSafeMarginOnCompactAndLargeScreens() {
    assertEquals(216, VoiceWidgetLayoutPolicy.widthDp(240))
    assertEquals(296, VoiceWidgetLayoutPolicy.widthDp(320))
    assertEquals(300, VoiceWidgetLayoutPolicy.widthDp(900))
  }

  @Test
  fun widgetHeightGrowsForAccessibilityTextWithinABound() {
    assertEquals(62, VoiceWidgetLayoutPolicy.heightDp(1f))
    assertEquals(93, VoiceWidgetLayoutPolicy.heightDp(1.5f))
    assertEquals(124, VoiceWidgetLayoutPolicy.heightDp(3f))
  }

  @Test
  fun dragOffsetsNeverMoveWidgetOutsideScreenBounds() {
    assertEquals(104, VoiceWidgetLayoutPolicy.maxOffset(400, 280, 16))
    assertEquals(0, VoiceWidgetLayoutPolicy.maxOffset(200, 240))
  }
}
