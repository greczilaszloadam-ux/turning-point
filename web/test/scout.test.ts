import {expect,it} from 'vitest';
import {scoutGame,type ScoutGame} from '../../src/scout.js';
import {scout} from '../src/scouting.js';
import {htmlScouting} from '../src/scoutReport.js';
import {describe} from 'vitest';
import type {Vod} from '../src/model.js';
const g=scoutGame({seriesId:'1',date:'',tournament:'',opponent:'Red'},{
 gameId:'a',gameNumber:1,durationSeconds:600,teamNames:{a:'Blue',b:'Red'},winner:'Red',
 gold:[],kills:[],pauses:[{second:1,resumed:false},{second:4,resumed:true}],
 objectives:[{second:19,team:'a',kind:'dragon'},{second:10,team:'b',kind:'dragon'}]
},[]);

describe('opponent brief',()=>{
 const games:ScoutGame[]=[
   {...g,patch:'16.10',sides:{Red:'red'},draft:{Red:['Star','Leaf']},rolePicks:{Red:{Mid:'Star'}},
     selections:{Red:{firstPick:'Leaf',bans:['Sun','Sun']}},macro:{Red:{at:[20,500,1300],led:true,trailed:true}}},
   {...g,patch:'16.9',gameNumber:2,gameId:'b',winner:'Blue',draft:{Red:['Sun']},sides:{Red:'blue'},
     selections:{Red:{firstPick:'Sun',bans:['Leaf']}},macro:{Red:{at:[-40,200,null],led:true,trailed:false}}},
   {...g,patch:'16.11',seriesId:'2',gameId:'c',macro:{Red:{at:[null,-100,100],led:false,trailed:false}}},
   {...g,gameId:'d',macro:{Red:{at:[null,0,null],led:false,trailed:false}}},
   {...g,gameId:'e',seriesId:'3',teams:['Gold','Blue'],patch:'17.1'}
 ];
 it('orders numeric patches and separates role, side and ban evidence',()=>{
   const s=scout(games,'Red',[]);
   expect([s.count,s.series,s.patch]).toEqual([4,2,'16.9 – 16.11']);
   expect(s.presence[0]).toEqual({name:'Leaf',picks:1,bans:1,count:2});
   expect(s.picked.get('Leaf')).toEqual([games[0]]);
   expect(s.trends.comfort.find(r=>r.role==='Mid')?.choices).toEqual([{name:'Star',count:1,total:1}]);
   expect(s.trends.bySide.map(r=>r.choices[0].name)).toEqual(['Sun','Leaf']);
   expect(s.habits.length).toBeGreaterThanOrEqual(3);
   expect(s.habits.every(h=>/\d+ of \d+ games\./.test(h))).toBe(true);
 });
 it('separates ties and missing samples from 15-minute win rates',()=>{
   const m=scout(games,'Red',[]).macro;
   expect(m.gold.map(x=>[x.average,x.total])).toEqual([[-10,2],[150,4],[700,2]]);
   expect(m.ahead).toMatchObject({count:1,total:2});
   expect(m.behind).toMatchObject({count:1,total:1});
   expect(m.throws).toMatchObject({count:1,total:2});
   expect(m.rallies).toMatchObject({count:1,total:1});
   expect(scout([g],'Red',[]).macro.gold[0].average).toBeNull();
 });
 it('ranks both sides without preferring video, and respects pauses and manual sync',()=>{
   const game=scoutGame(g,{gameId:'demo',gameNumber:1,durationSeconds:600,teamNames:{a:'Blue',b:'Red'},
     winner:'Blue',gold:[],kills:[],pauses:g.pauses,objectives:[]},[1,8,2,7,5,4].map(score=>({
       score,type:'objective',team:score%2?'a':'b',gameNumber:1,gameClockSecond:score+10,reason:'demo',goldBefore:0,goldAfter:0
     })));
   const vod={seriesId:'1',gameNumber:1,youtubeUrl:'https://youtu.be/abcd1234XYZ',gameStartVideoSecond:100} as Vod;
   const s=scout([game],'Red',[vod],{'1:1':200});
   expect(s.clips.map(c=>c.score)).toEqual([8,7,5,4,2]);
   expect(s.clips.slice(0,2).map(c=>c.by)).toEqual(['Red','Blue']);
   expect(s.clips[0].url).toContain('t=221');
   expect(htmlScouting(s,false)).toContain('t=221');
   expect(scout([game],'Red',[]).clips[0].url).toBeUndefined();
 });
});
it('uses the first capture only and excludes missing camps',()=>{
 const r=scout([g],'Red',[]);
 expect(r.small).toBe(true);
 expect(r.firsts.map(x=>[x.count,x.total])).toEqual([[1,1],[0,0],[0,0]]);
 expect(scout([g],'Blue',[]).firsts[0].count).toBe(0);
});
it('counts active champions once per team game and sorts ties by name',()=>{
 const games:ScoutGame[]=[
   {...g,draft:{Red:['Star',' Ash ','Star',''],Blue:['River']}},
   {...g,gameId:'b',winner:'Blue',draft:{Red:['Star','Stone'],Blue:['Ash']}},
   {...g,gameId:'c',teams:['Gold','Blue'],winner:'Gold',draft:{Gold:['Star']}},
   {...g,gameId:'d',draft:{}}
 ];
 const result=scout(games,'Red',[]);
 expect(result.count).toBe(3);
 expect(result.recorded).toBe(2);
 expect(result.champions).toEqual([
   {name:'Star',games:2,wins:1,losses:1},
   {name:'Ash',games:1,wins:1,losses:0},
   {name:'Stone',games:1,wins:0,losses:1}
 ]);
 expect(scout(games,'Blue',[]).champions.map(c=>c.name)).toEqual(['Ash','River']);
});
it('does not infer picks or losses from missing drafts or unknown results',()=>{
 const result=scout([g,{...g,winner:'',draft:{Blue:['River']}}],'Blue',[]);
 expect(result.recorded).toBe(0);
 expect(result.champions).toEqual([]);
});
it('uses known results per side and counts only the selected team’s recorded choices',()=>{
 const games:ScoutGame[]=[
   {...g,sides:{Red:'blue',Blue:'red'},selections:{
     Red:{firstPick:'Hill',bans:['Rain','Rain','Frost']},Blue:{firstPick:'Sea',bans:['Star']}}},
   {...g,sides:{Red:'red'},winner:'Blue',selections:{Red:{firstPick:'Sky',bans:['Rain']}}},
   {...g,sides:{Red:'blue'},winner:'Blue',selections:{Red:{firstPick:'Sky',bans:[]}}},
   {...g,sides:{Red:'red'},winner:''},g
 ];
 const trends=scout(games,'Red',[]).trends;
 expect(trends.sides).toEqual([{side:'blue',wins:1,total:2,rate:50},{side:'red',wins:0,total:1,rate:0}]);
 expect(trends.bans).toEqual([{name:'Rain',count:2,total:2},{name:'Frost',count:1,total:2}]);
 expect(trends.openings).toEqual([{name:'Sky',count:2,total:3},{name:'Hill',count:1,total:3}]);
 const noData=scout([g],'Blue',[]).trends;
 expect(noData.sides.every(s=>s.rate===null)).toBe(true);
 expect(noData.bans).toEqual([]);
 expect(noData.openings).toEqual([]);
});
it('exports only the selected side, escapes names and limits the printed pool to five',()=>{
 const team='Red & <script>';
 const game={...g,teams:['Blue',team],winner:team,date:'2026-03-02',draft:{
   [team]:['<img src=x>','A','B','C','D','Zebra'],Blue:['Hidden']
 }};
 const report=htmlScouting(scout([game,g],team,[]),false);
 expect(report).toContain('Red &amp; &lt;script&gt;');
 expect(report).toContain('&lt;img src=x&gt;');
 // The Fearless line lists both teams' picks on purpose; everything else shows only the selected side.
 const fearlessLine=report.match(/<p class="fearless">(.*?)<\/p>/)?.[1]??'';
 expect(fearlessLine).toContain('Hidden');
 expect(fearlessLine).not.toMatch(/<img/);
 expect(report.replace(fearlessLine,'')).not.toMatch(/<script|<img|Hidden|Zebra|Synthetic demo/);
 expect(report).toContain('1 W / 0 L');
 expect(report).toContain('2026-03-02');
 expect(report).toContain('Small sample');
 expect(report).toContain('@media print');
});
it('labels synthetic reports and marks absent draft and objective data',()=>{
 const report=htmlScouting(scout([g],'Blue',[]),true);
 expect(report).toContain('Synthetic demo');
 expect(report).toContain('No champion records available');
 expect(report).toContain('0 / 0</td><td>—');
 expect(report).not.toMatch(/NaN|undefined|https?:/);
});
it('prioritizes pause-adjusted clips and caps examples at three',()=>{
 const games=Array.from({length:8},(_,i)=>({...g,seriesId:String(i),decisive:{kind:'comeback' as const,at:400,phase:'0–14 min'}}));
 const r=scout(games,'Red',[{seriesId:'7',gameNumber:1,gameStartVideoSecond:123,youtubeUrl:'https://youtu.be/example'} as Vod]);
 expect(r.firsts[0].examples).toHaveLength(3);
 expect(r.firsts[0].examples[0].url).toContain('t=136');
 expect(r.comeback.count).toBe(8);expect(r.small).toBe(false);
});

describe('scouting report ratings',()=>{
 it('turns shares and gold into 0-100 ratings with a plain verdict',async()=>{
  const {ratings}=await import('../src/scoutReport.js');
  const s={macro:{gold:[{minute:10,average:0,total:2},{minute:15,average:1500,total:2},{minute:20,average:null,total:0}],
    ahead:{name:'a',count:1,total:2},rallies:{name:'r',count:0,total:0}},
    firsts:[{name:'First Dragon',count:3,total:4},{name:'First Herald',count:0,total:0}]} as any;
  const r=ratings(s);
  expect(r.rows.map(x=>x.value)).toEqual([75,75,50,null]);
  expect(r.overall).toBe(67);
  expect(r.verdict).toBe('Dangerous opponent');
  expect(r.reading).toBe('Strongest: early game (75). Weakest: closing games (50).');
  expect(r.rows[3].basis).toContain('Never fell 3,000 gold behind');
 });
 it('reports no rating without data',async()=>{
  const {ratings}=await import('../src/scoutReport.js');
  const r=ratings({macro:{gold:[],ahead:{count:0,total:0},rallies:{count:0,total:0}},firsts:[]} as any);
  expect(r.overall).toBeNull();
  expect(r.verdict).toBe('Not enough data');
 });
});
