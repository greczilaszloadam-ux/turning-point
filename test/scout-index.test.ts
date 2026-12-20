import {expect,it} from 'vitest';
import {RoleIndex} from '../src/roles.js';
import {macroGold} from '../src/scout.js';
import type {GameTimeline} from '../src/types.js';

const game:GameTimeline={gameId:'match',gameNumber:1,teamNames:{a:'Sun',b:'Moon'},
  durationSeconds:1100,gold:[],objectives:[],kills:[],pauses:[]};
const sample=(second:number,gap:number)=>({second,difference:-gap,teams:{b:5000,a:5000+gap}});

it('orients by team ID, ignores stale samples and never fills in a short game',()=>{
  const data=macroGold({...game,gold:[sample(590,3000),sample(610,3000),sample(860,-500)]});
  expect(data.Sun).toEqual({at:[3000,null,null],led:true,trailed:false});
  expect(data.Moon).toEqual({at:[-3000,null,null],led:false,trailed:true});
  expect(macroGold(game)).toEqual({});
});
it('filters an isolated lead spike before sampling checkpoints and scoring throws',()=>{
  const data=macroGold({...game,gold:[sample(890,200),sample(900,6000),sample(910,100)]});
  expect(data.Sun.at[1]).toBe(200);
  expect(data.Sun.led).toBe(false);
});
it('uses item evidence and skips ambiguous lane assignments',()=>{
  const index=new RoleIndex();
  const player=(name:string,item?:string)=>({id:name,name,character:{name},inventory:{items:item?[{name:item}]:[]}});
  index.observe('match','a',[player('East','World Atlas'),player('West','Gustwalker Hatchling'),
    player('North'),player('Center'),player('South')]);
  const pos=(name:string,x:number,y:number)=>({name,team:'a',x,y});
  const gold=Array.from({length:8},(_,i)=>({...sample(200+i*10,100),
    players:[pos('North',1100,11000),pos('Center',7000,7700),pos('South',11000,1500)]}));
  expect(index.forGame({...game,gold}).Sun).toEqual({Top:'North',Mid:'Center',Bot:'South',Support:'East',Jungle:'West'});
  expect(index.forGame({...game,gold:gold.slice(0,3)}).Sun.Top).toBeUndefined();
  index.observe('match','a',[player('North','Mid Lane Quest Reward')]);
  expect(index.forGame({...game,gold}).Sun.Mid).toBe('North');
  expect(index.forGame({...game,gameId:'other',gold}).Sun).toEqual({});
});
