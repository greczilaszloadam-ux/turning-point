import React from 'react';
import type {Brief,Evidence} from './brief.js';
import {checkBrief} from './brief.js';
import type {ScoutSummary} from './scouting.js';

type Props={brief:Brief;evidence:Evidence;known:Iterable<string>;clips:ScoutSummary['clips'];open:(clip:ScoutSummary['clips'][number])=>void};

/** The game plan written by the AI scout. Shown only when it passes the fact check against this page. */
const cap=(t:string)=>t.charAt(0).toUpperCase()+t.slice(1);

export function PrepPack({brief,evidence,known,clips,open}:Props){
  const check=checkBrief(brief,evidence,known);
  if(!check.ok)return <p className="prep-stale" role="status">The game plan for {brief.team} no longer matches these numbers, so it is hidden. Write a new one with <code>npm run brief</code>.</p>;
  const {figures,names,times}=check.checked;
  const points=(title:string,keys:{stat:string;text:string}[]|undefined,lines:string[])=><div>
    <h3>{title}</h3>
    {keys?.length
      ?<ul className="plan-keys">{keys.map(k=><li key={k.stat+k.text}><b>{k.stat}</b>{k.text}</li>)}</ul>
      :<ul className="plan-lines">{lines.map(t=><li key={t}>{t}</li>)}</ul>}
  </div>;
  return <section className="prep-pack" aria-labelledby="prep-heading">
    <div className="section-head">
      <h2 id="prep-heading">Game plan</h2>
      <p className="prep-check"><span className="ok-dot" aria-hidden="true"/>Fact-checked · {figures} figures, {names} champions, {times} clocks · written by an AI scout</p>
    </div>
    <p className="plan-headline">{brief.headline}</p>
    <div className="plan-cols">
      {points('They win when',brief.keys?.win,brief.howTheyWin)}
      {points('They lose when',brief.keys?.lose,brief.howTheyLose)}
      <div><h3>Ban</h3><ol className="plan-bans">{brief.draft.bans.map((b,i)=><li key={b.champion}>
        <span className="n">{i+1}</span><div><strong>{b.champion}</strong><span>{b.short??b.why}</span></div></li>)}</ol></div>
    </div>
    <div className="plan-film">{brief.film.map(f=>{const c=clips[f.clip],e=evidence.clips[f.clip];return c&&<article key={f.clip} className="plan-clip">
      <button className="t" onClick={()=>open(c)} aria-label={'Review '+e.game+' at '+e.clock}>{e.clock}</button>
      <div className="g">{e.game} · {e.play}</div>
      <p>{f.watchFor}</p>
      {c.url?<a href={c.url} target="_blank" rel="noreferrer">Watch on VOD →</a>:<button className="link" onClick={()=>open(c)}>Open in game review →</button>}
    </article>})}</div>
    <h3 className="plan-sub">Practice this week</h3>
    <div className="plan-practice">{brief.practice.map(p=>{const i=p.indexOf(':');return <div key={p}>
      {i>0&&i<40?<><b>{p.slice(0,i)}</b>{cap(p.slice(i+1).trim())}</>:p}</div>})}</div>
    <details className="plan-more"><summary>Full reasoning</summary>
      <div className="plan-cols"><div><h3>How they win</h3><ul className="plan-lines">{brief.howTheyWin.map(t=><li key={t}>{t}</li>)}</ul></div>
      <div><h3>How they lose</h3><ul className="plan-lines">{brief.howTheyLose.map(t=><li key={t}>{t}</li>)}</ul></div>
      <div><h3>Ban reasons</h3><ul className="plan-lines">{brief.draft.bans.map(b=><li key={b.champion}><b>{b.champion}</b> · {b.why}</li>)}<li>{brief.draft.note}</li></ul></div></div>
      <p className="plan-foot">Based on {brief.sample}. {brief.generatedBy}, {brief.generatedAt}. The app measures and the agent interprets; a plan with any figure, champion or clock not found in the data is rejected.</p>
    </details>
  </section>;
}
