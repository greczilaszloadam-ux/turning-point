import {it, expect} from 'vitest';
import {loadSeries} from '../src/load.js';

it('reads a hand-made feed without modifying the fixture', async () => {
  const x = await loadSeries('test/fixture.ndjson');
  expect(x.games[0]?.kills).toHaveLength(1);
  expect(x.games[0]?.objectives).toMatchObject([{kind:'player-completed-destroyFortifier',team:'t1'}]);
  expect(x.games[0]?.kills[0].players).toMatchObject([{team:'t1',x:1,y:2},{team:'t2',x:3,y:4}]);
  expect(x.games[0]?.objectives[0].players).toMatchObject([{team:'t1',x:9,y:10}]);
  expect(x.games[0]?.winner).toBe('Blue');
});



import {writeFileSync,mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {it as it2,expect as expect2} from 'vitest';
import {loadSeries as load2} from '../src/load.js';
it2('keeps the first team order when the feed reorders teams', async () => {
  const dir=mkdtempSync(join(tmpdir(),'tp-'));
  const game=(sec:number,teams:any[])=>({games:[{id:'g1',clock:{currentSeconds:sec},teams}]});
  const lines=[
    {occurredAt:'t',events:[{id:'1',type:'series-started-game',actor:{type:'series',id:'s',stateDelta:{games:[{id:'g1'}]}},seriesState:game(0,[{id:'x',name:'X',netWorth:500},{id:'y',name:'Y',netWorth:400}])}]},
    {occurredAt:'t',events:[{id:'2',type:'tick',seriesState:game(20,[{id:'y',name:'Y',netWorth:900},{id:'x',name:'X',netWorth:2000}])}]},
  ];
  const file=join(dir,'events_1_grid.jsonl');
  writeFileSync(file,lines.map(l=>JSON.stringify(l)).join('\n'));
  const s=await load2(file);
  expect2(s.games[0].gold.map(g=>g.difference)).toEqual([100,1100]);
});

it2('ignores a bogus forward jump of the game clock', async () => {
  const dir=mkdtempSync(join(tmpdir(),'tp-'));
  const game=(sec:number,nw:number)=>({games:[{id:'g1',clock:{currentSeconds:sec},teams:[{id:'x',name:'X',netWorth:nw},{id:'y',name:'Y',netWorth:400}]}]});
  const ev=(id:string,type:string,sec:number,nw:number,extra:any={})=>({occurredAt:'t',events:[{id,type,seriesState:game(sec,nw),...extra}]});
  const lines=[
    ev('1','series-started-game',0,500,{actor:{type:'series',id:'s',stateDelta:{games:[{id:'g1'}]}}}),
    ev('2','tick',600,700),
    ev('3','tick',1200,800),
    ev('4','tick',1500,900),
    ev('5','tick',752154,1000),
    ev('6','tick',1520,1100),
  ];
  const file=join(dir,'events_2_grid.jsonl');
  writeFileSync(file,lines.map(l=>JSON.stringify(l)).join('\n'));
  const s=await load2(file);
  expect2(s.games[0].durationSeconds).toBe(1520);
  expect2(Math.max(...s.games[0].gold.map(g=>g.second))).toBeLessThanOrEqual(1520);
});

it('names the file and line of a damaged feed',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'tp-bad-'));
  const file=join(dir,'events_1_grid.jsonl');
  writeFileSync(file,'{"events":[]}\n{"events":[{"ty');
  await expect(loadSeries(file)).rejects.toThrow('events_1_grid.jsonl line 2 is not valid JSON');
  writeFileSync(file,'{"id":1}\n');
  await expect(loadSeries(file)).rejects.toThrow('line 1 has no events list');
});
