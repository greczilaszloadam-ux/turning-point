import {describe, expect, it} from 'vitest';
import type {GameTimeline} from '../src/types.js';
import {annotateWhatIf, packCorpus, situationAt, situations, unpackCorpus, whatIf} from '../src/whatif.js';

function game(n: number, lead: number, winner: 'Alpha' | 'Beta'): GameTimeline {
  return {
    gameId: 'g' + n, gameNumber: n, durationSeconds: 1800, winner, teamNames: {a: 'Alpha', b: 'Beta'},
    gold: Array.from({length: 30}, (_, t) => ({second: t * 60, teams: {a: 10000 + lead * t / 30, b: 10000}, difference: lead * t / 30})),
    kills: [], objectives: [], pauses: [],
  };
}

describe('what if', () => {
  const corpus = [
    ...situations('s1', game(1, 3000, 'Alpha')),
    ...situations('s1', game(2, 3200, 'Alpha')),
    ...situations('s2', game(1, 2800, 'Beta')),
    ...situations('s3', game(1, -3000, 'Beta')),
  ];

  it('builds one situation per minute and team, mirrored', () => {
    const s = situations('x', game(1, 3000, 'Alpha'));
    expect(s).toHaveLength(58);
    expect(s[0].x[0]).toBeCloseTo(-s[1].x[0], 10);
    expect(s[0].won).toBe(true);
    expect(s[1].won).toBe(false);
  });

  it('finds similar situations in other games, one per game, and reports how they ended', () => {
    const target = situations('me', game(1, 3000, 'Beta')).find(s => s.second === 1200 && s.team === 'a')!;
    const r = whatIf(target, corpus, 4);
    expect(r.total).toBe(4);
    expect(new Set(r.matches.map(m => m.seriesId + m.gameNumber)).size).toBe(4);
    // Every other game has a side that led by about +2k at 20:00 (s3 via the mirrored Beta side).
    // Only in s2 did that side go on to lose.
    expect(r.won).toBe(3);
    expect(r.matches.find(m => m.seriesId === 's2')!.won).toBe(false);
    expect(r.matches.find(m => m.seriesId === 's3')!.team).toBe('b');
    expect(r.matches.every(m => m.x[0] > 1.5)).toBe(true);
  });

  it('never matches the same game and respects the time window', () => {
    const target = corpus.find(s => s.seriesId === 's1' && s.gameNumber === 1 && s.second === 600)!;
    const r = whatIf(target, corpus, 10, 60);
    expect(r.matches.some(m => m.seriesId === 's1' && m.gameNumber === 1)).toBe(false);
    expect(r.matches.every(m => Math.abs(m.second - 600) <= 60)).toBe(true);
  });

  it('packs and unpacks the corpus without losing matches', () => {
    const back = unpackCorpus(JSON.parse(JSON.stringify(packCorpus(corpus))));
    expect(back).toHaveLength(corpus.length);
    expect(back[0].teamName).toBe('Alpha');
    expect(back[1].teamName).toBe('Beta');
    const target = situations('me', game(1, 3000, 'Beta')).find(s => s.second === 1200 && s.team === 'a')!;
    expect(whatIf(target, back, 4).won).toBe(whatIf(target, corpus, 4).won);
  });

  it('takes a situation from either side of a game', () => {
    const g = game(1, 3000, 'Alpha');
    expect(situationAt('x', g, 1200, 'a')!.x[0]).toBeCloseTo(2, 5);
    expect(situationAt('x', g, 1200, 'b')!.x[0]).toBeCloseTo(-2, 5);
    expect(situationAt('x', g, 1200, 'a')!.won).toBe(true);
    expect(situationAt('x', g, 1200, 'nobody')).toBeUndefined();
  });

  it('adds a whatIf note one minute after each moment that has a team', () => {
    const g = game(1, 3000, 'Beta');
    const points = [{gameNumber: 1, gameClockSecond: 1140, team: 'a'}, {gameNumber: 1, gameClockSecond: 600}];
    const [withTeam, without] = annotateWhatIf('me', points, [g], corpus, 4);
    expect(withTeam.whatIf).toMatchObject({won: 3, total: 4, winRate: 0.75});
    expect(withTeam.whatIf!.examples).toHaveLength(3);
    expect(without.whatIf).toBeUndefined();
  });
});
