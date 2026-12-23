import {expect,it} from 'vitest';
import {half,jungleOpenings,lane} from '../src/jungle.js';
import type {GameTimeline} from '../src/types.js';

const at=(second:number,x:number,y:number)=>({second,teams:{a:1,b:1},difference:0,players:[{x,y,name:'Jo',team:'a'}]});
const game={gameId:'g',gameNumber:1,durationSeconds:900,teamNames:{a:'Alpha',b:'Beta'},objectives:[],pauses:[],
  gold:[at(70,1000,1000),at(90,3900,7900),at(100,3900,7900),at(160,7800,4100),at(310,9000,3000)],
  kills:[{second:200,team:'b',killer:'Z',position:{x:2000,y:12000}},{second:250,team:'a',killer:'Mia',position:{x:12000,y:2000},nearby:[{x:0,y:0,name:'Jo',team:'a'}]}]} as GameTimeline;

it('splits the map along the middle lane',()=>{
  expect(half(3900,7900)).toBe('top');expect(half(7800,4100)).toBe('bot');expect(half(7000,7000)).toBeNull();
  expect(lane(2000,12000)).toBe('Top');expect(lane(12000,2000)).toBe('Bot');expect(lane(7000,7500)).toBe('Mid');
});
it('keeps only the opening route and the first kill the jungler joined',()=>{
  const j=jungleOpenings(game,{a:{player:'Jo',champion:'Vi'}}).Alpha;
  expect(j.path.map(p=>p[0])).toEqual([90,100,160]);
  expect(j.start).toBe('top');
  expect(j.firstKill).toEqual({at:250,lane:'Bot'});
});
it('leaves a team out when its jungler is unknown',()=>{
  expect(jungleOpenings(game,{})).toEqual({});
});
