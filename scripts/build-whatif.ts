// Builds the local "what if" corpus: one situation per game minute and team, from every LoL series
// in the GRID starter folder. Writes ../out/whatif-corpus.json (gitignored, derived from GRID data:
// never commit it). `npm run batch:c9` then adds a whatIf note to every moment.
// Run: npx tsx scripts/build-whatif.ts   (WebStorm: "Build what-if corpus")
import {mkdir, readdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {loadSeries} from '../src/load.js';
import {packCorpus, situations, type Situation} from '../src/whatif.js';

const root = resolve(process.env.STL_DATA_DIR ?? '../stl-hackathon-2026-grid-starter');
const out = resolve('../out');
const dir = join(root, 'lol');
const files = (await readdir(dir)).filter(f => /^events_\d+_grid\.jsonl(\.zst)?$/.test(f)).sort();
const all: Situation[] = [];
let skipped = 0;
for (const [i, f] of files.entries()) {
  try {
    const s = await loadSeries(join(dir, f));
    for (const g of s.games) {
      if (g.durationSeconds < 300) { skipped++; continue; }
      const items = situations(s.seriesId, g);
      if (!items.length) skipped++;
      all.push(...items);
    }
  } catch (e) {
    skipped++;
    console.warn('skip', f, (e as Error).message);
  }
  if ((i + 1) % 50 === 0) console.log(`${i + 1}/${files.length} series read`);
}
await mkdir(out, {recursive: true});
await writeFile(join(out, 'whatif-corpus.json'), JSON.stringify(packCorpus(all)));
console.log(`what-if corpus: ${all.length} situations, ${skipped} games skipped -> ${join(out, 'whatif-corpus.json')}`);
