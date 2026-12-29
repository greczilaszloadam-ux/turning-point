import type {SeriesDraft} from './draftLab.js';

const champions=(steps:SeriesDraft['steps'],type:'ban'|'pick',team:string)=>
  steps.filter(s=>s.type===type&&s.team===team&&s.champion).map(s=>s.champion).join(', ')||'none yet';

export function draftPlanText(d:SeriesDraft):string{
  return [
    `${d.us} vs ${d.them} · Game ${d.done.length+1} of 5`,
    ...d.done.map((steps,i)=>`Game ${i+1}: ${d.us} picks: ${champions(steps,'pick',d.us)}; ${d.them} picks: ${champions(steps,'pick',d.them)}`),
    `Our bans: ${champions(d.steps,'ban',d.us)}`,
    `Our picks: ${champions(d.steps,'pick',d.us)}`,
    `Their bans: ${champions(d.steps,'ban',d.them)}`,
    `Their picks: ${champions(d.steps,'pick',d.them)}`
  ].join('\n');
}