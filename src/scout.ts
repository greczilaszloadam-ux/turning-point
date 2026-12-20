import {present} from './presence.js';
import type {GameTimeline} from './types.js';
import type {Point} from './detect.js';
import type {DraftSummary} from './draft.js';
import {describeGame,type SeriesInfo} from './patterns.js';

export const camps={Dragon:/dragon|drake/i,Herald:/herald/i,Grubs:/grub/i};
export function scoutGame(info:SeriesInfo,g:GameTimeline,points:Point[],sides:Record<string,string>={},patch="",draft:Record<string,string[]>={},selections:DraftSummary={}){
  const names=g.teamNames??{};
  const teams=Object.values(names);
  const match=describeGame({...info,opponent:teams[1]},g,points,teams[0]);
  const objectives=[...g.objectives].sort((a,b)=>a.second-b.second);
  const first=Object.entries(camps).flatMap(([name,re])=>{
    const o=objectives.find(x=>re.test(x.kind));
    return o?.team&&names[o.team]?[{name,team:names[o.team],at:o.second}]:[];
  });
  const mine=points.filter(p=>p.gameNumber===g.gameNumber);
  const events=match.facts.map(({side,...f},i)=>{
    const {gameNumber,gameClockSecond,type,team,reason,score,goldBefore,goldAfter}=mine[i];
    return {...f,present:present(g,mine[i]),team:names[team??''],score,point:{gameNumber,gameClockSecond,type,team,reason,score,goldBefore,goldAfter}};
  });
  return {...info,patch,draft,selections,gameNumber:g.gameNumber,gameId:g.gameId,teams,sides,winner:g.winner!,
    duration:g.durationSeconds,pauses:g.pauses,first,events,decisive:match.decisive};
}
export type ScoutGame=ReturnType<typeof scoutGame>;
