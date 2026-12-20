import {teamColors} from './visual.js';
import React from 'react';
import {projectMark,type Moment} from './model.js';

export function MiniMap({point,teams}:{point:Moment;teams:Record<string,string>}){
  const marks=(point.players??[]).flatMap(p=>{
    const loc=projectMark(p);
    if(!loc)return [];
    return [{...loc,name:p.name,team:teams[p.team]??p.team}];
  });
  const title=marks.length?point.mapSource+' · '+marks.map(p=>p.name+' ('+p.team+')').join(', '):'Positions unavailable';
  return <svg className="mini-map" viewBox="0 0 100 100" role="img" aria-label={title}>
    <title>{title}</title>
    <rect x="1" y="1" width="98" height="98" rx="10" fill="#1d1e20" stroke="#4a4d52"/>
    <path d="M7 8 Q27 25 39 44 T64 64 L94 92" fill="none" stroke="#474a4f" strokeWidth="8"/>
    <path d="M12 88 L11 22 Q12 11 22 11 L88 12 M12 88 L78 89 Q89 88 89 78 L88 12 M12 88 L88 12"
      fill="none" stroke="#688480" strokeWidth="3.7" strokeLinejoin="round"/>
    <path d="M20 33 L20 62 32 48 M67 52 L80 38 80 68 M33 20 L62 20 48 32 M39 80 L68 80 52 68" fill="#174440"/>
    <path d="M5 72 L28 95 H9 Q5 95 5 91Z M72 5 L95 28 V9 Q95 5 91 5Z" fill="#547471"/>
    <path d="M12 83 l5 5 -5 5 -5 -5Z M88 7 l5 5 -5 5 -5 -5Z" fill="#bfd0c9"/>
    {marks.map((m,i)=>{
      const names=Object.values(teams);
      const blue=m.team===(names.find(n=>['Cloud9 Kia','Blue Demo'].includes(n))??names[0]);
      return <g key={i} transform={'translate('+m.x+' '+m.y+')'} stroke="#fff" strokeWidth="1.4" fill={teamColors[blue?0:1]}>
        <title>{m.name} · {m.team}</title>
        {blue?<circle r="4.3"/>:<path d="M0 -5 L5 0 0 5 -5 0Z"/>}
      </g>;
    })}
    {point.mapSource==='credited team snapshot'&&<g><rect x="18" y="40" width="64" height="19" rx="4" fill="#141516"/><text x="50" y="54" fontSize="12" textAnchor="middle" fill="#fff">Team</text></g>}
    {!marks.length&&<text x="50" y="55" fontSize="12" textAnchor="middle" fill="white">No data</text>}
  </svg>;
}
