import {downloadMarkdown} from './review.js';
import {weeklySummary,weekWindow} from '../../src/weekly.js';
import React,{useMemo,useState} from 'react';
import {patterns,label,type Match,type Example} from '../../src/patterns.js';
import './patterns.css';
export const stamp=(n:number)=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const demo=import.meta.env.MODE==='demo';
const display=(text:string)=>demo?text.replaceAll('C9','Blue Demo'):text;
export function Patterns({matches,onPick}:{matches:Match[];onPick:(e:Example)=>void}){
  const [split,setSplit]=useState(''),[series,setSeries]=useState('');
  const subset=matches.filter(g=>!split||g.tournament===split);
  const games=subset.filter(g=>!series||g.seriesId===series);
  const report=useMemo(()=>patterns(games),[matches,series,split]);
  const {types,wins,losses,top,decisiveRows,phaseRows,objectiveRows}=report;
  const week=weekWindow(games);
  const matrix=(title:string,rows:typeof phaseRows)=><section className="card matrix">
    <h3>{title}</h3>
    <div role="region" tabIndex={0} aria-label={title+' table'}><table><thead><tr><th>Moments</th>{types.map(t=><th key={t}>{label(t)}</th>)}</tr></thead>
    <tbody>{rows.map(r=><tr key={r.group}><th>{display(r.group)}</th>{r.counts.map(([w,l],i)=>
      <td key={types[i]}><b>{w}</b> / <em>{l}</em></td>)}</tr>)}</tbody></table></div></section>;
  return <section className="patterns">
    <div className="filters">
      <div><div className="eyebrow">{demo?'BLUE DEMO':'CLOUD9 KIA'} · {games.length} GAMES</div>
      <h2><b>{wins} wins</b> / <em>{losses} losses</em></h2></div>
      <select aria-label="Tournament or split" value={split} onChange={e=>{setSplit(e.target.value);setSeries('')}}>
        <option value="">All tournaments</option>
        {[...new Set(matches.map(g=>g.tournament))].sort().map(t=><option key={t}>{t}</option>)}</select>
      <select aria-label="Filter series" value={series} onChange={e=>setSeries(e.target.value)}>
        <option value="">All series</option>
        {[...new Map(subset.map(g=>[g.seriesId,g])).values()].map(g=><option value={g.seriesId} key={g.seriesId}>{g.date.slice(0,10)} · {g.opponent}</option>)}</select>
      {week&&!demo&&<button className="film-launch" title={'Download '+week.from+' to '+week.to+' for this selection'}
        onClick={()=>downloadMarkdown(weeklySummary(games,{team:'Cloud9 Kia'}),'weekly-Cloud9-Kia-'+week.to+'.md')}>Weekly summary ↓</button>}
    </div>
    <h2>What changed between wins and losses?</h2>
    <p>Largest gaps in the share of games with a ranked moment before 25:00 or at the game's first decisive moment. Base pushes, inhibitors and the Nexus are left out because they follow from a lead rather than create one. Each game counts once per pattern, one highlight per type, with at least eight games behind a sentence in a full split. These are associations, not causes.</p>
    <div className="insights">{top.map((x,i)=><article key={x.key} className="card">
      <div className="eyebrow">0{i+1} · {label(x.type).toUpperCase()} · {(x.gap*100).toFixed(1)} PP GAP</div>
      <h3>{display(x.text)}</h3>
      {[[x.w,wins],[x.l,losses]].map(([count,total],k)=><div className="comparison" key={k}>
        {k?'Losses':'Wins'}<div><div style={{width:count/total*100+'%'}}/></div>{count} / {total}</div>)}
      <details><summary>Open matching games ({x.examples.length})</summary><div className="evidence">
      {x.examples.map(({game:g,fact:f})=><button key={g.seriesId+'-'+g.gameNumber} onClick={()=>onPick({game:g,fact:f})}>
        {g.won?<b>W</b>:<em>L</em>} {g.date.slice(0,10)} · {g.opponent} · G{g.gameNumber} <span>{stamp(f.at)} ↗</span>
      </button>)}</div></details>
    </article>)}</div>
    {!top.length&&<p>No qualifying comparison in this selection. Widen the filters to compare more games.</p>}
    <h2>When was the game decided?</h2><p>The first decisive moment is the last time the eventual winner took the gold lead for good, or the first 2,000 gold lead in a game the winner never trailed. Each cell shows <b>wins</b> / <em>losses</em>.</p>
    {games.length>0&&games.every(g=>g.decisive===undefined&&g.aheadAt14===undefined)?<div className="error">These batch results predate the first-decisive-moment rule. Run npm run batch:c9 and refresh.</div>:
    <section className="card matrix"><div role="region" tabIndex={0} aria-label="Decisive moment table"><table><thead><tr><th>Games</th><th>Wins</th><th>Losses</th></tr></thead>
    <tbody>{decisiveRows.map(r=><tr key={r.group}><th>{display(r.group)}</th><td><b>{r.counts[0]}</b> / {wins}</td><td><em>{r.counts[1]}</em> / {losses}</td></tr>)}</tbody></table></div></section>}
    <h2>Ranked moment counts</h2><p>Each cell shows <b>wins</b> / <em>losses</em>. The objective table uses the nearest capture by either team within 30 seconds. Dragons are numbered across both teams. Counts reflect the ten-moment limit per game.</p>
    {matrix('Game phase',phaseRows)}{matrix('Nearby objective',objectiveRows)}
  </section>;
}
