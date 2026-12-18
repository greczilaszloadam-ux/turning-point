import {it,expect} from 'vitest';
import {selectSeries,summarize} from '../src/batch.js';

it('matches teams exactly and counts only finished valid LoL games',()=>{
  const plan=selectSeries('series_id,event,teams\n1,"Spring, final",Blue Team vs Red\n2,Open,Blue Team B vs Red',
    'title,series_id,game_id,game_number,team1_name,team2_name,finished,session_valid\n'+
    'lol,1,a,1,Red,Blue Team,True,True\nlol,1,b,2,Red,Blue Team,True,False\n'+
    'lol,1,c,3,Red,Blue Team,False,True\nval,1,d,4,Red,Blue Team,True,True\nlol,2,e,1,Red,Blue Team,True,True','Blue Team');
  expect([...plan.keys()]).toEqual(['1']);
  expect([...plan.get('1')!]).toEqual([['a',1]]);
});
it('keeps empty games in the denominator and flags both tails',()=>{
  const rows=[[],['objective','ace','ace'],Array(21).fill('teamfight')].map((types,i)=>({types,series:'1',game:i+1,gold:i}));
  expect(summarize(rows)).toMatchObject({games:3,moments:24,min:0,avg:8,max:21,zeroGold:1,zeroMoments:1,
    belowThree:1,aboveTwenty:1,byType:{ace:2,objective:1,teamfight:21}});
});
