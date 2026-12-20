import React from 'react';
import type {ScoutGame} from '../../src/scout.js';
import {lineup} from './scouting.js';

/** TD-95: patch and draft for the selected game, from the local GRID metadata (npm run scout). */
export function GameContext({scout}:{scout?:ScoutGame}){
  if(!scout)return null;
  const teams=scout.teams??Object.keys(scout.draft??{});
  const draft=teams.map(team=>({team,champions:lineup(scout,team)})).filter(row=>row.champions.length);
  if(!scout.patch&&!draft.length)return null; // e.g. the synthetic demo has neither
  return <section className="game-context" aria-label="Game context">
    {scout.patch?<span className="pill patch-chip" title="Game patch from the match metadata">Patch {scout.patch}</span>
      :<span className="pill patch-chip">Patch unknown</span>}
    {draft.length?<div className="game-lineups" role="group" aria-label={scout.gameNumber?'Game '+scout.gameNumber+' champions':'Champions'}>
      {draft.map(({team,champions})=><div key={team} className="draft">
        <strong>{team}{scout.sides?.[team]?' · '+scout.sides[team]:''}</strong> {champions.join(', ')}
      </div>)}
    </div>
      :<span className="draft">No draft recorded for this game.</span>}
  </section>;
}
