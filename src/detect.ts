import type { Mark, GameTimeline, SeriesTimeline } from './types.js';
import {goldCurve} from './gold.js';

export const THRESHOLDS={
  goldSwing:1500, goldWindow:60, holdSeconds:30, holdTolerance:0.30,
  objectiveWindow:45, teamfightKills:3, teamfightWindow:20, throwLead:3000,
  pushWindow:60, grubCampWindow:60, setupWindow:45, raceWindow:45, topPerGame:10
} as const;
/** Objectives differ in value: an early grub should not outrank Baron or a decisive fight. */
export const OBJECTIVE_SCORES={baron:2600,elder:2600,atakhan:2200,herald:1600,dragon:1500,grub:1100,grubExtra:250} as const;
export function objectiveScore(kind:string){
  const k=kind.toLowerCase();
  if(k.includes('baron'))return OBJECTIVE_SCORES.baron;
  if(k.includes('elder'))return OBJECTIVE_SCORES.elder;
  if(k.includes('atakhan'))return OBJECTIVE_SCORES.atakhan;
  if(k.includes('herald'))return OBJECTIVE_SCORES.herald;
  if(k.includes('grub'))return OBJECTIVE_SCORES.grub;
  return OBJECTIVE_SCORES.dragon;
}
export type ScoreDetail={base:number;extra:number;description:string};
export type Point={detail?:ScoreDetail;gameNumber:number;gameClockSecond:number;type:string;team?:string;goldBefore:number;goldAfter:number;score:number;reason:string;players?:Mark[];mapSource?:string;baron?:boolean};
const time=(t:number)=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const goldText=(n:number)=>(n>0?'+':'')+(Math.abs(n)<100 ? String(n) : (n/1000).toFixed(1)+'k')+' gold';
export function detectMoments(timeline:SeriesTimeline):Point[]{return timeline.games.flatMap(detectGame)}

function detectGame(g:GameTimeline):Point[]{
  const cfg=THRESHOLDS;
  const out:Point[]=[];
  const gold=goldCurve(g.gold);
  const teams=Object.keys(g.gold[0]?.teams??{});
  const favored=(d:number)=>teams[d>=0?0:1];
  const name=(id?:string)=>id ? g.teamNames?.[id]??id : 'A team';
  const snap=(s:number)=>gold.filter(x=>x.second<=s).at(-1)?.difference??0;
  const after=(s:number)=>gold.find(x=>x.second>s)?.difference??snap(s);
  function add(type:string,second:number,team:string|undefined,score:number,reason:string,before=snap(second),end=after(second),players?:Mark[],baron?:boolean){
    out.push({gameNumber:g.gameNumber,gameClockSecond:second,type,team,score,reason,players,baron,goldBefore:before,goldAfter:end});
  }

  // Track the peak of the current lead through a tie, resetting on a real sign change.
  let peak=0;
  const swings:Point[]=[];
  for(const [i,b] of gold.entries()){
    const changedLeader=(peak>0 && b.difference<0)||(peak<0 && b.difference>0);
    if(changedLeader){
      if(Math.abs(peak)>=cfg.throwLead){
        const team=favored(b.difference);
        add('throw-comeback',b.second,team,Math.abs(peak-b.difference),
          name(team)+' erased a '+Math.abs(peak).toLocaleString('en-US')+' gold deficit and took the lead.',peak,b.difference);
      }
      peak=0;
    }
    if(Math.abs(b.difference)>Math.abs(peak))peak=b.difference;

    const check=gold.findIndex((x,j)=>j>i && x.second>=b.second+cfg.holdSeconds);
    if(check<0 || gold[check].second>b.second+cfg.holdSeconds+20)continue;
    let best:Point|undefined;
    for(let j=i-1;j>=0;j--){
      const a=gold[j], elapsed=b.second-a.second;
      if(elapsed>cfg.goldWindow)break;
      const change=b.difference-a.difference, score=Math.abs(change);
      if(!elapsed || score<cfg.goldSwing || score<=(best?.score??0))continue;
      if(gold.slice(i+1,check+1).some(x=>Math.abs(x.difference-b.difference)>score*cfg.holdTolerance))continue;
      const team=favored(change);
      best={gameNumber:g.gameNumber,gameClockSecond:b.second,type:'gold-swing',team,
        goldBefore:a.difference,goldAfter:b.difference,score,
        reason:name(team)+' gained '+score.toLocaleString('en-US')+' gold relative to their opponent in '+elapsed+' seconds.'};
    }
    if(best)swings.push(best);
  }
  // Many overlapping windows can describe the same sustained gain.
  for(const p of swings.sort((a,b)=>b.score-a.score)){
    if(!out.some(x=>x.type==='gold-swing' && x.team===p.team && Math.abs(x.gameClockSecond-p.gameClockSecond)<=cfg.goldWindow))out.push(p);
  }

  const major=/dragon|drake|herald|grub|baron|atakhan|fortifier|inhibitor|destroyTower$/i;
  const inhib=/destroy(?:Fortifier|Inhibitor)/i;
  for(const o of g.objectives){
    const {second,team,kind}=o;
    if(!team)continue;
    if(inhib.test(kind)){
      add('inhibitor',second,team,2200,name(team)+' destroyed an inhibitor at '+time(second)+'.',undefined,undefined,o.players);
    }else if(/destroyNexus/i.test(kind)){
      // A finish alone gives no evidence that the other side was attacking the base.
      if(g.objectives.some(x=>x.team && x.team!==team && inhib.test(x.kind) && second>=x.second && second-x.second<=cfg.raceWindow))
        add('base-race',second,team,3000,name(team)+' finished the Nexus within 45 seconds of losing an inhibitor.',undefined,undefined,o.players);
    }else if(/dragon|drake|herald|grub|baron|atakhan/i.test(kind)){
      if(g.objectives.some(x=>x.team && x.team!==team && major.test(x.kind) && x.second>=second && x.second-second<=cfg.objectiveWindow))continue;
      // Elemental drakes also emit a generic dragon event.
      if(out.some(p=>p.type==='objective' && p.team===team && p.gameClockSecond===second))continue;
      // Void Grubs spawn as a camp of three: one take is one decision, not three moments.
      if(/grub/i.test(kind)){
        const camp=out.find(p=>p.type==='objective' && p.team===team && /Grub/.test(p.reason) && second-p.gameClockSecond<=cfg.grubCampWindow && second>=p.gameClockSecond);
        if(camp){
          const n=(Number(/secured (\d+) Void Grubs/.exec(camp.reason)?.[1])||1)+1;
          camp.reason=name(team)+' secured '+n+' Void Grubs without an objective trade in 45 seconds.';
          camp.score+=OBJECTIVE_SCORES.grubExtra;
          camp.detail={base:OBJECTIVE_SCORES.grub,extra:camp.score-OBJECTIVE_SCORES.grub,description:'First grub + '+(n-1)+' additional'};
          camp.players=[...camp.players??[],...o.players??[]];
          continue;
        }
      }
      const label=kind.replace(/^.*(?:slay|destroy)-?/,'').replace(/([a-z])([A-Z])/g,'$1 $2');
      add('objective',second,team,objectiveScore(kind),name(team)+' secured '+label+' without an objective trade in 45 seconds.',undefined,undefined,o.players,/baron/i.test(kind));
    }
  }

  const kills=[...g.kills].sort((a,b)=>a.second-b.second);
  for(let i=0;i<kills.length;i++){
    const start=kills[i].second;
    const group=kills.slice(i).filter(k=>k.second-start<=cfg.teamfightWindow);
    if(group.length<cfg.teamfightKills)continue;
    const end=group.at(-1)!.second;
    const before=snap(start-1), final=after(end);
    const counts=new Map<string,number>();
    for(const k of group)if(k.team)counts.set(k.team,(counts.get(k.team)??0)+1);
    const [[leader,won]=['',0],[,lost]=['',0]]=[...counts].sort((a,b)=>b[1]-a[1]);
    const known=won+lost===group.length;
    const winner=known && won>lost?leader:undefined;
    const delta=winner===teams[0]?final-before:before-final;
    const impact=winner && teams.includes(winner)?' ('+goldText(delta)+')':'';
    const reason=winner ? name(winner)+' won a '+won+'-for-'+lost+' teamfight at '+time(start)+impact+'.' :
      known?'Both teams traded '+won+' kills each at '+time(start)+'.':group.length+' kills in a teamfight at '+time(start)+'.';
    const participants=group.flatMap(k=>k.players??[]);
    add('teamfight',start,winner,group.length*500,reason,before,final,participants);
    if(winner && new Set(group.filter(k=>k.team===winner && k.victim).map(k=>k.victim)).size===5)
      add('ace',end,winner,2500,name(winner)+' eliminated all five opponents within 20 seconds.',before,final,participants);
    i+=group.length-1;
  }
  const ranked=mergePushes(out,name).sort((a,b)=>b.score-a.score||a.gameClockSecond-b.gameClockSecond).slice(0,cfg.topPerGame);
  for(const p of ranked){
    const snapshot=p.type==='gold-swing'||p.type==='throw-comeback';
    const creditedTeam=!p.players?.length&&(p.type==='inhibitor'||p.type==='base-push')
      ? g.objectives.find(o=>o.second===p.gameClockSecond&&o.team===p.team&&o.teamSnapshot?.length)?.teamSnapshot
      : undefined;
    const players=snapshot?g.gold.find(x=>x.second===p.gameClockSecond)?.players:creditedTeam??p.players;
    // Keep each participant's first recorded position within this moment.
    const distinct=new Map<string,Mark>();
    for(const m of players??[]){
      const key=m.team+':'+m.name;
      if(!distinct.has(key))distinct.set(key,m);
    }
    p.players=[...distinct.values()];
    p.mapSource=creditedTeam?'credited team snapshot':snapshot?'team snapshot':p.type==='base-push'?'push participants':'event participants';
  }
  return ranked;
}

// Merge before ranking so the vacated slots are eligible for other candidates.
export function mergePushes(points:Point[],name:(id?:string)=>string){
  const claimed=new Set<Point>();
  const result:Point[]=[];
  const inhibitors=points.filter(p=>p.type==='inhibitor').sort((a,b)=>a.gameClockSecond-b.gameClockSecond);
  for(const first of inhibitors){
    if(!first.team||claimed.has(first))continue;
    const t=first.gameClockSecond;
    const group=inhibitors.filter(p=>!claimed.has(p)&&p.team===first.team&&p.gameClockSecond>=t&&p.gameClockSecond-t<=THRESHOLDS.pushWindow);
    const setup=points.filter(p=>!claimed.has(p)&&p.team===first.team&&(p.type==='teamfight'||p.baron)&&
      p.gameClockSecond<=t&&t-p.gameClockSecond<=THRESHOLDS.setupWindow).sort((a,b)=>a.gameClockSecond-b.gameClockSecond);
    if(group.length===1&&!setup.length)continue;
    const chain=[...setup,...group];
    for(const p of chain)claimed.add(p);
    const lead=[setup.some(p=>p.baron)?'taking Baron':'',setup.some(p=>p.type==='teamfight')?'winning a teamfight':''].filter(Boolean).join(' and ');
    result.push({...first,type:'base-push',goldBefore:chain[0].goldBefore,goldAfter:group.at(-1)!.goldAfter,
      score:Math.max(...chain.map(p=>p.score))+250*(chain.length-1),
      detail:{base:Math.max(...chain.map(p=>p.score)),extra:250*(chain.length-1),description:'Strongest event + '+(chain.length-1)+' linked'},
      reason:name(first.team)+' destroyed '+(group.length===1?'an inhibitor':group.length+' inhibitors')+
        (lead?' after '+lead:' in one base push')+'.',
      players:chain.flatMap(p=>p.players??[])});
  }
  return [...points.filter(p=>!claimed.has(p)),...result];
}
