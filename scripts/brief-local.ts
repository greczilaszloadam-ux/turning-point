/**
 * Draft a prep pack with a local model (LM Studio's OpenAI-compatible server), then fact-check it.
 *   npm run brief:local -- --team "Cloud9 Kia" [--demo] [--model <id>] [--url http://localhost:1234/v1]
 * The local model writes; checkBrief() rejects any figure, champion or clock that is not in the evidence,
 * and the problems are sent back for up to three rewrites. Nothing leaves this machine and nothing is paid.
 */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {ScoutGame} from '../src/scout.js';
import {demoGames} from './brief-data.js';
import {scout} from '../web/src/scouting.js';
import {BRIEF_PROMPT,checkBrief,evidence,knownChampions,type Brief} from '../web/src/brief.js';

const args=process.argv.slice(2);
const flag=(name:string)=>{const i=args.indexOf(name);return i<0?undefined:args[i+1]};
const url=(flag('--url')??process.env.LM_STUDIO_URL??'http://localhost:1234/v1').replace(/\/$/,'');
if(!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url+'/')){console.error('Only a local server is allowed: '+url);process.exit(2)}
const team=flag('--team');
if(!team){console.error('Use --team "<name>".');process.exit(2)}
const demo=args.includes('--demo');
const games:ScoutGame[]=demo?await demoGames():JSON.parse(await readFile(resolve('out/scout/index.json'),'utf8'));
const group=games.filter(g=>g.teams.includes(team));
if(!group.length){console.error('No games for '+team);process.exit(2)}
const pack=evidence(scout(group,team,[]),group);
const known=knownChampions(games);
const model=flag('--model')??(await (await fetch(url+'/models')).json() as {data:{id:string}[]}).data[0]?.id;
if(!model){console.error('No model loaded in LM Studio.');process.exit(2)}


/** Streams the completion so slow local models never hit Node's 300 s header timeout. */
async function complete(messages:{role:string;content:string}[]):Promise<string>{
  const res=await fetch(url+'/chat/completions',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({model,messages,temperature:0.2,max_tokens:4000,stream:true})});
  if(!res.ok||!res.body)throw new Error('LM Studio answered '+res.status+': '+await res.text());
  const decoder=new TextDecoder();let buffer='',out='',tokens=0,last=Date.now();
  for await(const chunk of res.body as unknown as AsyncIterable<Uint8Array>){
    buffer+=decoder.decode(chunk,{stream:true});
    let i;while((i=buffer.indexOf('\n'))>=0){
      const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);
      if(!line.startsWith('data:'))continue;
      const data=line.slice(5).trim();if(data==='[DONE]')continue;
      const delta=(JSON.parse(data) as {choices?:{delta?:{content?:string}}[]}).choices?.[0]?.delta;
      if(delta?.content){out+=delta.content;tokens++}
      if(Date.now()-last>30000){last=Date.now();console.log('  ...'+tokens+' chunks received')}
    }
  }
  return out;
}

const messages:{role:string;content:string}[]=[
  {role:'system',content:BRIEF_PROMPT+'\nReturn only the JSON object, no prose and no code fence.'},
  {role:'user',content:'Evidence:\n'+JSON.stringify(pack)+'\nWrite the Brief JSON. Use generatedBy "'+model+' (local, LM Studio)" and generatedAt "'+new Date().toISOString().slice(0,10)+'".'}
];
const slug=team.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
await mkdir(resolve('out/brief'),{recursive:true});
for(let attempt=1;attempt<=4;attempt++){
  const text=(await complete(messages))
    .replace(/<think>[\s\S]*?<\/think>/g,'').trim();
  const json=text.slice(text.indexOf('{'),text.lastIndexOf('}')+1);
  let brief:Brief;
  try{brief=JSON.parse(json)}catch{
    messages.push({role:'assistant',content:text},{role:'user',content:'That was not valid JSON. Return only the JSON object.'});
    console.log('Attempt '+attempt+': invalid JSON');continue;
  }
  let result:ReturnType<typeof checkBrief>;
  try{result=checkBrief(brief,pack,known)}catch(e){
    messages.push({role:'assistant',content:text},{role:'user',content:'The JSON does not follow the Brief shape ('+String(e)+'). Return the full object with every field of the schema.'});
    console.log('Attempt '+attempt+': wrong shape ('+String(e)+')');continue;
  }
  await writeFile(resolve('out/brief',slug+'.local-'+attempt+'.json'),JSON.stringify({brief,result},null,2));
  console.log('Attempt '+attempt+': '+(result.ok?'passed':'rejected: '+result.problems.join(' | ')));
  if(result.ok){
    await writeFile(resolve('out/brief',slug+'.brief.json'),JSON.stringify(brief,null,2)+'\n');
    console.log('Wrote out/brief/'+slug+'.brief.json. Store it with: npm run brief -- --check out/brief/'+slug+'.brief.json --save');
    process.exit(0);
  }
  messages.push({role:'assistant',content:json},{role:'user',content:'The fact check rejected it:\n- '+result.problems.join('\n- ')+'\nRewrite the whole JSON using only facts from the evidence.'});
}
console.error('No brief passed the fact check after 4 attempts. Nothing was stored.');
process.exit(1);
