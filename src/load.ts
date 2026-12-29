import {createReadStream} from 'node:fs';
import {createZstdDecompress} from 'node:zlib';
import {createInterface} from 'node:readline';
import {nearbyPlayers} from './presence.js';
import type {DraftIndex} from './draft.js';
import {basename} from 'node:path';
import type {Envelope,SeriesTimeline,GameTimeline,Mark,Entity} from './types.js';

export const MAX_CLOCK_JUMP=600;

function mark(position:any,name:unknown,team:unknown):Mark[]{
  if(!team||!name||!Number.isFinite(position?.x)||!Number.isFinite(position?.y))return [];
  return [{x:position.x,y:position.y,name:String(name),team:String(team)}];
}
function actorMarks(actor?:Entity){
  const state=actor?.state;
  return mark(state?.game?.position??state?.position,state?.name??actor?.id,state?.teamId);
}

export async function loadSeries(path:string,drafts?:DraftIndex):Promise<SeriesTimeline>{
  const games=new Map<string,GameTimeline>(),clockByGame=new Map<string,number>(),lastSampleAt=new Map<string,number>();
  let currentGameId='';
  const src=createReadStream(path);
  const input=path.endsWith('.zst')?src.pipe(createZstdDecompress()):src;
  if(input!==src)src.on('error',error=>input.destroy(error));
  const lines=createInterface({input,crlfDelay:Infinity});
  let row=0;
  for await(const line of lines){
    row++;
    if(!line.trim())continue;
    let env:Envelope;
    // Stop on a damaged feed: skipping events would quietly change kills and gold.
    try{env=JSON.parse(line)}catch{throw Error(basename(path)+' line '+row+' is not valid JSON. The file may be cut off; download it again.')}
    if(!Array.isArray(env?.events))throw Error(basename(path)+' line '+row+' has no events list.');
    for(const ev of env.events){
      if(ev.type==='series-started-game'){
        const start=ev.actor?.stateDelta?.games?.at(-1);
        if(start?.id){
          currentGameId=start.id;
          if(!games.has(start.id))games.set(start.id,{
            gameId:start.id,gameNumber:games.size+1,durationSeconds:0,gold:[],kills:[],objectives:[],pauses:[]
          });
        }
      }
      const states:any[]=ev.seriesState?.games??[];
      if(drafts&&ev.includesFullState){
        for(const state of states){
          if(state?.id&&Array.isArray(state.draftActions))drafts.record(state.id,state.draftActions);
        }
      }
      const sg=states.find(x=>x?.id===currentGameId)??states.at(-1);
      if(drafts&&sg?.id){
        for(const team of sg.teams??[]){
          if(team?.id&&team.players?.length)drafts.roles.observe(sg.id,team.id,team.players);
        }
      }
      const id=sg?.id??currentGameId;
      if(sg?.id && typeof sg.clock?.currentSeconds==='number'){
        // Some feeds send one bogus clock value (e.g. 752154 s) at the end of a game: ignore forward jumps over 10 minutes.
        const prev=clockByGame.get(id),now=sg.clock.currentSeconds;
        if(prev===undefined||now-prev<=MAX_CLOCK_JUMP)clockByGame.set(id,now);
      }
      const game=games.get(id);
      if(!game)continue;
      const second=clockByGame.get(id)??game.durationSeconds;
      game.durationSeconds=Math.max(game.durationSeconds,second);
      const ts:any[]=sg?.teams??[];
      for(const tm of ts)if(tm?.id&&tm.name)(game.teamNames??={})[tm.id]=tm.name;
      const last=lastSampleAt.get(id);
      if(sg?.id && ts.length===2 && ts.every(t=>typeof t?.netWorth==='number') && (last===undefined||second-last>=10)){
        const teams:Record<string,number>=Object.fromEntries(ts.map(t=>[String(t.id),t.netWorth]));
        // Keep one team order for the whole game: the feed may list the teams in a different order later.
        const order=game.gold[0]?Object.keys(game.gold[0].teams):Object.keys(teams);
        const vals=order.map(k=>teams[k]??NaN);
        if(vals.every(Number.isFinite)){
          const players=ts.flatMap(t=>(t.players??[]).flatMap((p:any)=>mark(p.position,p.name??p.id,t.id)));
          game.gold.push({second,teams,difference:vals[0]-vals[1],players});
          lastSampleAt.set(id,second);
        }
      }
      const {actor,target,type}=ev;
      const nearby=()=>{
        const center=target?.state?.game?.position??target?.state?.position??actor?.state?.game?.position??actor?.state?.position;
        const roster=ts.flatMap(t=>(t.players??[]).flatMap((p:any)=>mark(p.position,p.name??p.id,t.id)));
        return nearbyPlayers(center,[...actorMarks(actor),...actorMarks(target),...roster]);
      };
      if(type==='player-killed-player'){
        const players=[...actorMarks(actor),...actorMarks(target)];
        game.kills.push({nearby:nearby(),second,killer:actor?.state?.name??actor?.id,victim:target?.state?.name??target?.id,
          team:actor?.state?.teamId,position:actor?.state?.game?.position??actor?.state?.position??target?.state?.game?.position??target?.state?.position,players});
      }
      if(type.startsWith('player-completed-slay')||/^(team|player)-completed-destroy/.test(type)){
        const team=type.startsWith('player-')?actor?.state?.teamId:actor?.id;
        const teamSnapshot=type==='team-completed-destroyFortifier'
          ? (actor?.state?.game?.players??[]).flatMap((p:any)=>mark(p.position,p.name??p.id,team))
          : undefined;
        game.objectives.push({nearby:nearby(),second,kind:type,team:team==null?undefined:String(team),players:actorMarks(actor),teamSnapshot});
      }
      if(type==='series-paused-game'||type==='series-resumed-game')
        game.pauses.push({second,resumed:type==='series-resumed-game',occurredAt:env.occurredAt});
      if(type==='team-won-game')game.winner=actor?.state?.name??actor?.id;
    }
  }
  const file=basename(path);
  return {seriesId:file.match(/events_(\d+)_grid/)?.[1]??file.match(/(\d+)/)?.[1]??'',games:[...games.values()]};
}
