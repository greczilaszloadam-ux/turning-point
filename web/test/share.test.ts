import {expect,it} from 'vitest';
import type {Sheet} from '../src/review.js';
import {htmlReview,discordReview} from '../src/share.js';
const example={seriesId:'a',teams:{a:'A & B'},game:{gameId:'test',durationSeconds:600,gold:[],kills:[],objectives:[],gameNumber:1,pauses:[{second:2,resumed:false},{second:5,resumed:true}]},
  points:[{gameNumber:1,gameClockSecond:18,type:'ace',team:'a',reason:'<img onerror=x>',goldBefore:40,goldAfter:70,score:1}],
  anchor:100,vod:{seriesId:'a',gameNumber:1,date:'',opponent:'',tournament:'',gameStartVideoSecond:100,confidence:'',offsetConfidence:'',youtubeUrl:'https://youtu.be/test'},read:()=>({note:'@everyone <script> **hi**',tag:'macro'})} satisfies Sheet;
it('escapes standalone HTML and keeps print formatting and pause offsets',()=>{
 const html=htmlReview([example,example]);
 expect(html).toContain('@media print');expect(html).toContain('A &amp; B');
 expect(html).not.toMatch(/<script|<img/);expect(html.match(/test\?t=121/g)).toHaveLength(2);
 expect(htmlReview([{...example,anchor:null}])).not.toContain('href="');
});
it('limits messages without splitting emoji or notifying a channel',()=>{
 const parts=discordReview([{...example,read:()=>({tag:'macro',note:'@everyone '+'🎯'.repeat(2500)})}]);
 expect(parts.length).toBeGreaterThan(2); expect(parts.join('')).toContain('https://youtu.be/test?t=121');
 expect(parts.join('')).not.toContain('@everyone');
 for(const part of parts){expect(part.length).toBeLessThanOrEqual(2000);expect(part).not.toMatch(/[\ud800-\udbff]$/)}
});
