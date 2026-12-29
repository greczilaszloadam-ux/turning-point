import type {Vod} from './model.js';

/** Videos the user added in the app. Saved to data/vods.json by the local dev server,
 *  or kept in this browser (localStorage) when no server can save them (demo mode). */
export const LOCAL_KEY='tp-vods.v1';

/** People often copy a link without https://. */
const asUrl=(link:string)=>new URL(/^[a-z][a-z\d+.-]*:/i.test(link.trim())?link.trim():'https://'+link.trim());

/** YouTube video id from a watch, youtu.be, live, shorts or embed link; null if it is not one. */
export function youtubeId(link:string):string|null{
  let u:URL;
  try{u=asUrl(link)}catch{return null}
  if(!/^https?:$/.test(u.protocol))return null;
  const host=u.hostname.replace(/^(www\.|m\.)/,'');
  let id:string|null=null;
  if(host==='youtu.be')id=u.pathname.slice(1).split('/')[0]??null;
  else if(host==='youtube.com'){
    id=u.searchParams.get('v');
    const m=u.pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)/);
    if(!id&&m)id=m[1];
  }
  return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
}

/** Seconds from "1:41:31", "101:31", "6091" or "6091s"; null if unreadable. */
export function parseTime(text:string):number|null{
  const t=text.trim().replace(/s$/,'');
  if(/^\d+$/.test(t))return Number(t);
  if(!/^\d+(:[0-5]?\d){1,2}$/.test(t))return null;
  return t.split(':').reduce((sum,part)=>sum*60+Number(part),0);
}

/** Second written in the link itself (?t=6091, ?t=1h41m31s, &start=), or null. */
export function linkStart(link:string):number|null{
  try{
    const u=asUrl(link);
    const raw=u.searchParams.get('t')??u.searchParams.get('start');
    if(!raw)return null;
    if(/^\d+s?$/.test(raw))return parseInt(raw,10);
    const m=raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if(!m||!m[0])return null;
    return Number(m[1]??0)*3600+Number(m[2]??0)*60+Number(m[3]??0);
  }catch{return null}
}

export interface NewVideo{seriesId:string;gameNumber:number;youtubeUrl:string;gameStartVideoSecond:number|null;date?:string;opponent?:string;tournament?:string}

/** A full Vod row for a video the user added. */
export function userVod(v:NewVideo):Vod{
  const id=youtubeId(v.youtubeUrl);
  if(!id)throw Error('Not a YouTube link');
  return {seriesId:v.seriesId,date:v.date??'',opponent:v.opponent??'',tournament:v.tournament??'',gameNumber:v.gameNumber,
    youtubeUrl:'https://www.youtube.com/watch?v='+id,gameStartVideoSecond:v.gameStartVideoSecond,
    confidence:'user',offsetConfidence:v.gameStartVideoSecond==null?'none':'user'};
}

/** Insert or replace the row for the same series and game; keeps the list order otherwise. */
export function upsertVod(list:Vod[],row:Vod):Vod[]{
  const i=list.findIndex(v=>v.seriesId===row.seriesId&&v.gameNumber===row.gameNumber);
  if(i<0)return [...list,row];
  const next=list.slice();next[i]={...list[i],...row,date:row.date||list[i].date,opponent:row.opponent||list[i].opponent,tournament:row.tournament||list[i].tournament};
  return next;
}

/** Server rows with this browser's own rows on top. */
export function mergeVods(server:Vod[],local:Vod[]):Vod[]{return local.reduce(upsertVod,server)}

/** Saved rows can be damaged or come from an older version. Skip those: one bad row must not stop the app. */
export function loadLocal(store:Pick<Storage,'getItem'>):Vod[]{
  const text=(v:unknown)=>typeof v==='string'?v:'';
  try{
    const list:unknown=JSON.parse(store.getItem(LOCAL_KEY)??'[]');
    return !Array.isArray(list)?[]:list.flatMap((v:Partial<Vod>|null)=>{
      if(typeof v?.seriesId!=='string'||!Number.isInteger(v.gameNumber)||!youtubeId(text(v.youtubeUrl)))return [];
      const start=v.gameStartVideoSecond;
      return [{...v,date:text(v.date),opponent:text(v.opponent),tournament:text(v.tournament),
        gameStartVideoSecond:typeof start==='number'&&start>=0?start:null} as Vod];
    });
  }catch{return[]}
}
export function saveLocal(store:Pick<Storage,'getItem'|'setItem'>,row:Vod){
  store.setItem(LOCAL_KEY,JSON.stringify(upsertVod(loadLocal(store),row)));
}
