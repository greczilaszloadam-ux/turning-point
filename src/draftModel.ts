import {roles,type Role,type RolePicks} from './roles.js';
import type {DraftStep} from './draft.js';
import weights from './draftWeights.json' with {type:'json'};

/**
 * Draft model: what a team is likely to pick or ban next, and who the draft favours.
 * Everything is counted from games played before the draft in question. The two small linear models
 * on top were fitted on 2025 games and measured on 2026 games (see docs/DRAFT_MODEL.md).
 * No network, no language model: the same code runs in the browser and in the evaluation script.
 */
export type DraftGame={seriesId:string;gameNumber:number;date:string;teams:string[];winner:string;
  sides?:Record<string,string>;steps?:DraftStep[];rolePicks?:RolePicks};
export type Weights={next:Record<Phase,number[]>;win:{weights:number[];bias:number}};

/** Standard professional order: true is the team with the first selection. */
const A=true,B=false;
export const ORDER:{type:'ban'|'pick';first:boolean}[]=[
  ...[A,B,A,B,A,B].map(first=>({type:'ban' as const,first})),
  ...[A,B,B,A,A,B].map(first=>({type:'pick' as const,first})),
  ...[B,A,B,A].map(first=>({type:'ban' as const,first})),
  ...[B,A,A,B].map(first=>({type:'pick' as const,first}))
];
export type Phase='ban1'|'pick1'|'ban2'|'pick2';
export function phase(index:number):Phase{
  return index<6?'ban1':index<12?'pick1':index<16?'ban2':'pick2';
}
const HALF_LIFE_DAYS=60,RECENT_DAYS=12;
const day=(date:string)=>Date.parse(date)/86_400_000;

/** A count that fades with time, so last month's drafts matter more than last season's. */
class Fading{
  private values=new Map<string,{n:number;at:number}>();
  constructor(private halfLife:number){}
  add(key:string,at:number,n=1){
    this.values.set(key,{n:this.get(key,at)+n,at});
  }
  get(key:string,at:number){
    const v=this.values.get(key);
    return v?v.n*2**(-Math.max(0,at-v.at)/this.halfLife):0;
  }
}

export class DraftHistory{
  private fading=new Fading(HALF_LIFE_DAYS);
  private recent=new Fading(RECENT_DAYS);
  private champions=new Map<string,number[]>();
  private elo=new Map<string,number>();
  games=0;
  add(g:DraftGame){
    if(g.teams.length!==2)return;
    const at=day(g.date),steps=g.steps??[];
    if(steps.length){
      this.fading.add('games',at);this.recent.add('games',at);
      for(const t of g.teams){
        this.fading.add('team/'+t,at);
        const other=g.teams.find(x=>x!==t)!;
        const mine=steps.filter(s=>s.team===t);
        for(const s of mine){
          this.champions.set(s.champion,this.champions.get(s.champion)??[0,0,0,0,0]);
          this.fading.add(s.type+'/'+s.champion,at);
          this.recent.add(s.champion,at);
          this.fading.add('team-'+s.type+'/'+t+'/'+s.champion,at);
          if(s.type==='ban')this.fading.add('banned-against/'+other+'/'+s.champion,at);
          else if(g.teams.includes(g.winner)){
            this.fading.add('played/'+s.champion,at);
            if(g.winner===t)this.fading.add('won/'+s.champion,at);
          }
        }
        for(const [i,role] of roles.entries()){
          const c=g.rolePicks?.[t]?.[role];
          if(!c||!mine.some(s=>s.type==='pick'&&s.champion===c))continue;
          this.champions.get(c)![i]++;
          this.fading.add('role/'+role,at);
          this.fading.add('role/'+role+'/'+c,at);
          this.fading.add('team-role/'+t+'/'+role,at);
          this.fading.add('team-role/'+t+'/'+role+'/'+c,at);
        }
      }
      this.games++;
    }
    if(g.teams.includes(g.winner)){
      const [a,b]=g.teams,ea=this.rating(a),eb=this.rating(b);
      const expected=1/(1+10**((eb-ea)/400)),change=32*((g.winner===a?1:0)-expected);
      this.elo.set(a,ea+change);this.elo.set(b,eb-change);
    }
  }
  rating(team:string){return this.elo.get(team)??1500}
  names(){return [...this.champions.keys()]}
  /** Share of each role this champion was played in; smoothed so one odd game does not decide it. */
  roleShare(champion:string){
    const seen=this.champions.get(champion)??[0,0,0,0,0],total=seen.reduce((a,b)=>a+b,0)+0.5;
    return seen.map(n=>(n+0.1)/total);
  }
  count(key:string,at:number){return this.fading.get(key,at)}
  /** Share of the last few weeks' drafts in which the champion was picked or banned. */
  presence(champion:string,at:number){
    return this.recent.get(champion,at)/(this.recent.get('games',at)+1);
  }
  /** Recent win rate pulled towards 50% by ten imaginary games. */
  strength(champion:string,at:number){
    return (this.count('won/'+champion,at)+5)/(this.count('played/'+champion,at)+10)-0.5;
  }
}

function permutations(n:number,k:number):number[][]{
  if(!k)return [[]];
  return permutations(n,k-1).flatMap(p=>Array.from({length:n},(_,i)=>i).filter(i=>!p.includes(i)).map(i=>[...p,i]));
}
const ASSIGN=Array.from({length:6},(_,k)=>permutations(5,k));
/** Chance that each role is still empty, given the champions already picked (flex picks stay uncertain). */
export function openRoles(h:DraftHistory,picks:string[]):number[]{
  const shares=picks.slice(0,5).map(c=>h.roleShare(c)),open=[0,0,0,0,0];
  let total=0;
  for(const p of ASSIGN[shares.length]){
    const w=p.reduce((a,role,i)=>a*shares[i][role],1);
    total+=w;
    for(let r=0;r<5;r++)if(!p.includes(r))open[r]+=w;
  }
  return open.map(x=>total?x/total:0);
}
/** Most likely role for each pick, one champion per role. */
export function assignRoles(h:DraftHistory,picks:string[]):Partial<Record<Role,string>>{
  const shares=picks.slice(0,5).map(c=>h.roleShare(c));
  let best:number[]=[],top=-1;
  for(const p of ASSIGN[shares.length]){
    const w=p.reduce((a,role,i)=>a*shares[i][role],1);
    if(w>top){top=w;best=p}
  }
  return Object.fromEntries(best.map((role,i)=>[roles[role],picks[i]]));
}

export type DraftState={date:string;
  /** The team with the first selection, then the other one. */
  first:string;second:string;
  /** Champions used in earlier games of a Fearless series. */
  locked:Iterable<string>;steps:DraftStep[];
  /** Every pick and ban from the earlier games of this series. */
  earlier?:DraftStep[]};
export const FEATURES=['meta','ownBans','ownPicks','ownRole','metaRole','foePicks','foeRole','bannedAgainst','recentMeta','seriesOwnBans','seriesFoeBans'] as const;

function featureRows(h:DraftHistory,s:DraftState,team:string,type:'ban'|'pick'){
  const at=day(s.date),foe=team===s.first?s.second:s.first;
  const gone=new Set([...s.locked,...s.steps.map(x=>x.champion)]);
  const picked=(t:string)=>s.steps.filter(x=>x.type==='pick'&&x.team===t).map(x=>x.champion);
  const open=openRoles(h,picked(team)),foeOpen=openRoles(h,picked(foe));
  const total=h.count('games',at)+1,mine=h.count('team/'+team,at)+1,theirs=h.count('team/'+foe,at)+1;
  const names=h.names().filter(c=>!gone.has(c));
  const log=(x:number)=>Math.log(x+0.01);
  const roleTotals=roles.map(r=>[h.count('role/'+r,at)+1,h.count('team-role/'+team+'/'+r,at)+1,h.count('team-role/'+foe+'/'+r,at)+1]);
  const before=new Map<string,number>();
  for(const x of s.earlier??[])if(x.type==='ban'){
    const key=(x.team===team?'own/':'foe/')+x.champion;
    before.set(key,(before.get(key)??0)+1);
  }
  const rows=names.map(c=>{
    let ownRole=0,metaRole=0,foeRole=0;
    for(const [i,r] of roles.entries()){
      const meta=h.count('role/'+r+'/'+c,at)/roleTotals[i][0];
      metaRole+=open[i]*meta;
      ownRole+=open[i]*h.count('team-role/'+team+'/'+r+'/'+c,at)/roleTotals[i][1];
      foeRole+=foeOpen[i]*(0.5*meta+0.5*h.count('team-role/'+foe+'/'+r+'/'+c,at)/roleTotals[i][2]);
    }
    return [
      log((h.count('pick/'+c,at)+h.count('ban/'+c,at))/total),
      log(h.count('team-ban/'+team+'/'+c,at)/mine),
      log(h.count('team-pick/'+team+'/'+c,at)/mine),
      log(ownRole),log(metaRole),
      log(h.count('team-pick/'+foe+'/'+c,at)/theirs),
      log(foeRole),
      log(h.count('banned-against/'+(type==='pick'?team:foe)+'/'+c,at)/(type==='pick'?mine:theirs)),
      log(h.presence(c,at)),before.get('own/'+c)??0,before.get('foe/'+c)??0
    ];
  });
  return {names,rows};
}
export type NextMove={champion:string;chance:number};
/** Every available champion with the chance that `team` takes it with this step, most likely first. */
export function nextMoves(h:DraftHistory,s:DraftState,team:string,type:'ban'|'pick',index=s.steps.length,w:Weights=weights as Weights):NextMove[]{
  const {names,rows}=featureRows(h,s,team,type);
  if(!rows.length)return [];
  const k=w.next[type==='ban'?(index<6?'ban1':'ban2'):(index<12?'pick1':'pick2')];
  const scores=rows.map(r=>r.reduce((a,x,i)=>a+x*k[i],0)),top=Math.max(...scores);
  const e=scores.map(x=>Math.exp(x-top)),sum=e.reduce((a,b)=>a+b,0);
  return names.map((champion,i)=>({champion,chance:e[i]/sum}))
    .sort((a,b)=>b.chance-a.chance||a.champion.localeCompare(b.champion));
}
export {featureRows};

export const WIN_FEATURES=['form','firstSelection','blueSide','champions','comfort'] as const;
/** Differences, first-selection team minus the other team. */
export function winFeatures(h:DraftHistory,s:DraftState,blue?:string):number[]{
  const at=day(s.date);
  const side=(t:string)=>{
    const picks=s.steps.filter(x=>x.type==='pick'&&x.team===t).map(x=>x.champion);
    const games=h.count('team/'+t,at)+1;
    return {champions:picks.reduce((a,c)=>a+h.strength(c,at),0),
      comfort:picks.reduce((a,c)=>a+Math.min(0.3,h.count('team-pick/'+t+'/'+c,at)/games),0)};
  };
  const a=side(s.first),b=side(s.second);
  return [(h.rating(s.first)-h.rating(s.second))/400,1,blue===s.first?1:blue===s.second?-1:0,
    a.champions-b.champions,a.comfort-b.comfort];
}
/** Chance that the first-selection team wins, from form, side and the champions picked so far. */
export function winChance(h:DraftHistory,s:DraftState,blue?:string,w:Weights=weights as Weights){
  const x=winFeatures(h,s,blue);
  return 1/(1+Math.exp(-x.reduce((a,v,i)=>a+v*w.win.weights[i],w.win.bias)));
}
