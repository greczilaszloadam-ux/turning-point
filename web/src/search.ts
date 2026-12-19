import type {ScoutGame} from '../../src/scout.js';
import {phases} from '../../src/patterns.js';
import {tags,reviewKey,type Annotation} from './review.js';
import {clipVideo,type Anchors,type Clip} from './playlist.js';
import type {Vod} from './model.js';

export const blank={team:'',type:'',objective:'',phase:'',result:'',opponent:'',split:'',from:'',to:'',side:'',tag:'',terms:''};
export type Filters=typeof blank;
export const objectives=['Dragon','Baron','Herald','Grubs','Atakhan'];
export const types=['gold-swing','objective','teamfight','ace','throw-comeback','inhibitor','base-push','base-race'];
export function parse(text:string,teams:string[]=[]){
  const f={...blank};
  let q=' '+text.trim().toLowerCase().replace(/\s+/g,' ')+' ';
  function take(term:string){
    const t=' '+term.toLowerCase()+' ';
    if(!q.includes(t))return false;
    q=q.replace(t,' ');return true;
  }
  const split=q.match(/\bsplit\s*(\d+)\b/);
  if(split){f.split='Split '+split[1];q=q.replace(split[0],' ')}
  for(const tag of tags)if(take(tag))f.tag=tag;
  for(const name of objectives)if(take(name)||name==='Grubs'&&take('grub'))f.objective=name;
  for(const type of types)if(take(type)||take(type.replaceAll('-',' ')))f.type=type;
  if(take('throw')||take('comeback'))f.type='throw-comeback';
  for(const [i,p] of ['early','mid','late'].entries())if(take(p))f.phase=phases[i];
  for(const result of ['won','lost'])if(take(result))f.result=result;
  for(const side of ['blue','red'])if(take(side))f.side=side;
  for(const team of [...teams].sort((a,b)=>b.length-a.length))if(take(team)){f.opponent=team;take('vs');break}
  f.terms=q.trim();
  return f;
}
export function search(games:ScoutGame[],f:Filters,vods:Vod[],anchors:Anchors,read:(key:string)=>Annotation){
  return games.flatMap(game=>{
    const date=game.date.slice(0,10);
    if((f.from&&date<f.from)||(f.to&&date>f.to)||!game.tournament.toLowerCase().includes(f.split.toLowerCase()))return [];
    return game.events.flatMap(e=>{
      const team=f.team||e.team;
      if(!e.point||team&&!game.teams.includes(team)||!team&&(f.side||f.result||f.opponent))return [];
      const opponent=game.teams.find(t=>t!==team);
      const result=!team?'':team===game.winner?'won':'lost';
      if(f.type&&e.type!==f.type||f.objective&&!e.objective?.startsWith(f.objective)||
        f.phase&&f.phase!==e.phase||f.result&&f.result!==result||f.opponent&&opponent!==f.opponent||
        f.side&&game.sides[team]!==f.side)return [];
      const annotation=read(reviewKey(game.seriesId,e.point));
      if(f.tag&&annotation.tag!==f.tag)return [];
      const text=[game.tournament,date,opponent,team,e.point.reason,annotation.note].join(' ').toLowerCase();
      if(f.terms&&!f.terms.split(' ').every(word=>text.includes(word)))return [];
      const clip:Clip={series:game.seriesId,point:e.point,note:annotation.note,
        video:clipVideo(game.seriesId,{...game,durationSeconds:game.duration},e.point,vods,anchors)};
      return [{game,fact:e,team:team||"Neutral",result,clip}];
    });
  });
}
