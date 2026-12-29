import React,{useEffect,useRef,useState,useLayoutEffect} from 'react';
import {advance,frameAt,nextMoment,SPEEDS} from './replay.js';
import type {Game,Moment} from './model.js';
import './replay.css';

// Same optional loading as the Why panel: the demo also runs without the trained model.
type Probability={winChance:(weights:unknown,g:Game,t:number,team:string)=>number|undefined};
const [engine]=Object.values(import.meta.glob<Probability>('../../src/winprob.ts',{eager:true}));
const [weights]=Object.values(import.meta.glob('../../src/winprob-model.json',{eager:true,import:'default'}));
const clock=(s:number)=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
const TICK=250;

type Props={game:Game;points:Moment[];teams:Record<string,string>;exit:()=>void;onSeek?:(moment:Moment)=>void};
export function Replay({game,points,teams,exit,onSeek}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const [second,setSecond]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState<number>(SPEEDS[1]);
  const end=game.durationSeconds;
  useLayoutEffect(()=>{const d=dialog.current!;d.showModal();return()=>d.close()},[]);
  useEffect(()=>{
    if(!playing)return;
    const id=setInterval(()=>setSecond(s=>{const n=advance(s,speed,TICK,end);if(n.done)setPlaying(false);return n.second}),TICK);
    return ()=>clearInterval(id);
  },[playing,speed,end]);
  const f=frameAt(game,points,second);
  const [a,b]=Object.keys(game.gold[0]?.teams??{});
  const chance=engine&&weights&&a?engine.winChance(weights,game,Math.floor(second),a):undefined;
  const name=(id?:string)=>id?teams[id]??id:'';
  const next=nextMoment(game,points,second);
  return <dialog ref={dialog} className="replay" aria-labelledby="replay-title" onCancel={exit}>
    <header><h2 id="replay-title">Replay live · Game {game.gameNumber}</h2><button onClick={exit}>Close</button></header>
    <div className="replay-body">
      <div className="replay-clock" aria-label={'Game time '+clock(f.second)}>{clock(f.second)}</div>
      <div>Gold: {name(a)} {f.difference>=0?'+':''}{f.difference.toLocaleString('en-US')}</div>
      {chance!==undefined&&<><div className="replay-chance" role="img" aria-label={`Win chance ${name(a)} ${Math.round(chance*100)}%, ${name(b)} ${Math.round((1-chance)*100)}%`}>
        <span style={{width:chance*100+'%'}}/><span style={{width:(1-chance)*100+'%'}}/></div>
      <div className="replay-legend"><span>{name(a)} {Math.round(chance*100)}%</span><span>Model estimate from the game state so far</span><span>{name(b)} {Math.round((1-chance)*100)}%</span></div></>}
      <svg viewBox="0 0 300 80" role="img" aria-label="Gold difference so far">
        <path d="M0 40H300" stroke="#71757d" strokeDasharray="3 4"/>
        <polyline points={f.path} fill="none" stroke="#dfe0e2" strokeWidth="2"/>
        {f.revealed.map((m,i)=><circle key={i} cx={m.gameClockSecond/Math.max(1,end)*300} cy="40" r="3" fill="#ffd36b"/>)}
      </svg>
      <input type="range" min={0} max={end} step={1} value={Math.floor(second)} aria-label="Game time"
        onChange={e=>{setPlaying(false);setSecond(Number(e.target.value))}}/>
      <p className="sr-only" aria-live="polite">{f.fresh?clock(f.fresh.gameClockSecond)+' '+f.fresh.reason:''}</p>
      <h3>Turning points so far ({f.revealed.length})</h3>
      <ol>{[...f.revealed].reverse().map((m,i)=><li key={m.type+m.gameClockSecond+i} className={m===f.fresh?'fresh':''}>
        <strong>{clock(m.gameClockSecond)}</strong> {m.reason} {onSeek&&<button onClick={()=>{setPlaying(false);onSeek(m)}}>Watch</button>}</li>)}</ol>
      {!f.revealed.length&&<p>No turning point yet. Press Play or skip ahead.</p>}
    </div>
    <div className="replay-controls">
      <button className="primary" onClick={()=>{if(second>=end)setSecond(0);setPlaying(p=>!p)}}>{playing?'Pause':second>=end?'Replay':'Play'}</button>
      <label>Speed <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{SPEEDS.map(s=><option key={s} value={s}>{s}×</option>)}</select></label>
      <button disabled={next===undefined} onClick={()=>next!==undefined&&setSecond(Math.max(0,next-15))}>Next turning point</button>
    </div>
  </dialog>;
}
