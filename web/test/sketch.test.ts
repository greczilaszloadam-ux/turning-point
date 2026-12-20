import {describe, expect, it} from 'vitest';
import {addPoint, loadSketch, momentSketchKey, norm, saveSketch, sketchKey, strokePath, type Stroke} from '../src/sketch.js';

class Mem { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null } setItem(k: string, v: string) { this.m.set(k, v) } removeItem(k: string) { this.m.delete(k) } }

describe('drawing on the paused video', () => {
  it('normalises and clamps points to the box', () => {
    expect(norm(320, 90, 640, 360)).toEqual([0.5, 0.25]);
    expect(norm(-5, 999, 640, 360)).toEqual([0, 1]);
  });
  it('draws an arrow as a line plus a two-stroke head', () => {
    const d = strokePath({kind: 'arrow', color: '#fff', points: [[0, 0.5], [0.3, 0.5], [0.5, 0.5]]}, 200, 100);
    expect(d.startsWith('M0.0 50.0 L100.0 50.0')).toBe(true);
    expect(d.match(/M100\.0 50\.0/g)).toHaveLength(2);
  });
  it('skips points that barely moved', () => {
    expect(addPoint([[0.5, 0.5]], [0.501, 0.5])).toHaveLength(1);
    expect(addPoint([[0.5, 0.5]], [0.52, 0.5])).toHaveLength(2);
  });
  it('saves per moment, removes when cleared and ignores bad data', () => {
    const s = new Mem(), key = sketchKey('101', 2, 612.4);
    expect(key).toBe('tp-sketch:101:2:612');
    const strokes: Stroke[] = [{kind: 'free', color: '#ffd36b', points: [[0.123456, 0.5], [0.2, 0.6]]}];
    saveSketch(s, key, strokes);
    expect(loadSketch(s, key)[0].points[0]).toEqual([0.1235, 0.5]);
    saveSketch(s, key, []);
    expect(s.m.has(key)).toBe(false);
    s.setItem(key, '{oops');
    expect(loadSketch(s, key)).toEqual([]);
  });
});

it('separates same-second sketches while keeping the original key on the first event',()=>{
  const points=['teamfight','ace'].map(type=>({type,gameClockSecond:950,team:'a'}));
  expect(momentSketchKey('s',1,points[0],points)).toBe(sketchKey('s',1,950));
  expect(momentSketchKey('s',1,points[1],points)).not.toBe(sketchKey('s',1,950));
});
