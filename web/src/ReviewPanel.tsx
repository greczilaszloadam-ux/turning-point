import {discordReview,htmlReview} from './share.js';
import {downloadMarkdown} from './review.js';
import {MiniMap} from './MiniMap.js';
import React,{useEffect,useRef,useState} from 'react';
import {downloadSheet,empty,loadReview,reviewKey,tags,type Annotation,type Sheet} from './review.js';
import type {Moment} from './model.js';

type Props=Omit<Sheet,'read'> & {sheets:Omit<Sheet,'read'>[];selected:Moment;pick:(m:Moment)=>void};
export type ReviewHandle={action:(key:'T'|'N'|'E')=>void};
export const Review=React.forwardRef<ReviewHandle,Props>(function Review(props,ref){
  const tag=useRef<HTMLSelectElement>(null),note=useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref,()=>({action(key){
    if(key==='E')downloadSheet({...props,read});
    else (key==='T'?tag:note).current?.focus();
  }}));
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
  const [whole,scope]=useState(false);
  const [messages,show]=useState(false);
  const sheets=(whole?props.sheets:[props]).map(s=>({...s,read}));
  const entry=read(selected);
  function edit(patch:Partial<Annotation>){
    const value={...entry,...patch};
    draft.current.set(id(selected),value);
    try{localStorage.setItem(id(selected),JSON.stringify(value))}
    catch{warn(true)}
    refresh(n=>n+1);
  }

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
    <label>Tag<select ref={tag} value={entry.tag} onChange={e=>edit({tag:e.target.value})}>
      <option value="">Untagged</option>{tags.map(tag=><option key={tag}>{tag}</option>)}
    </select></label>
    <label>Note<textarea ref={note} rows={4} value={entry.note} placeholder="What should we do differently?" onChange={e=>edit({note:e.target.value})}/></label>
    <div className="review-status" role="status">{warning?'Storage unavailable. Export before leaving this game.':progress+' annotated · Saved in this browser'}</div>
    <button className="export" onClick={()=>downloadSheet({...props,read})}>Export review sheet ↓</button>
    <small>Markdown · Local use only</small>
    <details className="share">
      <summary>Share or print review</summary>
      <label>Include<select value={whole?'all':'one'} onChange={e=>scope(e.target.value==='all')}>
        <option value="one">Current game</option><option value="all">Entire series</option>
      </select></label>
      <button onClick={()=>downloadMarkdown(htmlReview(sheets),'review-'+seriesId+(whole?'':'-g'+props.game.gameNumber)+'.html','text/html')}>HTML · Print to PDF ↓</button>
      <button aria-expanded={messages} onClick={()=>show(!messages)}>Discord text</button>
      {messages&&discordReview(sheets).map((text,i)=><label key={i}>Message {i+1} · {text.length}/2000<textarea readOnly rows={5} value={text} onFocus={e=>e.target.select()}/></label>)}
      <small>Keep licensed game data local. Nothing is sent.</small>
    </details>
  </section>;
});
