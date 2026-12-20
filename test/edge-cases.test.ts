import {describe,expect,it} from 'vitest';
import {detectMoments} from '../src/detect.js';
import {firstDecisiveMoment,type RankedMoment} from '../src/decisive.js';
import type {GameTimeline} from '../src/types.js';

const samples=(...values:[number,number][])=>values.map(([t,diff])=>({t,diff}));
function detect(overrides:Partial<GameTimeline>){
  const game:GameTimeline={gameId:'test',gameNumber:1,durationSeconds:1800,winner:'Blue',
    teamNames:{a:'Blue',b:'Red'},kills:[],objectives:[],gold:[],pauses:[],...overrides};
  return detectMoments({seriesId:'synthetic',games:[game]});
}
const fort=(second:number,team='a')=>({second,team,kind:'player-completed-destroyFortifier'});

describe('TD-99 detector and decisive-moment boundaries',()=>{
  it('#3 rejects a sustained change across a 61 s gap, accepting 60 s',()=>{
    const swings=(gap:number)=>detect({gold:[0,gap,gap+10,gap+20,gap+30].map(second=>{
      const difference=second===0?0:1800;
      return {second,difference,teams:{a:5000+difference,b:5000}};
    })}).filter(p=>p.type==='gold-swing');
    expect(swings(60)).toHaveLength(1);
    expect(swings(61)).toEqual([]);
  });

  it('#5 includes the third kill at 20 s but excludes it at 21 s',()=>{
    const fights=(last:number)=>detect({kills:[300,311,last].map((second,i)=>({second,team:'a',victim:'v'+i}))});
    expect(fights(320)).toMatchObject([{type:'teamfight',gameClockSecond:300,team:'a'}]);
    expect(fights(321)).toEqual([]);
  });

  it('#9 counts neither objective as unanswered in a simultaneous trade',()=>{
    const objectives=[{second:1250,team:'a',kind:'player-completed-slayDragon'},
      {second:1250,team:'b',kind:'player-completed-slayBaron'}];
    expect(detect({objectives})).toEqual([]);
    expect(detect({objectives:[...objectives].reverse()})).toEqual([]);
    expect(detect({objectives:objectives.slice(0,1)})).toMatchObject([{type:'objective'}]);
  });

  it('#13 never awards a gold lead when the winner only reaches zero at the end',()=>{
    const result=firstDecisiveMoment(samples([120,-800],[600,-950],[1000,-600],[1100,0]),[]);
    expect(result).toEqual({t:null,kind:'undetermined',momentId:null});
    const tied=samples([120,-3100],[600,-800],[700,600],[900,750],[1100,0]);
    expect(firstDecisiveMoment(tied,[]).kind).toBe('undetermined');
  });

  it('#13 a temporary tie preserves the peak until a strictly positive lead',()=>{
    const curve=samples([120,-3100],[600,-900],[700,0],[900,100]);
    const reversals=(end:number)=>detect({gold:curve.slice(0,end).map(({t,diff})=>({
      second:t,difference:diff,teams:{a:5000+diff,b:5000}
    }))}).filter(p=>p.type==='throw-comeback');
    expect(reversals(3)).toEqual([]);
    expect(reversals(4)).toMatchObject([{gameClockSecond:900,team:'a'}]);
    expect(firstDecisiveMoment(curve,[])).toMatchObject({t:900,kind:'comeback'});
  });

  it('#14 preserves the base race even when a winner finishes behind on gold',()=>{
    const points=detect({objectives:[fort(1760,'b'),{second:1800,team:'a',kind:'player-completed-destroyNexus'}]});
    expect(points[0]).toMatchObject({type:'base-race',team:'a',gameClockSecond:1800});
    const result=firstDecisiveMoment(samples([120,0],[900,-1800],[1800,-2300]),
      points.map(p=>({id:p.type,t:p.gameClockSecond,score:p.score,type:p.type})));
    expect(result).toEqual({kind:'behind-win',t:null,momentId:null});
  });

  it('#15 includes both ends of the decisive window and rejects events one second beyond',()=>{
    const curve=samples([120,100],[500,800],[600,2000],[700,3200]);
    const event=(t:number,score=10):RankedMoment=>({id:String(t),t,score,type:'teamfight'});
    const outside=[event(539,100),event(616,100)];
    for(const t of [540,615]){
      expect(firstDecisiveMoment(curve,[event(t),...outside])).toMatchObject({t:600,momentId:String(t)});
    }
    expect(firstDecisiveMoment(curve,outside).momentId).toBeNull();
  });

  it('#16 merges only the first two inhibitors across a 70 s chain',()=>{
    expect(detect({objectives:[fort(1500),fort(1535),fort(1570)]})).toMatchObject([
      {type:'base-push',gameClockSecond:1500,score:2450},
      {type:'inhibitor',gameClockSecond:1570,score:2200}
    ]);
  });

  it('#17 breaks a twelve-way score tie at the top-ten cutoff by game clock',()=>{
    const times=Array.from({length:12},(_,i)=>200+i*90);
    const objectives=times.map(second=>({second,team:'a',kind:'player-completed-slayDragon'}));
    for(const order of [objectives,[...objectives].reverse()]){
      const points=detect({objectives:order});
      expect(points.map(p=>p.gameClockSecond)).toEqual(times.slice(0,10));
      expect(new Set(points.map(p=>p.score)).size).toBe(1);
    }
  });
});
