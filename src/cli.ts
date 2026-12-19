import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {batch,generate,output} from './batch.js';
import {weeklySummary} from './weekly.js';

const [command,arg,team,...rest]=process.argv.slice(2);
if(command==='batch' && arg==='--team' && team?.trim()){
  await batch([team,...rest].join(' ').trim());
}else if(command==='weekly' && arg==='--team' && team?.trim()){
  // tp weekly --team Cloud9 Kia [--to 2026-12-14] [--days 7]   (reads the batch output)
  const words=[team,...rest],opt=(flag:string)=>{const i=words.indexOf(flag);return i<0?undefined:words.splice(i,2)[1]};
  const to=opt('--to'),days=Number(opt('--days')??7);
  const name=words.join(' ').trim().replace(/^"(.+)"$/,'$1');
  const file=resolve(output,'batch-'+name.replace(/[^a-z0-9]+/gi,'-')+'.json');
  const {matches}=JSON.parse(await readFile(file,'utf8'));
  const md=weeklySummary(matches,{team:name,to,days});
  const target=resolve(output,'weekly-'+name.replace(/[^a-z0-9]+/gi,'-')+'.md');
  await writeFile(target,md);
  console.log(md+'\nSaved '+target);
}else if((command==='timeline'||command==='points') && arg && !team){
  const {data,points}=await generate(arg,command);
  const result=command==='points'?points:data.games.map(g=>({
    game:g.gameNumber,durationSeconds:g.durationSeconds,kills:g.kills.length,winner:g.winner
  }));
  console.log(JSON.stringify(result,null,2));
}else{
  throw Error('Usage: tp timeline <id> | tp points <id> | tp batch --team "Cloud9 Kia" | tp weekly --team "Cloud9 Kia" [--to YYYY-MM-DD] [--days 7]');
}
