import {momentOffset,orderMoments,type Game,type Moment,type Vod} from './model.js';

export const tags=['our mistake','their good play','draft','macro','execution'] as const;
export type Annotation={tag:string; note:string};
export type Sheet={seriesId:string;game:Game;points:Moment[];vod?:Vod;anchor:number|null;
  teams:Record<string,string>;read:(m:Moment)=>Annotation};

export function reviewKey(series:string,m:Moment) {
  return ['tp.review.v1',series,m.gameNumber,m.gameClockSecond,m.type,m.team??'-'].join(':');
}
export const empty=():Annotation=>({tag:'',note:''});
export function loadReview(key:string):Annotation {
  const value=localStorage.getItem(key);
  if(!value)return empty();
  const data=JSON.parse(value);
  return {tag:typeof data?.tag==='string'?data.tag:'',note:typeof data?.note==='string'?data.note:''};
}
const time=(s:number)=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
const plain=(text:string)=>text.replace(/[\\`*_{}[\]()<>#+!|~&-]/g,c=>'\\'+c);
export function formatSheet({seriesId,game,points,vod,anchor,teams,read}:Sheet){
  const first=Object.keys(game.gold[0]?.teams??{})[0];
  const perspective=teams[first]??first??'first team';
  const lines=['# Turning Point • Series '+seriesId+' • Game '+game.gameNumber,
    '',Object.values(teams).join(' vs '),vod?[vod.tournament,vod.date.slice(0,10)].join(' • '):'',
    '', 'Gold impact is the change in '+perspective+'’s gold difference.',''];
  for(const p of orderMoments(points.filter(p=>p.gameNumber===game.gameNumber),false)){
    const review=read(p),delta=p.goldAfter-p.goldBefore;
    lines.push('## '+time(p.gameClockSecond)+' • '+p.type+' • '+(teams[p.team??'']??p.team??'Even / unknown'),
      '',p.reason,'','- Gold impact '+(delta>0?'+':'')+delta+' ('+p.goldBefore+' → '+p.goldAfter+')',
      '- Tag — '+(review.tag||'Untagged'));
    if(vod&&anchor!==null){
      const url=new URL(vod.youtubeUrl);
      url.searchParams.set('t',String(Math.round(momentOffset(p,anchor,game.pauses))));
      lines.push('- [Watch broadcast]('+url.toString()+')');
    }else lines.push('- Broadcast time unavailable');
    lines.push('','**Note**','',...review.note.split(/\r?\n/).map(line=>'> '+plain(line)),'');
  }
  return lines.join('\n');
}
export function downloadSheet(sheet:Sheet) {
  downloadMarkdown(formatSheet(sheet),'review-'+sheet.seriesId+'-g'+sheet.game.gameNumber+'.md');
}
export function downloadMarkdown(text:string,filename:string,mime='text/markdown') {
  const url=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
