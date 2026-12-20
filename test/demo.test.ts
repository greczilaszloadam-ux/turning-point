import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {generateDemo} from '../scripts/demo-data.js';
import {demoDraft} from '../scripts/demo-drafts.js';
import {loadSeries} from '../src/load.js';
import {detectMoments} from '../src/detect.js';
import {checkContent} from '../scripts/guard.mjs';

it('reproduces only the four specified SYNTHETIC games through the production loader',async()=>{
  const output=generateDemo();
  const stats=[];
  for(const [file,text] of Object.entries(output)){
    const path='demo/'+file;
    expect(readFileSync(path,'utf8').replaceAll('\r\n','\n')).toBe(text);
    expect(checkContent(path,text)).toEqual([]);
    expect(checkContent(path,text+' ')).toContain('GRID-like payload');
    expect(checkContent('another.ndjson',text)).toContain('GRID-like payload');
    const timeline=await loadSeries(path);
    const points=detectMoments(timeline);
    for(const g of timeline.games){
      const {draft,sides,selections}=demoDraft(timeline.seriesId,g.gameNumber);
      expect(Object.values(sides).sort()).toEqual(['blue','red']);
      expect(new Set(Object.values(draft).flat()).size).toBe(10);
      const bans=Object.values(selections).flatMap(d=>d.bans);
      expect(new Set([...Object.values(draft).flat(),...bans]).size).toBe(20);
      for(const team of ['Blue Demo','Red Demo'] as const)expect(draft[team]).toContain(selections[team].firstPick);
      const ps=points.filter(p=>p.gameNumber===g.gameNumber);
      expect(ps.length).toBeGreaterThan(0);
      expect(g.teamNames).toEqual({Blue:'Blue Demo',Red:'Red Demo'});
      expect(g.gold.length).toBe(g.durationSeconds/10+1);
      expect(ps.some(p=>p.type==='ace')).toBe(true);
      stats.push([g.durationSeconds/60,g.winner,g.kills.length,g.gold.at(-1)?.difference]);
      if(file.includes('comeback')){
        expect(g.gold.find(s=>s.second===1740)?.difference).toBe(2200);
        expect(g.gold.find(s=>s.second===1800)?.difference).toBe(-1200);
        expect(ps.some(p=>p.type==='throw-comeback')).toBe(true);
      }
    }
  }
  expect(stats).toEqual([[27,'Blue Demo',16,14900],[36,'Red Demo',18,-9400],[34,'Red Demo',12,-6200],[22,'Blue Demo',11,12600]]);
});
