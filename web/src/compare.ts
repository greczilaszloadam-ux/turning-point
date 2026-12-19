import {FEATURES, featuresAt, teamOrder} from '../../src/winprob.js';
import type {GameTimeline} from '../../src/types.js';
import type {Game, Moment} from './model.js';

/** TD-96a: two games side by side, each seen from one chosen team. */
export interface Side { label: string; game: Game; team: string; points: Moment[] }

const asTimeline = (g: Game) => g as unknown as GameTimeline;

/** The team id to view a game from: the one whose name matches `name`, else the first team. */
export function perspective(g: Game, name?: string): string | undefined {
  const order = teamOrder(asTimeline(g));
  if (!order) return undefined;
  const names = (g as {teamNames?: Record<string, string>}).teamNames ?? {};
  return order.find(id => id === name || names[id] === name) ?? order[0];
}

/** Gold difference over time from `team`'s side. */
export function curve(g: Game, team: string) {
  const order = teamOrder(asTimeline(g));
  const sign = order && team === order[1] ? -1 : 1;
  return g.gold.map(s => ({second: s.second, diff: sign * s.difference}));
}

export const CHECKPOINTS = [600, 900, 1200, 1500];
const SHOWN = ['gold', 'kills', 'towers', 'dragons', 'barons'] as const;

/** State at each checkpoint, from `team`'s side (gold in thousands). Missing when the game was already over. */
export function snapshot(g: Game, team: string, second: number): Record<(typeof SHOWN)[number], number> | undefined {
  if (second > g.durationSeconds) return undefined;
  const order = teamOrder(asTimeline(g));
  const x = featuresAt(asTimeline(g), second).map(v => order && team === order[1] ? -v : v);
  return Object.fromEntries(SHOWN.map(k => [k, Math.round(x[FEATURES.indexOf(k)] * 10) / 10])) as Record<(typeof SHOWN)[number], number>;
}

/** Polyline points for both curves on a shared scale (same time axis, same gold axis). */
export function sharedPaths(a: Side, b: Side, width = 640, height = 220) {
  const ca = curve(a.game, a.team), cb = curve(b.game, b.team);
  const end = Math.max(1, a.game.durationSeconds, b.game.durationSeconds);
  const max = Math.max(1000, ...ca.map(p => Math.abs(p.diff)), ...cb.map(p => Math.abs(p.diff)));
  const pad = 8, inner = height - 2 * pad;
  const line = (c: typeof ca) => c.map(p => (p.second / end * width).toFixed(1) + ',' + (pad + (max - p.diff) / (2 * max) * inner).toFixed(1)).join(' ');
  return {a: line(ca), b: line(cb), end, max};
}
