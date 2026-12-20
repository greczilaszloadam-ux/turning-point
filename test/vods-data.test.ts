import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';
import {youtubeId} from '../web/src/vodStore.js';
import type {Vod} from '../web/src/model.js';

const rows:Vod[]=JSON.parse(readFileSync(new URL('../data/vods.json',import.meta.url),'utf8'));

it('has a valid YouTube ID and a nonnegative whole-second anchor for every game',()=>{
  expect(rows.length).toBeGreaterThan(0);
  for(const row of rows){
    const game=row.seriesId+' G'+row.gameNumber;
    expect(youtubeId(row.youtubeUrl),game).toMatch(/^[a-zA-Z0-9_-]{11}$/);
    expect(Number.isInteger(row.gameStartVideoSecond),game).toBe(true);
    expect(row.gameStartVideoSecond,game).toBeGreaterThanOrEqual(0);
  }
});

it('advances the video clock in game order within each series and broadcast',()=>{
  // Different link formats may point at the same video. Individual game uploads can restart at zero.
  const groups=new Map<string,Vod[]>();
  for(const row of rows){
    const key=row.seriesId+'/'+youtubeId(row.youtubeUrl);
    const games=groups.get(key)??[];
    games.push(row);
    groups.set(key,games);
  }
  for(const [key,games] of groups){
    games.sort((a,b)=>a.gameNumber-b.gameNumber);
    for(let i=1;i<games.length;i++){
      const prev=games[i-1],next=games[i];
      const label=key+' G'+prev.gameNumber+' → G'+next.gameNumber;
      expect(next.gameNumber,label).toBeGreaterThan(prev.gameNumber);
      expect(next.gameStartVideoSecond,label).toBeGreaterThan(prev.gameStartVideoSecond!);
    }
  }
});
