/**
 * Builds data/public-drafts.json from Leaguepedia (lol.fandom.com, CC BY-SA 3.0): every 2026 LCS and LEC draft
 * with its broadcast link. This file holds no GRID data, so the hosted demo can use it.
 * It also writes out/leaguepedia/history.json: major-league drafts of 2025, which only train the draft model (npm run draft:train).
 * With a local GRID index it also writes data/vods-wiki.json: broadcast starts for the same games by GRID series id.
 * Run: npm run drafts:public            (uses out/leaguepedia/*.json when present)
 *      npm run drafts:public -- --fetch (asks the public API again, a few small queries, six seconds apart)
 */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {ScoutGame} from '../src/scout.js';
import type {DraftStep} from '../src/draft.js';
import {ORDER} from '../src/draftModel.js';
import {roles} from '../src/roles.js';
import type {Vod} from '../web/src/model.js';

const dir=resolve('out/leaguepedia');
const TOURNAMENTS=['LCS 2026 Lock-In','LCS 2026 Spring','LCS 2026 Spring Playoffs','LCS 2026 Summer','LCS 2026 Summer Playoffs',
  'LEC 2026 Versus','LEC 2026 Versus Playoffs','LEC 2026 Spring','LEC 2026 Spring Playoffs','LEC 2026 Summer','LEC 2026 Summer Playoffs'];
/** Training only: first-division leagues and international events of 2025. */
const HISTORY=['LCK Cup 2025','LCK 2025 Rounds 1-2','LCK 2025 Road to MSI','LCK 2025 Rounds 3-5','LCK 2025 Season Play-In','LCK 2025 Season Playoffs',
  'LEC 2025 Winter','LEC 2025 Winter Playoffs','LEC 2025 Spring','LEC 2025 Spring Playoffs','LEC 2025 Summer','LEC 2025 Summer Playoffs',
  'LTA North 2025 Split 1','LTA South 2025 Split 1','LTA 2025 Split 1 Playoffs','LTA North 2025 Split 2','LTA North 2025 Split 2 Playoffs',
  'LTA South 2025 Split 2','LTA South 2025 Split 2 Playoffs','LTA North 2025 Split 3','LTA South 2025 Split 3','LTA 2025 Championship',
  'First Stand 2025','MSI 2025','Worlds 2025 Play-In','Worlds 2025 Main Event'];
/** Wiki links open a little after the in-game clock starts. Median over 29 starts we had already measured by hand or by stream time: 25 s (17 to 37). */
const LINK_DELAY=25;
type Row=Record<string,string>;
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function query(tournaments:string[],params:Record<string,string>){
  const rows:Row[]=[];
  for(let offset=0;;offset+=500){
    const url='https://lol.fandom.com/api.php?'+new URLSearchParams({action:'cargoquery',format:'json',limit:'500',offset:String(offset),
      where:'SG.Tournament IN ('+tournaments.map(t=>"'"+t+"'").join(',')+')',...params});
    const body=await fetch(url).then(r=>r.json()) as {cargoquery?:{title:Row}[];error?:unknown};
    if(!body.cargoquery)throw Error('Leaguepedia: '+JSON.stringify(body.error));
    rows.push(...body.cargoquery.map(x=>x.title));
    await wait(6000);
    if(body.cargoquery.length<500)return rows;
  }
}
if(process.argv.includes('--fetch')){
  await mkdir(dir,{recursive:true});
  const slots=[1,2].flatMap(t=>['Ban','Pick'].flatMap(k=>[1,2,3,4,5].map(i=>'PB.Team'+t+k+i+'='+k[0].toLowerCase()+t+i)));
  for(const [file,tournaments] of [['raw.json',TOURNAMENTS],['raw-2025.json',HISTORY]] as const)
    await writeFile(resolve(dir,file),JSON.stringify(await query([...tournaments],{tables:'PicksAndBansS7=PB,ScoreboardGames=SG',join_on:'PB.GameId=SG.GameId',
    order_by:'SG.DateTime_UTC',fields:['SG.GameId=id','SG.MatchId=match','SG.N_GameInMatch=n','SG.DateTime_UTC=date','SG.Tournament=tournament',
      'SG.Patch=patch','SG.Winner=winner','PB.Team1=t1','PB.Team2=t2','PB.Winner=pbWinner','PB.Team1PicksByRoleOrder=r1','PB.Team2PicksByRoleOrder=r2',...slots].join(',')})));
  await writeFile(resolve(dir,'vod.json'),JSON.stringify(await query(TOURNAMENTS,{tables:'MatchScheduleGame=M,ScoreboardGames=SG',join_on:'M.GameId=SG.GameId',
    order_by:'M.GameId',fields:'M.GameId=id,M.VodGameStart=start,M.Blue=blue,M.Red=red'})));
}
const read=async(name:string)=>JSON.parse(await readFile(resolve(dir,name),'utf8')) as Row[];
const links=new Map((await read('vod.json')).map(v=>[v.id,v]));
const teamName=(t:string)=>t.replace(/ \(.*\)$/,'');
function broadcast(link=''){
  const id=/(?:youtu\.be\/|[?&]v=)([\w-]{11})/.exec(link)?.[1],t=/[?&]t=(\d+)/.exec(link)?.[1];
  return id&&t?{video:id,start:Math.max(0,Number(t)-LINK_DELAY)}:undefined;
}
function convert(rows:Row[],prefix:string){const seen=new Map<string,string>();return rows.flatMap(r=>{
  const teams=[teamName(r.t1),teamName(r.t2)];
  // Team 1 made the first selection. That is not always the blue team since the 2026 rules.
  const slots=[r,r].map((_,i)=>({ban:[1,2,3,4,5].map(n=>r['b'+(i+1)+n]),pick:[1,2,3,4,5].map(n=>r['p'+(i+1)+n])}));
  const steps:DraftStep[]=ORDER.map(o=>{const i=o.first?0:1;return {type:o.type,team:teams[i],champion:slots[i][o.type].shift()!}});
  if(steps.some(s=>s.type==='pick'&&(!s.champion||s.champion==='None')))return [];
  if(!seen.has(r.match))seen.set(r.match,prefix+(seen.size+1));
  const v=links.get(r.id),blue=teamName(v?.blue||r.t1);
  // ScoreboardGames counts its own Team 1, so read the winner from the draft table.
  const w=r.pbWinner??r.winner;
  return [{seriesId:seen.get(r.match)!,gameNumber:Number(r.n),date:r.date.replace(' ','T')+'Z',tournament:r.tournament,patch:r.patch,teams,
    winner:w==='1'?teams[0]:w==='2'?teams[1]:'',blue,
    // A skipped ban stays out of the list, like in the GRID index.
    draft:steps.map(s=>s.champion==='None'?'':s.champion),
    byRole:[r.r1,r.r2].map(x=>x.split(',')).map(x=>x.length===roles.length?x:[]),vod:broadcast(v?.start)}];
});}
const games=convert(await read('raw.json'),'W');
const out={source:'Leaguepedia (lol.fandom.com)',licence:'CC BY-SA 3.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/3.0/',
  sourceUrl:'https://lol.fandom.com/wiki/Help:Leaguepedia_API',changes:'Selected 2026 LCS and LEC games, shortened team names, reordered picks and bans into draft order, moved broadcast links back 25 seconds.',games};
await writeFile(resolve('data/public-drafts.json'),'{'+Object.entries(out).map(([k,v])=>JSON.stringify(k)+':'+
  (k==='games'?'[\n'+games.map(g=>JSON.stringify(g)).join(',\n')+'\n]':JSON.stringify(v))).join(',\n')+'}\n');
console.log({games:games.length,series:new Set(games.map(g=>g.seriesId)).size,withBroadcast:games.filter(g=>g.vod).length});

const past=await read('raw-2025.json').then(r=>convert(r,'H')).catch(()=>[]);
if(past.length)await writeFile(resolve(dir,'history.json'),JSON.stringify(past));
console.log({history:past.length});

const index=await readFile(resolve('out/scout/index.json'),'utf8').then(t=>JSON.parse(t) as ScoutGame[]).catch(()=>null);
if(index){
  const key=(names:string[])=>names.map(n=>n.toLowerCase().replace(/[^a-z]/g,'')).sort().join();
  const byPicks=new Map(games.map(g=>[key(g.draft.filter((_,i)=>ORDER[i].type==='pick')),g]));
  const have=new Set((JSON.parse(await readFile(resolve('data/vods.json'),'utf8')) as Vod[]).map(v=>v.seriesId+'/'+v.gameNumber));
  let agree=0;
  const rows:Vod[]=index.flatMap(g=>{
    const w=byPicks.get(key(g.steps.filter(s=>s.type==='pick').map(s=>s.champion)));
    if(w&&w.winner&&g.teams.includes(g.winner)&&(teamKey(w.winner)===teamKey(g.winner)))agree++;
    if(!w?.vod||Math.abs(Date.parse(w.date)-Date.parse(g.date))>2*86_400_000||have.has(g.seriesId+'/'+g.gameNumber))return [];
    return [{seriesId:g.seriesId,date:g.date,opponent:g.teams.join(' vs '),tournament:g.tournament,gameNumber:g.gameNumber,
      youtubeUrl:'https://www.youtube.com/watch?v='+w.vod.video,gameStartVideoSecond:w.vod.start,confidence:'wiki',offsetConfidence:'wiki'}];
  }).sort((a,b)=>a.seriesId.localeCompare(b.seriesId)||a.gameNumber-b.gameNumber);
  await writeFile(resolve('data/vods-wiki.json'),'[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
  console.log({wikiVods:rows.length,winnersAgree:agree});
}
function teamKey(t:string){return t.toLowerCase().split(' ')[0]}
