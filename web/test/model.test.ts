import {describe,it,expect}from'vitest';import{projectMark,orderMoments,syncAnchor,chartPoints,matchingVod,momentOffset,type Game,type Vod}from'../src/model.js';
const game:Game={gameId:'g',gameNumber:1,durationSeconds:120,winner:'Blue',gold:[{second:0,teams:{Blue:0,Red:0},difference:0},{second:60,teams:{Blue:2500,Red:1000},difference:1500}],kills:[],objectives:[],pauses:[{second:30,resumed:false,occurredAt:'2026-01-01T00:00:30Z'},{second:30,resumed:true,occurredAt:'2026-01-01T00:01:00Z'}]};
describe('web data mapping',()=>{it('maps gold samples into a scaled chart',()=>{const p=chartPoints(game,720,300);expect(p).toHaveLength(2);expect(p[0]!.x).toBeLessThan(p[1]!.x);expect(p[1]!.y).toBeLessThan(p[0]!.y)});it('selects the game-specific VOD anchor',()=>{const rows=[{seriesId:'s',gameNumber:1,gameStartVideoSecond:600} as Vod,{seriesId:'s',gameNumber:2,gameStartVideoSecond:1800} as Vod];expect(matchingVod(rows,'s',2)?.gameStartVideoSecond).toBe(1800)});it('maps a moment after a completed pause',()=>{expect(momentOffset({gameNumber:1,gameClockSecond:90,type:'fight',goldBefore:0,goldAfter:0,score:1,reason:'x'},600,game.pauses)).toBe(720)})});
it('does not count the same pause twice when resyncing', () => {
  expect(syncAnchor(720,90,game.pauses)).toBe(600);
  expect(syncAnchor(10,90,game.pauses)).toBeNull();
});
it('switches between chronological and impact order without mutating input',()=>{
  const items=[90,30].map(t=>({gameNumber:1,gameClockSecond:t,type:'objective',goldBefore:0,goldAfter:0,score:t,reason:'x'}));
  expect(orderMoments(items,false)[0].gameClockSecond).toBe(30);
  expect(orderMoments(items,true)[0].gameClockSecond).toBe(90);
  expect(items[0].gameClockSecond).toBe(90);
});
it('projects team positions in map orientation and skips invalid coordinates',()=>{
  const player={team:'a',name:'A',x:0,y:-300};
  expect(projectMark(player)).toEqual({x:5,y:95});
  expect(projectMark({...player,x:15000,y:14700})).toEqual({x:95,y:5});
  expect(projectMark({...player,x:NaN})).toBeNull();
  expect(projectMark({...player,y:15001})).toBeNull();
});
it('never seeks before the start of the recording (TD-99 #18)',()=>{
  const m={gameNumber:1,gameClockSecond:10,type:'fight',goldBefore:0,goldAfter:0,score:1,reason:'x'};
  expect(momentOffset(m,-30,[])).toBe(0);
  expect(momentOffset(m,5,[])).toBe(15);
});
