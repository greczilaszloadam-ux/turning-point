import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {checkDraftModel} from '../../src/draftCheck.js';
import {fromPublic,type PublicDrafts} from '../src/draftLab.js';

const data=JSON.parse(readFileSync(new URL('../../data/public-drafts.json',import.meta.url),'utf8')) as PublicDrafts;
const games=fromPublic(data).sort((a,b)=>a.date.localeCompare(b.date)||a.gameNumber-b.gameNumber).slice(0,165);
const result=checkDraftModel(games,150);

it('uses only games after 1 January 2026, when the fitting data ends',()=>{
  expect(data.games.every(g=>g.date>='2026-01-01')).toBe(true);
});
it('tests every game after the warm-up once and scores all twenty steps',()=>{
  expect(result.games+result.skipped).toBe(15);
  expect(result.next.n).toBe(result.games*20);
  expect(result.popular.n).toBe(result.next.n);
  expect(result.next.top1).toBeLessThanOrEqual(result.next.top3);
  expect(result.next.top3).toBeLessThanOrEqual(result.next.top5);
});
it('gives the same answer whatever order the games arrive in',()=>{
  expect(checkDraftModel([...games].reverse(),150)).toEqual(result);
});
it('never looks at the game it predicts: the winner cannot change the draft ranks',()=>{
  const last=games.at(-1)!,other=last.teams.find(t=>t!==last.winner)!;
  const flipped=checkDraftModel([...games.slice(0,-1),{...last,winner:other}],150);
  expect(flipped.next).toEqual(result.next);
  expect(flipped.win.games).toBe(result.win.games);
});
it('reports nothing instead of dividing by zero when no game is left to test',()=>{
  expect(checkDraftModel(games.slice(0,5),150)).toMatchObject({games:0,next:{n:0,top3:0},win:{games:0,accuracy:0}});
});
