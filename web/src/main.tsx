import {Guide} from './Guide.js';
import {commandFor,editingField,shouldTour,tourKey} from './shortcuts.js';
import type {ReviewHandle} from './ReviewPanel.js';
import {Film} from './Film.js';
import {anchorKey,type Anchors} from './playlist.js';
import {Explanation} from './Explanation.js';
import {MiniMap} from './MiniMap.js';
import {Patterns} from './Patterns.js';
import type {Example,Match} from '../../src/patterns.js';
import {Review} from './ReviewPanel.js';
import React,{useEffect,useMemo,useRef,useState}from'react';import{createRoot}from'react-dom/client';import{orderMoments,syncAnchor,chartPoints,matchingVod,momentOffset,type Game,type Moment,type Timeline,type Vod}from'./model.js';import'./style.css';
const demo=import.meta.env.MODE==='demo';
if(demo)document.title='Turning Point · SYNTHETIC demo';
const colors:Record<string,string>={'gold-swing':'#22c7a6','throw-comeback':'#ff657a',objective:'#a68bff',teamfight:'#ffb547',ace:'#ff657a',inhibitor:'#77adff','base-push':'#e488ff','base-race':'#f47ee7'};
const fmt=(n:number)=>`${n<0?'−':'+'}${Math.abs(Math.round(n)).toLocaleString()}`;const clock=(s:number)=>`${s>=3600?Math.floor(s/3600)+':':''}${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function Chart({game,moments,teams,onPick}:{game:Game;moments:Moment[];teams:Record<string,string>;onPick:(m:Moment)=>void}){const points=chartPoints(game);if(points.length<2)return <div className="empty">No net-worth samples for this game.</div>;const d=points.map((p,i)=>`${i?'L':'M'} ${p.x} ${p.y}`).join(' ');const zero=150;const limit=Math.max(1000,...points.map(p=>Math.abs(p.difference)));return <div className="chart-wrap"><div className="chart-legend"><span><i className="legend-line"/>Median of 3 · {teams[Object.keys(game.gold[0]!.teams)[0]!]??'Team 1'} vs {teams[Object.keys(game.gold[0]!.teams)[1]!]??'Team 2'}</span><span>±{limit.toLocaleString()} gold</span></div><svg className="chart" viewBox="0 0 720 300" role="img" aria-label="Gold difference over game time"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#56a8ff" stopOpacity=".23"/><stop offset="1" stopColor="#56a8ff" stopOpacity="0"/></linearGradient></defs><path className="zero-line" d={`M24 ${zero} H696`}/><path d={`${d} L ${points.at(-1)!.x} 150 L ${points[0]!.x} 150 Z`} fill="url(#area)"/><path className="gold-line" d={d}/>{points.filter((_,i)=>i===0||i===points.length-1||i%Math.max(1,Math.floor(points.length/40))===0).map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="2.3" className="sample-dot"/>)}{moments.map((m,i)=>{const p=points.reduce((best,c)=>Math.abs(c.second-m.gameClockSecond)<Math.abs(best.second-m.gameClockSecond)?c:best,points[0]!);return <g key={`${m.type}-${m.gameClockSecond}-${i}`} role="button" tabIndex={0} onClick={()=>onPick(m)} onKeyDown={e=>e.key==='Enter'&&onPick(m)}><circle cx={p.x} cy={p.y} r="7" fill={colors[m.type]??'#fff'} className="moment-dot"><title>{m.type} · {clock(m.gameClockSecond)}</title></circle></g>})}</svg><div className="chart-axis"><span>0:00</span><span>{clock(game.durationSeconds/2)}</span><span>{clock(game.durationSeconds)}</span></div></div>}
function App(){const[vods,setVods]=useState<Vod[]>([]),[seriesId,setSeriesId]=useState(''),[timeline,setTimeline]=useState<Timeline|null>(null),[points,setPoints]=useState<Moment[]>([]),[teams,setTeams]=useState<Record<string,string>>({}),[gameNo,setGameNo]=useState(1),[error,setError]=useState(''),[anchor,setAnchor]=useState<number|null>(null),[videoReady,setVideoReady]=useState(false);const player=useRef<any>(null);const playerBox=useRef<HTMLDivElement>(null);const [patternsView,showPatterns]=useState(false);
const [matches,setMatches]=useState<Match[]>([]);
const [batchError,setBatchError]=useState('');
const [target,setTarget]=useState<Example|null>(null);
useEffect(()=>{
  fetch('/api/patterns').then(r=>r.json()).then(b=>{
    if(!b.matches?.length||b.summary.failedSeries)throw Error('Generate a complete batch.');
    setMatches(b.matches);
  }).catch(()=>setBatchError('Run npm run batch:c9 and refresh to load all Cloud9 Kia games.'));
},[]);
const series=[...new Map([...matches,...vods].map(v=>[v.seriesId,v])).values()].sort((a,b)=>b.date.localeCompare(a.date));
useEffect(()=>{Promise.all([fetch('/api/vods').then(r=>r.json()),fetch('/api/teams').then(r=>r.json())]).then(([v,t])=>{setVods(v);setTeams(Object.fromEntries(t.map((x:{id:string;name:string})=>[x.id,x.name])));setSeriesId(demo?'101':'3000378')}).catch(e=>setError('No match data loaded yet. Run npm run batch:c9 to process GRID files, or npm run demo for the synthetic dataset.'))},[]);
useEffect(()=>{if(!seriesId)return;let stale=false;setError('');setTimeline(null);Promise.all([fetch(`/api/series/${seriesId}`).then(r=>{if(!r.ok)throw Error('Missing local timeline output');return r.json()}),fetch(`/api/points/${seriesId}`).then(r=>{if(!r.ok)throw Error('Missing local turning-point output');return r.json()})]).then(([tl,p])=>{if(stale)return;setTimeline(tl);setPoints(p);setGameNo(tl.games[0]?.gameNumber??1)}).catch(e=>!stale&&setError(`${e.message}. In the project folder run: npm run tp -- timeline ${seriesId} and npm run tp -- points ${seriesId}.`));return()=>{stale=true}},[seriesId]);
const game=timeline?.games.find(g=>g.gameNumber===gameNo);const vod=matchingVod(vods,seriesId,gameNo);const videoId=useMemo(()=>{if(!vod)return'';try{const u=new URL(vod.youtubeUrl);return u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')??''}catch{return''}},[vod]);
const [film,setFilm]=useState(false);
const manualAnchors=useRef<Anchors>({});
const openFilm=()=>{if(videoReady)player.current?.pauseVideo?.();setFilm(true)};
const [review,setReview]=useState(false);
const [impact,setImpact]=useState(false);
const [selected,setSelected]=useState<Moment|null>(null);
const [message,setMessage]=useState('');
const pending=useRef<number|null>(null);
const gamePoints=orderMoments(points.filter(m=>m.gameNumber===gameNo),false);
const sides=Object.fromEntries(Object.keys(game?.gold[0]?.teams??{}).map(id=>[id,teams[id]??id]));
useEffect(()=>{setReview(false);setSelected(null);pending.current=null},[seriesId,gameNo]);
useEffect(()=>{
  if(patternsView || !videoId || !playerBox.current || !timeline) return;
  const host=playerBox.current;
  let active=true;
  const w=window as any;
  const mount=()=>{
    if(!active)return;
    const slot=document.createElement('div');
    host.appendChild(slot);
    player.current=new w.YT.Player(slot,{
      videoId,playerVars:{playsinline:1,start:vod?.gameStartVideoSecond??0},
      events:{
        onReady:({target}:any)=>{
          if(!active)return;
          setVideoReady(true);
          if(pending.current!==null)target.seekTo(pending.current,true);
        },
        onError:()=>{if(active){setVideoReady(false);setMessage('Playback unavailable. Open the selected time on YouTube.');}}
      }
    });
  };
  if(w.YT?.Player)mount();
  else{
    w.onYouTubeIframeAPIReady=mount;
    if(!document.querySelector('script[data-youtube-api]')){
      const script=document.createElement('script');
      script.dataset.youtubeApi='true';
      script.src='https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
  }
  return()=>{active=false;player.current?.destroy?.();player.current=null;setVideoReady(false)};
},[videoId,timeline,patternsView]);
useEffect(()=>{
  setAnchor(manualAnchors.current[anchorKey(seriesId,gameNo)]??vod?.gameStartVideoSecond??null);
  setSelected(null);
  setMessage('');
  pending.current=null;
  if(videoReady && player.current && vod?.gameStartVideoSecond!=null){
    player.current.cueVideoById({videoId,startSeconds:vod.gameStartVideoSecond});
  }
},[vod]);
const picked=(m:Moment)=>{
  if(!game)return;
  setSelected(m);
  if(anchor===null)return;
  const second=momentOffset(m,anchor,game.pauses);
  pending.current=second;
  setMessage('');
  if(videoReady)player.current?.seekTo(second,true);
};
useEffect(()=>{
  if(!target||timeline?.seriesId!==target.game.seriesId)return;
  if(gameNo!==target.game.gameNumber){setGameNo(target.game.gameNumber);return}
  if(!game)return;
  const m=gamePoints.find(p=>p.type===target.fact.type&&p.gameClockSecond===target.fact.at);
  if(m){
    setSelected(m);
    const start=manualAnchors.current[anchorKey(seriesId,gameNo)]??vod?.gameStartVideoSecond;
    pending.current=start==null?null:momentOffset(m,start,game.pauses);
    if(start!=null)setAnchor(start);
    if(videoReady&&pending.current!=null)player.current?.seekTo(pending.current,true);
    setTarget(null)
  }
  else{setError('Moment is missing. Refresh the batch outputs.');setTarget(null)}
},[target,timeline,gameNo,anchor,game,points]);
useEffect(()=>{
  if(selected&&!review)document.querySelector('.moment-row[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
},[selected,review]);
const sync=()=>{
  if(!game)return;
  const typed=(document.getElementById('visible-clock') as HTMLInputElement).valueAsNumber;
  const manual=(document.getElementById('vod-second') as HTMLInputElement).valueAsNumber;
  const current=Number.isFinite(manual)?manual:videoReady?player.current.getCurrentTime():NaN;
  const next=syncAnchor(current,typed,game.pauses);
  if(next===null||typed>game.durationSeconds){setMessage('Check both times and pause on a live game frame.');return}
  manualAnchors.current[anchorKey(seriesId,gameNo)]=next;
  setAnchor(next);
  pending.current=null;
  setMessage('Sync updated for this game.');
};
const editor=useRef<ReviewHandle>(null);
const [focusAction,requestAction]=useState<'T'|'N'|'E'|null>(null);
const [guide,setGuide]=useState<'help'|'tour'|null>(()=>{
  try{return shouldTour(localStorage)?'tour':null}catch{return 'tour'}
});
const closeGuide=()=>{
  if(guide==='tour'){try{localStorage.setItem(tourKey,'seen')}catch{/* Storage may be disabled. */}}
  setGuide(null);
};
useEffect(()=>{
  if(focusAction&&editor.current){
    editor.current.action(focusAction);
    requestAction(null);
  }
},[focusAction,review,selected]);
useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
    if(editingField(e.target)||e.defaultPrevented||film)return;
    const cmd=commandFor(e,false);
    if(cmd==='?'&&guide!=='tour'){e.preventDefault();setGuide(guide?null:'help');return}
    if(guide||patternsView||!game)return;
    const move=cmd==='J'?1:cmd==='K'?-1:
      review&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey?(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0):0;
    if(move){
      const i=selected?gamePoints.indexOf(selected):-1;
      const next=gamePoints[i===-1?0:i+move];
      e.preventDefault();
      if(next)picked(next);
      return;
    }
    if(!cmd)return;
    if(cmd==='Space'){
      if(e.target instanceof Element && e.target.closest('button,summary,[role="button"],a'))return;
      e.preventDefault();
      if(videoReady&&player.current){
        const p=player.current;
        p.getPlayerState()===1?p.pauseVideo():p.playVideo();
      }
    }else if(cmd==='P'){
      e.preventDefault();openFilm();
    }else if((cmd==='N'||cmd==='T'||cmd==='E')&&gamePoints.length){
      e.preventDefault();
      if(!selected)picked(gamePoints[0]);
      setImpact(false);setReview(true);requestAction(cmd);
    }
  };
  window.addEventListener('keydown',key);
  return ()=>window.removeEventListener('keydown',key);
});
const jump=selected&&game&&anchor!==null?momentOffset(selected,anchor,game.pauses):anchor;
const link=vod?.youtubeUrl+(jump===null?'':'&t='+Math.round(jump)+'s');
return <div className="app-shell"><header className="topbar"><div className="brand-mark">TP</div><div><div className="eyebrow">{demo?'SYNTHETIC · Blue Demo vs Red Demo':'CLOUD9 KIA · LEAGUE OF LEGENDS'}</div><h1>Turning Point</h1></div><nav className="app-nav"><button aria-pressed={!patternsView} onClick={()=>showPatterns(false)}>Game review</button>
<button aria-pressed={patternsView} onClick={()=>{setReview(false);showPatterns(true)}}>Patterns</button></nav><div className="top-meta"><span className="live-dot"/> {demo?'Synthetic demo data – not real matches':'LOCAL DATA VIEW'}</div><button className="help-button" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={()=>setGuide('help')}>?</button>
{guide&&<Guide key={guide} mode={guide} close={closeGuide} restart={()=>setGuide('tour')}/>}</header><main>
<div hidden={!patternsView}>{batchError?<div className="error">{batchError}</div>:<Patterns matches={matches} onPick={x=>{
 setImpact(false);setSeriesId(x.game.seriesId);setGameNo(x.game.gameNumber);setTarget(x);showPatterns(false);window.scrollTo(0,0);
}}/>}</div>
{!patternsView&&<><section className="toolbar"><div><label htmlFor="series">Series</label><select id="series" value={seriesId} onChange={e=>{setTarget(null);setSeriesId(e.target.value)}}>{series.map(s=><option key={s.seriesId} value={s.seriesId}>{demo?s.tournament+' · Blue Demo vs Red Demo':s.date.slice(0,10)+' · C9 vs '+s.opponent+' · '+s.tournament}</option>)}</select></div><div className="series-note">{demo?'Fictional series':timeline?`${timeline.games.length} games · ${series.find(s=>s.seriesId===seriesId)?.date.slice(0,10)??''}`:'Loading series…'}</div><button className="film-launch" disabled={!game} onClick={openFilm}>Play film session</button>
{film&&timeline&&<Film timeline={timeline} points={points} vods={vods} anchors={manualAnchors.current} label={Object.values(sides).join(' vs ')} exit={()=>setFilm(false)}/>}
<button className="review-switch" aria-pressed={review} disabled={!game||!gamePoints.length} onClick={()=>{
  if(!review){setImpact(false);picked(gamePoints[0])}
  setReview(!review);
}}>{review?'Exit review':'Review mode'}</button></section>{error&&<div className="error">{error}</div>}{timeline&&<><nav className="game-tabs" aria-label="Games">{timeline.games.map(g=><button key={g.gameNumber} className={gameNo===g.gameNumber?'active':''} onClick={()=>setGameNo(g.gameNumber)}>Game {g.gameNumber}<span>{clock(g.durationSeconds)}</span></button>)}</nav><div className={review?"dashboard reviewing":"dashboard"}><section className="main-column"><div className="card chart-card"><div className="section-heading"><div><div className="eyebrow">GAME {gameNo} · GOLD ECONOMY</div><h2>Gold difference</h2></div><span className="pill">{game?.gold.length??0} samples</span></div>{game&&<Chart game={game} moments={gamePoints} teams={teams} onPick={picked}/>}</div>{!vod?<div className="card no-video">No YouTube VOD is linked for this game. You can still review the timeline, moments, and event evidence. {selected?.reason??'Select a moment to inspect the timeline.'}</div>:<div className="card video-card"><div className="section-heading"><div><div className="eyebrow">OFFICIAL BROADCAST</div><h2>{vod?.opponent??'Video'} · Game {gameNo}</h2></div><a key={link} href={link} target="_blank" rel="noreferrer">Open YouTube ↗</a></div><div className="video-layout"><div className="player-frame"><div ref={playerBox} className="player"/></div><div className="sync-box" key={seriesId+gameNo}><div className="sync-state"><span className={anchor===null?'state-dot pending':'state-dot'}/>{anchor===null?'Sync required':`Anchor ${clock(anchor)} in VOD`}</div><p>Pause where the in-game clock is visible, enter that clock, then sync. At game start enter 0. If YouTube control is unavailable, also enter the current VOD second.</p><label htmlFor="visible-clock">Visible game clock (seconds)</label><div className="sync-control"><input id="visible-clock" type="number" min="0" defaultValue="0"/></div><label htmlFor="vod-second">Current VOD second (manual fallback)</label><div className="sync-control"><input id="vod-second" type="number" min="0" placeholder="Use player time"/><button onClick={sync}>Sync</button></div><p role="status">{message || (selected && jump!==null ? clock(selected.gameClockSecond)+' → VOD '+clock(jump) : '')}</p><small>{vod?.offsetConfidence??'no'} confidence start offset · {vod?.gameStartVideoSecond===null?"Start offset isn't measured yet. Scrub to the game clock manually.":`VOD second ${vod?.gameStartVideoSecond}`}{videoReady?" · player API ready":" · manual controls available"}</small></div></div></div>}</section><div className="side">
{review&&selected&&game&&<Review ref={editor} key={game.gameId} game={game} seriesId={seriesId} points={gamePoints} teams={sides} anchor={anchor} vod={vod} selected={selected} pick={picked}/>}
<aside className="card moments-card"><div className="section-heading"><div><div className="eyebrow">GAME {gameNo}</div><h2>Turning points</h2></div><span className="pill">{gamePoints.length} moments</span></div><div className="ordering" role="group" aria-label="Moment order"><button aria-pressed={!impact} onClick={()=>setImpact(false)}>By time</button><button aria-pressed={impact} disabled={review} onClick={()=>setImpact(true)}>By impact</button></div><div className="map-key"><span>● {demo?'Blue Demo':'C9'}</span><span>● {demo?'Red Demo':'Opponent'}</span> <small>Gold and team-only events use snapshots</small></div><div className="moment-list" key={seriesId+gameNo+impact}>{orderMoments(gamePoints,impact).map((m,i)=><article key={m.type+m.gameClockSecond+i}><button className="moment-row" aria-pressed={selected===m} key={`${m.type}-${m.gameClockSecond}-${i}`} onClick={()=>picked(m)}><span className="map-block"><span className="moment-time">{clock(m.gameClockSecond)}</span><MiniMap point={m} teams={sides}/></span><span className="moment-body"><span className="moment-title"><i style={{background:colors[m.type]??'#fff'}}/>{m.type.replaceAll('-',' ')}</span><span className="moment-reason">{m.reason}</span><span className="moment-meta">{teams[m.team??'']??m.team??'—'} <b>{fmt(m.goldBefore)} → {fmt(m.goldAfter)}</b></span></span><span className="jump">{anchor===null?'':'↗'}</span></button>{game&&<Explanation game={game} point={m} teams={sides}/>}</article>)}{gamePoints.length===0&&<div className="empty">No turning points matched the current rules for this game.</div>}</div><div className="moments-foot">{vod?'Select a moment to seek in the broadcast.':'Local timeline · No mapped broadcast'}</div></aside></div></div></>}</>}</main><footer><span>Turning Point · local demo</span><span>{demo?'SYNTHETIC · Fictional matches':'GRID-derived files remain local and are not redistributed.'}</span></footer></div>}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);


