import React from 'react';
import type {ScoutGame} from '../../src/scout.js';
import {projectMark} from './model.js';
import {opponent,percentage,type Jump} from './scouting.js';
import {clock} from './playlist.js';

const LANES=['Top','Mid','Bot'] as const;
/** Counts behind the opening-route card. Games without a clear jungler are left out. */
export function jungleSummary(games:ScoutGame[],team:string){
  const known=games.flatMap(g=>{const j=g.jungle?.[team];return j?.path.length?[{g,j,side:g.sides?.[team]}]:[]});
  const starts=(side?:string)=>{
    const s=known.filter(x=>x.j.start&&(!side||x.side===side));
    return {top:s.filter(x=>x.j.start==='top').length,total:s.length};
  };
  const kills=known.filter(x=>x.j.firstKill);
  return {total:known.length,all:starts(),blue:starts('blue'),red:starts('red'),
    lanes:LANES.map(lane=>({lane,count:kills.filter(x=>x.j.firstKill!.lane===lane).length,total:kills.length})),
    dots:known.flatMap(x=>x.j.path.map(([t,px,py])=>({t,x:px,y:py}))),
    examples:kills.sort((a,b)=>b.g.date.localeCompare(a.g.date)).slice(0,3)};
}
/** Share of samples per map cell, so many games read as a density and not as a tangle of lines. */
export function density(dots:{x:number;y:number}[],cells=18){
  const n=new Map<string,number>();
  for(const d of dots){
    const p=projectMark({...d,name:'',team:''});
    if(!p)continue;
    const key=Math.min(cells-1,Math.floor(p.x/100*cells))+'/'+Math.min(cells-1,Math.floor(p.y/100*cells));
    n.set(key,(n.get(key)??0)+1);
  }
  const top=Math.max(1,...n.values());
  return [...n].map(([k,v])=>{const [x,y]=k.split('/').map(Number);return {x:x*100/cells,y:y*100/cells,size:100/cells,share:v/top}});
}

export function Jungle({games,team,pick}:{games:ScoutGame[];team:string;pick:(x:Jump)=>void}){
  const s=jungleSummary(games,team);
  if(!s.total)return null;
  const start=(name:string,x:{top:number;total:number})=>{
    const top=x.top*2>=x.total,count=top?x.top:x.total-x.top;
    return <tr key={name}><th scope="row">{name}</th><td>{x.total?(top?'Top half':'Bottom half'):'—'}</td><td>{x.total?count+' / '+x.total:'—'}</td><td className="muted">{percentage(count,x.total)}</td></tr>;
  };
  return <section aria-labelledby="jungle-heading">
    <div className="section-head"><h2 id="jungle-heading">Early jungle route</h2><p>1:20 to 5:00 · {s.total} games</p></div>
    <div className="two-col jungle">
      <svg className="jungle-map" viewBox="0 0 100 100" role="img" aria-label={'Where the '+team+' jungler spends the first five minutes. Brighter squares mean more time.'}>
        <rect width="100" height="100" fill="#1d1e20"/>
        <path d="M7 8 Q27 25 39 44 T64 64 L94 92" fill="none" stroke="#34373c" strokeWidth="7"/>
        <path d="M12 88 L11 22 Q12 11 22 11 L88 12 M12 88 L78 89 Q89 88 89 78 L88 12 M12 88 L88 12" fill="none" stroke="#4a4d52" strokeWidth="2"/>
        {density(s.dots).map(c=><rect key={c.x+'/'+c.y} x={c.x} y={c.y} width={c.size} height={c.size} fill="#5b93d6" opacity={0.12+0.88*Math.sqrt(c.share)}/>)}
        <text x="4" y="97" className="ax">Blue base</text><text x="96" y="7" textAnchor="end" className="ax">Red base</text>
      </svg>
      <div>
        <h3>First camp</h3>
        <table aria-label="First camp side"><tbody>{start('All games',s.all)}{start('On blue side',s.blue)}{start('On red side',s.red)}</tbody></table>
        <h3 className="sub">First kill with the jungler, before 8:00</h3>
        <table aria-label="First jungle kill by lane"><tbody>{s.lanes.map(x=><tr key={x.lane}><th scope="row">{x.lane==='Mid'?'Mid and river':x.lane+' side'}</th><td>{x.count} / {x.total}</td><td className="muted">{percentage(x.count,x.total)}</td></tr>)}</tbody></table>
        <div className="examples">{s.examples.map(({g,j})=><div key={g.gameId} className="example"><button onClick={()=>pick({game:g,fact:{type:'First jungle kill',at:j.firstKill!.at}})}>
          {g.date.slice(0,10)} vs {opponent(g,team)} · G{g.gameNumber} · {clock(j.firstKill!.at)}</button></div>)}</div>
        <p className="scout-note">Positions are sampled about every ten seconds. The feed does not record normal jungle camps, so the first camp is read from where the jungler stood between 1:30 and 1:55.</p>
      </div>
    </div>
  </section>;
}
