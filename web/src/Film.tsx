import React,{useEffect,useRef,useState,useLayoutEffect} from 'react';
import {clock,exportPlaylist,playlist,type Anchors,type Clip} from './playlist.js';
import {downloadMarkdown,loadReview,tags} from './review.js';
import type {Timeline,Moment,Vod} from './model.js';
import './film.css';

type Props={label:string;exit:()=>void}&({results:Clip[]}|{timeline:Timeline;points:Moment[];vods:Vod[];anchors:Anchors});
type Player={loadVideoById:(clip:{videoId:string;startSeconds:number;endSeconds:number})=>void;
  getCurrentTime:()=>number;getPlayerState:()=>number;pauseVideo:()=>void;playVideo:()=>void;destroy:()=>void};

export function Film(props:Props){
  const {label,exit}=props;
  const search='results' in props;
  const dialog=useRef<HTMLDialogElement>(null);
  const host=useRef<HTMLDivElement>(null),player=useRef<Player|null>(null);
  const [tag,setTag]=useState<string>(tags[0]);
  const [index,move]=useState(-1),[replays,replay]=useState(0);
  const [ready,setReady]=useState(false),[error,setError]=useState('');
  let clips:Clip[]=[];
  let unavailable=false;
  try{clips=search?props.results:playlist(props.timeline,props.points,props.vods,props.anchors,tag,loadReview)}catch{unavailable=true}
  const clip=clips[index],video=clip?.video;
  const count=clips.length;
  const hasVideo=clips.some(c=>c.video);
  const finished=index>=count&&index>=0;
  useLayoutEffect(()=>{
    const modal=dialog.current!;
    modal.showModal();
    return ()=>modal.close();
  },[]);
  useEffect(()=>{
    if(!hasVideo)return;
    const box=host.current!;
    let active=true;
    const w=window as any;
    const mount=()=>{
      if(!active)return;
      const slot=document.createElement('div');
      box.appendChild(slot);
      player.current=new w.YT.Player(slot,{playerVars:{playsinline:1},events:{
        onReady:()=>{if(active)setReady(true)},
        onError:()=>{if(active)setError('Playback unavailable. Open the link or skip this clip.')},
        onAutoplayBlocked:()=>{if(active)setError('Use the player’s Play button to resume.')}
      }});
    };
    const previous=w.onYouTubeIframeAPIReady;
    const loaded=()=>{previous?.();mount()};
    if(w.YT?.Player)mount();
    else{
      w.onYouTubeIframeAPIReady=loaded;
      if(!document.querySelector('script[data-youtube-api]')){
        const script=document.createElement('script');
        script.dataset.youtubeApi='true';
        script.src='https://www.youtube.com/iframe_api';
        document.head.appendChild(script);
      }
    }
    const timer=setTimeout(()=>{if(!w.YT?.Player)setError('Player unavailable. Use the clip links instead.')},10000);
    return ()=>{
      active=false;clearTimeout(timer);
      if(w.onYouTubeIframeAPIReady===loaded)w.onYouTubeIframeAPIReady=previous;
      player.current?.destroy();player.current=null;setReady(false);
    };
  },[hasVideo]);
  useEffect(()=>{
    const p=player.current;
    setError('');
    if(!ready||!p)return;
    if(!video){p.pauseVideo();return}
    const {id,start,end}=video;
    p.loadVideoById({videoId:id,startSeconds:start,endSeconds:end});
    // Wait until this clip has actually started before interpreting an ended state.
    let started=false;
    const timer=setInterval(()=>{
      const now=p.getCurrentTime(),state=p.getPlayerState();
      if(state===1&&now>=start-3&&now<end)started=true;
      if(started&&(state===0||(state===1&&now>=end))){
        clearInterval(timer);
        move(n=>n===index?n+1:n);
      }
    },150);
    return ()=>clearInterval(timer);
  },[ready,index,replays,video?.id,video?.start,video?.end]);
  const title=clip?'Clip '+(index+1)+' of '+count+' · '+(clip.series??label)+' G'+clip.point.gameNumber+' · '+clock(clip.point.gameClockSecond):
    finished?'Session complete':'Film session';
  return <dialog className="film" aria-labelledby="film-title" ref={dialog} onCancel={exit}
    onKeyDown={e=>{
      if(e.target instanceof HTMLSelectElement||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key.toLowerCase()==='p'){e.preventDefault();exit()}
      if(!clip)return;
      if(e.key==='ArrowRight'||e.key.toLowerCase()==='j')move(index+1);
      if((e.key==='ArrowLeft'||e.key.toLowerCase()==='k')&&index>0)move(index-1);
      if(e.key===' '&&video&&ready&&player.current&&!(e.target instanceof HTMLButtonElement)){
        e.preventDefault();const p=player.current;p.getPlayerState()===1?p.pauseVideo():p.playVideo();
      }
    }}>
    <header><h2 id="film-title" aria-live="polite">{title}</h2><button onClick={exit}>Exit session</button></header>
    <div className="film-body" tabIndex={0}>
      <div className="film-tools">{search?<strong>Search results</strong>:<label>Review tag <select value={tag} onChange={e=>{move(-1);setTag(e.target.value)}}>
        {tags.map(t=><option key={t}>{t}</option>)}</select></label>}
        <button disabled={!count} onClick={()=>downloadMarkdown(exportPlaylist(label,search?'Results':tag,clips),'film-'+(search?'search':props.timeline.seriesId)+'.md')}>Export playlist</button>
      </div>
      {unavailable?<p>Browser storage unavailable.</p>:!count?<p>No moments with this tag. Add one in Review mode or choose another tag.</p>:
        <p>{count} moments · {clips.filter(c=>c.video).length} linked · 10 seconds either side of each moment</p>}
      <div hidden={!video} className="film-player" ref={host}/>
      {clip&&<><h3>{clip.point.reason}</h3>
        {clip.note&&<blockquote>{clip.note}</blockquote>}
        {video?<a href={video.url} target="_blank" rel="noreferrer">Open this clip on YouTube ↗</a>:
        <p>No linked clip. Use Next to continue reviewing the timeline.</p>}</>}
      {error&&<p role="status">{error}</p>}
      {!clip&&<ol>{clips.map((c,i)=><li key={i}><button onClick={()=>move(i)}>{c.series&&c.series+' · '}G{c.point.gameNumber} · {clock(c.point.gameClockSecond)} · {c.point.type}</button></li>)}</ol>}
    </div>
    <div className="film-controls">
      {clip?<><button disabled={index===0} onClick={()=>move(index-1)}>Previous</button>
        <button disabled={!video} onClick={()=>replay(n=>n+1)}>Replay clip</button>
        <button onClick={()=>move(index+1)}>Skip clip</button>
        <button className="primary" onClick={()=>move(index+1)}>Next</button></>:
        <button className="primary" disabled={!count} onClick={()=>move(0)}>{finished?'Restart session':'Start session'}</button>}
    </div>
  </dialog>
}
