/**
 * Inverted FlatList uses offset 0 for the newest message.
 * Keep the viewport anchored only while the reader is already near that edge.
 */
export const CHAT_LATEST_EDGE_THRESHOLD_PX = 48;

export function isNearLatestMessageList(
  scrollOffsetY: number,
  threshold = CHAT_LATEST_EDGE_THRESHOLD_PX,
): boolean {
  return Number.isFinite(scrollOffsetY)
    && Number.isFinite(threshold)
    && scrollOffsetY >= 0
    && threshold >= 0
    && scrollOffsetY <= threshold;
}
