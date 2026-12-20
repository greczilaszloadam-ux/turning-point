/**
 * AI prep pack workflow.
 *   npx tsx scripts/brief.ts --demo --team "Blue Demo"        write the evidence pack and the agent prompt
 *   npx tsx scripts/brief.ts --demo --check briefs/blue.json  check a brief written by an agent
 *   npx tsx scripts/brief.ts --check my-brief.json --save     check a real-data brief and store it for the app
 * Without --demo it reads the local scouting index (out/scout/index.json), which stays on this machine.
 */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import type {ScoutGame} from '../src/scout.js';
import {demoGames} from './brief-data.js';
import {scout} from '../web/src/scouting.js';
import {BRIEF_PROMPT,checkBrief,evidence,knownChampions,type Brief} from '../web/src/brief.js';

const args=process.argv.slice(2);
const flag=(name:string)=>{const i=args.indexOf(name);return i<0?undefined:args[i+1]};
const demo=args.includes('--demo');

const games:ScoutGame[]=demo?await demoGames():JSON.parse(await readFile(resolve('out/scout/index.json'),'utf8'));
const known=knownChampions(games);

const check=flag('--check');
if(check){
  const brief=JSON.parse(await readFile(check,'utf8')) as Brief;
  const group=games.filter(g=>g.teams.includes(brief.team));
  const result=checkBrief(brief,evidence(scout(group,brief.team,[]),group),known);
  console.log(JSON.stringify(result,null,2));
  if(result.ok&&args.includes('--save')&&!demo){
    // Checked briefs for real teams stay local, next to the other derived outputs.
    const file=resolve('out/brief/briefs.json');
    const all=JSON.parse(await readFile(file,'utf8').catch(()=>'{}'));
    all[brief.team]=brief;
    await mkdir(resolve('out/brief'),{recursive:true});
    await writeFile(file,JSON.stringify(all,null,2)+'\n');
    console.log('Saved to out/brief/briefs.json');
  }
  process.exit(result.ok?0:1);
}
const team=flag('--team');
if(!team){console.error('Use --team "<name>" or --check <brief.json>.');process.exit(2)}
const group=games.filter(g=>g.teams.includes(team));
if(!group.length){console.error('No games for '+team);process.exit(2)}
const pack=evidence(scout(group,team,[]),group);
const slug=team.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
await mkdir(resolve('out/brief'),{recursive:true});
await writeFile(resolve('out/brief',slug+'.evidence.json'),JSON.stringify(pack,null,2)+'\n');
await writeFile(resolve('out/brief',slug+'.prompt.md'),BRIEF_PROMPT+'\n\nEvidence:\n\n```json\n'+JSON.stringify(pack,null,2)+'\n```\n');
console.log('Wrote out/brief/'+slug+'.evidence.json and '+slug+'.prompt.md');
