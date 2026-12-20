import {roles} from '../src/roles.js';
// Fictional rosters keyed by demo series and game. Team names stay fixed when sides swap.
type Lineup=[string,string,string,string,string];
function match(blueDemo:Lineup,redDemo:Lineup,swap=false){
  return {
    sides:{'Blue Demo':swap?'red':'blue','Red Demo':swap?'blue':'red'},
    draft:{'Blue Demo':blueDemo,'Red Demo':redDemo}
  };
}
const matches:Record<string,ReturnType<typeof match>>={
  '101/1':match(['Briarwing','Rainfox','Starfall','Emberlyn','Hushbell'],['Stonekin','Duskmane','Vespera','Thistle','Moonwell']),
  '102/1':match(['Briarwing','Rainfox','Starfall','Drift','Hushbell'],['Stonekin','Fallow','Vespera','Thistle','Moonwell']),
  '103/1':match(['Briarwing','Rainfox','Starfall','Drift','Glint'],['Stonekin','Duskmane','Cinderveil','Thistle','Moonwell'],true),
  '103/2':match(['Cloudhorn','Rainfox','Starfall','Emberlyn','Glint'],['Stonekin','Fallow','Vespera','Bramble','Moonwell'])
};
// Synthetic draft decisions are explicit. Roster position does not encode pick order.
const decisions:Record<string,{first:[string,string];bans:[Lineup,Lineup]}>={
  '101/1':{first:['Starfall','Vespera'],bans:[
    ['Sunforge','Galehart','Quartz','Drift','Fallow'],['Mistcap','Flicker','Ashveil','Glint','Bramble']]},
  '102/1':{first:['Rainfox','Stonekin'],bans:[
    ['Sunforge','Quartz','Wisp','Cinderveil','Bramble'],['Mistcap','Ashveil','Sable','Cloudhorn','Glint']]},
  '103/1':{first:['Starfall','Moonwell'],bans:[
    ['Sunforge','Galehart','Vespera','Emberlyn','Hushbell'],['Mistcap','Flicker','Sable','Cloudhorn','Wisp']]},
  '103/2':{first:['Emberlyn','Vespera'],bans:[
    ['Sunforge','Galehart','Quartz','Thistle','Duskmane'],['Mistcap','Flicker','Ashveil','Hushbell','Drift']]}
};
export function demoDraft(seriesId:string,gameNumber:number){
  const key=seriesId+'/'+gameNumber;
  const game=matches[key];
  if(!game)throw Error('Missing fictional draft for '+seriesId+' G'+gameNumber);
  const {first,bans}=decisions[key];
  const rolePicks=Object.fromEntries(Object.entries(game.draft).map(([team,names])=>
    [team,Object.fromEntries(roles.map((role,i)=>[role,names[i]]))]));
  const patch=seriesId==='103'?'16.9':'16.10';
  return {...game,patch,rolePicks,selections:{
    'Blue Demo':{firstPick:first[0],bans:bans[0]},
    'Red Demo':{firstPick:first[1],bans:bans[1]}
  }};
}
