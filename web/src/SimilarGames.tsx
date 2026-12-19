import React from 'react';
import type {WhatIfNote} from '../../src/whatif.js';
import {clock} from './playlist.js';

export function SimilarGames({note}:{note?:WhatIfNote}){
  if(!note?.total)return null;
  const {won,total,winRate,examples}=note;
  return <section>
    <h3>What if?</h3>
    In {total} similar {total===1?'situation':'situations'} from other games, this side won <strong>{won} ({Math.round(winRate*100)}%)</strong>.
    <small>Compared one minute after the moment. These are past results.</small>
    {examples.slice(0,3).map((x,i)=><div className="similar-game" key={i}>
      <strong>{x.teamName||'Unnamed team'} · {x.won?'Won':'Lost'}</strong>
      <small>Series {x.seriesId} · Game {x.gameNumber} · {clock(x.second)}</small>
    </div>)}
  </section>;
}
