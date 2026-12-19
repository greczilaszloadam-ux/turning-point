import React,{useLayoutEffect,useRef,useState} from 'react';
import {chartPoints,type Game,type Moment} from './model.js';
import {clock} from './playlist.js';
import {arrange,SymbolBadge,teamColors} from './visual.js';

type Props={inspect?:number;game:Game;moments:Moment[];teams:Record<string,string>;selected:Moment|null;onPick:(p:Moment)=>void};
export function Chart({inspect,game,moments,teams,selected,onPick}:Props){
  const box=useRef<HTMLDivElement>(null);
  const [width,resize]=useState(640);
  const height=Math.max(238,Math.min(355,Math.round(width*.37)));
  const points=chartPoints(game,width,height);
  useLayoutEffect(()=>{
    const node=box.current;
    if(!node)return;
    const measure=()=>resize(Math.floor(node.clientWidth));
    const observer=new ResizeObserver(measure);
    measure();observer.observe(node);
    return ()=>observer.disconnect();
  },[game]);
  if(points.length<2)return <div className="empty">No net-worth samples for this game.</div>;
  const [first,second]=Object.keys(game.gold[0].teams).map(id=>teams[id]??id);
  const firstIsBlue=!['Cloud9 Kia','Blue Demo'].includes(second);
  const zero=height/2;
  const line=points.map(({x,y},i)=>(i?'L':'M')+x+' '+y).join(' ');
  const path=line+' L'+points.at(-1)!.x+' '+zero+' L'+points[0].x+' '+zero+' Z';
  const limit=Math.max(1000,...points.map(p=>Math.abs(p.difference)));
  const anchors=moments.map(m=>{
    const distance=(s:number)=>Math.abs(s-m.gameClockSecond);
    const p=points.reduce((best,c)=>distance(c.second)<distance(best.second)?c:best);
    return {x:24+(width-48)*m.gameClockSecond/Math.max(1,game.durationSeconds,points.at(-1)!.second),y:p.y};
  });
  const slots=arrange(anchors,width,height);
  return <div className="chart-wrap">
    <div className="chart-legend"><span>▲ {first} ahead · ▼ {second} ahead</span><span title="The curve is smoothed over 3 samples to hide data noise.">Scale ±{limit.toLocaleString()} gold</span></div>
    <div ref={box} className="plot" style={{height}}>
      <svg width={width} height={height} role="img" aria-label={'Gold difference. Positive for '+first+', negative for '+second}>
        <defs><linearGradient id="sides" x1="0" x2="0" y1="0" y2={height} gradientUnits="userSpaceOnUse">
          <stop offset="50%" stopColor={teamColors[firstIsBlue?0:1]}/>
          <stop offset="50%" stopColor={teamColors[firstIsBlue?1:0]}/>
        </linearGradient></defs>
        <path d={path} fill="url(#sides)" opacity=".37"/>
        <path className="zero-line" d={'M24 '+zero+' H'+(width-24)}/>
        <path className="gold-line" d={line}/>
        {inspect!=null&&<path d={'M'+(24+inspect*(width-48)/Math.max(1,game.durationSeconds,points.at(-1)!.second))+' 0 V'+height} stroke="#ffdf8a" strokeDasharray="5 3" strokeWidth="2"/>}
        {anchors.map((a,i)=><g key={i}>
          <line x1={a.x} y1={a.y} x2={slots[i].x} y2={slots[i].y} stroke="#e0edf8" strokeWidth="1.5"/>
          <circle cx={a.x} cy={a.y} r="3" fill="white"/>
        </g>)}
      </svg>
      {moments.map((m,i)=>{
        const title=clock(m.gameClockSecond)+' · '+m.type.replaceAll('-',' ')+' · '+m.reason;
        return <button className="plot-mark" key={m.type+i} aria-label={title} title={title}
          style={{left:slots[i].x-22,top:slots[i].y-22}} aria-pressed={selected===m} onClick={()=>onPick(m)}>
          <SymbolBadge type={m.type}/>
        </button>;
      })}
    </div>
    <div className="chart-axis"><span>00:00</span><span>{clock(Math.floor(game.durationSeconds/2))}</span><span>{clock(game.durationSeconds)}</span></div>
  </div>;
}
