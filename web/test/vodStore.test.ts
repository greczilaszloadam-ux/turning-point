import {describe,expect,it} from 'vitest';
import {youtubeId,parseTime,linkStart,userVod,upsertVod,mergeVods,loadLocal,saveLocal,LOCAL_KEY} from '../src/vodStore.js';

describe('vodStore',()=>{
  it('reads YouTube ids from common links',()=>{
    expect(youtubeId('https://www.youtube.com/watch?v=j5W1x85HrLg&t=6091s')).toBe('j5W1x85HrLg');
    expect(youtubeId('https://youtu.be/j5W1x85HrLg?t=10')).toBe('j5W1x85HrLg');
    expect(youtubeId('https://www.youtube.com/live/j5W1x85HrLg')).toBe('j5W1x85HrLg');
    expect(youtubeId('https://m.youtube.com/watch?v=j5W1x85HrLg')).toBe('j5W1x85HrLg');
    expect(youtubeId('https://example.com/watch?v=j5W1x85HrLg')).toBeNull();
    expect(youtubeId('javascript:alert(1)')).toBeNull();
    expect(youtubeId('not a link')).toBeNull();
  });
  it('accepts a link copied without https',()=>{
    expect(youtubeId('youtube.com/watch?v=j5W1x85HrLg')).toBe('j5W1x85HrLg');
    expect(youtubeId('youtu.be/j5W1x85HrLg?t=10')).toBe('j5W1x85HrLg');
    expect(linkStart('youtu.be/j5W1x85HrLg?t=10')).toBe(10);
    expect(youtubeId('example.com/watch?v=j5W1x85HrLg')).toBeNull();
  });
  it('skips damaged saved rows and keeps the good ones',()=>{
    const good={seriesId:'101',gameNumber:1,youtubeUrl:'https://www.youtube.com/watch?v=j5W1x85HrLg',gameStartVideoSecond:12};
    const read=(v:unknown)=>loadLocal({getItem:()=>JSON.stringify(v)});
    expect(read([null,{seriesId:'101'},5,{...good,youtubeUrl:'garbage'},good])).toEqual([{...good,date:'',opponent:'',tournament:''}]);
    expect(read([{...good,gameStartVideoSecond:'x'}])[0].gameStartVideoSecond).toBeNull();
  });
  it('parses times',()=>{
    expect(parseTime('1:41:31')).toBe(6091);
    expect(parseTime('101:31')).toBe(6091);
    expect(parseTime('6091s')).toBe(6091);
    expect(parseTime('1:61')).toBeNull();
    expect(parseTime('abc')).toBeNull();
  });
  it('reads the start second written in the link',()=>{
    expect(linkStart('https://youtu.be/j5W1x85HrLg?t=6091')).toBe(6091);
    expect(linkStart('https://www.youtube.com/watch?v=j5W1x85HrLg&t=1h41m31s')).toBe(6091);
    expect(linkStart('https://www.youtube.com/watch?v=j5W1x85HrLg')).toBeNull();
  });
  it('builds, upserts and merges rows',()=>{
    const a=userVod({seriesId:'1',gameNumber:1,youtubeUrl:'https://youtu.be/j5W1x85HrLg',gameStartVideoSecond:null,opponent:'SR'});
    expect(a.youtubeUrl).toBe('https://www.youtube.com/watch?v=j5W1x85HrLg');
    expect(a.offsetConfidence).toBe('none');
    const b={...a,gameStartVideoSecond:100,opponent:''};
    const list=upsertVod([a],b);
    expect(list).toHaveLength(1);
    expect(list[0].gameStartVideoSecond).toBe(100);
    expect(list[0].opponent).toBe('SR');
    expect(mergeVods([a],[{...a,gameNumber:2}])).toHaveLength(2);
    expect(()=>userVod({...a,youtubeUrl:'https://example.com'})).toThrow();
  });
  it('keeps rows in local storage',()=>{
    const m=new Map<string,string>();
    const store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}};
    expect(loadLocal(store)).toEqual([]);
    m.set(LOCAL_KEY,'{bad');
    expect(loadLocal(store)).toEqual([]);
    m.delete(LOCAL_KEY);
    saveLocal(store,userVod({seriesId:'1',gameNumber:1,youtubeUrl:'https://youtu.be/j5W1x85HrLg',gameStartVideoSecond:5}));
    expect(loadLocal(store)[0].gameStartVideoSecond).toBe(5);
  });
});
