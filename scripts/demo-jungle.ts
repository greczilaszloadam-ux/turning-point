import type {JungleOpening} from '../src/jungle.js';
// Fictional opening routes for the synthetic demo. Each stop is [second, x, y] in map units.
const TOP:[number,number,number][]=[[90,3900,7900],[118,3800,6500],[140,2300,8400],[165,7000,5400],[190,7800,4100],[215,8500,2700],[240,10400,5000],[270,9800,3000],[300,6200,6300]];
const BOTTOM:[number,number,number][]=[[90,7800,4100],[118,7000,5400],[140,8500,2700],[165,3800,6500],[190,3900,7900],[215,2300,8400],[240,4400,9700],[270,3000,11200],[300,6200,6300]];
const plan:Record<string,{blue:'top'|'bot';red:'top'|'bot';kill:'Top'|'Mid'|'Bot'}>={
  '101/1':{blue:'bot',red:'top',kill:'Top'},'102/1':{blue:'bot',red:'bot',kill:'Top'},
  '103/1':{blue:'top',red:'bot',kill:'Mid'},'103/2':{blue:'bot',red:'top',kill:'Top'}};
export function demoJungle(seriesId:string,gameNumber:number,draft:Record<string,string[]>,sides:Record<string,string>,
  kills:{second:number;killer?:string}[]):Record<string,JungleOpening>{
  const p=plan[seriesId+'/'+gameNumber];
  if(!p)throw Error('Missing fictional route for '+seriesId+' G'+gameNumber);
  return Object.fromEntries(Object.entries(draft).map(([team,picks])=>{
    const start=team==='Blue Demo'?p.blue:p.red,red=sides[team]==='red';
    // Times come from the synthetic timeline, so a click opens a real moment of the demo game.
    const kill=kills.find(k=>k.second<=480&&k.killer?.startsWith(team.replace('Demo','')));
    // The red team's jungle mirrors the blue one through the middle of the map.
    const flip=red?(start==='top'?BOTTOM:TOP):(start==='top'?TOP:BOTTOM);
    const path=flip.flatMap(([t,x,y],i):[number,number,number][]=>{
      const next=flip[i+1],at=(a:number,b:number,k:number)=>Math.round(a+(b-a)*k);
      const points:[number,number,number][]=[[t,x,y]];
      if(next)for(let s=t+10;s<next[0];s+=10)points.push([s,at(x,next[1],Math.max(0,(s-t-12)/(next[0]-t-12))),at(y,next[2],Math.max(0,(s-t-12)/(next[0]-t-12)))]);
      return points;
    }).map(([t,x,y]):[number,number,number]=>red?[t,14800-x,14800-y]:[t,x,y]);
    return [team,{player:team.replace('Demo','Jungle'),champion:picks[1],path,start,firstKill:kill?{at:kill.second,lane:p.kill}:null}];
  }));
}
