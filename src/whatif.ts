import type {GameTimeline} from './types.js';
import {FEATURES, featuresAt, teamOrder} from './winprob.js';

/**
 * "What if": find moments in other games that looked like this one (same phase, similar gold and
 * objective state) and show how those games ended. Built only from local data at run time.
 */
export interface Situation {
  seriesId: string; gameNumber: number; second: number;
  team: string; teamName?: string; won: boolean;
  x: number[]; // features from `team`'s side
}

/** One entry per minute and per team, so a situation can be matched from either side. */
export function situations(seriesId: string, g: GameTimeline, stepS = 60): Situation[] {
  const order = teamOrder(g);
  if (!order || !g.winner) return [];
  const names = g.teamNames ?? {};
  const winnerId = order.find(id => id === g.winner || names[id] === g.winner);
  if (!winnerId) return [];
  const out: Situation[] = [];
  for (let t = stepS; t < g.durationSeconds; t += stepS) {
    const x = featuresAt(g, t);
    out.push({seriesId, gameNumber: g.gameNumber, second: t, team: order[0], teamName: names[order[0]], won: winnerId === order[0], x});
    out.push({seriesId, gameNumber: g.gameNumber, second: t, team: order[1], teamName: names[order[1]], won: winnerId === order[1], x: x.map(v => -v)});
  }
  return out;
}

// How much each difference counts when comparing two situations, plus game time (minutes).
const WEIGHT: Record<string, number> = {gold: 1, kills: 0.1, towers: 0.5, inhibitors: 1, dragons: 0.7, grubs: 0.2,
  heralds: 0.3, atakhans: 0.7, barons: 1, baronActive: 1.5, elderActive: 2};
const TIME_WEIGHT = 0.4; // per minute

export function distance(a: Situation, b: Situation): number {
  let d = (TIME_WEIGHT * (a.second - b.second) / 60) ** 2;
  FEATURES.forEach((f, i) => { const w = WEIGHT[f]; if (w) d += (w * (a.x[i] - b.x[i])) ** 2; });
  return Math.sqrt(d);
}

export interface WhatIf { matches: Array<Situation & {distance: number}>; won: number; total: number; winRate: number }

/**
 * The k most similar situations from OTHER games, at most one per game (its closest minute).
 * Only matches within `maxTimeS` of game time are considered.
 */
export function whatIf(target: Situation, corpus: Situation[], k = 10, maxTimeS = 180): WhatIf {
  const best = new Map<string, Situation & {distance: number}>();
  for (const s of corpus) {
    if (s.seriesId === target.seriesId && s.gameNumber === target.gameNumber) continue;
    if (Math.abs(s.second - target.second) > maxTimeS) continue;
    const key = s.seriesId + '/' + s.gameNumber + '/' + s.team;
    const dist = distance(target, s);
    const prev = best.get(key);
    if (!prev || dist < prev.distance) best.set(key, {...s, distance: Math.round(dist * 1000) / 1000});
  }
  // One entry per game: keep the closer side.
  const perGame = new Map<string, Situation & {distance: number}>();
  for (const s of best.values()) {
    const key = s.seriesId + '/' + s.gameNumber;
    const prev = perGame.get(key);
    if (!prev || s.distance < prev.distance) perGame.set(key, s);
  }
  const matches = [...perGame.values()]
    .sort((a, b) => a.distance - b.distance || a.seriesId.localeCompare(b.seriesId) || a.gameNumber - b.gameNumber)
    .slice(0, k);
  const won = matches.filter(m => m.won).length;
  return {matches, won, total: matches.length, winRate: matches.length ? Math.round(won / matches.length * 1000) / 1000 : 0};
}
