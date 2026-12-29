/**
 * Anyone can run this: checks the committed draft weights on the public 2026 drafts in data/public-drafts.json.
 * The weights were fitted on games before 2026, so none of these drafts were used to fit them. Run: npm run draft:check
 */
import {readFile} from 'node:fs/promises';
import {checkDraftModel} from '../src/draftCheck.js';
import {fromPublic,type PublicDrafts} from '../web/src/draftLab.js';

const data=JSON.parse(await readFile(new URL('../data/public-drafts.json',import.meta.url),'utf8')) as PublicDrafts;
const r=checkDraftModel(fromPublic(data)),pct=(x:number)=>(100*x).toFixed(1)+'%';
console.log(`${data.games.length} public drafts (${data.source}, ${data.licence}). First ${r.warmup} build the history; ${r.games} tested, ${r.skipped} skipped (non-standard draft order).`);
console.table({
  'Draft model':{'first guess':pct(r.next.top1),'first three':pct(r.next.top3),'first five':pct(r.next.top5)},
  'Most popular champions':{'first guess':pct(r.popular.top1),'first three':pct(r.popular.top3),'first five':pct(r.popular.top5)}
});
console.log(`Win chance right in ${pct(r.win.accuracy)} of ${r.win.games} games; picking the team with better form: ${pct(r.win.betterForm)}.`);
