import React,{useEffect,useMemo,useState} from 'react';
import {Jungle} from './Jungle.js';
import {PrepPack} from './PrepPack.js';
import {checkBrief,evidence,knownChampions,type Brief} from './brief.js';
import {readApi} from './api.js';
import type {ScoutGame} from '../../src/scout.js';
import {clipLabel,filterGames,filterLabel,opponent,percentage,reviewPath,scout,signedGold,teamPatches,type Jump} from './scouting.js';
import type {Vod} from './model.js';
import {clock,type Anchors} from './playlist.js';
import {htmlScouting} from './scoutReport.js';
import {ratings} from './ratings.js';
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
  const r=ratings(s);
  const g15=macro.gold.find(x=>x.minute===15)?.average??null;
  const obj=firsts.reduce((a,x)=>({count:a.count+x.count,total:a.total+x.total}),{count:0,total:0});
  const kgold=(v:number|null)=>v===null?'—':(v>0?'+':v<0?'−':'')+(Math.abs(v)/1000).toFixed(1)+'k';
  const sorted=r.rows.filter(x=>x.value!==null).sort((a,b)=>b.value!-a.value!);
  const goldKnown=macro.gold.filter(x=>x.average!==null) as {minute:number;average:number;total:number}[];
  const top=Math.max(3000,Math.ceil(Math.max(0,...goldKnown.map(x=>Math.abs(x.average)))/3000)*3000);
  const GW=440,GH=190,GL=44,GR=24,GT=26,GB=28;
  const gx=(m:number)=>GL+(m-10)/10*(GW-GL-GR),gy=(v:number)=>GT+(top-v)/(2*top)*(GH-GT-GB);
  return <section className="patterns scout-page">
    <header className="scout-head">
      <div>
        <div className="kicker">Opponent · Patch {s.patch} · {s.series} series · {count} games</div>
        <h2 className="team-name">{team}<span className="sr-only"> · {count} games</span></h2>
      </div>
      <div className="filters">
        <select aria-label="Scout team" value={team} onChange={e=>{select(e.target.value);setPatch('');expand(false);choose('')}}>{teams.map(t=><option key={t}>{t}</option>)}</select>
        <select aria-label="Recent series" value={lastSeries} onChange={e=>{setLast(Number(e.target.value));choose('')}}>
          <option value={0}>All series</option>{[1,3,5,10].map(n=><option key={n} value={n}>{n===1?"Latest series":"Last "+n+" series"}</option>)}
        </select>
        <select aria-label="Patch" value={patch} onChange={e=>{setPatch(e.target.value);choose('')}}>
          <option value="">All patches</option>{patches.map(p=><option key={p} value={p}>Patch {p}</option>)}
        </select>
        <button className="scout-export" onClick={exportReport}>Scouting report ↓</button>
      </div>
    </header>
    <div className="kpis" role="group" aria-label="Sample and record">
      <div className="kpi kpi-threat"><div className="k">Threat rating</div>
        <div className="v">{r.overall??'—'}<small> / 100</small></div>
        <div className="n">{r.verdict}{sorted.length>1?' · strongest '+sorted[0].name.toLowerCase()+', weakest '+sorted.at(-1)!.name.toLowerCase():''}</div>
        <div className="meter" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i} className={r.overall!==null&&i<Math.round(r.overall/10)?'on':''}/>)}</div></div>
      <div className="kpi"><div className="k">Record</div><div className="v">{s.wins}–{s.losses}</div>
        <div className="n">{trends.sides.map(({side,wins,total})=><span key={side} className={'rate-'+side}>{side==='blue'?'Blue':'Red'} {wins}–{total-wins} <strong>{percentage(wins,total)}</strong></span>)}</div></div>
      <div className="kpi"><div className="k">Gold at 15:00</div><div className="v">{kgold(g15)}</div><div className="n">Average over {macro.gold.find(x=>x.minute===15)?.total??0} games</div></div>
      <div className="kpi"><div className="k">First objectives</div><div className="v">{obj.count}<small> / {obj.total}</small></div><div className="n">Dragons, heralds and grubs</div></div>
    </div>
    {s.small&&<p className="scout-note" role="status">Small sample · Fewer than 8 games. Check the examples before drawing conclusions.</p>}
    {brief&&pack&&<PrepPack brief={brief} evidence={pack} known={known} clips={s.clips} open={c=>pick({game:c.game,fact:{type:c.type,at:c.at}})}/>}

    <section aria-labelledby="trends-heading">
      <div className="section-head"><h2 id="trends-heading">Draft</h2><p>Picks and bans by {team}</p></div>
      <div className="two-col">
        <div>
          <div className="legend"><span><i className="p"/>Picked</span><span><i className="b"/>Banned</span></div>
          <table className="bars" aria-label="Champion presence"><thead className="sr-only"><tr><th>Champion</th><th>Picks and bans</th><th>Share</th></tr></thead>
          <tbody>{s.presence.slice(0,6).map(c=><tr key={c.name}>
            <th scope="row">{championButton(c.name)}</th>
            <td className="bar-cell"><span className="hbar" title={c.picks+' picks, '+c.bans+' bans'}><i className="p" style={{width:(count?c.picks/count*100:0)+'%'}}/><i className="b" style={{width:(count?c.bans/count*100:0)+'%'}}/></span><span className="sr-only">{c.picks} picks, {c.bans} bans</span></td>
            <td>{percentage(c.count,count)}</td>
          </tr>)}</tbody></table>
        </div>
        <div>
          {s.fearless&&<div className="fearless-band" aria-label="Fearless Draft"><h3>Fearless Draft · latest series</h3><p>{s.fearless}</p></div>}
          <table className="roles" aria-label="Role comfort"><thead><tr>{trends.comfort.map(({role})=><th key={role} scope="col">{role}</th>)}</tr></thead>
            <tbody><tr>{trends.comfort.map(({role,choices:[c]})=><td key={role}>{c?<>{championButton(c.name)}<small>{c.count} / {c.total}</small></>:'—'}</td>)}</tr></tbody></table>
          <div className="draft-lists">{trends.bySide.map(x=><React.Fragment key={x.side}>{opening(x.side==='blue'?'Blue side':'Red side',x.choices)}</React.Fragment>)}</div>
          <p className="scout-note">{import.meta.env.MODE==='demo'?'Fictional champions and roles.':'Roles estimated from items and early lanes. Ambiguous games excluded.'} First picks are the team's first selection on each side.</p>
        </div>
      </div>
      <details className="pool-more"><summary>Champion pool · {s.champions.length} picks, bans and records</summary>
        <div className="two-col">
          <div className="champion-pool">
            <table aria-label={'Champion records for '+team}>
              <thead><tr><th>Champion</th><th>Games</th><th>Wins</th><th>Losses</th></tr></thead>
              <tbody>{(expanded?s.champions:s.champions.slice(0,5)).map(c=><tr key={c.name}>
                <th scope="row">{championButton(c.name)}</th><td>{c.games}</td><td>{c.wins}</td><td>{c.losses}</td>
              </tr>)}</tbody>
            </table>
            {s.champions.length>5&&<button className="link" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Show top 5':'Show all '+s.champions.length+' champions'}</button>}
          </div>
          <div className="draft-lists">{opening('Most banned',trends.bans)}{opening('First picks',trends.openings)}</div>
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

    <section aria-labelledby="macro-heading">
      <div className="section-head"><h2 id="macro-heading">Macro</h2><p>How their games unfold</p></div>
      <div className="two-col">
        <div>
          <h3>Average gold difference</h3>
          {goldKnown.length?<svg className="gold-chart" viewBox={`0 0 ${GW} ${GH}`} role="img" aria-label={'Average gold difference: '+goldKnown.map(x=>x.minute+' minutes '+signedGold(x.average)).join(', ')}>
            {[top,top/2,0,-top/2,-top].map(v=><g key={v}><line x1={GL} x2={GW-GR} y1={gy(v)} y2={gy(v)} className={v?'grid':'zero'}/>
              <text x={GL-8} y={gy(v)+4} textAnchor="end" className="ax">{v?(v>0?'+':'−')+Math.abs(v/1000)+'k':'0'}</text></g>)}
            <path d={goldKnown.map((x,i)=>(i?'L':'M')+gx(x.minute)+' '+gy(x.average)).join(' ')} className="line"/>
            {goldKnown.map(x=><g key={x.minute}><circle cx={gx(x.minute)} cy={gy(x.average)} r="4.5" className={x.average>=0?'dot':'dot neg'}/>
              <text x={gx(x.minute)+(x.minute===10?8:0)} y={gy(x.average)+(x.average>=0?-12:20)} textAnchor={x.minute===10?'start':'middle'} className="lab">{kgold(x.average)}</text></g>)}
            {[10,15,20].map(m=><text key={m} x={gx(m)} y={GH-6} textAnchor="middle" className="ax">{m}:00</text>)}
          </svg>:<p className="scout-note">No gold samples at 10, 15 or 20 minutes.</p>}
          <table className="sr-only" aria-label="Average gold difference"><thead><tr><th>Minute</th><th>Gold</th><th>Games</th></tr></thead>
            <tbody>{macro.gold.map(x=><tr key={x.minute}><th>{x.minute}:00</th><td>{signedGold(x.average)}</td><td>{x.total}</td></tr>)}</tbody></table>
          <p className="scout-note">Above the line: {team} is ahead.</p>
        </div>
        <div>
          <h3>Results by situation</h3>
          <table className="dots" aria-label="Results by gold position"><tbody>{macro.results.map(x=><tr key={x.name}>
            <th scope="row">{x.name}</th>
            <td className="dot-cell"><span className="track"><i className="mid"/>{x.total?<i className={/^Lost/.test(x.name)?'pt neg':'pt'} style={{left:x.count/x.total*100+'%'}}/>:null}</span></td>
            <td>{x.total?x.count+' / '+x.total:'—'}</td><td className="muted">{percentage(x.count,x.total)}</td></tr>)}</tbody></table>
          <h3 className="sub">First objectives</h3>
          {firsts.map(m=><article key={m.name}><details className="first-capture">
            <summary><h4>{m.name}</h4><span>{m.count} of {m.total} · {percentage(m.count,m.total)}</span></summary>
            {examples(m)}
          </details></article>)}
          <p className="scout-note">The tick marks 50%. 15-minute ties excluded. Expand an objective for examples.</p>
        </div>
      </div>
      <details className="pool-more"><summary>Decision phases and common turning points</summary>
        <div className="stats">{[...s.timing,s.comeback,...s.top].map(metric)}</div>
      </details>
    </section>

    <Jungle games={scoped} team={team} pick={pick}/>

    <section aria-labelledby="habits-heading">
      <div className="section-head"><h2 id="habits-heading">Habits and film</h2><p>Counted over {count} games · highest-impact plays from either team</p></div>
      <div className="two-col">
        {s.habits.length?<ul className="scout-habits">{s.habits.map(h=><li key={h}>{h}</li>)}</ul>:<p>No recorded tendencies.</p>}
        <div className="clip-list">
          {s.clips.map(c=><div key={[c.game.gameId,c.at,c.type,c.by].join('/')}>
            <button onClick={()=>pick({game:c.game,fact:{type:c.type,at:c.at}})}>
              <strong>{clock(c.at)}</strong><span>{clipLabel(c)}<small>{c.game.seriesId} G{c.game.gameNumber} · vs {opponent(c.game,team)}</small></span>
              <b>{c.score.toLocaleString('en-US')}</b>
            </button>
            {c.url?<a href={c.url} target="_blank" rel="noreferrer">VOD ↗</a>:<small className="local">Local</small>}
          </div>)}
          {!s.clips.length&&<p>No ranked clips for this team.</p>}
        </div>
      </div>
    </section>
  </section>;
}
