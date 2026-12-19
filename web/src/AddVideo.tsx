import {useState} from 'react';
import {youtubeId,parseTime,linkStart} from './vodStore.js';

export interface AddVideoProps{
  gameNumber:number;
  current?:string;
  save:(youtubeUrl:string,start:number|null)=>Promise<string>;
  onCancel?:()=>void;
}

/** Link a YouTube broadcast to the selected game. The start time is optional: Sync can set it later. */
export function AddVideo({gameNumber,current,save,onCancel}:AddVideoProps){
  const [link,setLink]=useState(current??'');
  const [start,setStart]=useState('');
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const id=youtubeId(link);
  const fromLink=id?linkStart(link):null;
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!id){setNote('Paste a YouTube link, for example https://www.youtube.com/watch?v=…');return}
    const typed=start.trim()?parseTime(start):fromLink;
    if(start.trim()&&typed===null){setNote('Write the start as 1:41:31 or as seconds.');return}
    setBusy(true);
    try{setNote(await save(link,typed))}catch(err){setNote((err as Error).message)}finally{setBusy(false)}
  };
  return <form className="add-video" onSubmit={submit} aria-label={'Add a video for game '+gameNumber}>
    <label htmlFor="add-video-link">YouTube link for game {gameNumber}</label>
    <input id="add-video-link" type="text" inputMode="url" autoComplete="off" placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={e=>setLink(e.target.value)}/>
    <label htmlFor="add-video-start">Game starts at (video time, optional)</label>
    <input id="add-video-start" placeholder={fromLink!=null?String(fromLink)+' s (from the link)':'e.g. 1:41:31'} value={start} onChange={e=>setStart(e.target.value)}/>
    <p className="add-video-hint">Don't know the start? Leave it empty. For official live-stream archives it is found automatically. Otherwise pause where the in-game clock shows, type that clock under Sync and press Sync.</p>
    <div className="add-video-actions">
      <button type="submit" disabled={busy}>{busy?'Saving…':current?'Save video':'Add video'}</button>
      {onCancel&&<button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
    </div>
    <p role="status" className="add-video-note">{note}</p>
  </form>;
}
