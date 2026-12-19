import {describe, expect, it} from 'vitest';
import type {Match} from '../src/patterns.js';
import {decisiveLine, weekWindow, weeklySummary} from '../src/weekly.js';

const m = (date: string, seriesId: string, gameNumber: number, won: boolean, extra: Partial<Match> = {}): Match => ({
  seriesId, date, opponent: 'Example Esports', tournament: 'Demo Cup', gameNumber, won, facts: [], ...extra,
});

describe('weekly summary', () => {
  const games = [
    m('2026-11-20T18:00:00Z', 's0', 1, true),
    m('2026-12-08T18:00:00Z', 's1', 1, true, {aheadAt14: true, decisive: {at: 1110, kind: 'steady-lead', phase: '14–25 min', type: 'teamfight', side: 'C9', objective: 'Baron'}}),
    m('2026-12-08T18:00:00Z', 's1', 2, false, {aheadAt14: false, decisive: {at: 905, kind: 'steady-lead', phase: '14–25 min', type: 'objective', side: 'opponent'}}),
    m('2026-12-14T18:00:00Z', 's2', 1, true, {aheadAt14: false, decisive: {at: 1700, kind: 'comeback', phase: '25+ min'}}),
  ];

  it('ends the window on the latest game day by default', () => {
    expect(weekWindow(games)).toEqual({from: '2026-12-08', to: '2026-12-14'});
    expect(weekWindow(games, '2026-11-21', 2)).toEqual({from: '2026-11-20', to: '2026-11-21'});
  });

  it('describes the decisive point without inventing anything', () => {
    expect(decisiveLine(games[1], 'Cloud9 Kia')).toBe('decided at 18:30: Cloud9 Kia teamfight at Baron');
    expect(decisiveLine(games[3], 'Cloud9 Kia')).toBe('comeback from behind, decided at 28:20: gold lead became decisive');
    expect(decisiveLine(games[0], 'Cloud9 Kia')).toMatch(/no single decisive point/);
  });

  it('summarises only the games in the window', () => {
    const md = weeklySummary(games, {team: 'Cloud9 Kia'});
    expect(md).toContain('**Record:** 2–1 in 3 games.');
    expect(md).toContain('**Ahead at 14:00:** 1 game, won 1. **Behind at 14:00:** 2, won 1.');
    expect(md).toContain('2026-12-08 vs Example Esports** (Demo Cup), games 1–1');
    expect(md).toContain('- vs Example Esports, game 2, 15:05: decided at 15:05: Example Esports objective');
    expect(md).not.toContain('s0');
    expect(md).toContain('Too few games this week');
  });

  it('handles an empty week', () => {
    expect(weeklySummary(games, {team: 'Cloud9 Kia', to: '2027-01-30'})).toContain('No games in this window.');
    expect(weeklySummary([], {team: 'Cloud9 Kia'})).toContain('npm run batch:c9');
  });
});
