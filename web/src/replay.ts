import type {Game, Moment} from './model.js';

/** Replay live mode (TD-97b): what a coach would have seen at `second` of the game, nothing later. */
export interface Frame {
  second: number; progress: number;
  difference: number; // gold difference, first team − second team, at the last sample ≤ second
  path: string;       // SVG polyline points (300×80) of the gold curve up to `second`
  revealed: Moment[]; // moments already happened, in time order
  fresh?: Moment;     // the latest moment if it happened in the last 20 s (announce it)
}

export const SPEEDS = [10, 30, 60] as const;

export function frameAt(game: Game, points: Moment[], second: number, width = 300, height = 80): Frame {
  const end = Math.max(1, game.durationSeconds);
  const t = Math.min(end, Math.max(0, second));
  const gold = game.gold.filter(s => s.second <= t);
  const max = Math.max(1000, ...game.gold.map(s => Math.abs(s.difference)));
  const path = gold.map(s => (s.second / end * width).toFixed(1) + ',' + ((max - s.difference) / (2 * max) * height).toFixed(1)).join(' ');
  const revealed = points.filter(p => p.gameNumber === game.gameNumber && p.gameClockSecond <= t)
    .sort((a, b) => a.gameClockSecond - b.gameClockSecond || b.score - a.score);
  const last = revealed.at(-1);
  return {second: t, progress: t / end, difference: gold.at(-1)?.difference ?? 0, path, revealed,
    fresh: last && t - last.gameClockSecond <= 20 ? last : undefined};
}

/** Time of the next moment after `second` (to skip quiet stretches), or undefined at the end. */
export function nextMoment(game: Game, points: Moment[], second: number): number | undefined {
  return points.filter(p => p.gameNumber === game.gameNumber && p.gameClockSecond > second)
    .map(p => p.gameClockSecond).sort((a, b) => a - b)[0];
}

/** One timer tick: advance by `speed` game seconds per real second, stop at the end. */
export function advance(second: number, speed: number, tickMs: number, end: number) {
  const next = second + speed * tickMs / 1000;
  return next >= end ? {second: end, done: true} : {second: next, done: false};
}
