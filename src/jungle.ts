import type {GameTimeline} from './types.js';

/** Opening route window. Camps spawn at 1:30 and most first clears end before 3:30. */
export const ROUTE={from:80,to:300} as const;
export type Half='top'|'bot';
export type JungleOpening={
  player:string;champion:string;
  /** [second, x, y] about every ten seconds. */
  path:[number,number,number][];
  /** Which half of the map the jungler stood in during the first camp (1:30 to 1:55). */
  start:Half|null;
  /** First kill the jungler took part in before 8:00. */
  firstKill:{at:number;lane:'Top'|'Mid'|'Bot'}|null;
};

/** The river diagonal runs top left to bottom right; the lane diagonal (x = y) splits top from bot. */
export function half(x:number,y:number):Half|null{
  return y-x>1500?'top':x-y>1500?'bot':null;
}
export function lane(x:number,y:number):'Top'|'Mid'|'Bot'{
  return y-x>4000?'Top':x-y>4000?'Bot':'Mid';
}
function majority(values:(Half|null)[]):Half|null{
  const top=values.filter(v=>v==='top').length,bot=values.filter(v=>v==='bot').length;
  return top>bot?'top':bot>top?'bot':null;
}
/** Positions come from the ten-second gold samples, so the route is an outline, not every step. */
export function jungleOpenings(game:GameTimeline,junglers:Record<string,{player:string;champion:string}>){
  const result:Record<string,JungleOpening>={};
  for(const [id,j] of Object.entries(junglers)){
    const name=game.teamNames?.[id];
    if(!name)continue;
    const path=game.gold.filter(s=>s.second>=ROUTE.from&&s.second<=ROUTE.to).flatMap(s=>
      (s.players??[]).filter(p=>p.team===id&&p.name===j.player)
        .map(p=>[s.second,Math.round(p.x),Math.round(p.y)] as [number,number,number]));
    const first=path.filter(([t])=>t>=90&&t<=115);
    const kill=[...game.kills].sort((a,b)=>a.second-b.second).find(k=>k.second<=480&&k.team===id&&k.position&&
      (k.killer===j.player||k.nearby?.some(p=>p.team===id&&p.name===j.player)));
    const at=kill?.position as {x:number;y:number}|undefined;
    result[name]={...j,path,start:majority(first.map(([,x,y])=>half(x,y))),
      firstKill:kill&&at?{at:kill.second,lane:lane(at.x,at.y)}:null};
  }
  return result;
}
