/**
 * Fits the two small draft models on public Leaguepedia drafts from 2025 and measures them on 2026 games.
 * Walk-forward: every prediction uses only games that finished before that draft.
 * Writes weights and aggregate scores only. No GRID data goes in, so the weights can ship in the hosted demo.
 * Run: npm run drafts:public -- --fetch && npm run draft:train
 */
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fromPublic,type LabGame,type PublicDrafts} from '../web/src/draftLab.js';
import {DraftHistory,featureRows,phase,winFeatures,ORDER,FEATURES,WIN_FEATURES,type Phase,type Weights} from '../src/draftModel.js';

// TUNE=1 checks ideas on late-2025 games, so 2026 stays unseen until the final run.
const tune=process.env.TUNE==='1',SPLIT=tune?'2025-07-15':'2026-01-01',END=tune?'2026-01-01':'9999',WARMUP=150;
const load=async(file:string)=>JSON.parse(await readFile(resolve(file),'utf8'));
const now=await load('data/public-drafts.json') as PublicDrafts;
const games:LabGame[]=fromPublic({...now,games:[...await load('out/leaguepedia/history.json') as PublicDrafts['games'],...now.games]})
  .filter(g=>g.date<END)
  .sort((a,b)=>a.date.localeCompare(b.date)||a.seriesId.localeCompare(b.seriesId)||a.gameNumber-b.gameNumber);
type Sample={phase:Phase;rows:Float64Array[];hit:number;meta:number[];test:boolean;game:number};
const samples:Sample[]=[],wins:{x:number[];y:number;test:boolean}[]=[];
const h=new DraftHistory();
const locked=new Map<string,Set<string>>(),earlier=new Map<string,LabGame['steps']>();
let testGames=0,trainGames=0,unseen=0;
for(const g of games){
  const used=locked.get(g.seriesId)??new Set<string>();
  locked.set(g.seriesId,used);
  const before=earlier.get(g.seriesId)??[];
  const standard=g.steps.length===20&&g.steps.every((s,i)=>s.type===ORDER[i].type&&(s.team===g.steps[0].team)===ORDER[i].first);
  if(standard&&h.games>=WARMUP){
    const test=g.date>=SPLIT;
    const first=g.steps[0].team,second=g.teams.find(t=>t!==first)!;
    test?testGames++:trainGames++;
    for(let i=0;i<20;i++){
      const s=g.steps[i];
      const {names,rows}=featureRows(h,{date:g.date,first,second,locked:used,earlier:before,steps:g.steps.slice(0,i)},s.team,s.type);
      const hit=names.indexOf(s.champion);
      if(hit<0&&test)unseen++;
      if(hit<0&&!test)continue;
      samples.push({phase:phase(i),rows:rows.map(r=>Float64Array.from(r)),hit,meta:rows.map(r=>r[0]),test,game:g.gameNumber});
    }
    if(g.teams.includes(g.winner))wins.push({x:winFeatures(h,{date:g.date,first,second,locked:used,steps:g.steps},
      g.teams.find(t=>g.sides[t]==='blue')),y:g.winner===first?1:0,test});
  }
  for(const s of g.steps)if(s.type==='pick')used.add(s.champion);
  earlier.set(g.seriesId,[...before,...g.steps]);
  h.add(g);
}
const next={} as Weights['next'];
for(const p of ['ban1','pick1','ban2','pick2'] as Phase[]){
  const train=samples.filter(s=>s.phase===p&&!s.test);
  const w=FEATURES.map(()=>0.2),m=w.map(()=>0),v=w.map(()=>0);
  let t=0;
  for(let epoch=0;epoch<40;epoch++){
    const grad=w.map((x)=>0.002*x);
    for(const s of train){
      const score=s.rows.map(r=>r.reduce((a,x,i)=>a+x*w[i],0)),top=Math.max(...score);
      const e=score.map(x=>Math.exp(x-top)),sum=e.reduce((a,b)=>a+b,0);
      for(let i=0;i<w.length;i++){
        let expected=0;
        for(let j=0;j<e.length;j++)expected+=e[j]/sum*s.rows[j][i];
        grad[i]+=(expected-s.rows[s.hit][i])/train.length;
      }
    }
    t++;
    for(let i=0;i<w.length;i++){
      m[i]=0.9*m[i]+0.1*grad[i];v[i]=0.99*v[i]+0.01*grad[i]**2;
      w[i]-=0.05*(m[i]/(1-0.9**t))/(Math.sqrt(v[i]/(1-0.99**t))+1e-8);
    }
  }
  next[p]=w.map(x=>Number(x.toFixed(4)));
}
function fit(cols:number[]){
  const train=wins.filter(s=>!s.test),w=WIN_FEATURES.map(()=>0);let bias=0;
  for(let i=0;i<4000;i++){
    const g=w.map((x)=>0.01*x);
    for(const s of train){
      const d=1/(1+Math.exp(-s.x.reduce((a,x,j)=>a+x*w[j],bias)))-s.y;
      for(const j of cols)g[j]+=d*s.x[j]/train.length;
    }
    for(const j of cols)w[j]-=0.5*g[j];
  }
  return {weights:w.map(x=>Number(x.toFixed(4))),bias};
}
const win=fit([0,1,2,3,4]),formOnly=fit([0]);
const rank=(scores:number[],hit:number)=>hit<0?999:scores.filter(x=>x>scores[hit]).length+1;
function hits(rows:Sample[],score:(s:Sample)=>number[]){
  const r=rows.map(s=>rank(score(s),s.hit));
  const share=(k:number)=>Number((r.filter(x=>x<=k).length/r.length).toFixed(3));
  return {n:r.length,top1:share(1),top3:share(3),top5:share(5),top10:share(10)};
}
const model=(s:Sample)=>s.rows.map(r=>r.reduce((a,x,i)=>a+x*next[s.phase][i],0));
const test=samples.filter(s=>s.test);
const score=(m:{weights:number[];bias:number})=>{
  const rows=wins.filter(s=>s.test).map(s=>({y:s.y,p:1/(1+Math.exp(-s.x.reduce((a,x,j)=>a+x*m.weights[j],m.bias)))}));
  const clear=rows.filter(r=>Math.max(r.p,1-r.p)>=0.65);
  const right=(a:typeof rows)=>Number((a.filter(r=>(r.p>=0.5)===(r.y===1)).length/a.length).toFixed(3));
  return {games:rows.length,accuracy:right(rows),brier:Number((rows.reduce((a,r)=>a+(r.p-r.y)**2,0)/rows.length).toFixed(4)),
    clearGames:clear.length,clearAccuracy:right(clear)};
};
const report={split:SPLIT,trainGames,testGames,unseen,
  next:{all:hits(test,model),metaBaseline:hits(test,s=>s.meta),
    byPhase:Object.fromEntries((['ban1','pick1','ban2','pick2'] as Phase[]).map(p=>[p,hits(test.filter(s=>s.phase===p),model)])),
    picksByGame:Object.fromEntries([1,2,3,4,5].map(n=>[n,hits(test.filter(s=>s.phase.startsWith('pick')&&s.game===n),model)]))},
  win:{model:score(win),formOnly:score(formOnly)}};
if(!tune)await writeFile(resolve('src/draftWeights.json'),JSON.stringify({next,win},null,1)+'\n');
if(!tune)await writeFile(resolve('src/draftScores.json'),JSON.stringify(report,null,1)+'\n');
console.log(JSON.stringify(report,null,1),JSON.stringify({next,win}));
