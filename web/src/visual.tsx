import React from 'react';
import {Shield,Flame,TrendingUp,Target,Swords,Crown,TrendingDown,Hexagon,Castle,RotateCcw,Flag,type LucideIcon} from 'lucide-react';

export const teamColors=['#2563EB','#D97706'];
export const momentStyles:Record<string,[string,LucideIcon]>={
  'gold-swing':['#1D4ED8',TrendingUp],
  objective:['#0F766E',Target],
  teamfight:['#B45309',Swords],
  ace:['#7E22CE',Crown],
  throw:['#BE123C',TrendingDown],
  inhibitor:['#4338CA',Hexagon],
  'base-push':['#475569',Castle],
  comeback:['#15803D',RotateCcw],
  'base-race':['#6B21A8',Flag]
};
export function SymbolBadge({type}:{type:string}){
  const [color,Icon]=momentStyles[type==='throw-comeback'?'throw':type]??momentStyles['base-race'];
  return <span aria-hidden="true" className="symbol-badge" style={{backgroundColor:color}}>
    <Icon size={17} strokeWidth={2.5}/>
    {type==='throw-comeback'&&<RotateCcw className="reversal" size={14} strokeWidth={2.75}/>}
  </span>;
}
export function TeamKey({blue,red}:{blue:string;red:string}){
  return <div className="map-key">
    <span><Shield aria-hidden size={19} fill={teamColors[0]}/>{blue} ●</span>
    <span><Flame aria-hidden size={19} fill={teamColors[1]}/>{red} ◆</span>
    <small title="Gold swings and team-only events have no single location, so the mini-map shows the nearest position snapshot.">Mini-maps show where the players were</small>
  </div>;
}

type XY={x:number;y:number};
// Reserve independent 44px buttons even for simultaneous events. Preserve the
// true chart anchor with a leader line when a badge has to move.
export function arrange(anchors:XY[],width:number,height:number){
  const used:XY[]=[];
  const axis=(v:number,limit:number)=>{
    const seq=[Math.max(23,Math.min(v,limit-23))];
    for(let n=23;n<=limit-23;n+=52)seq.push(n);
    return seq;
  };
  for(const a of anchors){
    const candidates=axis(a.x,width).flatMap(x=>axis(a.y,height).map(y=>({x,y})));
    const cost=(p:XY)=>1.4*(p.x-a.x)**2+(p.y-a.y)**2;
    const loc=candidates.sort((p,q)=>cost(p)-cost(q)).find(p=>
      used.every(b=>Math.abs(p.x-b.x)>=52||Math.abs(p.y-b.y)>=52));
    used.push(loc??candidates[0]);
  }
  return used;
}
