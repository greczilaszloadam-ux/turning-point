import React from 'react';
import type {Brief,Evidence} from './brief.js';
import {checkBrief} from './brief.js';
import type {ScoutSummary} from './scouting.js';

type Props={brief:Brief;evidence:Evidence;known:Iterable<string>;clips:ScoutSummary['clips'];open:(clip:ScoutSummary['clips'][number])=>void};

/** The AI prep pack: shown only when it passes the fact guard against the numbers on this page. */
export function PrepPack({brief,evidence,known,clips,open}:Props){
  const check=checkBrief(brief,evidence,known);
  if(!check.ok)return <p className="prep-stale" role="status">The prep pack for {brief.team} no longer matches these numbers, so it is hidden. Write a new one with <code>npx tsx scripts/brief.ts</code>.</p>;
  const {figures,names,times}=check.checked;
  return <section className="prep-pack" aria-labelledby="prep-heading">
    <div className="prep-head">
      <div><div className="eyebrow">PREP PACK · WRITTEN BY AN AI AGENT</div>
        <h2 id="prep-heading">{brief.headline}</h2></div>
      <p className="prep-check">Checked against this page: {figures} figures, {names} champions, {times} game clocks. Nothing unmeasured.</p>
    </div>
    <div className="prep-grid">
      <div><h3>How they win</h3><ul>{brief.howTheyWin.map(t=><li key={t}>{t}</li>)}</ul></div>
      <div><h3>How they lose</h3><ul>{brief.howTheyLose.map(t=><li key={t}>{t}</li>)}</ul></div>
      <div><h3>Ban plan</h3><ol>{brief.draft.bans.map(b=><li key={b.champion}><strong>{b.champion}</strong> · {b.why}</li>)}</ol><p>{brief.draft.note}</p></div>
      <div><h3>Film to watch</h3><ol className="prep-film">{brief.film.map(f=>{const c=clips[f.clip];return <li key={f.clip}>
        {c&&<button onClick={()=>open(c)}>{evidence.clips[f.clip].game} · {evidence.clips[f.clip].clock}</button>}<span>{f.watchFor}</span></li>})}</ol></div>
      <div className="prep-practice"><h3>This week in practice</h3><ol>{brief.practice.map(t=><li key={t}>{t}</li>)}</ol></div>
    </div>
    <p className="prep-foot">{brief.generatedBy} · {brief.generatedAt}. Based on {brief.sample}. The app measures; the agent only interprets, and a fact check rejects any figure, champion or clock that is not in the data.</p>
  </section>;
}
