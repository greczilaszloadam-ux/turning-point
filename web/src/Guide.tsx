import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {shortcuts,tourSteps} from './shortcuts.js';
import './guide.css';

type Box={top:number;left:number;width:number;height:number};
const PAD=8;

/** First visible element for a tour step, or null. */
function targetOf(selector:string|null):HTMLElement|null{
  if(!selector)return null;
  for(const el of document.querySelectorAll<HTMLElement>(selector)){
    const r=el.getBoundingClientRect();
    if(r.width>0&&r.height>0)return el;
  }
  return null;
}

/** Where the card goes: below the highlighted part if there is room, else above, else centred. */
export function cardPlace(box:Box|null,view:{width:number;height:number},card:{width:number;height:number}){
  if(!box)return {top:Math.max(16,(view.height-card.height)/2),left:Math.max(16,(view.width-card.width)/2)};
  const left=Math.min(Math.max(16,box.left),Math.max(16,view.width-card.width-16));
  const below=box.top+box.height+PAD+12;
  if(below+card.height<=view.height-16)return {top:below,left};
  const above=box.top-PAD-12-card.height;
  if(above>=16)return {top:above,left};
  return {top:Math.max(16,view.height-card.height-16),left};
}

function Tour({close}:{close:()=>void}){
  const [step,setStep]=useState(0);
  const [box,setBox]=useState<Box|null>(null);
  const [place,setPlace]=useState({top:0,left:0});
  const card=useRef<HTMLDivElement>(null);
  const next=useRef<HTMLButtonElement>(null);
  const [selector,title,text]=tourSteps[step];
  const last=step===tourSteps.length-1;
  useLayoutEffect(()=>{
    const measure=()=>{
      const el=targetOf(selector);
      const r=el?.getBoundingClientRect();
      const b=r?{top:r.top-PAD,left:r.left-PAD,width:r.width+PAD*2,height:Math.min(r.height+PAD*2,window.innerHeight*0.6)}:null;
      setBox(b);
      const c=card.current?.getBoundingClientRect();
      setPlace(cardPlace(b,{width:window.innerWidth,height:window.innerHeight},{width:c?.width??440,height:c?.height??240}));
    };
    targetOf(selector)?.scrollIntoView({block:'center',behavior:'instant' as ScrollBehavior});
    measure();
    window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);
    return ()=>{window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true)};
  },[step,selector]);
  useEffect(()=>{next.current?.focus()},[step]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();close()}
      else if(e.key==='Tab'){
        // The page behind the tour is covered, so keep the keyboard on the card.
        const all=[...card.current?.querySelectorAll('button')??[]],i=all.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();all[(i+(e.shiftKey?-1:1)+all.length)%all.length]?.focus();
      }
      else if(e.key==='ArrowRight'){e.preventDefault();last?close():setStep(step+1)}
      else if(e.key==='ArrowLeft'&&step>0){e.preventDefault();setStep(step-1)}
    };
    window.addEventListener('keydown',key,true);
    return ()=>window.removeEventListener('keydown',key,true);
  },[step,last,close]);
  return <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
    {box?<div className="tour-spot" style={box}/>:<div className="tour-dim"/>}
    <div ref={card} className="guide tour-card" style={place}>
      <div className="eyebrow">GUIDED TOUR · {step+1} OF {tourSteps.length}</div>
      <div aria-live="polite"><h2 id="tour-title">{title}</h2><p>{text}</p></div>
      <div className="step-track" aria-hidden="true">{tourSteps.map(([,t],i)=><span key={t} className={i<=step?'done':''}/>)}</div>
      <div className="guide-actions">
        <button className="tour-skip" onClick={close}>Skip tour</button>
        <span className="tour-nav">
          {step>0&&<button onClick={()=>setStep(step-1)}>Back</button>}
          <button ref={next} className="tour-next" onClick={()=>last?close():setStep(step+1)}>{last?'Finish':'Next'}</button>
        </span>
      </div>
    </div>
  </div>;
}

export function Guide({mode,close,restart}:{mode:'tour'|'help';close:()=>void;restart:()=>void}){
  const el=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    if(mode!=='help')return;
    const dialog=el.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[mode]);
  if(mode==='tour')return <Tour close={close}/>;
  return <dialog ref={el} className="guide" aria-labelledby="guide-title" onCancel={close}>
    <div className="eyebrow">TURNING POINT</div>
    <h2 id="guide-title">Keyboard shortcuts</h2>
    <dl>{shortcuts.map(([key,text])=><div key={key}><dt><kbd>{key}</kbd></dt><dd>{text}</dd></div>)}</dl>
    <p>Shortcuts pause while you type. Press Esc to close this panel.</p>
    <div className="guide-actions"><button onClick={restart}>Take the guided tour</button><button onClick={close}>Done</button></div>
  </dialog>
}
