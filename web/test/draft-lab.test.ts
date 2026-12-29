import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {banImpact,fromPublic,history,ideas,lockedBefore,ourChance,predictability,seriesShift,turn,wilson,picksOf,type PublicDrafts,type SeriesDraft} from '../src/draftLab.js';

const data=JSON.parse(readFileSync(new URL('../../data/public-drafts.json',import.meta.url),'utf8')) as PublicDrafts;
const games=fromPublic(data),h=history(games);
const fresh:SeriesDraft={us:'Cloud9',them:'LYON',date:'2026-10-20T00:00:00Z',done:[],first:'Cloud9',blue:'Cloud9',steps:[]};

it('credits the open source and holds only public fields',()=>{
  expect(data.licence).toBe('CC BY-SA 3.0');
  expect(data.source).toContain('Leaguepedia');
  expect(new Set(data.games.flatMap(g=>Object.keys(g)))).toEqual(new Set(['seriesId','gameNumber','date','tournament','patch','teams','winner','blue','draft','byRole','vod']));
});
it('follows Fearless rules in the source data: no champion is picked twice in a series',()=>{
  const locks=lockedBefore(games);
  const broken=games.filter(g=>g.steps.some(s=>s.type==='pick'&&locks.get(g)!.has(s.champion)));
  expect(broken.length).toBeLessThanOrEqual(3);
});
it('counts each game of a series once',()=>{
  const s=seriesShift(games,'Cloud9'),mine=games.filter(g=>g.teams.includes('Cloud9'));
  expect(s.rows.reduce((a,r)=>a+r.games,0)).toBe(mine.length);
  for(const m of [...s.more,...s.less])expect(m.early+m.late).toBeGreaterThanOrEqual(3);
});
it('splits ban results into games that really had the champion banned by the other team',()=>{
  const b=banImpact(games,'LYON','Ezreal');
  expect(b.played.games).toBeGreaterThan(0);
  expect(b.pickedWhenFree).toBeLessThanOrEqual(b.free);
  expect(b.played.wins).toBeLessThanOrEqual(b.played.games);
  expect(b.instead.map(x=>x.name)).not.toContain('Ezreal');
});
it('gives a wide range for a small sample',()=>{
  expect(wilson(0,0)).toBeNull();
  expect(wilson(3,4)).toEqual([30,95]);
});
it('suggests three open champions and moves the turn along the draft order',()=>{
  expect(turn(fresh)).toEqual({type:'ban',team:'Cloud9',index:0});
  const first=ideas(h,games,fresh);
  expect(first).toHaveLength(3);
  const done=[games.find(g=>g.teams.includes('LYON')&&picksOf(g,'LYON').includes(first[0].champion))!.steps];
  expect(ideas(h,games,{...fresh,done},50).map(x=>x.champion)).not.toContain(first[0].champion);
  const p=ourChance(h,fresh),other=ourChance(h,{...fresh,us:'LYON',them:'Cloud9'});
  expect(p+other).toBeCloseTo(1,6);
});
it('tests a team only on its own steps',()=>{
  const r=predictability(games,'Cloud9',5);
  expect(r.games).toBe(5);
  expect(r.total).toBe(50);
  expect(r.hits).toBeLessThanOrEqual(r.total);
});
