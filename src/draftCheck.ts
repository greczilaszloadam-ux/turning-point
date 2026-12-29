import {DraftHistory,featureRows,ORDER,phase,winChance,type DraftGame,type Weights} from './draftModel.js';
import weights from './draftWeights.json' with {type:'json'};
import type {DraftStep} from './draft.js';

export type CheckGame=DraftGame&{steps:DraftStep[];sides:Record<string,string>};
export type Share={n:number;top1:number;top3:number;top5:number};
export type DraftCheck={warmup:number;games:number;skipped:number;next:Share;popular:Share;
  win:{games:number;accuracy:number;betterForm:number}};

const rank=(scores:number[],hit:number)=>hit<0?999:scores.filter(x=>x>scores[hit]).length+1;

/**
 * Walk-forward check of the committed weights: each draft is predicted from the games before it, then added to the history.
 * Nothing is fitted here. The first `warmup` games only build up the history.
 */
export function checkDraftModel(games:CheckGame[],warmup=150):DraftCheck{
  const sorted=[...games].sort((a,b)=>a.date.localeCompare(b.date)||a.seriesId.localeCompare(b.seriesId)||a.gameNumber-b.gameNumber);
  const h=new DraftHistory(),series=new Map<string,DraftStep[]>();
  const model:number[]=[],popular:number[]=[];
  let tested=0,skipped=0,wins=0,right=0,formRight=0;
  for(const g of sorted){
    const earlier=series.get(g.seriesId)??[];
    const locked=earlier.filter(s=>s.type==='pick').map(s=>s.champion);
    if(h.games>=warmup){
      const first=g.steps[0]?.team,second=g.teams.find(t=>t!==first);
      const standard=g.steps.length===20&&g.steps.every((s,i)=>s.type===ORDER[i].type&&(s.team===first)===ORDER[i].first);
      if(!standard||!second)skipped++;
      else{
        tested++;
        for(const [i,s] of g.steps.entries()){
          const state={date:g.date,first,second,locked,earlier,steps:g.steps.slice(0,i)};
          const {names,rows}=featureRows(h,state,s.team,s.type),hit=names.indexOf(s.champion);
          const k=(weights as Weights).next[phase(i)];
          model.push(rank(rows.map(r=>r.reduce((sum,x,j)=>sum+x*k[j],0)),hit));
          // The same open champions, ordered only by how often they were picked or banned lately.
          popular.push(rank(rows.map(r=>r[0]),hit));
        }
        if(g.teams.includes(g.winner)){
          wins++;
          const blue=g.teams.find(t=>g.sides[t]==='blue'),firstWon=g.winner===first;
          if((winChance(h,{date:g.date,first,second,locked,steps:g.steps},blue)>=0.5)===firstWon)right++;
          if((h.rating(first)>=h.rating(second))===firstWon)formRight++;
        }
      }
    }
    series.set(g.seriesId,[...earlier,...g.steps]);
    h.add(g);
  }
  const share=(ranks:number[]):Share=>{
    const top=(k:number)=>ranks.length?Number((ranks.filter(r=>r<=k).length/ranks.length).toFixed(3)):0;
    return {n:ranks.length,top1:top(1),top3:top(3),top5:top(5)};
  };
  const part=(n:number)=>wins?Number((n/wins).toFixed(3)):0;
  return {warmup,games:tested,skipped,next:share(model),popular:share(popular),
    win:{games:wins,accuracy:part(right),betterForm:part(formRight)}};
}
