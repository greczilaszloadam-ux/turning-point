import React from 'react';
import type {ScoutGame} from '../../src/scout.js';

/** TD-95: patch and draft for the selected game, from the local GRID metadata (npm run scout). */
export function GameContext({scout}:{scout?:ScoutGame}){
  if(!scout)return null;
  const draft=Object.entries(scout.draft??{});
  if(!scout.patch&&!draft.length)return null; // e.g. the synthetic demo has neither
  return <div className="game-context" aria-label="Game context">
    {scout.patch?<span className="pill patch-chip" title="Game patch from the match metadata">Patch {scout.patch}</span>
      :<span className="pill patch-chip">Patch unknown</span>}
    {draft.length?draft.map(([team,champions])=><span key={team} className="draft">
      <strong>{team}{scout.sides?.[team]?' · '+scout.sides[team]:''}</strong> {champions.join(', ')}</span>)
      :<span className="draft">No draft recorded for this game.</span>}
  </div>;
}
