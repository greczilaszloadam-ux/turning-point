import {camps,type ScoutGame} from '../../src/scout.js';
import {phases,MIN_GAMES,label} from '../../src/patterns.js';
import {toVodSecond} from '../../src/vod-sync.js';
import {matchingVod,type Vod} from './model.js';

export type Jump={game:{seriesId:string;gameNumber:number};fact:{at:number;type:string}};
export type Hit={game:ScoutGame;at:number;type:string};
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
  return {count:group.length,small:group.length<MIN_GAMES,firsts,timing,comeback,top};
}
