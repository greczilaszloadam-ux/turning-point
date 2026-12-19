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

/** VOD second where the game starts, or null when the result is not plausible (0 to 12 h). */
export function liveAnchor(gameStartedAt: string, stream: Date, lead = BROADCAST_LEAD_SECONDS): number | null {
  const started = new Date(gameStartedAt).getTime();
  if (Number.isNaN(started)) return null;
  const anchor = Math.round((started - stream.getTime()) / 1000 + lead);
  return anchor >= 0 && anchor <= 12 * 3600 ? anchor : null;
}
