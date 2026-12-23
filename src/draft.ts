import {RoleIndex} from './roles.js';
/** Only the scouting index needs draft history. Keep ordered actions out of exported timelines. */
export interface DraftAction {
  sequenceNumber:number;
  type:string;
  drafter?:{id?:string;type?:string};
  draftable?:{type?:string;name?:string};
}
export type DraftSummary=Record<string,{firstPick?:string;bans:string[]}>;
/** One draft step in order. `team` is the team name. */
export type DraftStep={type:'ban'|'pick';team:string;champion:string};

/** Use the latest full snapshot so repeated states and reversed actions don't inflate totals. */
export class DraftIndex {
  readonly roles=new RoleIndex();
  private games=new Map<string,DraftAction[]>();
  record(gameId:string,actions:DraftAction[]){
    this.games.set(gameId,actions);
  }
  forGame(gameId:string,teams:Record<string,string>):DraftSummary{
    const actions=this.games.get(gameId)??[];
    const result:DraftSummary={};
    for(const [id,team] of Object.entries(teams)){
      const mine=actions.filter(a=>a.drafter?.type==='team'&&a.drafter.id===id&&a.draftable?.type==='character');
      if(!mine.length)continue;
      const bans=mine.filter(a=>a.type==='ban').map(a=>a.draftable?.name?.trim()??'').filter(Boolean);
      const picks=mine.filter(a=>a.type==='pick');
      // The first selection by this team, even when the other team picked first overall.
      const ordered=picks.every(a=>Number.isInteger(a.sequenceNumber))&&
        new Set(picks.map(a=>a.sequenceNumber)).size===picks.length;
      const first=ordered?picks.sort((a,b)=>a.sequenceNumber-b.sequenceNumber)[0]:undefined;
      result[team]={firstPick:first?.draftable?.name?.trim()||undefined,bans:[...new Set(bans)]};
    }
    return result;
  }
  /** The full pick and ban order, or an empty list when the feed has gaps or repeated sequence numbers. */
  steps(gameId:string,teams:Record<string,string>):DraftStep[]{
    const actions=(this.games.get(gameId)??[]).filter(a=>(a.type==='ban'||a.type==='pick')&&a.drafter?.type==='team'&&a.draftable?.type==='character');
    if(actions.some(a=>!Number.isInteger(a.sequenceNumber))||new Set(actions.map(a=>a.sequenceNumber)).size!==actions.length)return [];
    return [...actions].sort((a,b)=>a.sequenceNumber-b.sequenceNumber).flatMap(a=>{
      const team=teams[a.drafter!.id??''],champion=a.draftable!.name?.trim();
      return team&&champion?[{type:a.type as 'ban'|'pick',team,champion}]:[];
    });
  }
}
