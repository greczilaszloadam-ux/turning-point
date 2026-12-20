import {describe,expect,it} from 'vitest';
import {scoutGame,type ScoutGame} from '../../src/scout.js';
import {filterGames,filterLabel,teamPatches} from '../src/scouting.js';

const base=scoutGame({seriesId:'fixture',date:'',tournament:'',opponent:'Red'}, {
  gameId:'fixture-1',gameNumber:1,durationSeconds:600,teamNames:{a:'Blue',b:'Red'},winner:'Red',
  gold:[],kills:[],pauses:[],objectives:[]
},[]);
const game=(seriesId:string,gameNumber:number,date:string,patch:string,teams=['Blue','Red']):ScoutGame=>
  ({...base,seriesId,gameNumber,gameId:seriesId+'-'+gameNumber,date,patch,teams});

describe('scouting filter edge cases',()=>{
  it('returns no games or patches for a team with no games',()=>{
    const games=[game('s1',1,'2026-01-01T10:00:00Z','16.1',['Red','Gold'])];

    expect(filterGames(games,'Blue')).toEqual([]);
    expect(teamPatches(games,'Blue')).toEqual([]);
  });

  it('keeps all team games when lastSeries exceeds the number of series',()=>{
    const games=[
      game('s1',1,'2026-01-01T10:00:00Z','16.1'),
      game('s1',2,'2026-01-01T11:00:00Z','16.1'),
      game('s2',1,'2026-02-01T10:00:00Z','16.2'),
      game('other',1,'2026-03-01T10:00:00Z','16.3',['Red','Gold'])
    ];

    expect(filterGames(games,'Blue',{lastSeries:5}).map(g=>g.gameId)).toEqual(['s1-1','s1-2','s2-1']);
  });

  it('does not return a patch the team never played',()=>{
    const games=[
      game('s1',1,'2026-01-01T10:00:00Z','16.1'),
      game('s2',1,'2026-02-01T10:00:00Z','16.2',['Red','Gold'])
    ];

    expect(filterGames(games,'Blue',{patch:'16.2'})).toEqual([]);
    expect(teamPatches(games,'Blue')).toEqual(['16.1']);
  });

  it('counts same-date games in different series as separate series',()=>{
    const date='2026-01-01T10:00:00Z';
    const games=[game('s2',1,date,'16.2'),game('s1',1,date,'16.1'),game('s1',2,date,'16.1')];

    expect(filterGames(games,'Blue',{lastSeries:2}).map(g=>g.gameId)).toEqual(['s2-1','s1-1','s1-2']);
    expect(filterGames(games,'Blue',{lastSeries:1}).map(g=>g.gameId)).toEqual(['s2-1']);
  });

  it('uses empty text when no filter is set',()=>{
    expect(filterLabel()).toBe('');
    expect(filterLabel({})).toBe('');
  });
});
