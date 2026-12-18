import {momentOffset,syncAnchor,type Timeline,type Vod,type Moment} from '../../web/src/model.js';
const picker=document.querySelector('select')!;
const output=document.querySelector('output')!;
const buttons=document.querySelector('#moments')!;
const api=async<T>(path:string):Promise<T>=>{
  const r=await fetch('/api/'+path);
  if(!r.ok)throw Error('Start npm run dev on port 5173 and generate the demo outputs.');
  return r.json();
};
const clock=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
let player:any;
let version=0;
let readout:number|undefined;
async function load(vod:Vod){
  const v=++version;
  clearInterval(readout);
  buttons.replaceChildren();
  const id=new URL(vod.youtubeUrl).searchParams.get('v');
  let anchor=vod.gameStartVideoSecond;
  const [timeline,points]=await Promise.all([api<Timeline>('series/'+vod.seriesId),api<Moment[]>('points/'+vod.seriesId)]);
  if(v!==version)return;
  const game=timeline.games.find(g=>g.gameNumber===vod.gameNumber)!;
  player.cueVideoById({videoId:id,startSeconds:anchor??0});
  output.textContent='Start '+(anchor??'unknown');
  document.querySelector<HTMLButtonElement>('#sync')!.onclick=()=>{
    clearInterval(readout);
    const next=syncAnchor(player.getCurrentTime(),document.querySelector('input')!.valueAsNumber,game.pauses);
    if(next!==null)anchor=next;
    output.textContent=next===null?'Check both clocks':'Start '+next.toFixed(1);
  };
  const seen=new Set<number>();
  for(const p of points){
    if(p.gameNumber!==game.gameNumber||seen.has(p.gameClockSecond))continue;
    seen.add(p.gameClockSecond);
    const b=document.createElement('button');
    b.textContent=clock(p.gameClockSecond)+' '+p.type;
    b.onclick=()=>{
      if(anchor===null)return;
      for(const other of buttons.children)other.setAttribute('aria-pressed',String(other===b));
      const target=momentOffset(p,anchor,game.pauses);
      output.textContent='Target '+clock(p.gameClockSecond)+' • VOD '+target.toFixed(1);
      player.seekTo(target,true);
      // Keep frames decoding. Pausing an unstarted embed can leave a black frame.
      player.mute();
      player.playVideo();
      clearInterval(readout);
      readout=window.setInterval(()=>{
        const delta=player.getCurrentTime()-target;
        output.textContent=Math.abs(delta)>90?'Seeking…':
          'Target '+clock(p.gameClockSecond)+' • Expected now '+clock(p.gameClockSecond+delta)+' • '+delta.toFixed(1)+' s elapsed';
      },150);
    };
    buttons.append(b);
    if(seen.size===5)break;
  }
}
(window as any).onYouTubeIframeAPIReady=async()=>{
  try{
    const rows=await api<Vod[]>('vods');
    rows.forEach(v=>picker.add(new Option(v.seriesId+' G'+v.gameNumber)));
    const render=()=>load(rows[picker.selectedIndex]!).catch(e=>output.textContent=e.message);
    player=new (window as any).YT.Player('player',{videoId:new URL(rows[0]!.youtubeUrl).searchParams.get('v'),events:{
      onReady:()=>{player.mute();picker.onchange=render;render()},
      onStateChange:({data}:any)=>{if(data===1&&player.getAvailablePlaybackRates().includes(0.25))player.setPlaybackRate(0.25)}
    }});
  }catch(e){output.textContent=String(e)}
};
const apiScript=document.createElement('script');
apiScript.src='https://www.youtube.com/iframe_api';
document.head.append(apiScript);
