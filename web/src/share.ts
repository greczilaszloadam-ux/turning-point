import {orderMoments,type Moment} from './model.js';
import {type Sheet} from './review.js';
import {clock} from './playlist.js';
import {toVodSecond} from '../../src/vod-sync.js';

function link(s:Sheet,p:Moment){
  if(!s.vod||s.anchor==null)return;
  try{
    const u=new URL(s.vod.youtubeUrl);
    const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');
    if(u.protocol!=='https:'||!['youtube.com','www.youtube.com','youtu.be'].includes(u.hostname)||!id||!/^[a-zA-Z0-9_-]+$/.test(id))return;
    return 'https://youtu.be/'+id+'?t='+Math.round(toVodSecond(p.gameClockSecond,s.anchor,s.game.pauses));
  }catch{return}
}
export const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const safe=(s:string)=>s.replace(/@/g,'@\u200b').replace(/([\\*_~|<>`#\[\]()])/g,'\\$1').replace(/:\/\//g,':\u200b//');
function rows(s:Sheet){
  return orderMoments(s.points.filter(p=>p.gameNumber===s.game.gameNumber),false).map(p=>({
    title:[clock(p.gameClockSecond),p.type.replaceAll('-',' '),s.teams[p.team??'']??'Neutral'].join(' · '),
    review:s.read(p),reason:p.reason,gold:p.goldBefore+' → '+p.goldAfter,url:link(s,p)
  }));
}
const heading=(s:Sheet)=>'Series '+s.seriesId+' · Game '+s.game.gameNumber+' · '+Object.values(s.teams).join(' vs ');
export function printDocument(title:string,css:string,body:string){
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>
body{max-width:740px;margin:auto;padding:2rem;color:#2a2c2f;font:16px/1.5 system-ui;overflow-wrap:anywhere}
@media print{body{padding:0;font-size:10pt}.hint{display:none}}
${css}
</style><body><p class="hint">Use Print → Save as PDF. Keep licensed game data local.</p>${body}</body></html>`;
}
export function htmlReview(sheets:Sheet[]){
  return printDocument('Turning Point review',`
h1,h2{line-height:1.2}h3{margin:0;color:#424449}article{padding:1rem 0;border-top:2px solid #bfc1c5}
aside{background:#dfe0e2;padding:1rem;white-space:pre-wrap}a{color:#505358}section{margin:2rem 0}
@media print{article{break-inside:avoid}section+section{break-before:page}a:after{content:" " attr(href)}}
`,'<h1>Turning Point · Review</h1>'+
  sheets.map(s=>'<section><h2>'+esc(heading(s))+'</h2>'+rows(s).map(r=>
    '<article><h3>'+esc(r.title)+'</h3><p>'+esc(r.reason)+'</p>Gold '+esc(r.gold)+' · '+
    (r.url?'<a href="'+esc(r.url)+'">Watch broadcast</a>':'No synced broadcast')+
    '<aside><b>'+esc(r.review.tag||'Untagged')+'</b>\n'+esc(r.review.note)+'</aside></article>'
  ).join('')+'</section>').join(''));
}
export function discordReview(sheets:Sheet[]){
  const messages:string[]=[];
  let current='';
  function append(text:string){
    if(current&&current.length+text.length+1>2000){messages.push(current);current=''}
    if(current)current+='\n';
    for(const char of text){
      if(current.length+char.length>2000){messages.push(current);current=''}
      current+=char;
    }
  }
  for(const s of sheets){
    append(safe(heading(s)));
    for(const r of rows(s)){
      append(safe(r.title+' · '+(r.review.tag||'Untagged')+'\n'+r.reason)+(r.url?'\n'+r.url:''));
      if(r.review.note)append(safe(r.review.note));
    }
  }
  if(current)messages.push(current);
  return messages;
}
