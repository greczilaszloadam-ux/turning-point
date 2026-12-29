import {readApi} from './api.js';
import {Search} from './SearchPage.js';
import {Scout} from './Scout.js';
import {Draft} from './Draft.js';
import {fromPublic,type LabGame,type PublicDrafts} from './draftLab.js';
import type {ScoutGame} from '../../src/scout.js';
import type {Jump} from './scouting.js';
import {Chart} from './Chart.js';
import {TeamKey,SymbolBadge} from './visual.js';
import {ALargeSmall} from 'lucide-react';
import {Guide} from './Guide.js';
import {commandFor,editingField,shouldTour,tourKey} from './shortcuts.js';
import type {ReviewHandle} from './ReviewPanel.js';
import {Film} from './Film.js';
import {Replay} from './ReplayDialog.js';
import {GameContext} from './GameContext.js';
import {Sketch} from './SketchLayer.js';
import {Compare} from './CompareDialog.js';
import {perspective} from './compare.js';
import {momentSketchKey} from './sketch.js';
import './sketch.css';
import {anchorKey,type Anchors} from './playlist.js';
import {AddVideo} from './AddVideo.js';
import {userVod,upsertVod,mergeVods,loadLocal,saveLocal} from './vodStore.js';
import {Explanation} from './Explanation.js';
import {MiniMap} from './MiniMap.js';
import {Patterns} from './Patterns.js';
import type {Match} from '../../src/patterns.js';
import {Review} from './ReviewPanel.js';
import React,{useEffect,useMemo,useRef,useState}from'react';import{createRoot}from'react-dom/client';import{orderMoments,syncAnchor,matchingVod,momentOffset,type Game,type Moment,type Timeline,type Vod}from'./model.js';import'./style.css';import './accessible.css';
const demo=import.meta.env.MODE==='demo';
const query=new URLSearchParams(location.search);
const linkedSeries=query.get('series')?.match(/^\d+$/)?.[0];
const linkedGame=Number(query.get('game'));
if(demo)document.title='Turning Point · SYNTHETIC demo';
const fmt=(n:number)=>`${n<0?'−':'+'}${Math.abs(Math.round(n)).toLocaleString()}`;const clock=(s:number)=>`${s>=3600?Math.floor(s/3600)+':':''}${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function App(){const[vods,setVods]=useState<Vod[]>([]),[seriesId,setSeriesId]=useState(''),[timeline,setTimeline]=useState<Timeline|null>(null),[points,setPoints]=useState<Moment[]>([]),[teams,setTeams]=useState<Record<string,string>>({}),[gameNo,setGameNo]=useState(1),[error,setError]=useState(''),[anchor,setAnchor]=useState<number|null>(null),[videoReady,setVideoReady]=useState(false);const player=useRef<any>(null);const playerBox=useRef<HTMLDivElement>(null);// Opens on Scouting, the analyst's starting point; a shared ?series= link opens that game instead.
const [patternsView,showPatterns]=useState(!linkedSeries);
const [matches,setMatches]=useState<Match[]>([]);
const [batchError,setBatchError]=useState('');
const [target,setTarget]=useState<Jump|null>(null);
const [inspect,setInspect]=useState<Jump|null>(null);
const [tool,setTool]=useState<'Draft'|'Scouting'|'Patterns'|'Search'>('Draft');
const [catalog,setCatalog]=useState<ScoutGame[]>([]);
const [missing,setMissing]=useState(false);
// The hosted demo cannot carry GRID data, so its draft room runs on public Leaguepedia drafts.
const [open,setOpen]=useState<PublicDrafts|null>(null);
useEffect(()=>{if(demo)readApi('drafts').then(r=>r.json()).then(setOpen).catch(()=>setMissing(true))},[]);
const labGames=useMemo<LabGame[]>(()=>demo?(open?fromPublic(open):[]):catalog.filter(g=>g.steps?.length),[open,catalog]);
useEffect(()=>{
  // Loaded once: the scouting view and the game context (patch, draft) both use it.
  if(catalog.length)return;
  readApi('scout').then(r=>r.json()).then(data=>{setCatalog(data);setMissing(false)}).catch(()=>setMissing(true));
},[patternsView,tool]);
const openMoment=(x:Jump)=>{
  setImpact(false);setSeriesId(x.game.seriesId);setGameNo(x.game.gameNumber);setTarget(x);showPatterns(false);window.scrollTo(0,0);
};
const inspection=inspect?.game.seriesId===seriesId&&inspect.game.gameNumber===gameNo?inspect.fact:null;
const scouting=catalog.find(g=>g.seriesId===seriesId&&g.gameNumber===gameNo);
useEffect(()=>{
  readApi('patterns').then(r=>r.json()).then(b=>{
    if(!b.matches?.length||b.summary.failedSeries)throw Error('Generate a complete batch.');
    setMatches(b.matches);
  }).catch(()=>setBatchError('Run npm run batch:c9 and refresh to load all Cloud9 Kia games.'));
},[]);
const series=[...new Map([...matches,...vods.filter(v=>v.confidence!=='wiki')].map(v=>[v.seriesId,v])).values()].sort((a,b)=>b.date.localeCompare(a.date));
useEffect(()=>{Promise.all([readApi('vods').then(r=>r.json()),readApi('teams').then(r=>r.json())]).then(([v,t])=>{let mine:Vod[]=[];try{mine=loadLocal(localStorage)}catch{}setVods(mergeVods(v,mine));setTeams(Object.fromEntries(t.map((x:{id:string;name:string})=>[x.id,x.name])));setSeriesId(linkedSeries??(demo?'101':'3000378'))}).catch(e=>setError('No match data loaded yet. Run npm run batch:c9 to process GRID files, or npm run demo for the synthetic dataset.'))},[]);
useEffect(()=>{if(!seriesId)return;let stale=false;setError('');setTimeline(null);Promise.all([readApi(`series/${seriesId}`).then(r=>{if(!r.ok)throw Error('Missing local timeline output');return r.json()}),readApi(`points/${seriesId}`).then(r=>{if(!r.ok)throw Error('Missing local turning-point output');return r.json()})]).then(([tl,p])=>{if(stale)return;setTimeline(tl);setPoints(p);setGameNo(seriesId===linkedSeries&&tl.games.some((g:Game)=>g.gameNumber===linkedGame)?linkedGame:tl.games[0]?.gameNumber??1)}).catch(e=>!stale&&setError(demo?'This match is not part of the demo. Pick a series from the list above.':`${e.message}. In the project folder run: npm run tp -- timeline ${seriesId} and npm run tp -- points ${seriesId}.`));return()=>{stale=true}},[seriesId]);
const game=timeline?.games.find(g=>g.gameNumber===gameNo);const vod=matchingVod(vods,seriesId,gameNo);const videoId=useMemo(()=>{if(!vod)return'';try{const u=new URL(vod.youtubeUrl);return u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')??''}catch{return''}},[vod]);
const [film,setFilm]=useState(false);
const [replay,setReplay]=useState(false);
const [comparing,setComparing]=useState(false);
const manualAnchors=useRef<Anchors>({});
const [editingVideo,setEditingVideo]=useState(false);
useEffect(()=>setEditingVideo(false),[seriesId,gameNo]);
/** Saves a video row: to data/vods.json through the local server, else in this browser. */
const storeVideo=async(youtubeUrl:string,start:number|null)=>{
  const info=series.find(s=>s.seriesId===seriesId);
  const row=userVod({seriesId,gameNumber:gameNo,youtubeUrl,gameStartVideoSecond:start,date:info?.date,opponent:info?.opponent,tournament:info?.tournament});
  let where='in this browser';
  if(!demo){
    const r=await fetch('/api/vods',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(row)}).catch(()=>null);
    if(r?.ok)where='to data/vods.json';
  }
  if(where!=='to data/vods.json'){try{saveLocal(localStorage,row)}catch{throw Error('Could not save the video here.')}}
  setVods(list=>upsertVod(list,row));
  return where;
};
const saveVideo=async(youtubeUrl:string,start:number|null)=>{
  delete manualAnchors.current[anchorKey(seriesId,gameNo)];
  let found='';
  if(start==null&&!demo){
    // Official broadcasts are live archives: the start can be computed from YouTube's and GRID's clocks.
    const q=new URLSearchParams({url:youtubeUrl,series:seriesId,game:String(gameNo)});
    const auto=await fetch('/api/vod-anchor?'+q).then(r=>r.json()).catch(()=>({anchor:null,reason:''}));
    if(typeof auto.anchor==='number'){start=auto.anchor;found=' The game start was found automatically.'}
    else if(auto.reason)found=' '+auto.reason;
  }
  const where=await storeVideo(youtubeUrl,start);
  setEditingVideo(false);
  setMessage(start==null?`Video saved ${where}.${found} Pause where the game clock shows and press Sync.`:`Video saved ${where}.${found}`);
  return '';
};
const openFilm=()=>{if(videoReady)player.current?.pauseVideo?.();setFilm(true)};
const openReplay=()=>{if(videoReady)player.current?.pauseVideo?.();setReplay(true)};
const [large,setLarge]=useState(()=>{try{return localStorage.getItem('tp.large')==='true'}catch{return false}});
const [detailTab,setDetailTab]=useState(false);
const panelTab=useRef<HTMLButtonElement>(null);
useEffect(()=>{
  if(detailTab && panelTab.current?.offsetWidth){
    panelTab.current.focus({preventScroll:true});
    panelTab.current.scrollIntoView({block:'start'});
  }
},[detailTab]);
const [tablet,setTablet]=useState(()=>matchMedia('(max-width: 1024px)').matches);
useEffect(()=>{
  const q=matchMedia('(max-width: 1024px)');
  const update=()=>setTablet(q.matches);
  q.addEventListener('change',update);
  return ()=>q.removeEventListener('change',update);
},[]);
const [review,setReview]=useState(false);
const [impact,setImpact]=useState(false);
const [selected,setSelected]=useState<Moment|null>(null);
const [message,setMessage]=useState('');
const pending=useRef<number|null>(null);
const gamePoints=orderMoments(points.filter(m=>m.gameNumber===gameNo),false);
const sides=Object.fromEntries(Object.keys(game?.gold[0]?.teams??{}).map(id=>[id,teams[id]??id]));
useEffect(()=>{setReview(false);setDetailTab(false);setSelected(null);pending.current=null},[seriesId,gameNo]);
useEffect(()=>{
  if(editingVideo || patternsView || !videoId || !playerBox.current || !timeline) return;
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
},[videoId,timeline,patternsView,editingVideo]);
useEffect(()=>{
  setAnchor(manualAnchors.current[anchorKey(seriesId,gameNo)]??vod?.gameStartVideoSecond??null);
  setSelected(null);
  setMessage('');
  pending.current=null;
  // A new series can bring a new player that is not ready yet: only cue on a ready one.
  const p=player.current;
  if(videoReady && typeof p?.cueVideoById==='function' && vod?.gameStartVideoSecond!=null){
    p.cueVideoById({videoId,startSeconds:vod.gameStartVideoSecond});
  }
},[vod]);
const picked=(m:Moment)=>{
  setInspect(null);
  if(!game)return;
  setSelected(m);
  if(anchor===null)return;
  const second=momentOffset(m,anchor,game.pauses);
  pending.current=second;
  setMessage('');
  if(videoReady)player.current?.seekTo?.(second,true);
};
useEffect(()=>{
  if(!target||timeline?.seriesId!==target.game.seriesId)return;
  if(gameNo!==target.game.gameNumber){setGameNo(target.game.gameNumber);return}
  if(!game)return;
  const m=gamePoints.find(p=>p.type===target.fact.type&&p.gameClockSecond===target.fact.at);
  setInspect(m||target.fact.type==='Game review'?null:target);
  if(m||scouting){
    setSelected(m??null);
    const start=manualAnchors.current[anchorKey(seriesId,gameNo)]??vod?.gameStartVideoSecond;
    pending.current=start==null?null:momentOffset({gameClockSecond:target.fact.at},start,game.pauses);
    if(start!=null)setAnchor(start);
    if(videoReady&&pending.current!=null)player.current?.seekTo?.(pending.current,true);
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
  const current=Number.isFinite(manual)?manual:videoReady?(player.current?.getCurrentTime?.()??NaN):NaN;
  const next=syncAnchor(current,typed,game.pauses);
  if(next===null||typed>game.durationSeconds){setMessage('Check both times and pause on a live game frame.');return}
  manualAnchors.current={...manualAnchors.current,[anchorKey(seriesId,gameNo)]:next};
  setAnchor(next);
  pending.current=null;
  setMessage('Sync updated for this game.');
  if(vod)storeVideo(vod.youtubeUrl,Math.round(next)).then(where=>setMessage(`Sync saved ${where}.`)).catch(()=>{});
};
const editor=useRef<ReviewHandle>(null);
const [focusAction,requestAction]=useState<'T'|'N'|'E'|null>(null);
const [guide,setGuide]=useState<'help'|'tour'|null>(()=>{
  try{return shouldTour(localStorage)?'tour':null}catch{return 'tour'}
});
const closeGuide=()=>{
  if(guide==='tour'){
    try{localStorage.setItem(tourKey,'seen')}catch{/* Storage may be disabled. */}
    // The tour walks through Game review; afterwards (or on Skip) land on the draft room.
    if(!linkedSeries){setTool('Draft');showPatterns(true)}
  }
  setGuide(null);
};
// Tour steps point at Game review parts, so show that view while the tour runs.
useEffect(()=>{if(guide==='tour')showPatterns(false)},[guide]);
useEffect(()=>{
  if(focusAction&&editor.current){
    editor.current.action(focusAction);
    requestAction(null);
  }
},[focusAction,review,selected]);
useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
    if(editingField(e.target)||e.defaultPrevented||film||replay||comparing)return;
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
      const p=player.current;
      if(videoReady&&typeof p?.getPlayerState==='function'){
        p.getPlayerState()===1?p.pauseVideo():p.playVideo();
      }
    }else if(cmd==='P'){
      e.preventDefault();openFilm();
    }else if((cmd==='N'||cmd==='T'||cmd==='E')&&gamePoints.length){
      e.preventDefault();
      if(!selected)picked(gamePoints[0]);
      setImpact(false);setDetailTab(true);setReview(true);requestAction(cmd);
    }
  };
  window.addEventListener('keydown',key);
  return ()=>window.removeEventListener('keydown',key);
});
const jump=game&&anchor!==null&&(selected||inspection)?momentOffset(selected??{gameClockSecond:inspection!.at},anchor,game.pauses):anchor;
const teamNames=Object.values(sides);
const blue=teamNames.find(n=>['Cloud9 Kia','Blue Demo'].includes(n))??teamNames[0];
const link=vod?.youtubeUrl+(jump===null?'':'&t='+Math.round(jump)+'s');
const openTool=(name:typeof tool)=>{
  setReview(false);
  setDetailTab(false);
  setTool(name);
  showPatterns(true);
};
return <div className={large?"app-shell larger":"app-shell"}><header className="topbar"><div className="brand-mark">TP</div><div><div className="eyebrow">{demo&&!(patternsView&&tool==='Draft')?'SYNTHETIC · Blue Demo vs Red Demo':'LEAGUE OF LEGENDS'}</div><h1>Turning Point</h1></div>
<nav className="app-nav" aria-label="Main views" data-tour="patterns">
  <button aria-pressed={patternsView&&tool==='Draft'} onClick={()=>openTool('Draft')}>Draft room</button>
  <button aria-pressed={patternsView&&tool==='Scouting'} onClick={()=>openTool('Scouting')}>Scouting</button>
  <button aria-pressed={!patternsView} onClick={()=>showPatterns(false)}>Game review</button>
  <button aria-pressed={patternsView&&tool==='Patterns'} onClick={()=>openTool('Patterns')}>Patterns</button>
  <button aria-pressed={patternsView&&tool==='Search'} onClick={()=>openTool('Search')}>Search</button>
</nav><div className="top-meta"><span className="live-dot"/> {demo?(patternsView&&tool==='Draft'?'Real 2026 drafts – Leaguepedia':'Synthetic demo data – not real matches'):'LOCAL DATA VIEW'}</div><button className="size-button" aria-pressed={large} onClick={()=>{
  setLarge(!large);try{localStorage.setItem('tp.large',String(!large))}catch{/* Session only */}
}}><ALargeSmall aria-hidden size={21}/> Larger text</button>
<button className="help-button" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={()=>setGuide('help')}>?</button>
{guide&&<Guide key={guide} mode={guide} close={closeGuide} restart={()=>setGuide('tour')}/>}</header><main>
<div hidden={!patternsView}>
{tool==='Draft'?(labGames.length?<Draft key={labGames.length} games={labGames} vods={vods} anchors={manualAnchors.current} pick={demo?undefined:openMoment} credit={open??undefined}/>
  :<p role="status">{missing||(!demo&&catalog.length)?'Run npm run scout and refresh to load the drafts.':'Loading drafts…'}</p>)
:tool==='Patterns'?(batchError?<div className="error">{batchError}</div>:<Patterns matches={matches} onPick={openMoment}/>)
:!catalog.length?<p role="status">{missing?'Run npm run scout and refresh to load all teams.':'Loading teams…'}</p>
:tool==='Search'?<Search games={catalog} vods={vods} anchors={manualAnchors.current} pick={openMoment}/>
:<Scout anchors={manualAnchors.current} games={catalog} vods={vods} pick={openMoment}/>}</div>
{!patternsView&&<><section className="toolbar"><div><label htmlFor="series">Series</label><select id="series" value={seriesId} onChange={e=>{setInspect(null);setTarget(null);setSeriesId(e.target.value)}}>{scouting&&!series.some(s=>s.seriesId===seriesId)&&<option value={seriesId}>{scouting.teams.join(" vs ")} · {scouting.date.slice(0,10)}</option>}{series.map(s=><option key={s.seriesId} value={s.seriesId}>{demo?s.tournament+' · Blue Demo vs Red Demo':s.date.slice(0,10)+' · C9 vs '+s.opponent+' · '+s.tournament}</option>)}</select></div><div className="series-note">{demo?'Fictional series':timeline?`${timeline.games.length} games · ${series.find(s=>s.seriesId===seriesId)?.date.slice(0,10)??''}`:'Loading series…'}</div><button className="film-launch" disabled={!game} onClick={openFilm}>Play film session</button><button className="film-launch replay-launch" disabled={!game} onClick={openReplay}>Replay live</button><button className="film-launch replay-launch" disabled={!game} onClick={()=>{if(videoReady)player.current?.pauseVideo?.();setComparing(true)}}>Compare</button>
{comparing&&game&&<Compare defaultTeam={demo?'Blue Demo':'Cloud9 Kia'} exit={()=>setComparing(false)} current={{label:'This game (G'+gameNo+')',game,team:perspective(game,demo?'Blue Demo':'Cloud9 Kia')??'',points:gamePoints}} options={(catalog.length?catalog.map(g=>({seriesId:g.seriesId,gameNumber:g.gameNumber,label:g.date.slice(0,10)+' · '+g.teams.join(' vs ')+' · G'+g.gameNumber+(g.tournament?' · '+g.tournament:'')})):(timeline?.games??[]).map(g=>({seriesId,gameNumber:g.gameNumber,label:'This series · G'+g.gameNumber}))).filter(o=>!(o.seriesId===seriesId&&o.gameNumber===gameNo))}/>}
{replay&&game&&<Replay game={game} points={gamePoints} teams={sides} exit={()=>setReplay(false)} onSeek={m=>{setReplay(false);picked(m)}}/>}
{film&&timeline&&<Film timeline={timeline} points={points} vods={vods} anchors={manualAnchors.current} label={Object.values(sides).join(' vs ')} exit={()=>setFilm(false)}/>}
<button className="review-switch" aria-pressed={review} disabled={!game||!gamePoints.length} onClick={()=>{
  setDetailTab(!review);
  if(!review){setImpact(false);picked(selected??gamePoints[0])}
  setReview(!review);
}}>{review?'Exit review':'Review mode'}</button></section>{error&&<div className="error">{error}</div>}{timeline&&<><nav className="game-tabs" aria-label="Games">{timeline.games.map(g=><button key={g.gameNumber} className={gameNo===g.gameNumber?'active':''} onClick={()=>{setInspect(null);setGameNo(g.gameNumber)}}>Game {g.gameNumber}<span>{clock(g.durationSeconds)}</span></button>)}</nav><GameContext scout={scouting}/><div className={review?"dashboard reviewing":"dashboard"}><section className="main-column"><div className="card chart-card"><div className="section-heading"><div><div className="eyebrow">GAME {gameNo} · GOLD ECONOMY</div><h2>Gold difference</h2></div><span className="pill" title="Game length">{clock(game?.durationSeconds??0)} game</span></div>{inspection&&<div className="inspect-time">{inspection.type} · {clock(inspection.at)}</div>}{game&&<Chart inspect={inspection?.at} selected={selected} game={game} moments={gamePoints} teams={teams} onPick={picked}/>}</div>{!vod||editingVideo?<div className="card no-video">{!vod&&<>No YouTube VOD is linked for this game yet. Add the broadcast below, or review the timeline, moments and event evidence without it.</>}<AddVideo key={seriesId+':'+gameNo} gameNumber={gameNo} current={editingVideo?vod?.youtubeUrl:undefined} save={saveVideo} onCancel={editingVideo?()=>setEditingVideo(false):undefined}/></div>:<div className="card video-card"><div className="section-heading"><div><div className="eyebrow">OFFICIAL BROADCAST</div><h2>{vod?.opponent??'Video'} · Game {gameNo}</h2></div><div><button className="change-video" onClick={()=>setEditingVideo(true)}>Change video</button> <a key={link} href={link} target="_blank" rel="noreferrer">Open YouTube ↗</a></div></div><div className="video-layout"><div className="player-frame"><div ref={playerBox} className="player"/><Sketch storageKey={momentSketchKey(seriesId,gameNo,selected,gamePoints)} onStart={()=>{if(videoReady)player.current?.pauseVideo?.()}}/></div><div className="sync-box" key={seriesId+gameNo}><div className="sync-state"><span className={anchor===null?'state-dot pending':'state-dot'}/>{anchor===null?'Sync required':`Anchor ${clock(anchor)} in VOD`}</div><p>Pause where the in-game clock is visible, enter that clock, then sync. At game start enter 0. If YouTube control is unavailable, also enter the current VOD second.</p><label htmlFor="visible-clock">Visible game clock (seconds)</label><div className="sync-control"><input id="visible-clock" type="number" min="0" defaultValue="0"/></div><label htmlFor="vod-second">Current VOD second (manual fallback)</label><div className="sync-control"><input id="vod-second" type="number" min="0" placeholder="Use player time"/><button onClick={sync}>Sync</button></div><p role="status">{message || (selected && jump!==null ? clock(selected.gameClockSecond)+' → VOD '+clock(jump) : '')}</p><small>{vod?.offsetConfidence??'no'} confidence start offset · {vod?.gameStartVideoSecond===null?"Start offset isn't measured yet. Scrub to the game clock manually.":`VOD second ${vod?.gameStartVideoSecond}`}{videoReady?" · player API ready":" · manual controls available"}</small></div></div></div>}</section><div className={detailTab?'side show-detail':'side'}>
{tablet&&<div className="detail-tabs" role="group" aria-label="Review panels">
  <button aria-pressed={!detailTab} onClick={()=>setDetailTab(false)}>Moments</button>
  <button ref={panelTab} aria-pressed={detailTab} disabled={!gamePoints.length} onClick={()=>setDetailTab(true)}>Why &amp; review</button>
</div>}
<div className="focus-pane">
{tablet&&inspection&&<section className="card focus-evidence"><h3>{inspection.type} · {clock(inspection.at)}</h3>This timestamp is marked by the gold dashed line. Select a ranked moment to see its explanation.</section>}
{tablet&&!inspection&&game&&(selected??gamePoints[0])&&<section className="card focus-evidence">
  <div className="eyebrow">GAME {gameNo} · {clock((selected??gamePoints[0]).gameClockSecond)}</div>
  <Explanation key={String((selected??gamePoints[0]).gameClockSecond)+(selected??gamePoints[0]).type} expanded game={game} point={selected??gamePoints[0]} teams={sides}/>
</section>}
{review&&selected&&game&&<Review sheets={timeline.games.map(g=>{
  const v=matchingVod(vods,seriesId,g.gameNumber);
  return {game:g,seriesId,points,teams:g.teamNames??sides,vod:v,anchor:manualAnchors.current[anchorKey(seriesId,g.gameNumber)]??v?.gameStartVideoSecond??null};
})} ref={editor} key={game.gameId} game={game} seriesId={seriesId} points={gamePoints} teams={sides} anchor={anchor} vod={vod} selected={selected} pick={picked}/>}
</div><aside className="card moments-card"><div className="section-heading"><div><div className="eyebrow">GAME {gameNo}</div><h2>Turning points</h2></div><span className="pill">{gamePoints.length} moments</span></div><div className="ordering" role="group" aria-label="Moment order"><button aria-pressed={!impact} onClick={()=>setImpact(false)}>By time</button><button aria-pressed={impact} disabled={review} onClick={()=>setImpact(true)}>By impact</button></div><TeamKey blue={blue} red={teamNames.find(n=>n!==blue)??'Opponent'}/><div className="moment-list" key={seriesId+gameNo+impact}>{orderMoments(gamePoints,impact).map((m,i)=><article key={m.type+m.gameClockSecond+i}><button className="moment-row" aria-pressed={selected===m} key={`${m.type}-${m.gameClockSecond}-${i}`} onClick={()=>picked(m)}><span className="map-block"><span className="moment-time">{clock(m.gameClockSecond)}</span><MiniMap point={m} teams={sides}/></span><span className="moment-body"><span className="moment-title"><SymbolBadge type={m.type}/>{m.type.replaceAll('-',' ')}</span><span className="moment-reason">{m.reason}</span><span className="moment-meta">{teams[m.team??'']??m.team??'—'} <b>{fmt(m.goldBefore)} → {fmt(m.goldAfter)}</b></span></span><span className="jump">{anchor===null?'':'↗'}</span></button>{!tablet&&game&&<Explanation game={game} point={m} teams={sides}/>}{tablet&&<button className="detail-link" onClick={()=>{
  picked(m);setDetailTab(true);
  if(!panelTab.current?.offsetWidth){
    const panel=document.querySelector<HTMLDetailsElement>('.focus-evidence details');
    if(panel){panel.open=true;panel.querySelector('summary')?.focus()}
  }
}}>Why this moment? · impact {m.score.toLocaleString()}</button>}</article>)}{gamePoints.length===0&&<div className="empty">No turning points matched the current rules for this game.</div>}</div><div className="moments-foot">{vod?'Select a moment to seek in the broadcast.':'Local timeline · No mapped broadcast'}</div></aside></div></div></>}</>}</main><footer><span>Turning Point · local demo</span><span>{demo?(patternsView&&tool==='Draft'?'Public drafts · CC BY-SA 3.0':'SYNTHETIC · Fictional matches'):'GRID-derived files remain local and are not redistributed.'}</span></footer></div>}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);


