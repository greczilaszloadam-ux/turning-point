import React,{useState} from 'react';
import type {ScoutGame} from '../../src/scout.js';
import {scout,type Jump} from './scouting.js';
import type {Vod} from './model.js';
import {clock} from './playlist.js';
import {htmlScouting} from './scoutReport.js';
import {downloadMarkdown} from './review.js';
import './scout.css';

export function Scout({games,vods,pick}:{games:ScoutGame[];vods:Vod[];pick:(x:Jump)=>void}){
  const [chosen,select]=useState('');
  const teams=[...new Set(games.flatMap(g=>g.teams))].sort();
  const team=chosen||(teams.includes('Cloud9 Kia')?'Cloud9 Kia':teams[0]);
  const summary=scout(games,team,vods);
  const {count,small,firsts,timing,comeback,top,recorded,champions,trends}=summary;
  const choices=(title:string,rows:typeof trends.bans)=>rows.length>0&&<div>
    <h3>{title}</h3>
    <ol aria-label={title}>{rows.map(row=><li key={row.name}>
      <span>{row.name}</span><strong>{row.count} / {row.total}</strong>
    </li>)}</ol>
  </div>;
  function exportReport(){
    const slug=team.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'team';
    downloadMarkdown(htmlScouting(summary,import.meta.env.MODE==='demo'),'scouting-report-'+slug+'.html','text/html');
  }
  const [expandedFor,expand]=useState('');
  const expanded=expandedFor===team;
  const metric=({name,count:n,total,examples}:typeof comeback)=><article key={name} className="card stat">
    <h3>{name}</h3>
    <div><strong>{total?Math.round(n/total*100)+'%':'—'}</strong> {n} of {total}</div>
    {examples.map(h=>{
      const g=h.game;
      return <div key={g.seriesId+'-'+g.gameNumber+'-'+h.at} className="example">
        <button onClick={()=>pick({game:g,fact:h})}>{g.date.slice(0,10)} vs {g.teams.find(t=>t!==team)} · G{g.gameNumber} · {clock(h.at)}</button>
        {h.url?<a href={h.url} target="_blank" rel="noreferrer">VOD ↗</a>:<small>Local</small>}
      </div>
    })}
  </article>;
  return <section className="patterns">
    <div className="filters"><div><div className="eyebrow">OPPONENT SCOUTING</div><h2>{team} · {count} games</h2></div>
      <select aria-label="Scout team" value={team} onChange={e=>select(e.target.value)}>{teams.map(t=><option key={t}>{t}</option>)}</select>
      <button className="scout-export" onClick={exportReport} title="Download one-page HTML to print or save as PDF">Scouting report ↓</button>
    </div>
    {small&&<p role="status"><strong>Small sample · Fewer than 8 games.</strong> Check the examples before drawing conclusions.</p>}
    <div className="scout-overview">
    <section className="card draft-trends" aria-labelledby="trends-heading">
      <h2 id="trends-heading">Draft tendencies</h2>
      <div className="side-rates">{trends.sides.map(({side,rate,wins,total})=>
        <div key={side} className={'rate-'+side}>
          <span>{side==='blue'?'Blue':'Red'} side win rate</span>
          <div><strong>{rate===null?'—':rate+'%'}</strong> {total?wins+'W / '+(total-wins)+'L':'No games'}</div>
        </div>)}</div>
      <div className="draft-lists">{choices('Most banned',trends.bans)}{choices('First picks',trends.openings)}</div>
      {trends.bans.length+trends.openings.length>0
        ?<p>Games with each choice / games recorded. First picks are {team}’s opening selections.</p>
        :<p>Draft order unavailable. Rebuild the scouting index to check for picks and bans.</p>}
    </section>
    {recorded>0&&<section className="card champion-pool" aria-labelledby="pool-heading">
      <h2 id="pool-heading">Champion pool</h2>
      <p>Most played by {team} · Champion records available for {recorded} of {count} games.</p>
      <table aria-label={'Champion records for '+team}>
        <thead><tr><th scope="col">Champion</th><th scope="col">Games</th><th scope="col">Wins</th><th scope="col">Losses</th></tr></thead>
        <tbody>{(expanded?champions:champions.slice(0,5)).map(c=><tr key={c.name}>
          <th scope="row">{c.name}</th><td>{c.games}</td><td>{c.wins}</td><td>{c.losses}</td>
        </tr>)}</tbody>
      </table>
      {champions.length>5&&<button aria-expanded={expanded} onClick={()=>expand(expanded?'':team)}>
        {expanded?'Show top 5':'Show all '+champions.length+' champions'}
      </button>}
    </section>}
    </div>
    <p>Select a time to inspect the local timeline. Up to three examples per stat, with linked broadcasts first. Local means no mapped video.</p>
    <h2>First objectives</h2><p>Share of games with a recorded first capture of each objective.</p>
    <div className="stats">{firsts.map(metric)}</div>
    <h2>When games were decided</h2><p>Share of games with a known decisive point. Comeback wins use all games as the denominator.</p>
    <div className="stats">{[...timing,comeback].map(metric)}</div>
    <h2>Most common turning points</h2><p>Share of all ranked moments credited to {team}.</p>
    <div className="stats">{top.map(metric)}</div>
  </section>;
}
