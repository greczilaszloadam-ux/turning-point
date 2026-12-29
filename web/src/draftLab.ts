import {assignRoles,DraftHistory,nextMoves,openRoles,ORDER,winChance,type DraftGame,type DraftState} from '../../src/draftModel.js';
import type {DraftStep} from '../../src/draft.js';
import {roles,type RolePicks} from '../../src/roles.js';

/** A game the draft tools can use. Local games come from GRID; the hosted demo uses public Leaguepedia drafts. */
export type LabGame=DraftGame&{steps:DraftStep[];sides:Record<string,string>;tournament:string;patch:string;
  events?:{at:number;type:string;team?:string;score:number}[];macro?:Record<string,{at:(number|null)[]}>;
  /** Broadcast second where the in-game clock starts, when the source gives one. */
  vod?:{video:string;start:number}};
export type PublicDrafts={source:string;licence:string;licenceUrl:string;sourceUrl:string;games:{seriesId:string;gameNumber:number;date:string;
  tournament:string;patch:string;teams:string[];winner:string;blue:string;draft:string[];byRole:string[][];vod?:{video:string;start:number}}[]};

export function fromPublic(data:PublicDrafts):LabGame[]{
  return data.games.map(({blue,draft,byRole,...g})=>({...g,
    sides:Object.fromEntries(g.teams.map(t=>[t,t===blue?'blue':'red'])),
    steps:draft.flatMap((champion,i)=>champion?[{type:ORDER[i].type,team:g.teams[ORDER[i].first?0:1],champion}]:[]),
    rolePicks:Object.fromEntries(g.teams.map((t,i)=>[t,Object.fromEntries(roles.map((r,j)=>[r,byRole[i]?.[j]]).filter(x=>x[1]))])) as RolePicks}));
}
const oldest=(a:LabGame,b:LabGame)=>a.date.localeCompare(b.date)||a.seriesId.localeCompare(b.seriesId)||a.gameNumber-b.gameNumber;
export const picksOf=(g:LabGame,team:string)=>g.steps.filter(s=>s.type==='pick'&&s.team===team).map(s=>s.champion);
export const bansOf=(g:LabGame,team:string)=>g.steps.filter(s=>s.type==='ban'&&s.team===team).map(s=>s.champion);
export const foeOf=(g:LabGame,team:string)=>g.teams.find(t=>t!==team)??'';
const won=(g:LabGame,team:string)=>g.winner===team;

/** The full history, ready for the next draft. */
export function history(games:LabGame[]){
  const h=new DraftHistory();
  for(const g of [...games].sort(oldest))h.add(g);
  return h;
}
/** 95% Wilson interval for a share, in whole per cent. */
export function wilson(count:number,total:number):[number,number]|null{
  if(!total)return null;
  const z=1.96,p=count/total,d=1+z*z/total,m=(p+z*z/(2*total))/d,e=z*Math.sqrt(p*(1-p)/total+z*z/(4*total*total))/d;
  return [Math.round(100*Math.max(0,m-e)),Math.round(100*Math.min(1,m+e))];
}
export type Tally={name:string;count:number;total:number};
function rank(sample:LabGame[],get:(g:LabGame)=>string[],size=3):Tally[]{
  const n=new Map<string,number>();
  for(const g of sample)for(const c of new Set(get(g)))n.set(c,(n.get(c)??0)+1);
  return [...n].map(([name,count])=>({name,count,total:sample.length})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,size);
}
/** Champions already used by either team in earlier games of the same series. */
export function lockedBefore(games:LabGame[]){
  const bySeries=new Map<string,LabGame[]>();
  for(const g of games)bySeries.set(g.seriesId,[...(bySeries.get(g.seriesId)??[]),g]);
  const result=new Map<LabGame,Set<string>>();
  for(const list of bySeries.values()){
    const used=new Set<string>();
    for(const g of list.sort((a,b)=>a.gameNumber-b.gameNumber)){
      result.set(g,new Set(used));
      for(const s of g.steps)if(s.type==='pick')used.add(s.champion);
    }
  }
  return result;
}

/** How a team's draft changes from game 1 to game 5 of a Fearless series. */
export function seriesShift(games:LabGame[],team:string){
  const mine=games.filter(g=>g.teams.includes(team)&&g.steps.length);
  // "Comfort" = the ten champions the team picked most often in all these games.
  const comfort=new Set(rank(mine,g=>picksOf(g,team),10).map(x=>x.name));
  const rows=[1,2,3,4,5].map(n=>{
    const sample=mine.filter(g=>g.gameNumber===n),picks=sample.flatMap(g=>picksOf(g,team));
    return {game:n,games:sample.length,wins:sample.filter(g=>won(g,team)).length,
      picks:rank(sample,g=>picksOf(g,team)),bans:rank(sample,g=>bansOf(g,team)),first:rank(sample,g=>picksOf(g,team).slice(0,1),1)[0],
      comfort:picks.length?Math.round(100*picks.filter(c=>comfort.has(c)).length/picks.length):null,
      different:new Set(picks).size};
  });
  // Later games hold fewer drafts, so compare game 1 with games 3 to 5 together.
  const early=mine.filter(g=>g.gameNumber===1),late=mine.filter(g=>g.gameNumber>=3);
  const names=new Set([...early,...late].flatMap(g=>[...picksOf(g,team).map(c=>'pick/'+c),...bansOf(g,team).map(c=>'ban/'+c)]));
  const share=(sample:LabGame[],key:string)=>{
    const [type,name]=key.split('/');
    return sample.filter(g=>(type==='pick'?picksOf(g,team):bansOf(g,team)).includes(name)).length;
  };
  const moves=early.length>=5&&late.length>=5?[...names].map(key=>{
    const a=share(early,key),b=share(late,key);
    return {type:key.split('/')[0] as 'pick'|'ban',name:key.split('/')[1],early:a,earlyGames:early.length,late:b,lateGames:late.length,
      change:b/late.length-a/early.length};
  }).filter(x=>x.early+x.late>=3).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)||a.name.localeCompare(b.name)):[];
  return {rows,comfort:[...comfort],more:moves.filter(m=>m.change>0).slice(0,3),less:moves.filter(m=>m.change<0).slice(0,3),
    earlyGames:early.length,lateGames:late.length};
}

/** What happened to `team` when they played a champion, when it was banned against them, and when neither happened. */
export function banImpact(games:LabGame[],team:string,champion:string){
  const mine=games.filter(g=>g.teams.includes(team)&&g.steps.length&&g.teams.includes(g.winner)),locks=lockedBefore(games);
  const open=mine.filter(g=>!locks.get(g)?.has(champion)),next=(g:LabGame)=>mine.find(x=>x.seriesId===g.seriesId&&x.gameNumber===g.gameNumber+1);
  const played=open.filter(g=>picksOf(g,team).includes(champion));
  const banned=open.filter(g=>bansOf(g,foeOf(g,team)).includes(champion));
  const record=(sample:LabGame[])=>{
    const after=sample.flatMap(g=>next(g)??[]);
    const wins=sample.filter(g=>won(g,team)).length,nextWins=after.filter(g=>won(g,team)).length;
    return {games:sample.length,wins,range:wilson(wins,sample.length),nextGames:after.length,nextWins,nextRange:wilson(nextWins,after.length)};
  };
  // Games where the champion was really available to them: not used earlier and not banned by either side.
  const free=open.filter(g=>!g.steps.some(s=>s.type==='ban'&&s.champion===champion)&&!picksOf(g,foeOf(g,team)).includes(champion));
  const role=roles.find(r=>played.some(g=>g.rolePicks?.[team]?.[r]===champion));
  const instead=role?rank(banned,g=>[g.rolePicks?.[team]?.[role]??''].filter(Boolean)):[];
  const a=record(played),b=record(banned);
  const clear=!!a.range&&!!b.range&&(a.range[0]>b.range[1]||b.range[0]>a.range[1]);
  return {champion,played:a,banned:b,free:free.length,pickedWhenFree:free.filter(g=>picksOf(g,team).includes(champion)).length,role,instead,clear,
    examples:played.slice().sort((x,y)=>oldest(y,x)).slice(0,3)};
}

export type SeriesDraft={us:string;them:string;date:string;
  /** Finished drafts of this series, oldest first. */
  done:DraftStep[][];
  /** Which team selects first in the current game. */
  first:string;blue:string;steps:DraftStep[]};
const plain=(name:string)=>name.toLowerCase().replace(/[^a-z]/g,'');
/**
 * What a typed name means. A full name always wins, even when that champion is gone: a locked "Vi" must
 * never turn into the next open name that contains "vi". `taken` is the champion that was meant but is used.
 */
export function findChampion(champions:string[],used:Set<string>,query:string):{matches:string[];choice?:string;taken?:string}{
  const q=plain(query);
  if(!q)return {matches:[]};
  const starts=(c:string)=>plain(c).startsWith(q);
  const matches=champions.filter(c=>!used.has(c)&&plain(c).includes(q)).sort((a,b)=>Number(starts(b))-Number(starts(a)));
  const exact=champions.find(c=>plain(c)===q);
  if(exact)return used.has(exact)?{matches,taken:exact}:{matches:[exact,...matches.filter(c=>c!==exact)],choice:exact};
  return matches.length?{matches,choice:matches[0]}:{matches,taken:champions.find(c=>used.has(c)&&starts(c))};
}
/** A saved draft from this browser, or null when it is damaged or breaks the draft order or the Fearless rule. */
export function restoreDraft(raw:string|null,teams:string[],date:string):SeriesDraft|null{
  try{
    const d=JSON.parse(raw??'null') as SeriesDraft|null;
    if(!d||d.us===d.them||!teams.includes(d.us)||!teams.includes(d.them))return null;
    const ours=(t:unknown)=>t===d.us||t===d.them;
    const step=(s:DraftStep)=>(s.type==='pick'||s.type==='ban')&&ours(s.team)&&typeof s.champion==='string'&&!!s.champion;
    if(!ours(d.first)||!ours(d.blue)||!Array.isArray(d.done)||d.done.length>4||!d.done.every(g=>Array.isArray(g)&&g.every(step)))return null;
    if(!Array.isArray(d.steps)||d.steps.length>ORDER.length||!d.steps.every((s,i)=>step(s)&&s.type===ORDER[i].type&&(s.team===d.first)===ORDER[i].first))return null;
    const locked=lockedIn(d),now=d.steps.map(s=>s.champion);
    return new Set(now).size===now.length&&!now.some(c=>locked.has(c))?{...d,date}:null;
  }catch{return null}
}
export const lockedIn=(d:SeriesDraft)=>new Set(d.done.flat().filter(s=>s.type==='pick').map(s=>s.champion));
export function stateOf(d:SeriesDraft):DraftState{
  return {date:d.date,first:d.first,second:d.first===d.us?d.them:d.us,locked:lockedIn(d),earlier:d.done.flat(),steps:d.steps};
}
export function turn(d:SeriesDraft){
  const next=ORDER[d.steps.length];
  return next?{type:next.type,team:next.first?d.first:d.first===d.us?d.them:d.us,index:d.steps.length}:null;
}
export function ourChance(h:DraftHistory,d:SeriesDraft){
  const p=winChance(h,stateOf(d),d.blue);
  return d.first===d.us?p:1-p;
}
export type Idea={champion:string;chance:number;
  /** Games in which the team in question could have picked it, and did. */
  free:number;picked:number;wins:number;played:number;after:number;examples:LabGame[]};

/**
 * Ideas for the current step.
 * Their turn: what they usually do here. Our pick: what fits our own pool. Our ban: what they are most likely to pick next if it stays open.
 * `after` is our win chance if the step happens.
 */
export function ideas(h:DraftHistory,games:LabGame[],d:SeriesDraft,size=3):Idea[]{
  const now=turn(d);
  if(!now)return [];
  const s=stateOf(d),ourBan=now.type==='ban'&&now.team===d.us,about=now.type==='ban'?(now.team===d.us?d.them:d.us):now.team;
  let list=nextMoves(h,s,ourBan?d.them:now.team,ourBan?'pick':now.type,ourBan?Math.max(6,now.index):now.index);
  const team=ourBan?d.them:now.team;
  const locks=lockedBefore(games),mine=games.filter(g=>g.teams.includes(about)&&g.teams.includes(g.winner)&&g.steps.length);
  const facts=(champion:string)=>{
    const played=mine.filter(g=>picksOf(g,about).includes(champion));
    const free=mine.filter(g=>!locks.get(g)?.has(champion)&&!g.steps.some(x=>x.type==='ban'&&x.champion===champion)&&!picksOf(g,foeOf(g,about)).includes(champion));
    return {free:free.length,picked:played.length,played:played.length,wins:played.filter(g=>won(g,about)).length,
      examples:played.slice().sort((a,b)=>oldest(b,a)).slice(0,2)};
  };
  if(now.team===d.us){
    // Rank by "how likely" times "how well it went", with the win rate pulled to 50% by six imaginary games.
    list=list.slice(0,25).map(m=>{const f=facts(m.champion);return {...m,sort:m.chance*(f.wins+3)/(f.played+6)}})
      .sort((a,b)=>b.sort-a.sort);
  }
  return list.slice(0,size).map(({champion,chance})=>({champion,chance,...facts(champion),
    after:ourChance(h,{...d,steps:[...d.steps,{type:now.type,team:now.team,champion}]})}));
}
export {assignRoles,openRoles};

/** How often a team's real next step was among the model's first three guesses, using only earlier games. */
export function predictability(games:LabGame[],team:string,last=30){
  const sorted=[...games].sort(oldest),locks=lockedBefore(games),h=new DraftHistory(),earlier=new Map<string,DraftStep[]>();
  const mine=sorted.filter(g=>g.teams.includes(team)&&g.steps.length===20).slice(-last),want=new Set(mine);
  const guessed=new Map<string,number>();
  let hits=0,total=0;
  for(const g of sorted){
    const before=earlier.get(g.seriesId)??[];
    if(want.has(g)&&h.games>=100){
      const first=g.steps[0].team;
      g.steps.forEach((s,i)=>{
        if(s.team!==team)return;
        const top=nextMoves(h,{date:g.date,first,second:foeOf(g,first),locked:locks.get(g)!,earlier:before,steps:g.steps.slice(0,i)},team,s.type,i).slice(0,3);
        total++;
        if(top.some(m=>m.champion===s.champion)){hits++;const k=s.type+'/'+s.champion;guessed.set(k,(guessed.get(k)??0)+1)}
      });
    }
    earlier.set(g.seriesId,[...before,...g.steps]);
    h.add(g);
  }
  return {games:mine.length,hits,total,
    top:[...guessed].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5).map(([k,count])=>({type:k.split('/')[0],name:k.split('/')[1],count}))};
}
/** The latest finished series between any two teams, as a starting point for the board. */
export function latestSeries(games:LabGame[],a:string,b:string){
  const list=games.filter(g=>g.teams.includes(a)&&g.teams.includes(b)).sort((x,y)=>oldest(y,x));
  return list.filter(g=>g.seriesId===list[0]?.seriesId).sort((x,y)=>x.gameNumber-y.gameNumber);
}
