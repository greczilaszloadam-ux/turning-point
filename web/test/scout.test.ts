import {expect,it} from 'vitest';
import {scoutGame} from '../../src/scout.js';
import {scout} from '../src/scouting.js';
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
it('prioritizes pause-adjusted clips and caps examples at three',()=>{
 const games=Array.from({length:8},(_,i)=>({...g,seriesId:String(i),decisive:{kind:'comeback' as const,at:400,phase:'0–14 min'}}));
 const r=scout(games,'Red',[{seriesId:'7',gameNumber:1,gameStartVideoSecond:123,youtubeUrl:'https://youtu.be/example'} as Vod]);
 expect(r.firsts[0].examples).toHaveLength(3);
 expect(r.firsts[0].examples[0].url).toContain('t=136');
 expect(r.comeback.count).toBe(8);expect(r.small).toBe(false);
});
