import { describe, it, expect } from 'vitest';
import { firstDecisiveMoment, median3, type DiffSample, type RankedMoment } from '../src/decisive.js';

const series = (pts: [number, number][]): DiffSample[] => pts.map(([t, diff]) => ({ t, diff }));
const m = (id: string, t: number, score: number, type = 'gold-swing'): RankedMoment => ({ id, t, score, type });

describe('median3', () => {
  it('removes a single-sample spike', () => {
    const out = median3(series([[0, 0], [10, 0], [20, 4500], [30, 0], [40, 0]]));
    expect(out.map((x) => x.diff)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('firstDecisiveMoment', () => {
  it('stomp: first time the lead reaches 2k and stays positive', () => {
    const s = series([[120, 100], [300, 800], [600, 2100], [900, 4000], [1200, 9000]]);
    const r = firstDecisiveMoment(s, [m('a', 590, 5), m('b', 650, 9), m('c', 1200, 20)]);
    // the cause precedes the crossing: 'a' (10 s before) beats 'b' (50 s after)
    expect(r).toEqual({ t: 600, kind: 'steady-lead', momentId: 'a' });
  });

  it('throw/comeback: last crossing into the winner\'s favour', () => {
    // winner was down 4k at 20:00, crossed to positive at 28:00
    const s = series([[120, 0], [600, -1500], [1200, -4000], [1500, -2000], [1680, 500], [1800, 3000]]);
    const r = firstDecisiveMoment(s, [m('early', 600, 50), m('baron', 1660, 30, 'objective'), m('fight', 1700, 25, 'teamfight')]);
    expect(r.kind).toBe('comeback');
    expect(r.t).toBe(1680);
    expect(r.momentId).toBe('baron');
  });

  it('back-and-forth: uses the final lead change, not the first', () => {
    // two samples per level, as in real 10 s data, so the median filter keeps each lead change
    const s = series([[120, 0], [130, 0], [400, 1500], [410, 1500], [700, -1200], [710, -1200], [1000, 800], [1010, 800], [1300, -900], [1310, -900], [1600, 2500], [1610, 2500]]);
    expect(firstDecisiveMoment(s, []).t).toBe(1600);
  });

  it('ignores a one-sample dip thanks to the median filter', () => {
    const s = series([[120, 500], [300, 2200], [310, -3000], [320, 2300], [600, 4000]]);
    const r = firstDecisiveMoment(s, []);
    // smoothed: 300 -> 500 (median of 500, 2200, -3000), 310 -> 2200: first 2k lead is at 310
    expect(r).toMatchObject({ kind: 'steady-lead', t: 310 });
  });

  it('excludes end-game consequence types from the chosen moment', () => {
    const s = series([[120, 100], [600, 2500], [900, 5000]]);
    const r = firstDecisiveMoment(s, [m('push', 610, 99, 'base-push'), m('swing', 590, 10)]);
    expect(r.momentId).toBe('swing');
  });

  it('winner behind on gold at the end (base race) -> undetermined', () => {
    const s = series([[120, 0], [600, 1000], [1200, -500], [1500, -800]]);
    expect(firstDecisiveMoment(s, [])).toEqual({ t: null, kind: 'behind-win', momentId: null });
  });

  it('an even game decided late waits for a meaningful lead, not a 50 gold edge', () => {
    const pts: [number, number][] = [];
    for (let t = 120; t < 1510; t += 10) pts.push([t, t % 20 ? -100 : 150 - 300]);
    pts.push([1510, 50], [1520, 60], [1530, 1800], [1540, 2500], [1550, 3000]);
    expect(firstDecisiveMoment(series(pts), []).t).toBe(1540);
  });

  it('a stomp with a tiny early deficit is a steady lead, not a comeback', () => {
    const s = series([[120, -50], [130, -20], [300, 400], [600, 2100], [900, 4000], [1200, 6000]]);
    expect(firstDecisiveMoment(s, [])).toMatchObject({ kind: 'steady-lead', t: 600 });
  });

  it('remakes and very short games are undetermined', () => {
    const s = series([[120, 0], [150, 300], [180, 400], [210, 500]]);
    expect(firstDecisiveMoment(s, []).kind).toBe('undetermined');
  });

  it('a modest stomp that never reaches 2k still gets a moment', () => {
    const s = series([[120, 100], [300, 600], [600, 1100], [900, 1800], [910, 1800]]);
    expect(firstDecisiveMoment(s, [])).toMatchObject({ kind: 'steady-lead', t: 600 });
  });
});
