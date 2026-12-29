import React,{useEffect,useRef,useState,useLayoutEffect} from 'react';
import {CHECKPOINTS,perspective,sharedPaths,snapshot,type Side} from './compare.js';
import type {Game,Moment,Timeline} from './model.js';
import {clock} from './playlist.js';
import {readApi} from './api.js';
import './replay.css';

type Option={seriesId:string;gameNumber:number;label:string};
type Props={current:Side;options:Option[];defaultTeam?:string;exit:()=>void};
const signed=(n:number)=>(n>0?'+':'')+n;

/** Pick another game; both gold curves share one time and gold scale, plus a checkpoint table. */
export function Compare({current,options,defaultTeam,exit}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const [choice,setChoice]=useState(options[0]?options[0].seriesId+'/'+options[0].gameNumber:'');
  const [other,setOther]=useState<Side|null>(null),[error,setError]=useState('');
  useLayoutEffect(()=>{const d=dialog.current!;d.showModal();return()=>d.close()},[]);
  useEffect(()=>{
    if(!choice)return;
    const [id,n]=choice.split('/');let live=true;setOther(null);setError('');
    Promise.all([readApi(`series/${id}`).then(r=>r.json() as Promise<Timeline>),readApi(`points/${id}`).then(r=>r.json() as Promise<Moment[]>)])
      .then(([t,p])=>{
        if(!live)return;
        const g=t.games.find(x=>x.gameNumber===Number(n));
        const team=g&&perspective(g,defaultTeam);
        if(!g||!team){setError('This game has no gold data.');return}
        setOther({label:'Other game (G'+g.gameNumber+')',game:g,team,points:p.filter(m=>m.gameNumber===g.gameNumber)});
      }).catch(()=>live&&setError('Could not load that game. Run the batch for it first.'));
    return ()=>{live=false};
  },[choice]);
  const paths=other?sharedPaths(current,other):null;
  const names=(s:Side)=>(s.game as Game&{teamNames?:Record<string,string>}).teamNames?.[s.team]??s.team;
  return <dialog ref={dialog} className="replay" aria-labelledby="compare-title" onCancel={exit}>
    <header><h2 id="compare-title">Compare games</h2><button onClick={exit}>Close</button></header>
    <div className="replay-body">
      <label>Compare with <select value={choice} onChange={e=>setChoice(e.target.value)}>
        {options.map(o=><option key={o.seriesId+'/'+o.gameNumber} value={o.seriesId+'/'+o.gameNumber}>{o.label}</option>)}</select></label>
      {!options.length&&<p>No other games are loaded yet.</p>}
      {error&&<p role="alert">{error}</p>}
      {paths&&other&&<>
        <svg viewBox="0 0 640 220" role="img" aria-label={'Gold difference over time: '+current.label+' (solid) and '+other.label+' (dashed)'}>
          <path d="M0 110H640" stroke="#71757d" strokeDasharray="3 4"/>
          <polyline points={paths.a} fill="none" stroke="#dfe0e2" strokeWidth="2.5"/>
          <polyline points={paths.b} fill="none" stroke="#ffd36b" strokeWidth="2.5" strokeDasharray="7 4"/>
        </svg>
        <div className="replay-legend"><span>— {current.label} · {names(current)}</span><span>±{paths.max.toLocaleString('en-US')} gold · 0–{clock(paths.end)}</span><span>- - {other.label} · {names(other)}</span></div>
        <table className="compare-table"><caption>Lead at each checkpoint, from the chosen team's side</caption>
          <thead><tr><th scope="col">Time</th><th scope="col">{current.label}</th><th scope="col">{other.label}</th></tr></thead>
          <tbody>{CHECKPOINTS.map(t=>{const a=snapshot(current.game,current.team,t),b=snapshot(other.game,other.team,t);
            const cell=(s:typeof a)=>s?`${signed(s.gold)}k gold · ${signed(s.kills)} kills · ${signed(s.towers)} towers · ${signed(s.dragons)} drakes`:'Game over';
            return <tr key={t}><th scope="row">{clock(t)}</th><td>{cell(a)}</td><td>{cell(b)}</td></tr>})}</tbody>
        </table>
        <h3>Turning points</h3>
        <div className="compare-cols">{[current,other].map(s=><ol key={s.label} aria-label={s.label}>{s.points.slice().sort((x,y)=>x.gameClockSecond-y.gameClockSecond).map((m,i)=>
          <li key={i}><strong>{clock(m.gameClockSecond)}</strong> {m.reason}</li>)}</ol>)}</div>
      </>}
    </div>
  </dialog>;
}
