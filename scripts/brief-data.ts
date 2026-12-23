import {resolve} from 'node:path';
import {scoutGame,type ScoutGame} from '../src/scout.js';
import {loadSeries} from '../src/load.js';
import {detectMoments} from '../src/detect.js';
import {demoDraft} from './demo-drafts.js';
import {demoJungle} from './demo-jungle.js';

/** Scouting games for the three synthetic demo series, built the same way as the demo build. */
export async function demoGames(){
  const games:ScoutGame[]=[];
  for(const [id,title] of [['101','Stomp'],['102','Comeback'],['103','Throw']]){
    const timeline=await loadSeries(resolve(import.meta.dirname??'.','../demo',id+'-'+title.toLowerCase()+'.ndjson'));
    const points=detectMoments(timeline);
    const info={seriesId:id,date:'2026-01-0'+(104-Number(id)),opponent:'Red Demo',tournament:title};
    for(const g of timeline.games){
      const {sides,draft,selections,rolePicks,patch}=demoDraft(id,g.gameNumber);
      games.push(scoutGame(info,g,points,sides,patch,draft,selections,rolePicks,[],demoJungle(id,g.gameNumber,draft,sides,g.kills)));
    }
  }
  return games;
}
