/** TD-96b: drawing on the paused video. Coordinates are 0..1 of the player box, so drawings survive resizing. */
export type Pt = [number, number];
export interface Stroke { kind: 'free' | 'arrow'; color: string; points: Pt[] }
export const COLORS = ['#ffd36b', '#dfe0e2', '#ff7a6b', '#ffffff'] as const;
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const sketchKey = (seriesId: string, gameNumber: number, second: number) => `tp-sketch:${seriesId}:${gameNumber}:${Math.round(second)}`;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const norm = (x: number, y: number, w: number, h: number): Pt => [clamp(x / Math.max(1, w)), clamp(y / Math.max(1, h))];

/** SVG path for a stroke in a w×h box; an arrow gets a head at its last point. */
export function strokePath(s: Stroke, w: number, h: number): string {
  const pts = s.kind === 'arrow' && s.points.length > 1 ? [s.points[0], s.points.at(-1)!] : s.points;
  if (!pts.length) return '';
  const xy = pts.map(([x, y]) => [x * w, y * h]);
  let d = xy.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
  if (s.kind === 'arrow' && xy.length === 2) {
    const [[x1, y1], [x2, y2]] = xy, a = Math.atan2(y2 - y1, x2 - x1), size = Math.max(10, Math.min(w, h) * 0.04);
    for (const turn of [Math.PI * 0.8, -Math.PI * 0.8])
      d += ` M${x2.toFixed(1)} ${y2.toFixed(1)} L${(x2 + size * Math.cos(a + turn)).toFixed(1)} ${(y2 + size * Math.sin(a + turn)).toFixed(1)}`;
  }
  return d;
}

/** Drop near-duplicate points so a freehand stroke stays small in storage. */
export function addPoint(points: Pt[], p: Pt, min = 0.004): Pt[] {
  const last = points.at(-1);
  return last && Math.hypot(p[0] - last[0], p[1] - last[1]) < min ? points : [...points, p];
}

export function loadSketch(store: Store | undefined, key: string): Stroke[] {
  try { const v = JSON.parse(store?.getItem(key) ?? '[]'); return Array.isArray(v) ? v.filter(s => s && Array.isArray(s.points)) : []; }
  catch { return []; }
}
export function saveSketch(store: Store | undefined, key: string, strokes: Stroke[]) {
  if (!store) return;
  if (strokes.length) store.setItem(key, JSON.stringify(strokes.map(s => ({...s, points: s.points.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)])}))));
  else store.removeItem(key);
}

type Identity={gameClockSecond:number;type:string;team?:string};
// Keep existing keys for unique timestamps and the first moment at a shared second.
export function momentSketchKey(series:string,game:number,selected:Identity|null,points:Identity[]){
  const second=selected?.gameClockSecond??0;
  const base=sketchKey(series,game,second);
  if(!selected)return base;
  const first=points.find(p=>p.gameClockSecond===second);
  return first&&first.type===selected.type&&first.team===selected.team&&second!==0
    ?base:base+':'+selected.type+':'+(selected.team??'-');
}
