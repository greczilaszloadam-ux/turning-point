import {it,expect} from 'vitest';
import {parse,search} from '../src/search.js';
import type {ScoutGame} from '../../src/scout.js';
it('maps keywords to the same fields as the UI',()=>{
  expect(parse('BARON lost Split 3')).toMatchObject({objective:'Baron',split:'Split 3',result:'lost',terms:''});
  expect(parse('late gold swing blue our mistake vs One Team',['One Team'])).toMatchObject({
    phase:'25+ min',type:'gold-swing',side:'blue',tag:'our mistake',opponent:'One Team',terms:''});
});
it('matches a game from the selected side and applies dates and tags',()=>{
  const game={seriesId:'a',teams:['A','B'],winner:'A',date:'2026-03-20',tournament:'League Split 3',
    events:[{objective:'Baron',team:'A',point:{gameNumber:1,gameClockSecond:90,type:'ace',reason:'Ace'}}]} as ScoutGame;
  const run=(team:string,to:string)=>search([game],{...parse('baron lost split 3 macro'),team,to},[],{},()=>({tag:'macro',note:''}));
  expect(run('B','2026-03-20')).toHaveLength(1);
  expect(run('B','2026-03-19')).toHaveLength(0);
  expect(run('A','')).toHaveLength(0);
});
