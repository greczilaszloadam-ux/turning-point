import {it,expect} from 'vitest';
import {explain} from '../src/explain.js';
import type {Game,Moment} from '../src/model.js';
const game:Game={gameId:'test',gameNumber:1,durationSeconds:180,
 gold:Array.from({length:19},(_,i)=>({second:i*10,teams:{a:i,b:0},difference:i})),kills:[],objectives:[],pauses:[]};
const point:Moment={gameNumber:1,gameClockSecond:90,type:'teamfight',score:2000,reason:'fight',goldBefore:0,goldAfter:5};
it('describes the score and the 120 second chart window',()=>{
  const data=explain(point,game);
  expect(data).toMatchObject({formula:'4 kills × 500',start:30,end:150,marker:150});
  expect(data.gold).toHaveLength(13);
  expect(explain({...point,type:'gold-swing'},game).threshold).toContain('1,500');
});
it('clips at game boundaries, explains grouped scores, and distinguishes team snapshots',()=>{
  const data=explain({...point,type:'base-push',gameClockSecond:175,score:2450,mapSource:'credited team snapshot',
    detail:{base:2200,extra:250,description:'Linked push'}},game);
  expect(data.end).toBe(180);
  expect(data.formula).toContain('2200 + 250');
  expect(data.snapshot).toBe(true);
  expect(explain({...point,gameClockSecond:15},{...game,gold:[]}).start).toBe(0);
  expect(explain(point,{...game,gold:[]}).line).toBe('');
});
