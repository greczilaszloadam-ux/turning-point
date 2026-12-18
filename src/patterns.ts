import type {GameTimeline} from './types.js';
import type {Point} from './detect.js';
import {firstDecisiveMoment} from './decisive.js';

export const phases=['0–14 min','14–25 min','25+ min'];
export type SeriesInfo={seriesId:string;opponent:string;tournament:string;date:string};
export type Fact={type:string;at:number;side:'C9'|'opponent'|'neutral';phase:string;objective?:string};
export type Decisive={at:number;kind:'comeback'|'steady-lead';phase:string;type?:string;side?:Fact['side'];objective?:string};
export type Match=SeriesInfo & {gameNumber:number;won:boolean;facts:Fact[];decisive?:Decisive;aheadAt14?:boolean};
/** End-game consequences: visible in the game view, never used for pattern highlights (TD-83). */
export const CONSEQUENCES=new Set(['base-push','inhibitor','base-race','nexus']);
export const LATE=1500;

export function describeGame(info:SeriesInfo,g:GameTimeline,points:Point[],team:string):Match{
  const c9=Object.keys(g.teamNames??{}).find(id=>g.teamNames![id]===team);
  if(!c9||!g.winner||!Object.values(g.teamNames!).includes(g.winner))throw Error('Missing team or winner');
  const times=new Map<number,string>();
  let dragon=0;
  for(const o of [...g.objectives].sort((a,b)=>a.second-b.second)){
    if(times.has(o.second))continue;
    const label=/dragon|drake/i.test(o.kind)?'Dragon #'+(++dragon):
      /grub/i.test(o.kind)?'Grubs':/herald/i.test(o.kind)?'Herald':
      /baron/i.test(o.kind)?'Baron':/atakhan/i.test(o.kind)?'Atakhan':null;
    if(label)times.set(o.second,label);
  }
  const facts=points.filter(p=>p.gameNumber===g.gameNumber).map((p):Fact=>{
    const at=p.gameClockSecond;
    const nearest=[...times].filter(([s])=>Math.abs(at-s)<=30)
      .sort(([a],[b])=>Math.abs(at-a)-Math.abs(at-b))[0];
    return {type:p.type,at,phase:phases[at<840?0:at<1500?1:2],objective:nearest?.[1],
      side:!p.team?'neutral':p.team===c9?'C9':'opponent'};
  });
  // First decisive moment, from the winner's side of the gold difference (difference = first team - second team).
  const ids=Object.keys(g.gold[0]?.teams??{});
  const winnerId=Object.keys(g.teamNames!).find(id=>g.teamNames![id]===g.winner);
  const sign=winnerId===ids[0]?1:-1;
  const mine=points.filter(p=>p.gameNumber===g.gameNumber);
  const d=firstDecisiveMoment(g.gold.map(x=>({t:x.second,diff:sign*x.difference})),
    mine.map((p,i)=>({id:String(i),t:p.gameClockSecond,score:p.score,type:p.type})),{excludeTypes:[...CONSEQUENCES]});
  let decisive:Decisive|undefined;
  if(d.t!==null&&d.kind!=='undetermined'&&d.kind!=='behind-win'){
    const f=d.momentId===null?undefined:facts[Number(d.momentId)];
    decisive={at:d.t,kind:d.kind,phase:phases[d.t<840?0:d.t<1500?1:2],type:f?.type,side:f?.side,objective:f?.objective};
  }
  const at14=g.gold.filter(x=>x.second<=840).at(-1);
  const c9Sign=c9===ids[0]?1:-1;
  const aheadAt14=at14?c9Sign*at14.difference>0:undefined;
  return {...info,gameNumber:g.gameNumber,won:g.winner===team,facts,decisive,aheadAt14};
}
export const label=(s:string)=>s.replaceAll('-',' ');
export type Example={game:Match;fact:Fact};
/** A highlight needs at least this many games behind its sentence (TD-83). */
export const MIN_GAMES=8;
export function patterns(games:Match[]){
  const wins=games.filter(g=>g.won).length,losses=games.length-wins;
  const types=[...new Set(games.flatMap(g=>g.facts.map(f=>f.type)))].sort();
  const objectives=[...new Set(['Grubs','Herald','Baron','Atakhan',...games.flatMap(g=>g.facts.flatMap(f=>f.objective?[f.objective]:[]))])].sort();
  const rows=(groups:string[],field:'phase'|'objective')=>groups.map(group=>{
    const counts=types.map(type=>{
      const pair=[0,0];
      for(const game of games)for(const fact of game.facts)
        if(fact[field]===group&&fact.type===type)pair[game.won?0:1]++;
      return pair;
    });
    return {group,counts};
  });
  const buckets=new Map<string,Example[]>();
  for(const game of games){
    const seen=new Set<string>();
    for(const fact of [...game.facts].sort((a,b)=>a.at-b.at)){
      if(fact.side==='neutral'||CONSEQUENCES.has(fact.type))continue;
      if(fact.at>=LATE&&fact.at!==game.decisive?.at)continue;
      for(const group of [fact.phase,fact.objective]){
        if(!group)continue;
        const key=[fact.type,fact.side,group].join('|');
        if(seen.has(key))continue;
        seen.add(key);
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key)!.push({game,fact});
      }
    }
  }
  const ranked=[...buckets].map(([key,examples])=>{
    const [type,side,group]=key.split('|');
    const w=examples.filter(x=>x.game.won).length,l=examples.length-w;
    const gap=w/(wins||1)-l/(losses||1),won=gap>=0;
    const evidence=examples.filter(x=>x.game.won===won);
    const when=group===phases[0]?'before 14:00':group===phases[1]?'from 14:00 to 24:59':
      group===phases[2]?'at or after 25:00':'within 30 seconds of '+group;
    const what:Record<string,string>={teamfight:'won a teamfight','gold-swing':'gained at least 1,500 gold relative to the other team',
      objective:'took an unanswered objective',inhibitor:'destroyed an inhibitor',ace:'scored an ace',
      'throw-comeback':'overturned a 3,000+ gold deficit','base-push':'made a base push','base-race':'won a base race'};
    const text='In '+evidence.length+' of '+(won?wins:losses)+' '+(won?'wins':'losses')+', '+
      (side==='C9'?'C9':'the opponent')+' '+(what[type]??label(type))+' '+when+'.';
    return {key,type,text,w,l,gap:Math.abs(gap),evidence,examples};
  }).filter(x=>x.evidence.length>=Math.min(MIN_GAMES,Math.max(3,Math.ceil(games.length/2)))&&wins&&losses&&x.gap>0)
    .sort((a,b)=>b.gap-a.gap||b.examples.length-a.examples.length||a.key.localeCompare(b.key));
  const top=ranked.filter((x,i)=>ranked.findIndex(y=>y.type===x.type)===i).slice(0,3);
  const share=(pick:(g:Match)=>boolean)=>[games.filter(g=>g.won&&pick(g)).length,games.filter(g=>!g.won&&pick(g)).length] as [number,number];
  const decisiveRows=[
    ...phases.map(p=>({group:'Decided '+p,counts:share(g=>g.decisive?.phase===p)})),
    {group:'Winner came back from 500+ gold behind',counts:share(g=>g.decisive?.kind==='comeback')},
    {group:'C9 ahead at 14:00',counts:share(g=>g.aheadAt14===true)},
    {group:'No decisive point found',counts:share(g=>!g.decisive)},
  ];
  return {wins,losses,types,top,decisiveRows,phaseRows:rows(phases,'phase'),objectiveRows:rows(objectives,'objective')};
}
