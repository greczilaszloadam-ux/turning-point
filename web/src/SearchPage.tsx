import React,{useState} from 'react';
import {phases} from '../../src/patterns.js';
import type {ScoutGame} from '../../src/scout.js';
import {type Jump} from './scouting.js';
import type {Vod} from './model.js';
import {clock,type Anchors,type Clip} from './playlist.js';
import {Film} from './Film.js';
import {empty,loadReview,tags} from './review.js';
import {blank,parse,search,types,objectives,type Filters} from './search.js';

export function Search({games,vods,anchors,pick}:{games:ScoutGame[];vods:Vod[];anchors:Anchors;pick:(x:Jump)=>void}){
  const [query,write]=useState(''),[filters,set]=useState(blank),[page,move]=useState(0);
  const [session,start]=useState<Clip[]|null>(null);
  const teams=[...new Set(games.flatMap(g=>g.teams))].sort();
  const splits=[...new Set(games.flatMap(g=>[g.tournament,...(g.tournament.match(/Split \d+/gi)??[])]))].sort();
  const fields:Partial<Record<keyof Filters,readonly string[]>>={team:teams,type:types,objective:objectives,phase:phases,
    result:['won','lost'],opponent:teams,split:splits,side:['blue','red'],tag:tags};
  let failed=false;
  const hits=search(games,filters,vods,anchors,key=>{try{return loadReview(key)}catch{failed=true;return empty()}});
  const videos=hits.filter(h=>h.clip.video);
  function update(f:Filters){set(f);move(0)}
  if(games.some(g=>g.events.some(e=>!e.point)))return <p>Rebuild the search index with npm run scout and refresh.</p>;
  return <section className="patterns">
    <h2>Search all games</h2>
    <p>Result, side and opponent use the selected team, or the credited team if left blank. Objectives are within 30 seconds. Phase keywords are early, mid and late.</p>
    <form className="tools search" onSubmit={e=>{e.preventDefault();update(parse(query,teams))}}>
      <input aria-label="Keywords" placeholder="baron lost split 3" value={query} onChange={e=>write(e.target.value)}/>
      <button>Apply keywords</button><button type="button" onClick={()=>{write('');update(blank)}}>Reset</button>
    </form>
    <div className="search grid">
      {Object.entries(fields).map(([k,options])=>{
        const key=k as keyof Filters;
        return <label key={k}>{k}<select value={filters[key]} onChange={e=>update({...filters,[key]:e.target.value})}>
          <option value="">All</option>{[...new Set([...options,filters[key]])].filter(Boolean).map(v=><option key={v}>{v}</option>)}
        </select></label>
      })}
      {(['from','to','terms'] as const).map(k=><label key={k}>{k}<input type={k==='terms'?'text':'date'} value={filters[k]} onChange={e=>update({...filters,[k]:e.target.value})}/></label>)}
    </div>
    {failed&&<p role="status">Saved tags and notes unavailable.</p>}
    <h3 role="status">{hits.length} moments · {videos.length} linked</h3>
    <div className="tools">
      <button disabled={!hits.length} onClick={()=>start((videos.length?videos:hits.slice(page,page+25)).map(h=>h.clip))}>
        {videos.length?'Play linked results':'Review this page'} · Film session</button>
      <button disabled={!page} onClick={()=>move(page-25)}>Previous</button>
      <button disabled={page+25>=hits.length} onClick={()=>move(page+25)}>Next 25</button>
    </div>
    {session&&<Film label="Search" results={session} exit={()=>start(null)}/>}
    {hits.slice(page,page+25).map(({game:g,fact,clip,team,result},i)=><div className="example" key={page+i}>
      <button onClick={()=>pick({game:g,fact})}>{g.date.slice(0,10)} · {g.teams.join(' vs ')} · G{g.gameNumber} · {clock(fact.at)} · {team} {result}<br/>{clip.point.reason}</button>
      {clip.video?<a href={clip.video.url} target="_blank" rel="noreferrer">VOD ↗</a>:<small>Local</small>}
    </div>)}
  </section>;
}
