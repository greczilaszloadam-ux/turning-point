import {camps,type ScoutGame} from '../../src/scout.js';
import {phases,MIN_GAMES,label} from '../../src/patterns.js';
import {toVodSecond} from '../../src/vod-sync.js';
import {matchingVod,type Vod} from './model.js';
import {roles} from '../../src/roles.js';
import {anchorKey,type Anchors} from './playlist.js';

export type Jump={game:{seriesId:string;gameNumber:number};fact:{at:number;type:string}};
export type Hit={game:ScoutGame;at:number;type:string};

/** Active roster champions only. A repeated player entry cannot add a second game. */
export function lineup(game:ScoutGame,team:string):string[]{
  const picks=game.draft?.[team];
  if(!Array.isArray(picks))return [];
  return [...new Set(picks.map(name=>name.trim()).filter(Boolean))];
}

function championPool(games:ScoutGame[],team:string){
  const records=new Map<string,{name:string;games:number;wins:number;losses:number}>();
  let recorded=0;
  for(const game of games){
    const picks=lineup(game,team);
    if(!picks.length||!game.teams.includes(game.winner))continue;
    recorded++;
    for(const name of picks){
      const row=records.get(name)??{name,games:0,wins:0,losses:0};
      row.games++;
      if(game.winner===team)row.wins++;
      else row.losses++;
      records.set(name,row);
    }
  }
  const champions=[...records.values()].sort((a,b)=>b.games-a.games||a.name.localeCompare(b.name));
  return {recorded,champions};
}
function draftTrends(games:ScoutGame[],team:string){
  const sides=['blue','red'].map(side=>{
    const known=games.filter(g=>g.sides?.[team]===side&&g.teams.includes(g.winner));
    const wins=known.filter(g=>g.winner===team).length;
    return {side,wins,total:known.length,rate:known.length?Math.round(100*wins/known.length):null};
  });
  const rank=(get:(g:ScoutGame)=>string[],sample=games)=>{
    const counts=new Map<string,number>();
    let total=0;
    for(const g of sample){
      const names=new Set(get(g).map(name=>name.trim()).filter(Boolean));
      if(!names.size)continue;
      total++;
      for(const name of names)counts.set(name,(counts.get(name)??0)+1);
    }
    const rows=[...counts].map(([name,count])=>({name,count,total}))
      .sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,3);
    return rows;
  };
  const bans=rank(g=>g.selections?.[team]?.bans??[]);
  const openings=rank(g=>[g.selections?.[team]?.firstPick??'']);
  const bySide=sides.map(({side})=>({side,choices:rank(g=>[g.selections?.[team]?.firstPick??''],
    games.filter(g=>g.sides?.[team]===side))}));
  const comfort=roles.map(role=>({role,choices:rank(g=>{
    const pick=g.rolePicks?.[team]?.[role];
    return pick&&lineup(g,team).includes(pick)?[pick]:[];
  })}));
  return {sides,bans,openings,bySide,comfort};
}

export function broadcast({game:g,at}:Hit,vods:Vod[],anchors:Anchors={}){
  const v=matchingVod(vods,g.seriesId,g.gameNumber);
  const anchor=anchors[anchorKey(g.seriesId,g.gameNumber)]??v?.gameStartVideoSecond;
  if(!v?.youtubeUrl||anchor==null||!Number.isFinite(anchor)||anchor<0)return;
  try{
    const u=new URL(v.youtubeUrl);
    if(u.protocol!=='https:'||!['youtu.be','www.youtube.com','youtube.com'].includes(u.hostname))return;
    u.searchParams.set('t',String(Math.round(toVodSecond(at,anchor,g.pauses))));
    return u.href;
  }catch{return}
}
export function percentage(count:number,total:number){
  return total?Math.round(count/total*100)+'%':'—';
}
export function signedGold(value:number|null){
  return value===null?'—':(value>0?'+':'')+value.toLocaleString('en-US');
}
export function clipLabel({type,by}:{type:string;by:string}){
  const play=type==='throw-comeback'?'comeback':label(type);
  return play.charAt(0).toUpperCase()+play.slice(1)+' by '+by;
}
export function opponent(game:ScoutGame,team:string){
  return game.teams.find(t=>t!==team)??'Unknown';
}
export function reviewPath(g:Pick<ScoutGame,'seriesId'|'gameNumber'>){
  return '?'+new URLSearchParams({series:g.seriesId,game:String(g.gameNumber)});
}

function macroProfile(group:ScoutGame[],team:string){
  const gold=[10,15,20].map((minute,i)=>{
    const samples=group.flatMap(g=>g.macro?.[team]?.at[i]??[]).filter(Number.isFinite);
    return {minute,total:samples.length,average:samples.length?Math.round(samples.reduce((a,b)=>a+b,0)/samples.length):null};
  });
  const results=group.filter(g=>g.teams.includes(g.winner)&&g.macro?.[team]);
  function metric(name:string,eligible:ScoutGame[],won=true){
    return {name,count:eligible.filter(g=>(g.winner===team)===won).length,total:eligible.length};
  }
  const at15=(g:ScoutGame)=>g.macro[team].at[1]??0;
  const ahead=metric('Won when ahead at 15',results.filter(g=>at15(g)>0));
  const behind=metric('Won when behind at 15',results.filter(g=>at15(g)<0));
  const throws=metric('Lost after 3k lead',results.filter(g=>g.macro[team].led),false);
  const rallies=metric('Won after 3k deficit',results.filter(g=>g.macro[team].trailed));
  return {gold,ahead,behind,throws,rallies,results:[ahead,behind,throws,rallies]};
}

export function scout(games:ScoutGame[],team:string,vods:Vod[],anchors:Anchors={}){
  const group=games.filter(g=>g.teams.includes(team));
  function row(name:string,hits:Hit[],total:number){
    const examples=hits.map(h=>({...h,url:broadcast(h,vods,anchors)})).sort((a,b)=>Number(!!b.url)-Number(!!a.url)).slice(0,3);
    return {name,count:hits.length,total,examples};
  }
  const firsts=Object.keys(camps).map(name=>{
    const tracked=group.flatMap(game=>game.first.filter(o=>o.name===name).map(o=>({...o,game,type:'First '+name})));
    return row('First '+name,tracked.filter(o=>o.team===team),tracked.length);
  });
  const decisions=group.flatMap(game=>game.decisive?[{game,at:game.decisive.at,type:'Decisive lead'}]:[]);
  const timing=phases.map(p=>row(p,decisions.filter(h=>h.game.decisive?.phase===p),decisions.length));
  const comeback=row('Comeback wins',decisions.filter(h=>h.game.winner===team&&h.game.decisive?.kind==='comeback'),group.length);
  const events=group.flatMap(game=>game.events.filter(e=>e.team===team).map(e=>({...e,game})));
  const top=[...new Set(events.map(e=>e.type))].map(type=>row(label(type),events.filter(e=>e.type===type),events.length))
    .sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,3);
  const wins=group.filter(g=>g.winner===team).length;
  const losses=group.filter(g=>g.winner!==team&&g.teams.includes(g.winner)).length;
  const dates=group.map(g=>g.date.slice(0,10)).filter(Boolean).sort();
  const patches=[...new Set(group.map(g=>g.patch).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  const patch=patches.length>1?patches[0]+' – '+patches.at(-1):patches[0]||'Unknown';
  const pool=championPool(group,team);
  const picked=new Map<string,ScoutGame[]>();
  const banned=new Map<string,number>();
  for(const g of group){
    for(const name of lineup(g,team)){
      const games=picked.get(name)??[];
      games.push(g);
      picked.set(name,games);
    }
    for(const name of new Set(g.selections?.[team]?.bans??[])){
      if(name&&!lineup(g,team).includes(name))banned.set(name,(banned.get(name)??0)+1);
    }
  }
  const presence=[...new Set([...picked.keys(),...banned.keys()])].map(name=>{
    const picks=picked.get(name)?.length??0,bans=banned.get(name)??0;
    return {name,picks,bans,count:picks+bans};
  }).sort((a,b)=>b.count-a.count||b.picks-a.picks||a.name.localeCompare(b.name));
  const trends=draftTrends(group,team);
  const macro=macroProfile(group,team);
  const habits:string[]=[];
  function fact(text:string,stat?:{count:number;total:number}){
    if(stat?.count&&stat.total)habits.push(text+' in '+stat.count+' of '+stat.total+' games.');
  }
  const ban=trends.bans[0],pick=trends.openings[0];
  if(ban)fact('Banned '+ban.name,ban);
  if(pick)fact('Opened with '+pick.name,pick);
  fact('Lost after leading by 3,000+ gold',macro.throws);
  const objectiveFacts=firsts.filter(r=>r.total).map(r=>({
    name:(r.count*2>=r.total?'Secured ':'Conceded ')+r.name.toLowerCase(),
    count:Math.max(r.count,r.total-r.count),total:r.total
  })).sort((a,b)=>b.count/b.total-a.count/a.total);
  for(const r of objectiveFacts.slice(0,2))fact(r.name,r);
  fact('Won after trailing by 3,000+ gold',macro.rallies);
  fact('Won from behind at 15 minutes',macro.behind);
  if(objectiveFacts[2])fact(objectiveFacts[2].name,objectiveFacts[2]);
  const clips=group.flatMap(game=>game.events.flatMap(e=>e.team&&game.teams.includes(e.team)?
    [{game,at:e.at,type:e.type,by:e.team,score:e.score}]:[]))
    .sort((a,b)=>b.score-a.score||b.game.date.localeCompare(a.game.date)||a.at-b.at)
    .slice(0,5).map(h=>({...h,url:broadcast(h,vods,anchors)}));
  return {team,count:group.length,wins,losses,from:dates[0],to:dates.at(-1),patch,
    series:new Set(group.map(g=>g.seriesId)).size,macro,presence,picked,habits:habits.slice(0,5),clips,
    small:group.length<MIN_GAMES,fearless:fearlessLine(fearless(group,team)),firsts,timing,comeback,top,...pool,trends};
}
export type ScoutSummary=ReturnType<typeof scout>;

export type ScoutFilter={lastSeries?:number;patch?:string};
/** Keep the team's most recent N series and/or one patch. Dates sort newest first; ties keep input order. */
export function filterGames(games:ScoutGame[],team:string,{lastSeries,patch}:ScoutFilter={}){
  let group=games.filter(g=>g.teams.includes(team));
  if(patch)group=group.filter(g=>g.patch===patch);
  if(lastSeries&&lastSeries>0){
    const latest=new Map<string,string>();
    for(const g of group)if((latest.get(g.seriesId)??'')<g.date)latest.set(g.seriesId,g.date);
    const keep=new Set([...latest].sort((a,b)=>b[1].localeCompare(a[1])).slice(0,lastSeries).map(([id])=>id));
    group=group.filter(g=>keep.has(g.seriesId));
  }
  return group;
}
/** Words for the active filter, empty when none. */
export function filterLabel({lastSeries,patch}:ScoutFilter={}){
  return [lastSeries===1?'Latest series':lastSeries?'Last '+lastSeries+' series':'',patch?'Patch '+patch:'']
    .filter(Boolean).join(' · ');
}
export function teamPatches(games:ScoutGame[],team:string){
  return [...new Set(games.filter(g=>g.teams.includes(team)).map(g=>g.patch).filter(Boolean))]
    .sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
}


/**
 * Fearless Draft: a champion used in one game of a series cannot be picked again in that series.
 * For the team's latest series, list every champion either team has already played.
 */
export function fearless(games:ScoutGame[],team:string){
  const group=games.filter(g=>g.teams.includes(team));
  if(!group.length)return null;
  const latest=[...group].sort((a,b)=>b.date.localeCompare(a.date))[0];
  const series=group.filter(g=>g.seriesId===latest.seriesId).sort((a,b)=>a.gameNumber-b.gameNumber);
  const used=new Set<string>();
  for(const g of series)for(const t of g.teams)for(const name of lineup(g,t))used.add(name);
  // The team's most played champions (all games in scope) that the latest series has not locked yet.
  const played=new Map<string,number>();
  for(const g of group)for(const name of lineup(g,team))played.set(name,(played.get(name)??0)+1);
  const open=[...played].filter(([name])=>!used.has(name))
    .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3).map(([name])=>name);
  return {seriesId:latest.seriesId,opponent:opponent(latest,team),date:latest.date.slice(0,10),
    games:series.length,used:[...used].sort((a,b)=>a.localeCompare(b)),open};
}
export function fearlessLine(f:ReturnType<typeof fearless>){
  if(!f)return '';
  if(!f.used.length)return 'Fearless Draft: no recorded picks in the latest series vs '+f.opponent+'.';
  return 'Fearless Draft: after '+f.games+(f.games===1?' game':' games')+' vs '+f.opponent+' ('+f.date+'), '+
    f.used.length+' champions are locked for the rest of that series: '+f.used.join(', ')+'.'+
    (f.open.length?' Most played picks still open: '+f.open.join(', ')+'.':'');
}
