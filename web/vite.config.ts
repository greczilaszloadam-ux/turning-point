import {scoutGame,type ScoutGame} from '../src/scout.js';
import {demoDraft} from '../scripts/demo-drafts.js';
import {demoJungle} from '../scripts/demo-jungle.js';
import {loadSeries} from '../src/load.js';
import {detectMoments} from '../src/detect.js';
import {describeGame,type Match} from '../src/patterns.js';
import { defineConfig, type Plugin } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import {userVod,upsertVod,youtubeId} from './src/vodStore.js';
import {streamStart,streamEnd,liveAnchor} from '../src/vodAnchor.js';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '..');
const workspace = resolve(project, '..');
// Read the project-local index first. Prior installs can still use their older scouting cache.
const readScout=(name:string)=>readFile(resolve(project,'out/scout',name),'utf8')
  .catch((e:NodeJS.ErrnoException)=>{
    if(e.code!=='ENOENT')throw e;
    return readFile(resolve(workspace,'out/scout',name),'utf8');
  });
const teamsFromCsv = (csv: string) => csv.split(/\r?\n/).slice(1).filter(Boolean).map(row => {
  const cells = row.match(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)?.map(cell => cell.replace(/^,/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
  return { title: cells[0], id: cells[1], name: cells[2] };
}).filter(team => team.title === 'lol');
const csvRows = (csv: string) => {
  const [header, ...lines] = csv.split(/\r?\n/).filter(Boolean);
  const split = (row: string) => row.match(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)?.map(cell => cell.replace(/^,/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
  const keys = split(header);
  return lines.map(line => { const cells = split(line); return Object.fromEntries(keys.map((k, i) => [k, cells[i] ?? ''])) as Record<string, string>; });
};
const starterDir = () => process.env.STL_DATA_DIR ?? resolve(workspace, 'stl-hackathon-2026-grid-starter');
/** Start second of a game in a live-archive VOD, from YouTube's stream start and GRID's game start. */
async function autoAnchor(url: URL) {
  const id = youtubeId(url.searchParams.get('url') ?? '');
  const series = url.searchParams.get('series') ?? '';
  const game = url.searchParams.get('game') ?? '';
  if (!id || !/^\d+$/.test(series) || !/^\d$/.test(game)) return { anchor: null, reason: 'Missing video, series or game.' };
  const row = csvRows(await readFile(resolve(starterDir(), 'meta/games.csv'), 'utf8')).find(r => r.title==='lol' && r.series_id===series && r.game_number===game && r.session_valid==='True');
  if (!row?.started_at) return { anchor: null, reason: 'GRID has no start time for this game.' };
  const page = await fetch('https://www.youtube.com/watch?v=' + id, { signal: AbortSignal.timeout(10000), headers: { 'accept-language': 'en' } }).then(r => r.ok ? r.text() : '').catch(() => '');
  const stream = streamStart(page);
  if (!stream) return { anchor: null, reason: 'This video is not a live-stream archive, so its start time is unknown.' };
  const anchor = liveAnchor(row.started_at, stream, undefined, streamEnd(page));
  return anchor === null ? { anchor: null, reason: 'This game does not fall inside this broadcast.' } : { anchor };
}
const localDataApi: Plugin = { name: 'turning-point-local-data', configureServer(server) {
  server.middlewares.use('/api', async (req, res, next) => {
    if (req.method === 'POST' && req.url === '/vods') {
      // Local only: the dev server binds 127.0.0.1. Saves a video the user linked in the app.
      let body='';
      for await (const chunk of req) { body += chunk; if (body.length > 10_000) { res.statusCode = 413; res.end(); return; } }
      try {
        const row = userVod(JSON.parse(body));
        if (!/^\d+$/.test(row.seriesId) || !Number.isInteger(row.gameNumber) || row.gameNumber < 1 || row.gameNumber > 9) throw Error('bad game');
        if (row.gameStartVideoSecond !== null && !(Number.isFinite(row.gameStartVideoSecond) && row.gameStartVideoSecond >= 0)) throw Error('bad start');
        const file = resolve(project, 'data/vods.json');
        const list = JSON.parse(await readFile(file, 'utf8'));
        await writeFile(file, JSON.stringify(upsertVod(list, row), null, 2) + '\n');
        res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(row));
      } catch { res.statusCode = 400; res.end('Invalid video'); }
      return;
    }
    if (req.method !== 'GET') return next();
    const url = new URL(req.url ?? '/', 'http://localhost');
    try {
      let payload: string;
      if (url.pathname === '/vod-anchor') payload = JSON.stringify(await autoAnchor(url).catch(() => ({ anchor: null, reason: 'Automatic start failed. Use Sync instead.' })));
      else if (url.pathname === '/vods') {
        // Hand-checked starts first; the wiki list fills in other teams' broadcasts.
        const lists = await Promise.all(['data/vods.json', 'data/vods-wiki.json'].map(f => readFile(resolve(project, f), 'utf8').then(JSON.parse)));
        payload = JSON.stringify(lists.flat());
      }
      else if (url.pathname === '/scout') payload=await readScout('index.json');
      // AI prep packs written ahead of time by an agent and checked by scripts/brief.ts. Local only.
      else if (url.pathname === '/briefs') payload=await readFile(resolve(project,'out/brief/briefs.json'),'utf8').catch(()=>'{}');
      else if (url.pathname === '/patterns') payload=await readFile(resolve(workspace,'out/batch-Cloud9-Kia.json'),'utf8');
      else if (url.pathname === '/teams') payload = JSON.stringify(teamsFromCsv(await readFile(resolve(process.env.STL_DATA_DIR ?? resolve(workspace, 'stl-hackathon-2026-grid-starter'), 'meta/teams.csv'), 'utf8')));
      else {
        const match = url.pathname.match(/^\/(series|points)\/(\d+)$/);
        if (!match) { res.statusCode = 404; res.end('Not found'); return; }
        const name = match[1] === 'series' ? `${match[2]}.json` : `${match[2]}-points.json`;
        payload = await readFile(resolve(workspace,'out',name),'utf8')
          .catch(()=>readScout(name));
      }
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      res.end(payload);
    } catch { res.statusCode = 404; res.setHeader('content-type', 'text/plain'); res.end('Local Turning Point output missing. Run tp timeline and tp points for this series first.'); }
  });
} };
/** These weights were fitted on GRID games. The data licence keeps them off public websites, so the demo build leaves them out. */
const withoutGridModel:Plugin={name:'no-grid-model',enforce:'pre',load(id){
  if(id.split('?')[0].replaceAll('\\','/').endsWith('/src/winprob-model.json'))return {code:'null',map:null};
}};
async function syntheticApi():Promise<Plugin>{
  const data=new Map<string,unknown>();
  const matches:Match[]=[];
  const scout:ScoutGame[]=[];
  data.set('/teams',['Blue','Red'].map(id=>({id,name:id+' Demo'})));
  data.set('/vods',[]);
  for(const [id,title] of [['101','Stomp'],['102','Comeback'],['103','Throw']]){
    const timeline=await loadSeries(resolve(project,'demo',id+'-'+title.toLowerCase()+'.ndjson'));
    const points=detectMoments(timeline);
    data.set('/series/'+id,timeline);
    data.set('/points/'+id,points);
    const info={seriesId:id,date:'2026-01-0'+(104-Number(id)),opponent:'Red Demo',tournament:title};
    for(const g of timeline.games){
      const {sides,draft,selections,rolePicks,patch}=demoDraft(id,g.gameNumber);
      scout.push(scoutGame(info,g,points,sides,patch,draft,selections,rolePicks,[],demoJungle(id,g.gameNumber,draft,sides,g.kills)));
    }
    for(const g of timeline.games)matches.push(describeGame(info,g,points,'Blue Demo'));
  }
  data.set('/scout',scout);
  // Prep packs for the two fictional teams, checked against the evidence by web/test/brief.test.ts.
  data.set('/briefs',JSON.parse(await readFile(resolve(project,'web/briefs/demo.json'),'utf8')));
  // Real drafts with an open licence. No GRID data.
  data.set('/drafts',JSON.parse(await readFile(resolve(project,'data/public-drafts.json'),'utf8')));
  data.set('/patterns',{summary:{failedSeries:0},matches});
  return {
    name:'synthetic-only',
    generateBundle(){
      // Emit only the routes built above from the three reviewed synthetic fixtures.
      for(const [key,value] of data){
        this.emitFile({type:'asset',fileName:'api'+key+'.json',source:JSON.stringify(value)});
      }
    },
    configureServer(server){
      server.middlewares.use('/api',(req,res)=>{
        const key=new URL(req.url??'/','http://localhost').pathname;
        if(!data.has(key)){res.writeHead(404).end();return}
        res.setHeader('content-type','application/json');
        res.end(JSON.stringify(data.get(key)));
      });
    }
  };
}
export default defineConfig(async ({mode})=>{
  const demo=mode==='demo';
  return {
    root:here,
    base:demo?'./':'/',
    publicDir:demo?false as const:'public',
    plugins:demo?[withoutGridModel,await syntheticApi()]:[localDataApi],
    build:demo?{outDir:resolve(project,'dist-demo'),emptyOutDir:false}:undefined,
    server:{host:'127.0.0.1',fs:{allow:[project]}}
  };
});
