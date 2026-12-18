import {it,expect} from 'vitest';
import {describeGame,patterns,phases} from '../../src/patterns.js';
import type {GameTimeline} from '../../src/types.js';
const info={seriesId:'s',date:'today',opponent:'Red',tournament:'Split'};
const g:GameTimeline={gameId:'id',gameNumber:2,teamNames:{a:'Blue',b:'Red'},winner:'Blue',durationSeconds:1800,gold:[],kills:[],pauses:[],
  objectives:['CloudDrake','Dragon','MountainDrake','Baron'].map((name,i)=>({second:[200,200,810,1469][i],kind:'player-completed-slay'+name}))};
const game=describeGame(info,g,[839,840,1499,1500].map(at=>({gameNumber:2,type:'gold-swing',team:'a',gameClockSecond:at,score:1,reason:'',goldBefore:0,goldAfter:1})),'Blue');
it('uses half-open phases, counts both teams’ dragons once, and limits objective proximity',()=>{
  expect(game.facts.map(x=>x.phase)).toEqual([phases[0],phases[1],phases[1],phases[2]]);
  expect(game.facts.map(x=>x.objective)).toEqual(['Dragon #2','Dragon #2','Baron',undefined]);
});
it('counts moments in the table but only one example per game in a pattern',()=>{
  const games=[1,2,3].map(gameNumber=>({...game,gameNumber}));
  const r=patterns([...games,{...game,gameNumber:4,won:false,facts:[]}]);
  expect([r.wins,r.losses]).toEqual([3,1]);
  expect(r.phaseRows[1].counts).toEqual([[6,0]]);
  expect(r.top[0].w).toBe(3);
  expect(r.top[0].examples).toHaveLength(3);
  expect(patterns(games).top).toEqual([]);
});
it('finds the first decisive moment and keeps end-game consequences out of highlights',()=>{
  const gold=[120,300,600,900,1200].map((second,i)=>({second,teams:{a:0,b:0},difference:[100,800,2100,4000,9000][i]}));
  const pts=[{gameNumber:2,type:'gold-swing',team:'a',gameClockSecond:610,score:5,reason:'',goldBefore:0,goldAfter:1},
    {gameNumber:2,type:'base-push',team:'a',gameClockSecond:600,score:99,reason:'',goldBefore:0,goldAfter:1}];
  const m=describeGame(info,{...g,gold},pts,'Blue');
  expect(m.decisive).toMatchObject({at:600,kind:'steady-lead',type:'gold-swing',side:'C9',phase:phases[0]});
  expect(m.aheadAt14).toBe(true);
  const lost={...m,won:false,decisive:undefined,facts:[]};
  const r=patterns([m,{...m,gameNumber:3},{...m,gameNumber:4},lost]);
  expect(r.top.every(x=>x.type!=='base-push')).toBe(true);
  expect(r.decisiveRows[0].counts).toEqual([3,0]);
});
