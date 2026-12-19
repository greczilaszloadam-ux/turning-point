import {describe, expect, it} from 'vitest';
import {curve, perspective, sharedPaths, snapshot} from '../src/compare.js';
import type {Game} from '../src/model.js';

const game = (lead: number, duration = 1800): Game => ({gameId: 'g', gameNumber: 1, durationSeconds: duration, kills: [], objectives: [], pauses: [],
  gold: Array.from({length: 31}, (_, i) => ({second: i * 60, teams: {a: 0, b: 0}, difference: lead * i / 30})),
  teamNames: {a: 'Alpha', b: 'Beta'}} as Game);

describe('compare games', () => {
  it('views a game from the named team, else the first team', () => {
    expect(perspective(game(3000), 'Beta')).toBe('b');
    expect(perspective(game(3000), 'Nobody')).toBe('a');
  });
  it('flips the gold curve for the second team', () => {
    expect(curve(game(3000), 'b').at(-1)!.diff).toBe(-3000);
    expect(curve(game(3000), 'a').at(-1)!.diff).toBe(3000);
  });
  it('reports checkpoints from the chosen side and marks games that were over', () => {
    expect(snapshot(game(3000), 'a', 1200)!.gold).toBe(2);
    expect(snapshot(game(3000), 'b', 1200)!.gold).toBe(-2);
    expect(snapshot(game(3000, 1000), 'a', 1200)).toBeUndefined();
  });
  it('draws both curves on one scale', () => {
    const p = sharedPaths({label: 'A', game: game(3000), team: 'a', points: []}, {label: 'B', game: game(-6000, 1200), team: 'a', points: []});
    expect(p.max).toBe(6000);
    expect(p.end).toBe(1800);
    expect(p.a.split(' ')[0]).toBe('0.0,110.0');
  });
});
