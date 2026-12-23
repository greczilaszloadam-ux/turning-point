import {present} from './presence.js';
import type {GameTimeline} from './types.js';
import type {Point} from './detect.js';
import type {DraftStep,DraftSummary} from './draft.js';
import type {JungleOpening} from './jungle.js';
import type {RolePicks} from './roles.js';
import {goldCurve} from './gold.js';
import {THRESHOLDS} from './detect.js';
import {describeGame,type SeriesInfo} from './patterns.js';

export const camps={Dragon:/dragon|drake/i,Herald:/herald/i,Grubs:/grub/i};
export function macroGold(g:GameTimeline){
  const ids=Object.keys(g.teamNames??{});
  const result:Record<string,{at:(number|null)[];led:boolean;trailed:boolean}>={};
  if(ids.length!==2)return result;
  const series=goldCurve(g.gold.map(s=>({second:s.second,difference:s.teams[ids[0]]-s.teams[ids[1]]}))
    .filter(s=>Number.isFinite(s.difference)));
  if(!series.length)return result;
  for(const [index,id] of ids.entries()){
    const sign=index===0?1:-1;
    const at=[600,900,1200].map(t=>{
      const sample=series.filter(s=>s.second<=t).at(-1);
      return sample&&g.durationSeconds>=t&&t-sample.second<=30?sign*sample.difference:null;
    });
    result[g.teamNames![id]]={at,led:series.some(s=>sign*s.difference>=THRESHOLDS.throwLead),
      trailed:series.some(s=>sign*s.difference<=-THRESHOLDS.throwLead)};
  }
  return result;
}

export function scoutGame(info:SeriesInfo,g:GameTimeline,points:Point[],sides:Record<string,string>={},patch="",draft:Record<string,string[]>={},selections:DraftSummary={},rolePicks:RolePicks={},steps:DraftStep[]=[],jungle:Record<string,JungleOpening>={}){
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
  return {...info,patch,draft,selections,rolePicks,steps,jungle,macro:macroGold(g),gameNumber:g.gameNumber,gameId:g.gameId,teams,sides,winner:g.winner!,
    duration:g.durationSeconds,pauses:g.pauses,first,events,decisive:match.decisive};
}
export type ScoutGame=ReturnType<typeof scoutGame>;
