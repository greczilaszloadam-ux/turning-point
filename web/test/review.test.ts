import {it,expect} from 'vitest';
import {formatSheet,reviewKey,type Sheet} from '../src/review.js';
import type {Moment,Vod} from '../src/model.js';

const fight:Moment={gameNumber:2,gameClockSecond:81,type:'teamfight',team:'b',
  goldBefore:900,goldAfter:-300,reason:'Red won.',score:2000};
const sheet:Sheet={
  seriesId:'demo',game:{gameNumber:2,gameId:'g2',durationSeconds:600,
  gold:[{second:0,difference:0,teams:{a:500,b:500}}],kills:[],objectives:[],
  pauses:[{second:30,resumed:false,occurredAt:'2026-01-01T00:00:00Z'},{second:30,resumed:true,occurredAt:'2026-01-01T00:00:25Z'}]},
  points:[fight,{...fight,gameClockSecond:20,type:'objective'},{...fight,gameNumber:1,type:'ace'}],
  vod:{youtubeUrl:'https://www.youtube.com/watch?v=fixture',tournament:'Spring',date:'2026-01-01'} as Vod,
  anchor:600,teams:{a:'Blue',b:'Red'},read:m=>m===fight?{tag:'macro',note:'Review\n# second line'}:{tag:'',note:''}
};
it('exports only the requested game, in time order with pause-aware links and notes',()=>{
  const text=formatSheet(sheet);
  expect(text).toContain('Series demo • Game 2');
  expect(text).toContain('Blue vs Red');
  expect(text.indexOf('00:20')).toBeLessThan(text.indexOf('01:21'));
  expect(text).toContain('01:21 • teamfight • Red');
  expect(text).not.toContain('• ace');
  expect(text).toContain('Gold impact -1200 (900 → -300)');
  expect(text).toContain('Tag — macro');
  expect(text).toContain('> Review\n> \\# second line');
  expect(text).toContain('?v=fixture&t=706)');
  expect(text).toContain('?v=fixture&t=620)');
});
it('omits unavailable links and scopes annotations to one moment',()=>{
  expect(formatSheet({...sheet,anchor:null})).not.toContain('youtube');
  const key=reviewKey('demo',fight);
  expect(key).not.toBe(reviewKey('second',fight));
  for (const patch of [{gameNumber:1},{gameClockSecond:82},{type:'ace'},{team:'a'}])
    expect(key).not.toBe(reviewKey('demo',{...fight,...patch}));
});
