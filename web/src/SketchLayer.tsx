import React,{useEffect,useRef,useState} from 'react';
import {addPoint,COLORS,loadSketch,norm,saveSketch,strokePath,type Stroke} from './sketch.js';

/** Overlay for the video box. While drawing is on, it takes the pointer (the video is paused by onStart). */
export function Sketch({storageKey,onStart}:{storageKey:string;onStart?:()=>void}){
  const box=useRef<SVGSVGElement>(null);
  const [on,setOn]=useState(false),[kind,setKind]=useState<Stroke['kind']>('arrow'),[color,setColor]=useState<string>(COLORS[0]);
  const [strokes,setStrokes]=useState<Stroke[]>([]),[draft,setDraft]=useState<Stroke|null>(null);
  const [size,setSize]=useState({w:640,h:360});
  const store=typeof localStorage==='undefined'?undefined:localStorage;
  useEffect(()=>{setStrokes(loadSketch(store,storageKey));setDraft(null);setOn(false)},[storageKey]);
  useEffect(()=>{
    const el=box.current;if(!el)return;
    const measure=()=>setSize({w:el.clientWidth||640,h:el.clientHeight||360});
    const o=new ResizeObserver(measure);measure();o.observe(el);return()=>o.disconnect();
  },[]);
  const at=(e:React.PointerEvent)=>{const r=box.current!.getBoundingClientRect();return norm(e.clientX-r.left,e.clientY-r.top,r.width,r.height)};
  const commit=(next:Stroke[])=>{setStrokes(next);saveSketch(store,storageKey,next)};
  return <>
    <svg ref={box} className={on?'sketch drawing':'sketch'} role="img" aria-label={strokes.length+' drawings on this moment'}
      onPointerDown={e=>{if(!on)return;(e.target as Element).setPointerCapture?.(e.pointerId);setDraft({kind,color,points:[at(e)]})}}
      onPointerMove={e=>{if(draft)setDraft({...draft,points:draft.kind==='arrow'?[draft.points[0],at(e)]:addPoint(draft.points,at(e))})}}
      onPointerCancel={()=>setDraft(null)}
      onPointerUp={()=>{if(draft&&draft.points.length>1)commit([...strokes,draft]);setDraft(null)}}>
      {[...strokes,...(draft?[draft]:[])].map((s,i)=><path key={i} d={strokePath(s,size.w,size.h)} stroke={s.color} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>
    <div className="sketch-tools" role="toolbar" aria-label="Drawing tools">
      <button aria-pressed={on} onClick={()=>{if(!on)onStart?.();setOn(!on)}}>{on?'Done drawing':'Draw on video'}</button>
      {on&&<>
        <button aria-pressed={kind==='arrow'} onClick={()=>setKind('arrow')}>Arrow</button>
        <button aria-pressed={kind==='free'} onClick={()=>setKind('free')}>Free</button>
        {COLORS.map(c=><button key={c} className="swatch" aria-label={'Colour '+c} aria-pressed={color===c} style={{background:c}} onClick={()=>setColor(c)}/>)}
        <button disabled={!strokes.length} onClick={()=>commit(strokes.slice(0,-1))}>Undo</button>
        <button disabled={!strokes.length} onClick={()=>commit([])}>Clear</button>
      </>}
      {!on&&strokes.length>0&&<small>{strokes.length} saved on this moment (this browser only)</small>}
    </div>
  </>;
}
