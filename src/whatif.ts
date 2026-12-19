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

/** The situation of `team` at `second` in game `g` (features from that team's side). */
export function situationAt(seriesId: string, g: GameTimeline, second: number, team: string): Situation | undefined {
  const order = teamOrder(g);
  if (!order || !order.includes(team)) return undefined;
  const x = featuresAt(g, Math.min(g.durationSeconds, Math.max(0, second)));
  const names = g.teamNames ?? {};
  const won = g.winner === team || (g.winner !== undefined && names[team] === g.winner);
  return {seriesId, gameNumber: g.gameNumber, second, team, teamName: names[team], won, x: team === order[0] ? x : x.map(v => -v)};
}

/** Compact on-disk corpus: one row per situation, [seriesIndex, gameNumber, second, won(0/1), ...x]. */
export interface Corpus { version: 1; features: string[]; series: string[]; teamNames: Record<string, string[]>; rows: number[][] }

export function packCorpus(items: Situation[]): Corpus {
  const series: string[] = [], index = new Map<string, number>(), teamNames: Record<string, string[]> = {};
  const rows = items.map(s => {
    if (!index.has(s.seriesId)) { index.set(s.seriesId, series.length); series.push(s.seriesId); }
    const key = s.seriesId + '/' + s.gameNumber;
    teamNames[key] ??= [];
    let t = teamNames[key].indexOf(s.teamName ?? s.team);
    if (t < 0) { t = teamNames[key].length; teamNames[key].push(s.teamName ?? s.team); }
    return [index.get(s.seriesId)!, s.gameNumber, s.second, t, s.won ? 1 : 0, ...s.x.map(v => Math.round(v * 1000) / 1000)];
  });
  return {version: 1, features: [...FEATURES], series, teamNames, rows};
}

export function unpackCorpus(c: Corpus): Situation[] {
  return c.rows.map(([si, gameNumber, second, t, won, ...x]) => {
    const seriesId = c.series[si], name = c.teamNames[seriesId + '/' + gameNumber]?.[t] ?? String(t);
    return {seriesId, gameNumber, second, team: name, teamName: name, won: won === 1, x};
  });
}

export interface WhatIfNote { won: number; total: number; winRate: number;
  examples: Array<{seriesId: string; gameNumber: number; second: number; teamName?: string; won: boolean}> }

/**
 * For each moment with a team: how did the 10 most similar situations in other games end,
 * one minute after the moment (the state the moment created)?
 */
export function annotateWhatIf<P extends {gameNumber: number; gameClockSecond: number; team?: string}>(
  seriesId: string, points: P[], games: GameTimeline[], corpus: Situation[], k = 10): Array<P & {whatIf?: WhatIfNote}> {
  return points.map(p => {
    const g = games.find(x => x.gameNumber === p.gameNumber);
    const target = g && p.team ? situationAt(seriesId, g, p.gameClockSecond + 60, p.team) : undefined;
    if (!target) return {...p};
    const r = whatIf(target, corpus, k);
    if (!r.total) return {...p};
    return {...p, whatIf: {won: r.won, total: r.total, winRate: r.winRate,
      examples: r.matches.slice(0, 3).map(m => ({seriesId: m.seriesId, gameNumber: m.gameNumber, second: m.second, teamName: m.teamName, won: m.won}))}};
  });
}
