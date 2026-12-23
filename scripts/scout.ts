import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {metadata,starter} from './metadata.js';
import {loadSeries} from '../src/load.js';
import {DraftIndex} from '../src/draft.js';
import {jungleOpenings} from '../src/jungle.js';
import {detectMoments} from '../src/detect.js';
import {scoutGame,type ScoutGame} from '../src/scout.js';

const dir=resolve('out/scout');
await mkdir(dir,{recursive:true});
const count=4;
const part=Number(process.argv[2]);
if(Number.isNaN(part)){
  const chunks=await Promise.all(Array.from({length:count},async(_,i)=>{
    await promisify(execFile)(process.execPath,[process.argv[1],String(i)]);
    return JSON.parse(await readFile(resolve(dir,'part'+i+'.json'),'utf8')) as ScoutGame[];
  }));
  const games=chunks.flat().sort((a,b)=>b.date.localeCompare(a.date)||a.gameNumber-b.gameNumber);
  await writeFile(resolve(dir,'index.json'),JSON.stringify(games));
  console.log({series:new Set(games.map(g=>g.seriesId)).size,games:games.length,teams:new Set(games.flatMap(g=>g.teams)).size});
}else{
  const games:ScoutGame[]=[];
  const rows=(await metadata('meta/games.csv')).filter(r=>r.title==='lol'&&r.session_valid==='True'&&r.finished==='True');
  const index=await metadata('lol/series.csv');
  const rosters=new Map<string,Record<string,string[]>>();
  for(const r of await metadata('meta/rosters.csv')){
    if(r.title!=='lol'||r.participation_status!=='active'||!r.character_name)continue;
    const draft=rosters.get(r.game_id)??Object.create(null);
    (draft[r.team_name]??=[]).push(r.character_name);
    rosters.set(r.game_id,draft);
  }
  for(const r of index.filter((_,i)=>i%count===part)){
    const id=r.series_id;
    if(!/^\d+$/.test(id))throw Error('Invalid series id');
    const valid=rows.filter(x=>x.series_id===id);
    if(!valid.length)continue;
    const drafts=new DraftIndex();
    const series=await loadSeries(resolve(starter,'lol/events_'+id+'_grid.jsonl.zst'),drafts);
    series.games=series.games.filter(g=>valid.some(x=>x.game_id===g.gameId));
    for(const g of series.games){
      const x=valid.find(a=>a.game_id===g.gameId)!;
      g.gameNumber=Number(x.game_number);
      g.teamNames={[x.team1_id]:x.team1_name,[x.team2_id]:x.team2_name};
      g.winner=g.teamNames[x.winner_team_id]??g.winner;
    }
    const points=detectMoments(series);
    for(const g of series.games){
      const x=valid.find(a=>a.game_id===g.gameId)!;
      games.push(scoutGame({seriesId:id,date:r.scheduled_start,tournament:r.event,opponent:x.team2_name},g,points,
        {[x.team1_name]:x.team1_side,[x.team2_name]:x.team2_side},x.patch,rosters.get(g.gameId),
        drafts.forGame(g.gameId,g.teamNames!),drafts.roles.forGame(g),
        drafts.steps(g.gameId,g.teamNames!),jungleOpenings(g,drafts.roles.junglers(g))));
    }
    if(series.games.length!==valid.length)throw Error('Incomplete series '+id);
    await writeFile(resolve(dir,id+'.json'),JSON.stringify(series));
    await writeFile(resolve(dir,id+'-points.json'),JSON.stringify(points));
  }
  await writeFile(resolve(dir,'part'+part+'.json'),JSON.stringify(games));
}
