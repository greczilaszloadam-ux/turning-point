import {SimilarGames} from './SimilarGames.js';
import React from 'react';
import {MiniMap} from './MiniMap.js';
import {explain} from './explain.js';
import {present} from '../../src/presence.js';
import type {GameTimeline} from '../../src/types.js';
import type {Game,Moment} from './model.js';
import './explain.css';

// The demo also runs in checkouts that predate the optional trained model.
type Probability={winSwing:(weights:unknown,g:Game,t:number,team:string)=>{before:number;after:number}|undefined};
const [engine]=Object.values(import.meta.glob<Probability>('../../src/winprob.ts',{eager:true}));
const [weights]=Object.values(import.meta.glob('../../src/winprob-model.json',{eager:true,import:'default'}));
const signed=(n:number)=>(n>0?'+':'')+n.toLocaleString('en-US');
const time=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
export function Explanation({point:p,game,teams,expanded}:{point:Moment;game:Game;teams:Record<string,string>;expanded?:boolean}){
  const d=explain(p,game);
  const nearby=present(game as unknown as GameTimeline,p as Parameters<typeof present>[1]);
  const side=Object.keys(game.gold[0]?.teams??{})[0];
  const perspective=p.team??side;
  const chance=engine&&weights&&perspective?engine.winSwing(weights,game,p.gameClockSecond,perspective):undefined;
  const span=d.gold.length>1?signed(d.gold[0].difference)+' → '+signed(d.gold.at(-1)!.difference):'No gold samples';
  return <details className="explanation" open={expanded}>
    <summary>Why this moment?<span title="Impact score: higher means a bigger swing in the game. It decides the order in By impact.">impact {d.score}</span></summary>
    <div className="evidence-body">
      <dl>
        <dt>Rule fired</dt><dd>{d.rule} · {p.reason}</dd>
        <dt>Threshold</dt><dd>{d.threshold}</dd>
        <dt>Score</dt><dd>{d.formula} = <strong>{d.score} pts</strong></dd>
      </dl>
      <div className="participants">
        <MiniMap point={p} teams={teams}/>
        <div><strong>{d.snapshot?'Players on the map':'Players involved'}</strong>
        <div>{d.players.join(', ')||'No named players recorded.'}</div>
        {d.snapshot&&<small>Team snapshot · Individual credit unavailable</small>}
        {nearby.length>0&&<div className="nearby"><strong>Players nearby</strong> <small title="Players within about 2,000 map units of the kill or objective">(within ~2,000 units)</small>
          <div>{nearby.map(n=>n.name+' ('+n.team+')').join(', ')}</div></div>}</div>
      </div>
      <h3>Gold before / after</h3>
      <div>{teams[side]??'First team'} lead · {span}</div>
      {d.gold.length>1&&<>
      <svg viewBox="0 0 300 88" role="img" aria-label={'Gold difference from '+time(d.start)+' to '+time(d.end)+' · '+span}>
        <path d="M6 44H294" stroke="#71757d" strokeDasharray="3 4"/>
        <path d={'M'+d.marker+' 2V86'} stroke="white" strokeDasharray="3 3"/>
        <polyline points={d.line} fill="none" stroke="#dfe0e2" strokeWidth="2.5"/>
      </svg>
      <div className="chart-axis"><span>{time(d.start)}</span><span>Moment {time(p.gameClockSecond)}</span><span>{time(d.end)}</span></div></>}
      <h3>Win chance before / after</h3>
      {chance&&Number.isFinite(chance.before+chance.after)?
        <div>{teams[perspective]} · {(chance.before*100).toFixed(1)}% → {(chance.after*100).toFixed(1)}% <small>Estimate · −5s to +60s, within game limits</small></div>
        :<div>{weights?'Model unavailable for this game.':'Not in the hosted demo: this model was fitted on GRID match data, which may not leave the local app.'}</div>}
      <SimilarGames note={p.whatIf}/>
    </div>
  </details>;
}
