import {describe, expect, it} from 'vitest';
import type {GameTimeline} from '../src/types.js';
import {FEATURES, featuresAt, gameSamples, isHoldout, predict, train, winChance, winSwing, type WinModel} from '../src/winprob.js';

function game(diffs: number[], winner: string, extra: Partial<GameTimeline> = {}): GameTimeline {
  return {
    gameId: 'g', gameNumber: 1, durationSeconds: diffs.length * 60, winner,
    teamNames: {a: 'Alpha', b: 'Beta'},
    gold: diffs.map((d, i) => ({second: i * 60, teams: {a: 10000 + d, b: 10000}, difference: d})),
    kills: [], objectives: [], pauses: [], ...extra,
  };
}

const idx = (f: string) => FEATURES.indexOf(f as any);

describe('win probability features', () => {
  it('reads gold, kills and objectives from team A side', () => {
    const g = game([0, 1000, 2000, 3000], 'Alpha', {
      kills: [{second: 30, team: 'a'}, {second: 40, team: 'b'}, {second: 50, team: 'a'}],
      objectives: [
        {second: 100, kind: 'team-completed-slayBaron', team: 'b'},
        {second: 110, kind: 'player-completed-destroyTower', team: 'a'},
        {second: 120, kind: 'team-completed-destroyFortifier', team: 'a'},
        {second: 130, kind: 'player-completed-slayElderDragon', team: 'a'},
      ],
    });
    const x = featuresAt(g, 150);
    expect(x[idx('gold')]).toBe(2);
    expect(x[idx('kills')]).toBe(1);
    expect(x[idx('barons')]).toBe(-1);
    expect(x[idx('baronActive')]).toBe(-1);
    expect(x[idx('towers')]).toBe(1);
    expect(x[idx('inhibitors')]).toBe(1);
    expect(x[idx('elderActive')]).toBe(1);
    expect(x[idx('dragons')]).toBe(0);
    expect(featuresAt(g, 400)[idx('baronActive')]).toBe(0);
  });

  it('labels samples by winner name and skips short or unresolved games', () => {
    expect(gameSamples(game(Array(10).fill(0), 'Beta'), 's').every(s => s.y === 0)).toBe(true);
    expect(gameSamples(game(Array(10).fill(0), 'Alpha'), 's')).toHaveLength(9);
    expect(gameSamples(game([0, 0, 0], 'Alpha'), 's')).toHaveLength(0);
    expect(gameSamples(game(Array(10).fill(0), 'Nobody'), 's')).toHaveLength(0);
  });
});

describe('training and prediction', () => {
  const games = Array.from({length: 40}, (_, i) => {
    const lead = (i % 2 ? 1 : -1) * (500 + 100 * i);
    return game(Array.from({length: 30}, (_, t) => Math.round(lead * t / 30)), lead > 0 ? 'Alpha' : 'Beta');
  });
  const samples = games.flatMap((g, i) => gameSamples(g, String(i)));
  const fit = train(samples, {epochs: 400});
  const model = {version: 1, features: [...FEATURES], ...fit} as unknown as WinModel;

  it('learns that a gold lead means a higher win chance', () => {
    const x = (gold: number) => FEATURES.map(f => f === 'gold' ? gold : f === 'goldLate' ? gold * 0.5 : 0);
    expect(predict(fit, x(5))).toBeGreaterThan(0.8);
    expect(predict(fit, x(-5))).toBeLessThan(0.2);
  });

  it('gives complementary chances for the two teams and a signed swing', () => {
    const g = games[1];
    const a = winChance(model, g, 1200, 'a')!, b = winChance(model, g, 1200, 'b')!;
    expect(a + b).toBeCloseTo(1, 10);
    expect(winSwing(model, g, 600, 'a')!.swing).toBeGreaterThan(0);
    expect(winChance(model, g, 600, 'zzz')).toBeUndefined();
  });

  it('splits hold-out series stably', () => {
    const ids = Array.from({length: 500}, (_, i) => String(2700000 + i));
    const share = ids.filter(isHoldout).length / ids.length;
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.3);
    expect(isHoldout('2754505')).toBe(isHoldout('2754505'));
  });
});

import {annotateWin} from '../src/winprob.js';
describe('annotateWin', () => {
  it('adds a signed win-chance note to moments with a team', () => {
    const g = game(Array.from({length: 30}, (_, t) => t < 10 ? 0 : 3000), 'Alpha');
    const model = {version: 1, features: [...FEATURES], weights: FEATURES.map(f => f === 'gold' ? 0.5 : 0), bias: 0} as unknown as WinModel;
    const [a, b, none] = annotateWin([
      {gameNumber: 1, gameClockSecond: 600, team: 'a'},
      {gameNumber: 1, gameClockSecond: 600, team: 'b'},
      {gameNumber: 1, gameClockSecond: 600},
    ], [g], model);
    expect(a.win!.swing).toBeGreaterThan(0.2);
    expect(b.win!.swing).toBeCloseTo(-a.win!.swing, 3);
    expect(none.win).toBeUndefined();
  });
});
