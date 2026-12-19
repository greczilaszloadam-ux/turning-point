import {expect,it} from 'vitest';
import {playlist,exportPlaylist} from '../src/playlist.js';
import type {Game,Moment,Vod} from '../src/model.js';
const g:Game={gameId:'g',gameNumber:1,durationSeconds:120,gold:[],kills:[],objectives:[],pauses:[]};
const timeline={seriesId:'s',games:[g,{...g,gameNumber:2,pauses:[{second:20,resumed:false},{second:40,resumed:true}]}]};
const moment=(gameNumber:number,gameClockSecond:number):Moment=>({gameNumber,gameClockSecond,type:'ace',goldBefore:0,goldAfter:3,reason:'x',score:4});
const points=[moment(2,70),moment(1,115),moment(1,5),moment(1,50)];
const vods=[1,2].map(n=>({seriesId:'s',gameNumber:n,youtubeUrl:'https://www.youtube.com/watch?v=test'+n,gameStartVideoSecond:n*500} as Vod));
const read=(key:string)=>({tag:key.includes(':50:')?'macro':'draft',note:'private'});
it('orders by game and clock, clips at game bounds, and applies pauses and manual sync',()=>{
  const result=playlist(timeline,points,vods,{'s:2':1040},'draft',read);
  expect(result.map(c=>[c.video?.start,c.video?.end])).toEqual([[500,515],[605,620],[1120,1140]]);
  const sheet=exportPlaylist('Blue vs Red','draft',result);
  expect(sheet).toContain('watch?v=test2&t=1120');
  expect(sheet).not.toContain('private');
});
it('keeps tagged moments without inventing timestamps or mixing series',()=>{
  const clips=playlist(timeline,points,[{...vods[0],seriesId:'other'},{...vods[1],gameStartVideoSecond:null}],{},'draft',read);
  expect(clips).toHaveLength(3);
  expect(clips.every(c=>!c.video)).toBe(true);
  expect(playlist(timeline,points,vods,{},'execution',read)).toEqual([]);
});
