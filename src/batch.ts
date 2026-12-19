import {describeGame,type Match} from './patterns.js';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {loadSeries} from './load.js';
import {detectMoments,type Point} from './detect.js';
import {annotateWin,type WinModel} from './winprob.js';
import {annotateWhatIf,unpackCorpus,type Corpus,type Situation} from './whatif.js';
import type {SeriesTimeline} from './types.js';

export const root = resolve(process.env.STL_DATA_DIR ?? '../stl-hackathon-2026-grid-starter');
export const output = resolve('../out');

// The starter uses one CSV record per line, with doubled quotes in quoted fields.
function* records(csv:string) {
  const [header,...lines] = csv.trim().split(/\r?\n/);
  const keys = header.split(',');
  for (const line of lines) {
    if (!line) continue;
    const cells = Array.from((','+line).matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g),
      m => (m[1] ?? m[2]).replaceAll('""','"'));
    if (cells.length !== keys.length) throw Error('Unexpected metadata column count');
    yield Object.fromEntries(keys.map((key,i)=>[key,cells[i]])) as Record<string,string>;
  }
}

export function selectSeries(index:string, games:string, team:string) {
  const ids = new Set<string>();
  for (const row of records(index)) {
    if (row.teams.split(' vs ').includes(team) && /^\d+$/.test(row.series_id)) ids.add(row.series_id);
  }
  const plan = new Map<string,Map<string,number>>();
  for (const row of records(games)) {
    if (row.title !== 'lol' || !ids.has(row.series_id) || row.session_valid !== 'True' || row.finished !== 'True') continue;
    if (![row.team1_name,row.team2_name].includes(team)) continue;
    if (!plan.has(row.series_id)) plan.set(row.series_id,new Map());
    plan.get(row.series_id)!.set(row.game_id,Number(row.game_number));
  }
  if (!plan.size) throw Error('No finished valid LoL games for '+JSON.stringify(team));
  return plan;
}

export async function generate(id:string, mode:'points'|'timeline'|'both', expected?:Map<string,number>) {
  if (!/^\d+$/.test(id)) throw Error('Expected numeric series ID');
  const data = await loadSeries(resolve(root,'lol','events_'+id+'_grid.jsonl.zst'));
  if (expected) {
    data.games = data.games.filter(g=>expected.has(g.gameId));
    if (data.games.length !== expected.size) throw Error('Feed and game index disagree');
    for (const g of data.games) g.gameNumber=expected.get(g.gameId)!;
    data.games.sort((a,b)=>a.gameNumber-b.gameNumber);
  }
  const model = JSON.parse(await readFile(new URL('../src/winprob-model.json', import.meta.url),'utf8')) as WinModel;
  const corpus = mode==='timeline' ? undefined : await whatIfCorpus();
  const scored = mode==='timeline' ? [] : annotateWin(detectMoments(data),data.games,model);
  const points = corpus ? annotateWhatIf(id,scored,data.games,corpus) : scored;
  await mkdir(output,{recursive:true});
  if (mode!=='points') await writeFile(resolve(output,id+'.json'),JSON.stringify(data,null,2));
  if (mode!=='timeline') await writeFile(resolve(output,id+'-points.json'),JSON.stringify(points,null,2));
  return {data,points};
}

// Built by scripts/build-whatif.ts; optional, so a fresh checkout still works without it.
let corpusCache:Promise<Situation[]|undefined>|undefined;
export function whatIfCorpus(){
  return corpusCache ??= readFile(resolve(output,'whatif-corpus.json'),'utf8')
    .then(text=>unpackCorpus(JSON.parse(text) as Corpus),()=>undefined);
}

export function gameStats(data:SeriesTimeline, points:Point[]) {
  return data.games.map(g=>({
    game:g.gameNumber,series:data.seriesId,gold:g.gold.length,
    types:points.filter(p=>p.gameNumber===g.gameNumber).map(p=>p.type)
  }));
}
type Row=ReturnType<typeof gameStats>[number];

export function summarize(rows:Row[]){
  const counts=rows.map(r=>r.types.length);
  const byType:Record<string,number>={'gold-swing':0,'throw-comeback':0,objective:0,teamfight:0,ace:0,inhibitor:0,'base-push':0,'base-race':0};
  for(const row of rows)for(const type of row.types)byType[type]=(byType[type]??0)+1;
  const moments=counts.reduce((sum,n)=>sum+n,0);
  return {series:new Set(rows.map(r=>r.series)).size,games:rows.length,moments,
    min:counts.length?Math.min(...counts):0,avg:Number((moments/(rows.length||1)).toFixed(2)),max:counts.length?Math.max(...counts):0,
    byType,zeroGold:rows.filter(r=>!r.gold).length,zeroMoments:counts.filter(n=>!n).length,
    belowThree:counts.filter(n=>n<3).length,aboveTwenty:counts.filter(n=>n>20).length};
}

export async function batch(team:string){
  team=team.replace(/^"(.+)"$/,'$1');
  const start=performance.now();
  const csv=await readFile(resolve(root,'lol/series.csv'),'utf8');
  const index=new Map([...records(csv)].map(r=>[r.series_id,r]));
  const matches:Match[]=[];
  const plan=selectSeries(csv,
    await readFile(resolve(root,'meta/games.csv'),'utf8'),team);
  const rows:Row[]=[];
  const failures:string[]=[];
  // Bound memory to one streamed series and its reduced timeline.
  for(const [id,games] of plan){
    try{
      const {data,points}=await generate(id,'both',games);
      if(team==='Cloud9 Kia'){
        const r=index.get(id)!;
        const info={seriesId:id,date:r.scheduled_start,opponent:r.teams.split(' vs ').find(t=>t!==team)!,tournament:r.event};
        matches.push(...data.games.map(g=>describeGame(info,g,points,team)));
      }
      rows.push(...gameStats(data,points));
    }catch(error){
      failures.push(id+' '+(error instanceof Error?error.message:'Unknown failure'));
    }
  }
  const summary={...summarize(rows),failedSeries:failures.length,seconds:+((performance.now()-start)/1000).toFixed(2)};
  const outliers=rows.filter(r=>!r.gold||r.types.length<3||r.types.length>20);
  await mkdir(output,{recursive:true});
  const name='batch-'+team.replace(/[^a-z0-9]+/gi,'-');
  await writeFile(resolve(output,name+'.json'),JSON.stringify({summary,outliers,failures,matches},null,2));
  console.log(JSON.stringify(summary,null,2));
  if(failures.length)process.exitCode=1;
}
