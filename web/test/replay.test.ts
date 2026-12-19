import {describe, expect, it} from 'vitest';
import {advance, frameAt, nextMoment} from '../src/replay.js';
import type {Game, Moment} from '../src/model.js';

const game: Game = {gameId: 'g1', gameNumber: 1, durationSeconds: 1200, winner: 'Blue', kills: [], objectives: [], pauses: [],
  gold: [0, 300, 600, 900, 1200].map((second, i) => ({second, teams: {blue: 0, red: 0}, difference: [0, 500, 1500, -500, -2500][i]}))};
const m = (gameClockSecond: number, gameNumber = 1): Moment => ({gameNumber, gameClockSecond, type: 'teamfight', goldBefore: 0, goldAfter: 0, score: 1, reason: 'fight ' + gameClockSecond});
const points = [m(700), m(250), m(1000), m(100, 2)];

describe('replay live mode', () => {
  it('shows only what has happened so far', () => {
    const f = frameAt(game, points, 650);
    expect(f.revealed.map(p => p.gameClockSecond)).toEqual([250]);
    expect(f.difference).toBe(1500);
    expect(f.path.split(' ')).toHaveLength(3);
    expect(f.fresh).toBeUndefined();
  });
  it('flags a moment for 20 seconds after it happens', () => {
    expect(frameAt(game, points, 710).fresh?.gameClockSecond).toBe(700);
    expect(frameAt(game, points, 721).fresh).toBeUndefined();
  });
  it('clamps time to the game and finds the next moment in this game only', () => {
    expect(frameAt(game, points, 9999).second).toBe(1200);
    expect(nextMoment(game, points, 250)).toBe(700);
    expect(nextMoment(game, points, 1000)).toBeUndefined();
  });
  it('advances by speed and stops at the end', () => {
    expect(advance(0, 30, 250, 1200)).toEqual({second: 7.5, done: false});
    expect(advance(1195, 60, 250, 1200)).toEqual({second: 1200, done: true});
  });
});
