import {batch,generate} from './batch.js';

const [command,arg,team,...rest]=process.argv.slice(2);
if(command==='batch' && arg==='--team' && team?.trim()){
  await batch([team,...rest].join(' ').trim());
}else if((command==='timeline'||command==='points') && arg && !team){
  const {data,points}=await generate(arg,command);
  const result=command==='points'?points:data.games.map(g=>({
    game:g.gameNumber,durationSeconds:g.durationSeconds,kills:g.kills.length,winner:g.winner
  }));
  console.log(JSON.stringify(result,null,2));
}else{
  throw Error('Usage: tp timeline <id> | tp points <id> | tp batch --team "Cloud9 Kia"');
}
