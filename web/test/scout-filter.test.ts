import {describe,expect,it} from 'vitest';
import {scoutGame,type ScoutGame} from '../../src/scout.js';
import {filterGames,scout,teamPatches} from '../src/scouting.js';

const base=scoutGame({seriesId:'1',date:'',tournament:'',opponent:'Red'},{
  gameId:'a',gameNumber:1,durationSeconds:600,teamNames:{a:'Blue',b:'Red'},winner:'Red',
  gold:[],kills:[],pauses:[],objectives:[]
},[]);
const game=(seriesId:string,gameNumber:number,date:string,patch:string,teams=['Blue','Red']):ScoutGame=>
  ({...base,seriesId,gameNumber,gameId:seriesId+'-'+gameNumber,date,patch,teams});
const games=[
  game('s1',1,'2026-01-01T10:00:00Z','16.1'),game('s1',2,'2026-01-01T11:00:00Z','16.1'),
  game('s2',1,'2026-02-01T10:00:00Z','16.2'),
  game('s3',1,'2026-03-01T10:00:00Z','16.3'),game('s3',2,'2026-03-01T11:00:00Z','16.3'),
  game('x9',1,'2026-04-01T10:00:00Z','16.4',['Gold','Green'])
];

describe('scouting filters',()=>{
  it('keeps every game of the most recent series only',()=>{
    const kept=filterGames(games,'Red',{lastSeries:2});
    expect(kept.map(g=>g.gameId)).toEqual(['s2-1','s3-1','s3-2']);
  });
  it('filters by patch before counting recent series',()=>{
    expect(filterGames(games,'Red',{patch:'16.1',lastSeries:1}).map(g=>g.gameId)).toEqual(['s1-1','s1-2']);
  });
  it('without a filter returns only the team games',()=>{
    expect(filterGames(games,'Red')).toHaveLength(5);
  });
  it('lists the team patches newest first',()=>{
    expect(teamPatches(games,'Red')).toEqual(['16.3','16.2','16.1']);
  });
  it('the summary counts follow the filter',()=>{
    const s=scout(filterGames(games,'Red',{lastSeries:1}),'Red',[]);
    expect(s.count).toBe(2);
    expect(s.series).toBe(1);
    expect(s.patch).toBe('16.3');
  });
});

import {filterLabel} from '../src/scouting.js';
import {htmlScouting} from '../src/scoutReport.js';
describe('filter label',()=>{
  it('names the active filter and stays empty without one',()=>{
    expect(filterLabel()).toBe('');
    expect(filterLabel({lastSeries:1})).toBe('Latest series');
    expect(filterLabel({lastSeries:5,patch:'16.3'})).toBe('Last 5 series · Patch 16.3');
  });
  it('the printable report states the filter',()=>{
    const s=scout(filterGames(games,'Red',{lastSeries:1}),'Red',[]);
    expect(htmlScouting(s,true,undefined,'Latest series')).toContain('Filter: Latest series');
    expect(htmlScouting(s,true)).not.toContain('Filter:');
  });
});
