import {expect,it} from 'vitest';
import {scoutGame,type ScoutGame} from '../../src/scout.js';
import {scout} from '../src/scouting.js';
import {htmlScouting} from '../src/scoutReport.js';
import type {Vod} from '../src/model.js';
const g=scoutGame({seriesId:'1',date:'',tournament:'',opponent:'Red'},{
 gameId:'a',gameNumber:1,durationSeconds:600,teamNames:{a:'Blue',b:'Red'},winner:'Red',
 gold:[],kills:[],pauses:[{second:1,resumed:false},{second:4,resumed:true}],
 objectives:[{second:19,team:'a',kind:'dragon'},{second:10,team:'b',kind:'dragon'}]
},[]);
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
 expect(report).not.toMatch(/<script|<img|Hidden|Zebra|Synthetic demo/);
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
