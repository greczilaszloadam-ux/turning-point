import type {Mark,GameTimeline} from './types.js';
import type {Point} from './detect.js';

export function nearbyPlayers(center:Pick<Mark,'x'|'y'>|undefined,marks:Mark[]){
  if(!center||!Number.isFinite(center.x)||!Number.isFinite(center.y))return [];
  const unique=new Map<string,Mark>();
  for(const p of marks){
    const key=p.team+':'+p.name;
    if(!unique.has(key))unique.set(key,p);
  }
  return [...unique.values()].filter(p=>Math.hypot(p.x-center.x,p.y-center.y)<=2000);
}
export function present(g:GameTimeline,p:Point){
  const at=p.gameClockSecond;
  const events=p.type==='teamfight'||p.type==='ace'?g.kills.filter(k=>
    p.type==='ace'?at-k.second>=0&&at-k.second<=20:k.second>=at&&k.second<=at+20):
    g.objectives.filter(o=>o.second===at&&o.team===p.team&&(
      p.type==='objective'?/dragon|drake|herald|grub|baron|atakhan|tower/i.test(o.kind):
      ['base-push','inhibitor'].includes(p.type)?/fortifier|inhibitor/i.test(o.kind):
      p.type==='base-race'&&/nexus/i.test(o.kind)));
  const byPlayer=new Map<string,{name:string;team:string}>();
  for(const event of events)for(const m of event.nearby??[]){
    const team=g.teamNames?.[m.team];
    if(team)byPlayer.set(m.team+':'+m.name,{name:m.name,team});
  }
  return [...byPlayer.values()];
}
