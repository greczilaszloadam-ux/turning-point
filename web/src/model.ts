import type {Mark} from '../../src/types.js';
import {goldCurve} from '../../src/gold.js';
import {toVodSecond} from '../../src/vod-sync.js';
export interface GoldSample { second:number; teams:Record<string,number>; difference:number }
export interface Game { teamNames?:Record<string,string>;gameId:string;gameNumber:number;durationSeconds:number;winner?:string;gold:GoldSample[];kills:unknown[];objectives:unknown[];pauses:Array<{second:number;resumed:boolean;occurredAt?:string}> }
export interface Timeline { seriesId:string;games:Game[] }
export interface Moment { whatIf?:import("../../src/whatif.js").WhatIfNote; detail?:import("../../src/detect.js").ScoreDetail; gameNumber:number;gameClockSecond:number;type:string;team?:string;goldBefore:number;goldAfter:number;score:number;reason:string;players?:Mark[];mapSource?:string }
export interface Vod { seriesId:string;date:string;opponent:string;tournament:string;gameNumber:number;youtubeUrl:string;gameStartVideoSecond:number|null;confidence:string;offsetConfidence:string }
export interface ChartPoint { x:number;y:number;second:number;difference:number }
export function chartPoints(game:Game,width=720,height=300):ChartPoint[]{if(!game.gold.length)return[];const samples=goldCurve(game.gold);const maxTime=Math.max(game.durationSeconds,samples.at(-1)?.second??0,1);const maxAbs=Math.max(1000,...samples.map(s=>Math.abs(s.difference)));const pad=24;return samples.map(s=>({second:s.second,difference:s.difference,x:pad+(s.second/maxTime)*(width-pad*2),y:pad+((maxAbs-s.difference)/(maxAbs*2))*(height-pad*2)}))}
export function matchingVod(vods:Vod[],seriesId:string,gameNumber:number):Vod|undefined{return vods.find(v=>v.seriesId===seriesId&&v.gameNumber===gameNumber)}
export function momentOffset<T extends Pick<Moment,'gameClockSecond'>>(moment:T, anchor:number, pauses:Game['pauses']) {
  // A negative target means the game started before the recording (TD-99 #18): never seek before 0.
  return Math.max(0, toVodSecond(moment.gameClockSecond, anchor, pauses));
}

export function syncAnchor(video:number, clock:number, pauses: Game['pauses']) {
  const anchor = video - toVodSecond(clock, 0, pauses);
  if (!Number.isFinite(anchor) || clock < 0 || anchor < 0) return null;
  return anchor;
}
export function orderMoments(points:Moment[],impact:boolean) {
  return [...points].sort((a,b)=>impact ? b.score-a.score || a.gameClockSecond-b.gameClockSecond :
    a.gameClockSecond-b.gameClockSecond || b.score-a.score);
}
// GRID map bounds on Summoner's Rift. SVG has a downward Y axis.
export function projectMark(p:Mark){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>15000||p.y< -300||p.y>14700)return null;
  return {x:5+p.x*90/15000,y:95-(p.y+300)*90/15000};
}
