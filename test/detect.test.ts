import {it,expect} from 'vitest';
import {detectMoments} from '../src/detect.js';
import type {GameTimeline} from '../src/types.js';
import {goldCurve} from '../src/gold.js';

function game(values:number[]=[]):GameTimeline{
  return {gameNumber:1,gameId:'g',durationSeconds:200,teamNames:{a:'Blue',b:'Red'},
    gold:values.map((difference,i)=>({second:i*10,difference,teams:{a:5000+difference,b:5000}})),
    kills:[],objectives:[],pauses:[]};
}
const detect=(g:GameTimeline)=>detectMoments({seriesId:'fixture',games:[g]});
const swings=(values:number[])=>detect(game(values)).filter(p=>p.type==='gold-swing');

it('ignores a one-sample spike and its rebound on both chart and detector',()=>{
  const values=[4000,4060,8623,3972,3980,4030,4100,4120];
  expect(goldCurve(game(values).gold)[2].difference).toBe(4060);
  expect(detect(game(values))).toEqual([]);
});
it('keeps one sustained gain across several samples, with 30% tolerance',()=>{
  const points=swings([0,500,1100,2000,2000,1800,1400,1400]);
  expect(points).toHaveLength(1);
  expect(points[0]).toMatchObject({team:'a',goldBefore:0,goldAfter:2000,gameClockSecond:30});
  expect(swings([0,0,2000,2000,2000,100,100])).toHaveLength(0);
  expect(swings([0,0,2000,2000])).toHaveLength(0);
});
it('tracks the peak across a gradual reversal and ignores a tie alone',()=>{
  const values=[0,3100,3800,3800,2200,400,0];
  expect(detect(game(values)).some(p=>p.type==='throw-comeback')).toBe(false);
  expect(detect(game([...values,-200,-500])).filter(p=>p.type==='throw-comeback'))
    .toMatchObject([{team:'b',goldBefore:3800,goldAfter:-200}]);
});
it('distinguishes fortifiers, regular finishes and contested finishes',()=>{
  const g=game();
  g.objectives=[{second:80,team:'a',kind:'player-completed-destroyFortifier'},
    {second:90,team:'a',kind:'player-completed-destroyNexus'}];
  expect(detect(g).map(p=>p.type)).toEqual(['inhibitor']);
  g.objectives[0].team='b';
  expect(detect(g).map(p=>p.type)).toEqual(['base-race','inhibitor']);
  g.objectives[0].second=44;
  expect(detect(g).map(p=>p.type)).toEqual(['inhibitor']);
});
it('reports kill trades and winner-relative gold, with no ace for mixed kills',()=>{
  const g=game([0,0,-500,-1200,-1200]);
  g.kills=['a','b','b','b','b'].map((team,i)=>({team,second:12+3*i,victim:String(i)}));
  expect(detect(g).map(p=>p.reason)).toEqual(['Red won a 4-for-1 teamfight at 00:12 (+1.2k gold).']);
  g.kills[0].team='b';
  expect(detect(g).some(p=>p.type==='ace')).toBe(true);
  g.kills=[0,19,38].map(second=>({second}));
  expect(detect(g)).toHaveLength(0);
});
it('counts one dragon and checks forward for an answer',()=>{
  const g=game();
  g.objectives=['CloudDrake','Dragon'].map(x=>({second:10,team:'a',kind:'player-completed-slay'+x}));
  expect(detect(g)).toHaveLength(1);
  g.objectives.push({second:55,team:'b',kind:'player-completed-destroyTower'});
  expect(detect(g)).toHaveLength(0);
  g.objectives=Array.from({length:15},(_,i)=>({second:i*61,team:'a',kind:'team-completed-destroyFortifier'}));
  expect(detect(g)).toHaveLength(10);
});
it('combines same-team inhibitors inside one 60s window without chaining or crossing teams',()=>{
  const g=game();
  g.objectives=[0,60,61,62].map(second=>({second,team:second===62?'b':'a',kind:'player-completed-destroyFortifier'}));
  expect(detect(g).map(p=>p.type)).toEqual(['base-push','inhibitor','inhibitor']);
  expect(detect(g)[0].reason).toContain('2 inhibitors');
});
it('combines a preceding Baron and winning fight once, with distinct participants',()=>{
  const g=game();
  const players=[{team:'a',name:'p1',x:42,y:100}];
  g.kills=[70,72,74].map(second=>({second,team:'a',players}));
  g.objectives=[{second:55,team:'a',kind:'player-completed-slayBaron',players},
    {second:100,team:'a',kind:'player-completed-destroyFortifier',players}];
  expect(detect(g)).toMatchObject([{type:'base-push',gameClockSecond:100,players}]);
  g.objectives[0].second=54;
  expect(detect(g).map(p=>p.type).sort()).toEqual(['base-push','objective']);
});
it('labels team-only credit as a snapshot without inventing a last hitter',()=>{
  const g=game();
  const teamSnapshot=[{team:'a',name:'A',x:8100,y:5000}];
  g.objectives=[{second:21,team:'a',kind:'team-completed-destroyFortifier',teamSnapshot}];
  expect(detect(g)).toMatchObject([{type:'inhibitor',players:teamSnapshot,mapSource:'credited team snapshot'}]);
});

import {detectMoments as detectGrubs} from '../src/detect.js';
it('counts a Void Grub camp as one objective moment', () => {
  const objectives=[501,507,513].map(second=>({second,kind:'player-completed-slayVoidGrub',team:'b'}));
  const game={gameId:'g',gameNumber:1,teamNames:{a:'Blue',b:'Red'},durationSeconds:1200,winner:'Red',
    gold:[0,300,600,900].map(second=>({second,teams:{a:0,b:0},difference:0})),kills:[],pauses:[],objectives};
  const pts=detectGrubs({seriesId:'s',games:[game]}).filter(p=>p.type==='objective');
  expect(pts).toHaveLength(1);
  expect(pts[0].reason).toBe('Red secured 3 Void Grubs without an objective trade in 45 seconds.');
});

import {objectiveScore} from '../src/detect.js';
it('weights objectives by value', () => {
  expect(objectiveScore('player-completed-slayBaron')).toBeGreaterThan(objectiveScore('player-completed-slayOceanDrake'));
  expect(objectiveScore('player-completed-slayElderDragon')).toBe(objectiveScore('player-completed-slayBaron'));
  expect(objectiveScore('player-completed-slayVoidGrub')).toBeLessThan(objectiveScore('player-completed-slayRiftHerald'));
});
