import {expect,it} from 'vitest';
import {assignRoles,DraftHistory,nextMoves,openRoles,ORDER,winChance,type DraftGame} from '../src/draftModel.js';
import scores from '../src/draftScores.json' with {type:'json'};

const roleNames=['Top','Jungle','Mid','Bot','Support'];
function game(n:number,winner='A'):DraftGame{
  const picks={A:['a1','a2','a3','a4','a5'],B:['b1','b2','b3','b4','b5']},bans={A:['x1','x2','x3','x4','x5'],B:['y1','y2','y3','y4','y5']};
  const at={A:{pick:0,ban:0},B:{pick:0,ban:0}};
  return {seriesId:String(n),gameNumber:1,date:new Date(Date.UTC(2026,0,1+n)).toISOString(),teams:['A','B'],winner,sides:{A:'blue',B:'red'},
    steps:ORDER.map(o=>{const team=o.first?'A' as const:'B' as const;return {type:o.type,team,champion:(o.type==='pick'?picks:bans)[team][at[team][o.type]++]}}),
    rolePicks:Object.fromEntries((['A','B'] as const).map(t=>[t,Object.fromEntries(roleNames.map((r,i)=>[r,picks[t][i]]))]))};
}
const h=new DraftHistory();
for(let i=0;i<20;i++)h.add(game(i));
const state={date:'2026-02-01T00:00:00Z',first:'A',second:'B',locked:[] as string[],steps:[]};

it('follows the professional order: six bans, six picks, four bans, four picks, ten steps each',()=>{
  expect(ORDER.map(o=>o.type[0]).join('')).toBe('bbbbbbppppppbbbbpppp');
  expect(ORDER.filter(o=>o.first)).toHaveLength(10);
});
it('never offers a locked or taken champion, and the chances add up to one',()=>{
  const list=nextMoves(h,{...state,locked:['a1'],steps:[{type:'ban',team:'A',champion:'x1'}]},'A','pick',6);
  expect(list.map(m=>m.champion)).not.toContain('a1');
  expect(list.map(m=>m.champion)).not.toContain('x1');
  expect(list.reduce((a,m)=>a+m.chance,0)).toBeCloseTo(1,6);
});
it('expects a team to pick its own champions',()=>{
  expect(nextMoves(h,state,'A','pick',6).slice(0,5).map(m=>m.champion).sort()).toEqual(['a1','a2','a3','a4','a5']);
});
it('tracks which roles are still open',()=>{
  const open=openRoles(h,['a1','a2']);
  expect(open[0]).toBeLessThan(0.1);
  expect(open[4]).toBeGreaterThan(0.9);
  expect(assignRoles(h,['a3','a1'])).toEqual({Top:'a1',Mid:'a3'});
});
it('gives the team in form the better chance, whichever way round it is asked',()=>{
  const p=winChance(h,state),q=winChance(h,{...state,first:'B',second:'A'});
  expect(p).toBeGreaterThan(0.5);
  expect(q).toBeLessThan(0.5);
});
it('ships scores measured on games the model did not see',()=>{
  expect(scores.split).toBe('2026-01-01');
  expect(scores.testGames).toBeGreaterThan(400);
  expect(scores.next.all.top3).toBeGreaterThan(scores.next.metaBaseline.top3);
});
