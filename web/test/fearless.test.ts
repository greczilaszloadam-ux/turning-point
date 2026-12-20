import {describe,expect,it} from 'vitest';
import {scoutGame,type ScoutGame} from '../../src/scout.js';
import {fearless,fearlessLine} from '../src/scouting.js';

const base=scoutGame({seriesId:'fixture',date:'',tournament:'',opponent:'Red'}, {
  gameId:'fixture-1',gameNumber:1,durationSeconds:600,teamNames:{a:'Blue',b:'Red'},winner:'Red',
  gold:[],kills:[],pauses:[],objectives:[]
},[]);
const game=(seriesId:string,gameNumber:number,date:string,draft:Record<string,string[]>,teams=['Blue','Red']):ScoutGame=>
  ({...base,seriesId,gameNumber,gameId:seriesId+'-'+gameNumber,date,draft,teams});

describe('Fearless Draft band',()=>{
  it('lists champions both teams used in the latest series only',()=>{
    const games=[
      game('old',1,'2026-01-01T10:00:00Z',{Blue:['Ahri','Vi'],Red:['Zed']}),
      game('old',2,'2026-01-01T11:00:00Z',{Blue:['Ahri','Kalista'],Red:['Zed']}),
      game('new',2,'2026-02-01T11:00:00Z',{Blue:['Orianna','Vi'],Red:['Azir']}),
      game('new',1,'2026-02-01T10:00:00Z',{Blue:['Vi',' Jinx '],Red:['Lee Sin']})
    ];
    const f=fearless(games,'Blue')!;
    expect(f).toMatchObject({seriesId:'new',opponent:'Red',date:'2026-02-01',games:2});
    expect(f.open).toEqual(['Ahri','Kalista']);
    expect(f.used).toEqual(['Azir','Jinx','Lee Sin','Orianna','Vi']);
    expect(fearlessLine(f)).toBe('Fearless Draft: after 2 games vs Red (2026-02-01), 5 champions are locked for the rest of that series: Azir, Jinx, Lee Sin, Orianna, Vi. Most played picks still open: Ahri, Kalista.');
  });

  it('handles no games and series without draft data',()=>{
    expect(fearless([],'Blue')).toBeNull();
    expect(fearlessLine(null)).toBe('');
    const f=fearless([game('s',1,'2026-03-01T10:00:00Z',{})],'Blue');
    expect(fearlessLine(f)).toBe('Fearless Draft: no recorded picks in the latest series vs Red.');
  });
});
