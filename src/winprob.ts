import type {GameTimeline} from './types.js';

/**
 * Win probability: a small logistic regression over the game state at one second.
 * Every feature is a difference "team A minus team B", where team A is the first team key
 * of the game's first gold sample (the same order as GameTimeline.gold[].difference).
 * Trained locally by scripts/train-winprob.ts; only the weights are committed.
 */
export const FEATURES = [
  'gold',        // gold difference in thousands
  'goldLate',    // gold difference in thousands × (minutes / 30): the same lead matters more late
  'kills',
  'towers',
  'inhibitors',
  'dragons',     // elemental dragons, not Elder
  'grubs',
  'heralds',
  'atakhans',
  'barons',
  'baronActive', // a Baron taken in the last 180 s
  'elderActive', // an Elder Dragon taken in the last 150 s
] as const;
export type Feature = typeof FEATURES[number];

export interface WinModel {
  version: 1;
  features: Feature[];
  weights: number[];
  bias: number;
  trainedOn: {series: number; games: number; samples: number};
  holdout: {games: number; samples: number; brier: number; logLoss: number; accuracy: number;
    accuracyAt15: number; calibration: Array<{from: number; to: number; predicted: number; actual: number; n: number}>};
}

const KIND: Array<[Feature, RegExp]> = [
  ['inhibitors', /destroy(?:Fortifier|Inhibitor)/i],
  ['towers', /destroyTower/i],
  ['grubs', /grub/i],
  ['heralds', /herald/i],
  ['atakhans', /atakhan/i],
  ['barons', /baron/i],
  ['dragons', /dragon|drake/i],
];
const isElder = (kind: string) => /elder/i.test(kind);

export function teamOrder(g: GameTimeline): [string, string] | undefined {
  const keys = g.gold[0] ? Object.keys(g.gold[0].teams) : Object.keys(g.teamNames ?? {});
  return keys.length === 2 ? [keys[0], keys[1]] : undefined;
}

/** Gold difference (team A − team B) of the last sample at or before `second`. */
export function goldAt(g: GameTimeline, second: number): number {
  let diff = 0;
  for (const s of g.gold) { if (s.second > second) break; diff = s.difference; }
  return diff;
}

/** Feature vector at `second`, from team A's side. */
export function featuresAt(g: GameTimeline, second: number): number[] {
  const order = teamOrder(g);
  const f: Record<Feature, number> = Object.fromEntries(FEATURES.map(k => [k, 0])) as Record<Feature, number>;
  if (!order) return FEATURES.map(() => 0);
  const sign = (team?: string) => team === order[0] ? 1 : team === order[1] ? -1 : 0;
  const gold = goldAt(g, second) / 1000;
  f.gold = gold;
  f.goldLate = gold * (second / 1800);
  for (const k of g.kills) if (k.second <= second) f.kills += sign(k.team);
  for (const o of g.objectives) {
    if (o.second > second) continue;
    const s = sign(o.team);
    if (!s) continue;
    if (isElder(o.kind)) { if (second - o.second <= 150) f.elderActive += s; continue; }
    const hit = KIND.find(([, re]) => re.test(o.kind));
    if (!hit) continue;
    f[hit[0]] += s;
    if (hit[0] === 'barons' && second - o.second <= 180) f.baronActive += s;
  }
  return FEATURES.map(k => f[k]);
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-Math.max(-35, Math.min(35, z))));

export function predict(model: Pick<WinModel, 'weights' | 'bias'>, x: number[]): number {
  let z = model.bias;
  for (let i = 0; i < x.length; i++) z += model.weights[i] * x[i];
  return sigmoid(z);
}

/** Probability that `team` (a team id of this game) wins, judged at `second`. */
export function winChance(model: WinModel, g: GameTimeline, second: number, team: string): number | undefined {
  const order = teamOrder(g);
  if (!order || !order.includes(team)) return undefined;
  const p = predict(model, featuresAt(g, second));
  return team === order[0] ? p : 1 - p;
}

/**
 * Win-chance change for `team` across a moment: from just before it starts to after it has settled.
 * Positive = the moment helped `team`.
 */
export function winSwing(model: WinModel, g: GameTimeline, second: number, team: string,
  beforeS = 5, afterS = 60): {before: number; after: number; swing: number} | undefined {
  const before = winChance(model, g, Math.max(0, second - beforeS), team);
  const after = winChance(model, g, Math.min(g.durationSeconds, second + afterS), team);
  if (before === undefined || after === undefined) return undefined;
  return {before, after, swing: after - before};
}

export interface Sample { x: number[]; y: 0 | 1; second: number; group: string }

/** One sample per `stepS` seconds from team A's side; y = 1 when team A won. */
export function gameSamples(g: GameTimeline, group: string, stepS = 60, minGameS = 300): Sample[] {
  const order = teamOrder(g);
  if (!order || !g.winner || g.durationSeconds < minGameS || !g.gold.length) return [];
  const names = g.teamNames ?? {};
  const winnerId = order.find(id => id === g.winner || names[id] === g.winner);
  if (!winnerId) return [];
  const y = winnerId === order[0] ? 1 : 0;
  const out: Sample[] = [];
  for (let t = stepS; t < g.durationSeconds; t += stepS) out.push({x: featuresAt(g, t), y, second: t, group});
  return out;
}

/**
 * Deterministic logistic regression: standardise features, full-batch gradient descent with
 * L2 regularisation, then fold the scaling back into raw-feature weights.
 */
export function train(samples: Sample[], opts: {epochs?: number; rate?: number; l2?: number} = {}) {
  const {epochs = 1500, rate = 0.5, l2 = 1e-3} = opts;
  const n = samples.length, d = FEATURES.length;
  if (!n) throw Error('No training samples');
  const mean = Array(d).fill(0), sd = Array(d).fill(0);
  for (const s of samples) s.x.forEach((v, i) => mean[i] += v / n);
  for (const s of samples) s.x.forEach((v, i) => sd[i] += (v - mean[i]) ** 2 / n);
  for (let i = 0; i < d; i++) sd[i] = Math.sqrt(sd[i]) || 1;
  const xs = samples.map(s => s.x.map((v, i) => (v - mean[i]) / sd[i]));
  const w = Array(d).fill(0);
  let b = 0;
  for (let e = 0; e < epochs; e++) {
    const gw = Array(d).fill(0);
    let gb = 0;
    for (let j = 0; j < n; j++) {
      let z = b;
      for (let i = 0; i < d; i++) z += w[i] * xs[j][i];
      const err = sigmoid(z) - samples[j].y;
      gb += err / n;
      for (let i = 0; i < d; i++) gw[i] += err * xs[j][i] / n;
    }
    for (let i = 0; i < d; i++) w[i] -= rate * (gw[i] + l2 * w[i]);
    b -= rate * gb;
  }
  const weights = w.map((v, i) => v / sd[i]);
  const bias = b - w.reduce((acc, v, i) => acc + v * mean[i] / sd[i], 0);
  return {weights, bias};
}

export function evaluate(model: Pick<WinModel, 'weights' | 'bias'>, samples: Sample[]) {
  let brier = 0, logLoss = 0, correct = 0, n15 = 0, c15 = 0;
  const buckets = Array.from({length: 10}, (_, i) => ({from: i / 10, to: (i + 1) / 10, p: 0, y: 0, n: 0}));
  for (const s of samples) {
    const p = predict(model, s.x);
    brier += (p - s.y) ** 2;
    logLoss += -(s.y ? Math.log(Math.max(p, 1e-12)) : Math.log(Math.max(1 - p, 1e-12)));
    if ((p >= 0.5 ? 1 : 0) === s.y) correct++;
    if (s.second === 900) { n15++; if ((p >= 0.5 ? 1 : 0) === s.y) c15++; }
    const b = buckets[Math.min(9, Math.floor(p * 10))];
    b.p += p; b.y += s.y; b.n++;
  }
  const n = samples.length || 1;
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return {
    samples: samples.length, brier: r(brier / n), logLoss: r(logLoss / n), accuracy: r(correct / n),
    accuracyAt15: r(n15 ? c15 / n15 : 0),
    calibration: buckets.filter(b => b.n).map(b => ({from: b.from, to: b.to, predicted: r(b.p / b.n), actual: r(b.y / b.n), n: b.n})),
  };
}

/** Stable hold-out split: about one series in five. */
export function isHoldout(seriesId: string): boolean {
  let h = 2166136261;
  for (const c of seriesId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h % 5 === 0;
}

export interface WinNote { team: string; before: number; after: number; swing: number }

/**
 * Adds the win-chance change to each detected moment, from the side of the moment's team.
 * Moments without a team (e.g. an even teamfight) get no note.
 */
export function annotateWin<P extends {gameNumber: number; gameClockSecond: number; team?: string}>(
  points: P[], games: GameTimeline[], model: WinModel): Array<P & {win?: WinNote}> {
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return points.map(p => {
    const g = games.find(x => x.gameNumber === p.gameNumber);
    const s = g && p.team ? winSwing(model, g, p.gameClockSecond, p.team) : undefined;
    return s ? {...p, win: {team: p.team!, before: r(s.before), after: r(s.after), swing: r(s.swing)}} : {...p};
  });
}
