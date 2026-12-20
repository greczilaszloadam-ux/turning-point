import {describe,expect,it} from 'vitest';
import {streamStart,streamEnd,liveAnchor} from '../src/vodAnchor.js';

describe('live archive anchor',()=>{
  it('reads the stream start from a watch page',()=>{
    const html='..."liveBroadcastDetails":{"isLiveNow":false,"startTimestamp":"2026-09-12T11:30:07-07:00","endTimestamp":"2026-09-12T15:10:00-07:00"}...';
    expect(streamStart(html)?.toISOString()).toBe('2026-09-12T18:30:07.000Z');
    expect(streamStart('<html>no live details</html>')).toBeNull();
    expect(streamEnd(html)?.toISOString()).toBe('2026-09-12T22:10:00.000Z');
    expect(streamEnd('<html>no live details</html>')).toBeNull();
    expect(streamEnd('"liveBroadcastDetails":{"endTimestamp":"invalid"}')).toBeNull();
  });
  it('keeps both the game and the delayed video second inside the stream',()=>{
    const start=new Date('2026-09-12T18:00:00Z');
    const end=new Date('2026-09-12T19:00:00Z');
    const seek=(time:string)=>liveAnchor('2026-09-12T'+time+'Z',start,13,end);
    expect(seek('17:59:59')).toBeNull();
    expect(seek('18:00:00')).toBe(13);
    expect(seek('18:59:46')).toBe(3599);
    expect(seek('18:59:47')).toBeNull();
    expect(seek('19:00:00')).toBeNull();
  });
  it('matches the anchor measured by hand for C9 vs SR game 1',()=>{
    expect(liveAnchor('2026-09-12T20:11:24.921Z',new Date('2026-09-12T18:30:07Z'))).toBe(6091);
  });
  it('rejects a game that started before the stream or far after it',()=>{
    expect(liveAnchor('2026-09-12T18:00:00Z',new Date('2026-09-12T18:30:07Z'))).toBeNull();
    expect(liveAnchor('2026-09-13T18:00:00Z',new Date('2026-09-12T06:00:00Z'))).toBeNull();
    expect(liveAnchor('not a date',new Date())).toBeNull();
    expect(liveAnchor('2026-09-12T23:00:00Z',new Date('2026-09-12T18:30:07Z'),13,new Date('2026-09-12T22:10:00Z'))).toBeNull();
  });
});
