import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ORDER} from '../../src/draftModel.js';
import {roles} from '../../src/roles.js';
import scores from '../../src/draftScores.json' with {type:'json'};
import {assignRoles,banImpact,foeOf,history,ideas,latestSeries,lockedIn,ourChance,predictability,seriesShift,turn,
  type LabGame,type SeriesDraft} from './draftLab.js';
import {draftPlanText} from './draftPlan.js';
import {broadcast,percentage,type Jump} from './scouting.js';
import type {ScoutGame} from '../../src/scout.js';
import type {Vod} from './model.js';
import type {Anchors} from './playlist.js';
import {clock} from './playlist.js';
import './scout.css';
import './draft.css';

type Props={games:LabGame[];vods:Vod[];anchors:Anchors;pick?:(x:Jump)=>void;credit?:{source:string;licence:string;licenceUrl:string;sourceUrl:string}};
const save='tp.draft.v1',today=()=>new Date().toISOString();
const home=(teams:string[])=>teams.find(t=>/^Cloud9/.test(t))??teams[0];
const games=(n:number)=>n+(n===1?' game':' games');

function start(us:string,them:string):SeriesDraft{return {us,them,date:today(),done:[],first:us,blue:us,steps:[]}}
function restore(teams:string[]):SeriesDraft|null{
  try{
    const d=JSON.parse(localStorage.getItem(save)??'null') as SeriesDraft|null;
    const ok=d&&teams.includes(d.us)&&teams.includes(d.them)&&d.us!==d.them&&Array.isArray(d.done)&&d.done.length<5&&
      Array.isArray(d.steps)&&d.steps.length<=20&&[...d.done.flat(),...d.steps].every(s=>typeof s.champion==='string');
    return ok?{...d,date:today()}:null;
  }catch{return null}
}

export function Draft({games:all,vods,anchors,pick,credit}:Props){
  const teams=useMemo(()=>[...new Set(all.flatMap(g=>g.teams))].sort(),[all]);
  const h=useMemo(()=>history(all),[all]);
  const champions=useMemo(()=>h.names().sort((a,b)=>a.localeCompare(b)),[h]);
  const [d,setD]=useState<SeriesDraft>(()=>{
    const us=home(teams),recent=[...all].filter(g=>g.teams.includes(us)).sort((a,b)=>b.date.localeCompare(a.date))[0];
    return restore(teams)??start(us,recent?foeOf(recent,us):teams.find(t=>t!==us)??us);
  });
  const [copyStatus,setCopyStatus]=useState<'copied'|'failed'|null>(null);
  const copyTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>{try{localStorage.setItem(save,JSON.stringify(d))}catch{/* Session only */}},[d]);
  useEffect(()=>()=>{if(copyTimer.current!==undefined)clearTimeout(copyTimer.current)},[]);
  const [query,setQuery]=useState(''),[problem,setProblem]=useState('');
  const input=useRef<HTMLInputElement>(null);
  const now=turn(d),locked=useMemo(()=>lockedIn(d),[d]);
  const used=new Set([...locked,...d.steps.map(s=>s.champion)]);
  const list=useMemo(()=>ideas(h,all,d,now?.team===d.us?3:5),[h,all,d]);
  const chance=ourChance(h,d);
  const matches=query?champions.filter(c=>!used.has(c)&&c.toLowerCase().replace(/[^a-z]/g,'').includes(query.toLowerCase().replace(/[^a-z]/g,''))):[];
  function add(champion:string){
    if(!now)return;
    if(used.has(champion)){setProblem(champion+(locked.has(champion)?' was played earlier in this series, so it is locked.':' is already taken in this draft.'));return}
    setD({...d,steps:[...d.steps,{type:now.type,team:now.team,champion}]});setQuery('');setProblem('');
  }
  function submit(e:React.FormEvent){
    e.preventDefault();
    const exact=matches.find(c=>c.toLowerCase()===query.toLowerCase())??matches[0];
    if(exact)add(exact);
    else setProblem(query?'No open champion matches “'+query+'”.':'Type a champion name first.');
    input.current?.focus();
  }
  function change(next:Partial<SeriesDraft>){setD({...start(d.us,d.them),...next});setProblem('')}
  async function copyPlan(){
    try{
      await navigator.clipboard.writeText(draftPlanText(d));
      if(copyTimer.current!==undefined)clearTimeout(copyTimer.current);
      setCopyStatus('copied');
      copyTimer.current=setTimeout(()=>{setCopyStatus(null);copyTimer.current=undefined},2000);
    }catch{
      if(copyTimer.current!==undefined)clearTimeout(copyTimer.current);
      copyTimer.current=undefined;
      setCopyStatus('failed');
    }
  }
  function nextGame(){
    // The loser usually chooses; keep the current order and let the coach change it.
    setD({...d,done:[...d.done,d.steps],steps:[]});
  }
  const last=useMemo(()=>latestSeries(all,d.us,d.them),[all,d.us,d.them]);
  const watch=(g:LabGame)=>{
    const best=g.events?.filter(e=>e.team===about).sort((a,b)=>b.score-a.score)[0];
    const at=best?.at??0;
    const url=g.vod?'https://www.youtube.com/watch?v='+g.vod.video+'&t='+g.vod.start+'s':
      g.events?broadcast({game:g as unknown as ScoutGame,at,type:''},vods,anchors):undefined;
    const label=g.date.slice(0,10)+' vs '+foeOf(g,about)+' · G'+g.gameNumber;
    return <span key={g.seriesId+g.gameNumber} className="proof">
      {pick&&g.events&&<button onClick={()=>pick({game:g,fact:{type:best?.type??'Game review',at}})}>{label}{best?' · '+clock(at):''}</button>}
      {url&&<a href={url} target="_blank" rel="noreferrer">{pick&&g.events?'VOD ↗':label+' ↗'}</a>}
      {!url&&!(pick&&g.events)&&<small>{label}</small>}
    </span>;
  };
  const ourTurn=now?.team===d.us;
  const about=now?(now.type==='ban'?(ourTurn?d.them:d.us):now.team):d.them;
  const heading=!now?'Draft complete':ourTurn?(now.type==='ban'?'Ban ideas for '+d.us:'Pick ideas for '+d.us):'What '+d.them+' usually '+(now.type==='ban'?'ban':'pick')+' here';
  const side=(team:string)=>{
    const first=d.first===team,slots=ORDER.map((o,i)=>({...o,i})).filter(o=>o.first===first);
    const picks=d.steps.filter(s=>s.type==='pick'&&s.team===team).map(s=>s.champion),place=assignRoles(h,picks);
    const cell=(o:typeof slots[number])=>{
      const step=d.steps[o.i];
      return <li key={o.i} className={(o.i===d.steps.length?'now ':'')+(step?'set':'')}><small>{o.i+1}</small>{step?.champion??(o.i===d.steps.length?'Now':'—')}</li>;
    };
    return <section className={'board-side'+(team===d.us?' ours':'')} aria-label={team+' draft'}>
      <h3>{team}<small>{d.blue===team?'Blue side':'Red side'} · {first?'first selection':'second selection'}</small></h3>
      <h4>Bans</h4><ol className="slots bans">{slots.filter(o=>o.type==='ban').map(cell)}</ol>
      <h4>Picks</h4><ol className="slots">{slots.filter(o=>o.type==='pick').map(cell)}</ol>
      <p className="role-line">{roles.map(r=><span key={r}><small>{r}</small>{place[r]??'open'}</span>)}</p>
    </section>;
  };
  const shift=useMemo(()=>seriesShift(all,d.them),[all,d.them]);
  const poolOf=useMemo(()=>{
    const n=new Map<string,number>();
    for(const g of all)for(const s of g.steps)if(s.type==='pick'&&s.team===d.them)n.set(s.champion,(n.get(s.champion)??0)+1);
    return [...n].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([c])=>c);
  },[all,d.them]);
  const [target,setTarget]=useState('');
  const banned=poolOf.includes(target)?target:shift.rows[0].picks[0]?.name??poolOf[0]??'';
  const impact=useMemo(()=>banned?banImpact(all,d.them,banned):null,[all,d.them,banned]);
  const [read,setRead]=useState<{team:string;r:ReturnType<typeof predictability>}|null>(null);
  const self=useMemo(()=>seriesShift(all,d.us),[all,d.us]);
  useEffect(()=>{
    // About half a second of work, so let the page paint first.
    const t=setTimeout(()=>setRead({team:d.us,r:predictability(all,d.us)}),50);
    return ()=>clearTimeout(t);
  },[all,d.us]);
  const teamPicker=(label:string,value:string,other:string,set:(t:string)=>void)=><label className="team-pick"><span>{label}</span>
    <select value={value} onChange={e=>set(e.target.value)}>{teams.filter(t=>t!==other).map(t=><option key={t}>{t}</option>)}</select></label>;
  const range=(r:[number,number]|null)=>r?r[0]+'–'+r[1]+'%':'—';
  const move=(m:typeof shift.more[number])=><li key={m.type+m.name}><b>{m.type==='pick'?'Pick':'Ban'} {m.name}</b>
    <span>{m.early} of {m.earlyGames} in game 1 → {m.late} of {m.lateGames} in games 3–5</span></li>;
  const table=(s:typeof shift,name:string)=><div className="table-scroll"><table className="shift" aria-label={name+' by game of the series'}>
    <thead><tr><th scope="col">Game</th><th scope="col">Record</th><th scope="col">Picked most</th><th scope="col">Banned most</th><th scope="col">Comfort picks</th></tr></thead>
    <tbody>{s.rows.map(r=><tr key={r.game}><th scope="row">G{r.game}{r.games>0&&r.games<8&&<small>small sample</small>}</th>
      <td>{r.games?r.wins+'–'+(r.games-r.wins):'—'}</td>
      <td>{r.picks.map(x=><span key={x.name} className="tally">{x.name} <small>{x.count}/{x.total}</small></span>)}</td>
      <td>{r.bans.map(x=><span key={x.name} className="tally">{x.name} <small>{x.count}/{x.total}</small></span>)}</td>
      <td>{r.comfort===null?'—':r.comfort+'%'}</td></tr>)}</tbody></table></div>;

  return <section className="patterns scout-page draft-page">
    <header className="scout-head">
      <div><div className="kicker">Fearless Draft · Game {d.done.length+1} of 5 · {locked.size} champions locked</div>
        <h2 className="team-name">Draft room</h2></div>
      <div className="filters">
        {teamPicker('Our team',d.us,d.them,t=>setD(start(t,d.them)))}
        {teamPicker('Opponent',d.them,d.us,t=>setD(start(d.us,t)))}
      </div>
    </header>

    <div className="draft-tools">
      <label><span>First selection</span><select value={d.first} disabled={d.steps.length>0} onChange={e=>setD({...d,first:e.target.value})}><option>{d.us}</option><option>{d.them}</option></select></label>
      <label><span>Blue side</span><select value={d.blue} onChange={e=>setD({...d,blue:e.target.value})}><option>{d.us}</option><option>{d.them}</option></select></label>
      <button disabled={!d.steps.length} onClick={()=>setD({...d,steps:d.steps.slice(0,-1)})}>Undo step</button>
      <button disabled={d.steps.length<20||d.done.length>=4} onClick={nextGame}>Lock picks, go to game {Math.min(5,d.done.length+2)}</button>
      {last.length>1&&<button onClick={()=>change({date:today(),done:last.slice(0,Math.min(4,last.length-1)).map(g=>g.steps),
        first:last.at(-1)!.steps[0]?.team??d.us,blue:last.at(-1)!.teams.find(t=>last.at(-1)!.sides[t]==='blue')??d.us})}>Load our last series ({last[0].date.slice(0,10)})</button>}
      <button onClick={()=>change({})}>New series</button>
      <button onClick={copyPlan}>{copyStatus==='copied'?'Copied':'Copy plan'}</button>
    </div>
    {copyStatus==='failed'&&<div className="draft-copy-fallback">
      <p role="status">Copy failed. Select the text instead.</p>
      <textarea aria-label="Draft plan text" readOnly rows={Math.min(10,d.done.length+5)} value={draftPlanText(d)} onFocus={e=>e.currentTarget.select()}/>
    </div>}

    <div className="draft-board">
      {side(d.us)}
      <section className="ideas" aria-labelledby="ideas-heading">
        <div className="chance" role="img" aria-label={d.us+' win chance '+Math.round(chance*100)+'%'}>
          <div><b>{Math.round(chance*100)}%</b><span>{d.us}</span></div>
          <div className="bar"><i style={{width:chance*100+'%'}}/></div>
          <div><b>{100-Math.round(chance*100)}%</b><span>{d.them}</span></div>
        </div>
        <p className="scout-note">Win chance from recent results, side and the picks so far. Mostly team form: right in {Math.round(scores.win.model.accuracy*100)}% of {scores.win.model.games} test games.</p>
        <h3 id="ideas-heading" aria-live="polite">{now?'Step '+(now.index+1)+' of 20 · ':''}{heading}</h3>
        {now&&<form className="champion-form" onSubmit={submit}>
          <input ref={input} aria-label={'Champion to '+now.type+' for '+now.team} placeholder={(now.type==='ban'?'Ban':'Pick')+' for '+now.team+'…'} value={query}
            onChange={e=>{setQuery(e.target.value);setProblem('')}} autoComplete="off"/>
          <button type="submit">{now.type==='ban'?'Ban':'Pick'}</button>
          {matches.length>0&&<div className="matches">{matches.slice(0,8).map(c=><button type="button" key={c} onClick={()=>{add(c);input.current?.focus()}}>{c}</button>)}</div>}
        </form>}
        {problem&&<p className="draft-problem" role="alert">{problem}</p>}
        {!now&&<p>All 20 steps are in. Lock the picks to plan the next game with a smaller pool.</p>}
        <ol className="idea-list">{list.map(x=><li key={x.champion}>
          <div className="idea-head"><strong>{x.champion}</strong><span>{Math.round(x.chance*100)||'<1'}% {ourTurn&&now!.type==='ban'?'likely next pick':'likely'}</span>
            <button onClick={()=>add(x.champion)} aria-label={(now!.type==='ban'?'Ban ':'Pick ')+x.champion}>{now!.type==='ban'?'Ban':'Pick'}</button></div>
          <p>{x.played?about+' played it in '+x.picked+' of '+games(x.free)+' where it was open, and won '+x.wins+' of '+x.played+'.':'No recorded '+about+' games. Suggested from the league’s recent drafts.'}
            {now!.type==='pick'&&' Win chance with it: '+Math.round(x.after*100)+'%.'}</p>
          {x.examples.length>0&&<div className="proofs">{x.examples.map(watch)}</div>}
        </li>)}</ol>
        <p className="scout-note">Tested on {scores.testGames} drafts the model had not seen: the real step was among its first three guesses {Math.round(scores.next.all.top3*100)}% of the time. A plain popularity list managed {Math.round(scores.next.metaBaseline.top3*100)}%.</p>
      </section>
      {side(d.them)}
    </div>
    {locked.size>0&&<details className="pool-more"><summary>{locked.size} champions locked from earlier games</summary>
      {d.done.map((steps,i)=><p key={i}>Game {i+1}: {steps.filter(s=>s.type==='pick').map(s=>s.champion).join(', ')}</p>)}</details>}

    <section aria-labelledby="shift-heading">
      <div className="section-head"><h2 id="shift-heading">How {d.them} change through a series</h2><p>Every pick locks a champion for both teams</p></div>
      {table(shift,d.them)}
      <p className="scout-note">Comfort picks: share of picks from their ten most played champions ({shift.comfort.slice(0,5).join(', ')}…).</p>
      {shift.more.length+shift.less.length>0&&<div className="two-col">
        <div><h3>More often in games 3–5</h3><ul className="moves">{shift.more.map(move)}</ul></div>
        <div><h3>Less often in games 3–5</h3><ul className="moves">{shift.less.map(move)}</ul></div></div>}
    </section>

    {impact&&<section aria-labelledby="ban-heading">
      <div className="section-head"><h2 id="ban-heading">What if we ban it?</h2>
        <label className="team-pick"><span>Champion</span><select value={banned} onChange={e=>setTarget(e.target.value)}>{poolOf.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <p>{d.them} pick {banned} in {impact.pickedWhenFree} of {impact.free} games where it is open ({percentage(impact.pickedWhenFree,impact.free)}).
        {impact.instead.length>0&&' When it is banned, their '+impact.role!.toLowerCase()+' most often plays '+impact.instead.map(x=>x.name+' ('+x.count+')').join(', ')+'.'}</p>
      <div className="table-scroll"><table className="shift" aria-label={'Results with and without '+banned}>
        <thead><tr><th scope="col">{d.them}</th><th scope="col">This game</th><th scope="col">95% range</th><th scope="col">Next game</th><th scope="col">95% range</th></tr></thead>
        <tbody>{([['Played '+banned,impact.played],['Had it banned',impact.banned]] as const).map(([name,r])=><tr key={name}><th scope="row">{name}</th>
          <td>{r.games?'Won '+r.wins+' of '+r.games+' ('+percentage(r.wins,r.games)+')':'—'}</td><td>{range(r.range)}</td>
          <td>{r.nextGames?'Won '+r.nextWins+' of '+r.nextGames+' ('+percentage(r.nextWins,r.nextGames)+')':'—'}</td><td>{range(r.nextRange)}</td></tr>)}</tbody></table></div>
      <p className="scout-note" role="status">{impact.clear?'The two ranges do not overlap, so the difference is unlikely to be chance alone.':'The ranges overlap, so these games do not prove that the ban changes their results. Use it as a hint.'} Teams also ban what they fear, so this is a link, not a cause.</p>
      {impact.examples.length>0&&<div className="proofs">{impact.examples.map(g=>watchFor(g))}</div>}
    </section>}

    <section aria-labelledby="self-heading">
      <div className="section-head"><h2 id="self-heading">What opponents can read about {d.us}</h2><p>The same analysis, turned on ourselves</p></div>
      {read?.team===d.us?(read.r.total?<div className="self-grid">
        <div><div className="big">{percentage(read.r.hits,read.r.total)}</div><p>of our last {read.r.total} picks and bans were in the model’s first three guesses. All teams together: {Math.round(scores.next.all.top3*100)}%.</p></div>
        <div><h3>Easiest to guess</h3><ul className="moves">{read.r.top.map(x=><li key={x.type+x.name}><b>{x.type==='pick'?'Pick':'Ban'} {x.name}</b><span>guessed {x.count} times in {games(read.r.games)}</span></li>)}</ul></div>
      </div>:<p className="scout-note">Not enough earlier drafts to test this team.</p>):<p role="status">Reading our own drafts…</p>}
      <details className="pool-more"><summary>Our draft through a series</summary>{table(self,d.us)}</details>
    </section>
    <p className="scout-note credit">{credit?<>Real 2026 LCS and LEC drafts from <a href={credit.sourceUrl} target="_blank" rel="noreferrer">{credit.source}</a>, <a href={credit.licenceUrl} target="_blank" rel="noreferrer">{credit.licence}</a>. Links open the broadcast near the start of the game.</>:
      <>{all.length} drafts from the local GRID index. Pick order, bans and roles as recorded in the feed.</>}</p>
  </section>;

  function watchFor(g:LabGame){
    const url=g.vod?'https://www.youtube.com/watch?v='+g.vod.video+'&t='+g.vod.start+'s':
      g.events?broadcast({game:g as unknown as ScoutGame,at:0,type:''},vods,anchors):undefined;
    const label=g.date.slice(0,10)+' vs '+foeOf(g,d.them)+' · G'+g.gameNumber+' · '+(g.winner===d.them?'won':'lost');
    return <span key={g.seriesId+g.gameNumber} className="proof">
      {pick&&g.events&&<button onClick={()=>pick({game:g,fact:{type:'Game review',at:0}})}>{label}</button>}
      {url?<a href={url} target="_blank" rel="noreferrer">{pick&&g.events?'VOD ↗':label+' ↗'}</a>:!(pick&&g.events)&&<small>{label}</small>}
    </span>;
  }
}
