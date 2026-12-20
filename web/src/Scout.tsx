import React,{useEffect,useMemo,useState} from 'react';
import {PrepPack} from './PrepPack.js';
import {checkBrief,evidence,knownChampions,type Brief} from './brief.js';
import {readApi} from './api.js';
import type {ScoutGame} from '../../src/scout.js';
import {clipLabel,filterGames,filterLabel,opponent,percentage,reviewPath,scout,signedGold,teamPatches,type Jump} from './scouting.js';
import type {Vod} from './model.js';
import {clock,type Anchors} from './playlist.js';
import {htmlScouting} from './scoutReport.js';
import {downloadMarkdown} from './review.js';
import './scout.css';

type Props={games:ScoutGame[];vods:Vod[];anchors:Anchors;pick:(x:Jump)=>void};
export function Scout({games,vods,anchors,pick}:Props){
  const [chosen,select]=useState('');
  const [champion,choose]=useState('');
  const [expanded,expand]=useState(false);
  const teams=useMemo(()=>[...new Set(games.flatMap(g=>g.teams))].sort(),[games]);
  const team=chosen||(teams.includes('Cloud9 Kia')?'Cloud9 Kia':teams[0]);
  const [lastSeries,setLast]=useState(0);
  const [patch,setPatch]=useState('');
  const patches=useMemo(()=>teamPatches(games,team),[games,team]);
  const scoped=useMemo(()=>filterGames(games,team,{lastSeries,patch}),[games,team,lastSeries,patch]);
  const s=useMemo(()=>scout(scoped,team,vods,anchors),[scoped,team,vods,anchors]);
  const {count,firsts,trends,macro}=s;
  const [briefs,setBriefs]=useState<Record<string,Brief>>({});
  useEffect(()=>{readApi('briefs').then(r=>r.ok?r.json():{}).then(setBriefs).catch(()=>setBriefs({}))},[]);
  const known=useMemo(()=>knownChampions(games),[games]);
  // Prep packs describe the full sample, so they show only without filters.
  const brief=!lastSeries&&!patch?briefs[team]:undefined;
  const pack=useMemo(()=>brief?evidence(s,scoped):null,[brief,s,scoped]);
  function exportReport(){
    const slug=team.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'team';
    downloadMarkdown(htmlScouting(s,import.meta.env.MODE==='demo',location.href,filterLabel({lastSeries,patch}),
      brief&&pack&&checkBrief(brief,pack,known).ok?{brief,evidence:pack}:undefined),'scouting-report-'+slug+'.html','text/html');
  }
  const championButton=(name:string)=>s.picked.has(name)
    ?<button className="champion-link" aria-haspopup="dialog" onClick={()=>choose(name)}>{name}</button>
    :<span>{name}</span>;
  const opening=(title:string,rows:typeof trends.bans)=><div>
    <h3>{title}</h3>
    {rows.length?<ol aria-label={title}>{rows.map(row=><li key={row.name}>
      {championButton(row.name)}<strong>{row.count} / {row.total}</strong>
    </li>)}</ol>:<p>No records</p>}
  </div>;
  const examples=(m:typeof s.comeback)=>m.examples.map(h=>{
    const g=h.game;
    return <div key={g.seriesId+'-'+g.gameNumber+'-'+h.at} className="example">
      <button onClick={()=>pick({game:g,fact:h})}>{g.date.slice(0,10)} vs {opponent(g,team)} · G{g.gameNumber} · {clock(h.at)}</button>
      {h.url?<a href={h.url} target="_blank" rel="noreferrer">VOD ↗</a>:<small>Local</small>}
    </div>;
  });
  const metric=(m:typeof s.comeback)=><article key={m.name} className="card stat">
    <h3>{m.name}</h3><div><strong>{percentage(m.count,m.total)}</strong> {m.count} of {m.total}</div>
    {examples(m)}
  </article>;
  return <section className="patterns scout-page">
    <div className="filters">
      <div><div className="eyebrow">OPPONENT SCOUTING</div><h2>{team} · {count} games</h2></div>
      <select aria-label="Scout team" value={team} onChange={e=>{select(e.target.value);setPatch('');expand(false);choose('')}}>{teams.map(t=><option key={t}>{t}</option>)}</select>
      <select aria-label="Recent series" value={lastSeries} onChange={e=>{setLast(Number(e.target.value));choose('')}}>
        <option value={0}>All series</option>{[1,3,5,10].map(n=><option key={n} value={n}>{n===1?"Latest series":"Last "+n+" series"}</option>)}
      </select>
      <select aria-label="Patch" value={patch} onChange={e=>{setPatch(e.target.value);choose('')}}>
        <option value="">All patches</option>{patches.map(p=><option key={p} value={p}>Patch {p}</option>)}
      </select>
      <button className="scout-export" onClick={exportReport}>Scouting report ↓</button>
    </div>
    <div className="brief-strip" role="group" aria-label="Sample and record">
      <div>Patch range<strong>{s.patch}</strong></div>
      <div>Sample<strong>{s.series} series · {count} games</strong></div>
      <div>Record<strong>{s.wins}W / {s.losses}L</strong></div>
      {trends.sides.map(({side,wins,total})=><div key={side} className={'rate-'+side}>
        {side==='blue'?'Blue':'Red'} side · {wins}W / {total-wins}L
        <strong>{percentage(wins,total)}</strong>
      </div>)}
    </div>
    {brief&&pack&&<PrepPack brief={brief} evidence={pack} known={known} clips={s.clips} open={c=>pick({game:c.game,fact:{type:c.type,at:c.at}})}/>}
    {s.fearless&&<p className="fearless-band" aria-label="Fearless Draft">{s.fearless}</p>}
    {s.small&&<p role="status">Small sample · Fewer than 8 games. Check the examples before drawing conclusions.</p>}

    <section aria-labelledby="trends-heading">
      <h2 id="trends-heading">Draft tendencies</h2>
      <div className="scout-overview">
        <section className="card"><h3>Highest presence</h3>
          <table aria-label="Champion presence"><thead><tr><th>Champion</th><th>Picks</th><th>Bans</th><th>Share</th></tr></thead>
          <tbody>{s.presence.slice(0,5).map(c=><tr key={c.name}>
            <th scope="row">{championButton(c.name)}</th><td>{c.picks}</td><td>{c.bans}</td><td><span className="mini-bar" aria-hidden="true"><i className="p" style={{width:(count?c.picks/count*100:0)+'%'}}/><i className="b" style={{width:(count?c.bans/count*100:0)+'%'}}/></span>{percentage(c.count,count)}</td>
          </tr>)}</tbody></table>
          <p>Picked or banned by {team}. Select a pick for game reviews.</p>
        </section>
        <section className="card"><h3>Comfort picks by role</h3>
          <table aria-label="Role comfort"><thead><tr><th>Role</th><th>Most played</th><th>Games</th></tr></thead>
          <tbody>{trends.comfort.map(({role,choices:[c]})=><tr key={role}>
            <th scope="row">{role}</th><td>{c?championButton(c.name):'—'}</td><td>{c?c.count+' / '+c.total:'—'}</td>
          </tr>)}</tbody></table>
          <p>{import.meta.env.MODE==='demo'?'Fictional roles.':'Roles estimated from items and early lanes. Ambiguous games excluded.'} Ties sorted by name.</p>
        </section>
        <section className="card"><h3>First picks by side</h3>
          <div className="draft-lists">{trends.bySide.map(r=><React.Fragment key={r.side}>{opening(r.side==='blue'?'Blue side':'Red side',r.choices)}</React.Fragment>)}</div>
          <p>First champion selected by {team} on each side, out of games with a recorded opening.</p>
        </section>
      </div>
      <details className="pool-more"><summary>Champion pool · {s.champions.length} picks, bans and records</summary>
        <div className="scout-overview">
          <section className="card champion-pool"><h3>Champion pool</h3>
            <table aria-label={'Champion records for '+team}>
              <thead><tr><th>Champion</th><th>Games</th><th>Wins</th><th>Losses</th></tr></thead>
              <tbody>{(expanded?s.champions:s.champions.slice(0,5)).map(c=><tr key={c.name}>
                <th scope="row">{championButton(c.name)}</th><td>{c.games}</td><td>{c.wins}</td><td>{c.losses}</td>
              </tr>)}</tbody>
            </table>
            {s.champions.length>5&&<button aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Show top 5':'Show all '+s.champions.length+' champions'}</button>}
          </section>
          <div className="card draft-lists">{opening('Most banned',trends.bans)}{opening('First picks',trends.openings)}</div>
        </div>
      </details>
    </section>
    {champion&&<dialog className="scout-games" aria-label={champion+' games'} ref={d=>{if(d&&!d.open)d.showModal()}} onClose={()=>choose('')}>
      <button onClick={e=>e.currentTarget.closest('dialog')?.close()}>Close</button>
      <h2>{champion} · {team}</h2><p>{s.picked.get(champion)?.length} games · Select a game to open review.</p>
      {s.picked.get(champion)?.map(g=><a key={g.gameId} href={reviewPath(g)} onClick={e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        e.preventDefault();choose('');pick({game:g,fact:{type:'Game review',at:0}});
      }}>{g.date.slice(0,10)} vs {opponent(g,team)} · {g.seriesId} G{g.gameNumber} · {g.winner===team?'Win':'Loss'}</a>)}
    </dialog>}

    <h2>Macro profile</h2>
    <div className="scout-overview macro-tables">
      <section className="card"><h3>Average gold difference</h3>
        <table aria-label="Average gold difference"><thead><tr><th>Minute</th><th>Gold</th><th>Games</th></tr></thead>
          <tbody>{macro.gold.map(r=><tr key={r.minute}><th>{r.minute}:00</th><td>{signedGold(r.average)}</td><td>{r.total}</td></tr>)}</tbody>
        </table>
        <p>Positive values mean {team} led. Missing samples excluded.</p>
      </section>
      <section className="card"><h3>Win rate, throws and comebacks</h3>
        <table aria-label="Results by gold position"><thead><tr><th>Result</th><th>Games</th><th>Rate</th></tr></thead>
          <tbody>{macro.results.map(r=><tr key={r.name}><th>{r.name}</th><td>{r.count} / {r.total}</td><td>{percentage(r.count,r.total)}</td></tr>)}</tbody>
        </table><p>15-minute ties excluded. Each reversal counts once per game.</p>
      </section>
      <section className="card"><h3>First objectives</h3>
        {firsts.map(m=><article key={m.name}><details className="first-capture">
          <summary><h4>{m.name}</h4><span>{m.count} of {m.total} · {percentage(m.count,m.total)}</span></summary>
          {examples(m)}
        </details></article>)}
        <p>Expand a row to inspect examples. Only recorded captures count.</p>
      </section>
    </div>
    <details className="pool-more"><summary>Decision phases and common turning points</summary>
      <div className="stats">{[...s.timing,s.comeback,...s.top].map(metric)}</div>
    </details>
    <h2>Exploitable habits</h2>
    {s.habits.length?<ul className="scout-habits">{s.habits.map(h=><li key={h}>{h}</li>)}</ul>:<p>No recorded tendencies.</p>}
    <h2>Recommended VOD clips</h2>
    <p>Top impact scores from either team. Select a timestamp for game review. Local means no synced VOD.</p>
    <div className="card clip-list">
      {s.clips.map(c=><div key={[c.game.gameId,c.at,c.type,c.by].join('/')}>
        <button onClick={()=>pick({game:c.game,fact:{type:c.type,at:c.at}})}>
          <span>{c.game.seriesId} G{c.game.gameNumber} · vs {opponent(c.game,team)}</span>
          <strong>{clock(c.at)}</strong><span>{clipLabel(c)}</span>
          <b>{c.score.toLocaleString('en-US')} pts</b>
        </button>
        {c.url?<a href={c.url} target="_blank" rel="noreferrer">VOD ↗</a>:<small>Local</small>}
      </div>)}
      {!s.clips.length&&<p>No ranked clips for this team.</p>}
    </div>
  </section>;
}
