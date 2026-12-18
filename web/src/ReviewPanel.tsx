import {MiniMap} from './MiniMap.js';
import React,{useEffect,useRef,useState} from 'react';
import {downloadSheet,empty,loadReview,reviewKey,tags,type Annotation,type Sheet} from './review.js';
import type {Moment} from './model.js';

type Props=Omit<Sheet,'read'> & {selected:Moment;pick:(m:Moment)=>void};
export function Review(props:Props){
  const {points,selected,seriesId,pick}=props;
  const index=points.indexOf(selected);
  const draft=useRef(new Map<string,Annotation>());
  const [warning,warn]=useState(false);
  const [,refresh]=useState(0);
  const id=(m:Moment)=>reviewKey(seriesId,m);
  const read=(m:Moment)=>{
    const key=id(m);
    if(!draft.current.has(key)){
      try{draft.current.set(key,loadReview(key))}
      catch{draft.current.set(key,empty())}
    }
    return draft.current.get(key)!;
  };
  const entry=read(selected);
  function edit(patch:Partial<Annotation>){
    const value={...entry,...patch};
    draft.current.set(id(selected),value);
    try{localStorage.setItem(id(selected),JSON.stringify(value))}
    catch{warn(true)}
    refresh(n=>n+1);
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target instanceof HTMLElement &&
        (e.target.isContentEditable||e.target.closest('input,textarea,select')))return;
      const move=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
      if(move && points[index+move]){e.preventDefault();pick(points[index+move])}
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[points,index,pick]);
  useEffect(()=>{if(points.some(m=>{try{loadReview(id(m));return false}catch{return true}}))warn(true)},[seriesId]);
  const progress=points.filter(m=>read(m).tag||read(m).note.trim()).length;
  return <section className="card review">
    <div className="review-nav">
      <button disabled={index<=0} onClick={()=>pick(points[index-1])}>← Prev</button>
      <span aria-live="polite">Moment {index+1} of {points.length}</span>
      <button disabled={index===points.length-1} onClick={()=>pick(points[index+1])}>Next →</button>
    </div>
    <div className="meter"><div style={{width:(index+1)/points.length*100+'%'}}/></div>
    <div style={{display:'flex',gap:12,alignItems:'center'}}><div><MiniMap point={selected} teams={props.teams}/></div><h2>{selected.reason}</h2></div>
    <label>Tag<select value={entry.tag} onChange={e=>edit({tag:e.target.value})}>
      <option value="">Untagged</option>{tags.map(tag=><option key={tag}>{tag}</option>)}
    </select></label>
    <label>Note<textarea rows={4} value={entry.note} placeholder="What should we do differently?" onChange={e=>edit({note:e.target.value})}/></label>
    <div className="review-status" role="status">{warning?'Storage unavailable. Export before leaving this game.':progress+' annotated · Saved in this browser'}</div>
    <button className="export" onClick={()=>downloadSheet({...props,read})}>Export review sheet ↓</button>
    <small>Markdown · Local use only</small>
  </section>;
}
