import React,{useEffect,useRef,useState} from 'react';
import {shortcuts,tourSteps} from './shortcuts.js';
import './guide.css';

export function Guide({mode,close,restart}:{mode:'tour'|'help';close:()=>void;restart:()=>void}){
  const [step,advance]=useState(0);
  const el=useRef<HTMLDialogElement>(null);
  const tour=mode==='tour';
  useEffect(()=>{
    const dialog=el.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={el} className="guide" aria-labelledby="guide-title" onCancel={close}>
    <div className="eyebrow">{tour?'WELCOME · STEP '+(step+1)+' OF 3':'TURNING POINT'}</div>
    <div aria-live="polite">
      <h2 id="guide-title">{tour?tourSteps[step][0]:'Keyboard shortcuts'}</h2>
      {tour&&<p>{tourSteps[step][1]}</p>}
    </div>
    {tour?<><div className="step-track" aria-hidden="true">{tourSteps.map(([title],i)=><span key={title} className={i<=step?'done':''}/>)}</div>
      <div className="guide-actions"><button onClick={close}>Skip</button>
        <button onClick={()=>step===2?close():advance(step+1)}>{step===2?'Done':'Next'}</button>
      </div></>:<>
      <dl>{shortcuts.map(([key,text])=><div key={key}><dt><kbd>{key}</kbd></dt><dd>{text}</dd></div>)}</dl>
      <p>Shortcuts pause while you type. Press Esc to close this panel.</p>
      <div className="guide-actions"><button onClick={restart}>Replay tour</button><button onClick={close}>Done</button></div>
    </>}
  </dialog>
}
