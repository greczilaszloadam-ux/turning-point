import {scoutGame,type ScoutGame} from '../src/scout.js';
import {loadSeries} from '../src/load.js';
import {detectMoments} from '../src/detect.js';
import {describeGame,type Match} from '../src/patterns.js';
import { defineConfig, type Plugin } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import {userVod,upsertVod} from './src/vodStore.js';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '..');
const workspace = resolve(project, '..');
const teamsFromCsv = (csv: string) => csv.split(/\r?\n/).slice(1).filter(Boolean).map(row => {
  const cells = row.match(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)?.map(cell => cell.replace(/^,/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
  return { title: cells[0], id: cells[1], name: cells[2] };
}).filter(team => team.title === 'lol');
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
        const list = JSON.parse(await readFile(file, 'utf8').catch(() => '[]'));
        await writeFile(file, JSON.stringify(upsertVod(list, row), null, 2) + '\n');
        res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(row));
      } catch { res.statusCode = 400; res.end('Invalid video'); }
      return;
    }
    if (req.method !== 'GET') return next();
    const url = new URL(req.url ?? '/', 'http://localhost');
    try {
      let payload: string;
      if (url.pathname === '/vods') payload = await readFile(resolve(project, 'data/vods.json'), 'utf8');
      else if (url.pathname === '/scout') payload=await readFile(resolve(workspace,'out/scout/index.json'),'utf8');
      else if (url.pathname === '/patterns') payload=await readFile(resolve(workspace,'out/batch-Cloud9-Kia.json'),'utf8');
      else if (url.pathname === '/teams') payload = JSON.stringify(teamsFromCsv(await readFile(resolve(process.env.STL_DATA_DIR ?? resolve(workspace, 'stl-hackathon-2026-grid-starter'), 'meta/teams.csv'), 'utf8')));
      else {
        const match = url.pathname.match(/^\/(series|points)\/(\d+)$/);
        if (!match) { res.statusCode = 404; res.end('Not found'); return; }
        const name = match[1] === 'series' ? `${match[2]}.json` : `${match[2]}-points.json`;
        payload = await readFile(resolve(workspace,'out',name),'utf8')
          .catch(()=>readFile(resolve(workspace,'out/scout',name),'utf8'));
      }
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      res.end(payload);
    } catch { res.statusCode = 404; res.setHeader('content-type', 'text/plain'); res.end('Local Turning Point output missing. Run tp timeline and tp points for this series first.'); }
  });
} };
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
    for(const g of timeline.games)scout.push(scoutGame(info,g,points,{'Blue Demo':'blue','Red Demo':'red'}));
    for(const g of timeline.games)matches.push(describeGame(info,g,points,'Blue Demo'));
  }
  data.set('/scout',scout);
  data.set('/patterns',{summary:{failedSeries:0},matches});
  return {name:'synthetic-only',configureServer(server){
    server.middlewares.use('/api',(req,res)=>{
      const key=new URL(req.url??'/','http://localhost').pathname;
      if(!data.has(key)){res.writeHead(404).end();return}
      res.setHeader('content-type','application/json');
      res.end(JSON.stringify(data.get(key)));
    });
  }};
}
export default defineConfig(async ({mode})=>({ root: here, plugins: [mode==='demo'?await syntheticApi():localDataApi], server: { host: '127.0.0.1', fs: { allow: [project] } } }));
