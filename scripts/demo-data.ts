// SYNTHETIC. The only input is the four hand-written games in DEMO_SCENARIOS.md.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const roles=['Top','Jungle','Mid','Bot','Support'];
const kinds:Record<string,string>={grub:'slayVoidGrub',dragon:'slayDragon',elder:'slayElderDragon',
  atakhan:'slayAtakhan',baron:'slayBaron',herald:'slayRiftHerald',tower:'destroyTower',
  inhibitor:'destroyFortifier',nexus:'destroyNexus'};
type Side='Blue'|'Red';
type Action={at:number;side:Side;what:string;kill:boolean};

function events(line:string,kill:boolean):Action[]{
  return line.split(': ').slice(1).join(': ').split('; ').map(entry=>{
    const m=/^(\d+):(\d+) (Blue|Red) (\w+)/.exec(entry);
    if(!m||(!kill&&!kinds[m[4]]))throw Error('Unknown synthetic action '+entry);
    return {at:60*Number(m[1])+Number(m[2]),side:m[3] as Side,what:m[4],kill};
  });
}
function makeGame(id:string,lines:string[],winner:Side,seed:number){
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gold=lines[0].split(': ')[1].split(',').map(Number);
  const actions=[...events(lines[1],true),...events(lines[2],false)].sort((a,b)=>a.at-b.at);
  const duration=(gold.length-1)*60;
  const ticks=new Set(Array.from({length:duration/10+1},(_,i)=>10*i));
  actions.forEach(a=>ticks.add(a.at));
  const rows:string[]=[];
  const point=(x:number,y:number)=>({x:x+Math.floor(random()*800),y:y+Math.floor(random()*800)});
  const player=(side:Side,role:string,x:number,y:number)=>({id:side+role,type:'player',
    state:{teamId:side,name:side+' '+role,game:{position:point(x,y)}}});
  // Allocate most of a minute's change at the relevant kills and captures.
  // The interpolation reaches each specified minute anchor exactly.
  function diff(t:number){
    const i=Math.floor(t/60);
    if(t%60===0)return gold[i];
    const change=gold[i+1]-gold[i];
    const relevant=actions.filter(a=>a.at>=i*60&&a.at<(i+1)*60&&a.side===(change>=0?'Blue':'Red'));
    const part=t%60/60;
    const steps=relevant.filter(a=>a.at<=t).length;
    const share=relevant.length?0.25*part+0.75*steps/relevant.length:part;
    return gold[i]+Math.round(change*share+(random()-.5)*36);
  }
  let blue=2500,red=2500;
  for(const t of [...ticks].sort((a,b)=>a-b)){
    const list:object[]=[];
    if(!t)list.push({type:'series-started-game',actor:{stateDelta:{games:[{id}]}}});
    const game:{id:string;clock:{currentSeconds:number};teams?:object[]}={id,clock:{currentSeconds:t}};
    if(t%10===0){
      const delta=diff(t)-(blue-red);
      blue+= (t?270:0)+Math.max(0,delta);
      red+= (t?270:0)+Math.max(0,-delta);
      game.teams=['Blue','Red'].map(side=>({id:side,name:side+' Demo',netWorth:side==='Blue'?blue:red,
        players:roles.map((role,i)=>({name:side+' '+role,position:point(1500+i*2450,side==='Blue'?3400+i*1300:5400+i*1300)}))}));
    }
    list.push({type:'synthetic-clock',seriesState:{games:[game]}});
    for(const a of actions.filter(x=>x.at===t)){
      const late=t>duration-210;
      const base=winner==='Blue'?12800:1300;
      const [x,y]=late?[base,base]:t>1200?[4500,9600]:[9200,4300];
      const actor=player(a.side,roles[Math.floor(random()*roles.length)],x,y);
      if(a.kill){
        const enemy=a.side==='Blue'?'Red':'Blue';
        list.push({type:'player-killed-player',actor,target:player(enemy,a.what.slice(enemy.length),x,y)});
      }else list.push({type:'player-completed-'+kinds[a.what],actor});
    }
    if(t===duration)list.push({type:'team-won-game',actor:{id:winner,state:{name:winner+' Demo'}}});
    rows.push(JSON.stringify({source:'SYNTHETIC',occurredAt:new Date(Date.UTC(2026,0,1,0,0,t)).toISOString(),
      events:list.map((e,i)=>({id:id+'-'+t+'-'+i,...e}))}));
  }
  return rows.join('\n')+'\n';
}
export function generateDemo(){
  const lines=readFileSync(resolve('docs/DEMO_SCENARIOS.md'),'utf8').split(/\r?\n/).filter(s=>/^(Gold diff |Kills|Objectives:)/.test(s));
  if(lines.length!==12)throw Error('Expected four complete synthetic scenarios');
  const games=(['Blue','Red','Red','Blue'] as const).map((w,i)=>makeGame('synthetic-'+(i+1),lines.slice(i*3,i*3+3),w,42+i));
  return {'101-stomp.ndjson':games[0],'102-comeback.ndjson':games[1],'103-throw.ndjson':games[2]+games[3]};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  mkdirSync('demo',{recursive:true});
  for(const [name,content] of Object.entries(generateDemo())){
    writeFileSync(resolve('demo',name),content);
    console.log('SYNTHETIC',name,content.length,'bytes');
  }
}
