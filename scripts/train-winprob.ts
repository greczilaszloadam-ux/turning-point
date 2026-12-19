// Trains the win-probability model on every LoL series in the local GRID starter folder.
// Writes only aggregate numbers (weights + hold-out metrics): src/winprob-model.json and docs/WINPROB.md.
// Run: npx tsx scripts/train-winprob.ts   (WebStorm: "Train win probability")
import {readdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {loadSeries} from '../src/load.js';
import {FEATURES, evaluate, gameSamples, isHoldout, train, type Sample, type WinModel} from '../src/winprob.js';

const root = resolve(process.env.STL_DATA_DIR ?? '../stl-hackathon-2026-grid-starter');
const dir = join(root, 'lol');
const files = (await readdir(dir)).filter(f => /^events_\d+_grid\.jsonl(\.zst)?$/.test(f)).sort();
const trainSet: Sample[] = [], testSet: Sample[] = [];
let series = 0, games = 0, testGames = 0, skipped = 0;
for (const [i, f] of files.entries()) {
  try {
    const s = await loadSeries(join(dir, f));
    const hold = isHoldout(s.seriesId);
    for (const g of s.games) {
      const samples = gameSamples(g, s.seriesId);
      if (!samples.length) { skipped++; continue; }
      games++;
      if (hold) testGames++;
      (hold ? testSet : trainSet).push(...samples);
    }
    series++;
  } catch (e) {
    skipped++;
    console.warn('skip', f, (e as Error).message);
  }
  if ((i + 1) % 50 === 0) console.log(`${i + 1}/${files.length} series read`);
}
const fit = train(trainSet);
const m = evaluate(fit, testSet);
const model: WinModel = {
  version: 1, features: [...FEATURES], weights: fit.weights.map(w => Math.round(w * 1e5) / 1e5),
  bias: Math.round(fit.bias * 1e5) / 1e5,
  trainedOn: {series, games: games - testGames, samples: trainSet.length},
  holdout: {games: testGames, samples: m.samples, brier: m.brier, logLoss: m.logLoss, accuracy: m.accuracy,
    accuracyAt15: m.accuracyAt15, calibration: m.calibration},
};
await writeFile('src/winprob-model.json', JSON.stringify(model, null, 2) + '\n');

const pct = (v: number) => (v * 100).toFixed(1) + '%';
const md = `# Win-probability model

Logistic regression trained locally on the GRID LoL series (${series} series, ${games} games; ${skipped} games skipped
because they were shorter than 5 minutes or had no winner or gold data). One sample per game minute.
About one series in five is held out for testing (split by series id, so no game is in both sets).
Only these aggregate numbers are committed; no GRID events or per-game data are stored.

| Feature (team A − team B) | Weight |
|---|---|
${FEATURES.map((f, i) => `| ${f} | ${model.weights[i]} |`).join('\n')}
| bias | ${model.bias} |

## Hold-out results (${testGames} games, ${m.samples} minute samples)
- Brier score: ${m.brier} (lower is better; always saying 50% scores 0.25)
- Log loss: ${m.logLoss}
- Accuracy: ${pct(m.accuracy)} overall, ${pct(m.accuracyAt15)} at 15:00

| Predicted | Mean predicted | Actual win rate | Samples |
|---|---|---|---|
${m.calibration.map(b => `| ${pct(b.from)}–${pct(b.to)} | ${pct(b.predicted)} | ${pct(b.actual)} | ${b.n} |`).join('\n')}

This is an association model, not a cause: it says how often teams in a similar state went on to win.
`;
await writeFile('docs/WINPROB.md', md);
console.log(md);
