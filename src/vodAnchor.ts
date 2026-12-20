/**
 * Automatic VOD anchor for live-stream archives (official LCS VODs are live archives).
 * YouTube publishes when the stream started; GRID records when each game started.
 * The broadcast shows the game about 13 s after GRID's start (measured on TD-73 VODs).
 */
export const BROADCAST_LEAD_SECONDS = 13;

/** Stream start from a YouTube watch page (liveBroadcastDetails.startTimestamp), or null. */
export function streamStart(html: string): Date | null {
  const m = html.match(/"liveBroadcastDetails"\s*:\s*\{[^}]*?"startTimestamp"\s*:\s*"([^"]+)"/);
  if (!m) return null;
  const d = new Date(m[1]);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Stream end from a YouTube watch page (liveBroadcastDetails.endTimestamp), or null. */
export function streamEnd(html: string): Date | null {
  const m = html.match(/"liveBroadcastDetails"\s*:\s*\{[^}]*?"endTimestamp"\s*:\s*"([^"]+)"/);
  if (!m) return null;
  const d = new Date(m[1]);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** VOD second where the game starts, or null when the result is not plausible
 *  (before the stream, after its end, or more than 12 h in). */
export function liveAnchor(gameStartedAt: string, stream: Date, lead = BROADCAST_LEAD_SECONDS, end: Date | null = null): number | null {
  const started = new Date(gameStartedAt).getTime();
  if (Number.isNaN(started) || started < stream.getTime()) return null;
  if (end && started >= end.getTime()) return null;
  const anchor = Math.round((started - stream.getTime()) / 1000 + lead);
  // The broadcast delay can move an otherwise valid start beyond the last frame.
  if (end && stream.getTime() + anchor * 1000 >= end.getTime()) return null;
  return anchor >= 0 && anchor <= 12 * 3600 ? anchor : null;
}
