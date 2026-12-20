import {camps,type ScoutGame} from '../../src/scout.js';
import {phases,MIN_GAMES,label} from '../../src/patterns.js';
import {toVodSecond} from '../../src/vod-sync.js';
import {matchingVod,type Vod} from './model.js';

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
  const rank=(get:(g:ScoutGame)=>string[])=>{
    const counts=new Map<string,number>();
    let total=0;
    for(const g of games){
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
  return {sides,bans,openings};
}

export function broadcast({game:g,at}:Hit,vods:Vod[]){
  const v=matchingVod(vods,g.seriesId,g.gameNumber);
  if(!v?.youtubeUrl||v.gameStartVideoSecond==null)return;
  try{
    const u=new URL(v.youtubeUrl);
    if(u.protocol!=='https:'||!['youtu.be','www.youtube.com','youtube.com'].includes(u.hostname))return;
    u.searchParams.set('t',String(Math.round(toVodSecond(at,v.gameStartVideoSecond,g.pauses))));
    return u.href;
  }catch{return}
}
export function scout(games:ScoutGame[],team:string,vods:Vod[]){
  const group=games.filter(g=>g.teams.includes(team));
  function row(name:string,hits:Hit[],total:number){
    const examples=hits.map(h=>({...h,url:broadcast(h,vods)})).sort((a,b)=>Number(!!b.url)-Number(!!a.url)).slice(0,3);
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
  return {team,count:group.length,wins,losses,from:dates[0],to:dates.at(-1),
    small:group.length<MIN_GAMES,firsts,timing,comeback,top,...championPool(group,team),trends:draftTrends(group,team)};
}
export type ScoutSummary=ReturnType<typeof scout>;
