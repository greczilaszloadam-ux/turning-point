import {matchingVod,type Moment,type Game,type Timeline,type Vod} from './model.js';
import {toVodSecond} from '../../src/vod-sync.js';
import {reviewKey,type Annotation} from './review.js';

export type Clip={series?:string;point:Moment;note:string;video?:{id:string;start:number;end:number;url:string}};
export type Anchors=Record<string,number>;
export const anchorKey=(series:string,n:number)=>series+':'+n;
export const clock=(s:number)=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');

export function clipVideo(series:string,game:Pick<Game,'gameNumber'|'pauses'|'durationSeconds'>,point:Moment,vods:Vod[],anchors:Anchors){
  const vod=matchingVod(vods,series,game.gameNumber);
  const anchor=anchors[anchorKey(series,game.gameNumber)]??vod?.gameStartVideoSecond;
  if(!vod||anchor==null||!Number.isFinite(anchor))return;
  let url:URL;
  try{url=new URL(vod.youtubeUrl)}catch{return}
  const id=url.hostname==='youtu.be'?url.pathname.slice(1):url.searchParams.get('v');
  if(!id||!['youtube.com','www.youtube.com','youtu.be'].includes(url.hostname)||url.protocol!=='https:')return;
  const center=toVodSecond(point.gameClockSecond,anchor,game.pauses);
  const start=Math.max(anchor,center-10);
  const end=Math.min(toVodSecond(game.durationSeconds,anchor,game.pauses),center+10);
  if(end<=start)return;
  url.searchParams.set('t',String(Math.floor(start)));
  return {id,start,end,url:url.toString()};
}
export function playlist(timeline:Timeline,points:Moment[],vods:Vod[],anchors:Anchors,tag:string,
  read:(key:string)=>Annotation):Clip[]{
  const series=timeline.seriesId;
  const clips:Clip[]=[];
  for(const point of points){
    const game=timeline.games.find(g=>g.gameNumber===point.gameNumber);
    if(!game)continue;
    const review=read(reviewKey(series,point));
    if(!tag||review.tag!==tag)continue;
    const clip:Clip={point,note:review.note};
    clips.push(clip);
    clip.video=clipVideo(series,game,point,vods,anchors);
  }
  return clips.sort((a,b)=>a.point.gameNumber-b.point.gameNumber||a.point.gameClockSecond-b.point.gameClockSecond);
}
export function exportPlaylist(label:string,tag:string,clips:Clip[]){
  return ['# '+label+' · '+tag,'',...clips.map(({series,point:p,video},i)=>{
    const text=(series?series+' · ':'')+'G'+p.gameNumber+' · '+clock(p.gameClockSecond)+' · '+p.type;
    return (i+1)+'. '+(video?'['+text+']('+video.url+')':text+' · No linked clip');
  })].join('\n')+'\n';
}
