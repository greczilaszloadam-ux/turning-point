import type {GameTimeline} from './types.js';

export const roles=['Top','Jungle','Mid','Bot','Support'] as const;
export type Role=typeof roles[number];
export type RolePicks=Record<string,Partial<Record<Role,string>>>;

const items=new Map<string,Role>([
  ['World Atlas','Support'],['Runic Compass','Support'],['Support Quest Reward','Support'],
  ['Gustwalker Hatchling','Jungle'],['Scorchclaw Pup','Jungle'],['Mosstomper Seedling','Jungle'],
  ['Jungle Quest Reward','Jungle'],['Top Lane Quest Reward','Top'],
  ['Mid Lane Quest Reward','Mid'],['Bot Lane Quest Reward','Bot']
]);
type Player={id:string;name?:string;character?:{name?:string};inventory?:{items?:{name:string}[]}};
type Evidence={name?:string;champion?:string;signals:Set<Role>};

/** GRID does not consistently supply role labels. Never treat roster order as role order. */
export class RoleIndex{
  private byTeam=new Map<string,Map<string,Evidence>>();
  observe(gameId:string,teamId:string,players:Player[]){
    const key=gameId+'/'+teamId;
    const team=this.byTeam.get(key)??new Map<string,Evidence>();
    this.byTeam.set(key,team);
    for(const p of players){
      if(!p.id)continue;
      const e:Evidence=team.get(p.id)??{signals:new Set<Role>()};
      if(p.name)e.name=p.name;
      if(p.character?.name)e.champion=p.character.name;
      for(const item of p.inventory?.items??[]){
        const role=items.get(item.name);
        if(role)e.signals.add(role);
      }
      team.set(p.id,e);
    }
  }
  forGame(game:GameTimeline):RolePicks{
    const result:RolePicks={};
    for(const [id,team] of Object.entries(game.teamNames??{})){
      const players=[...(this.byTeam.get(game.gameId+'/'+id)?.values()??[])];
      const picks:RolePicks[string]={};
      for(const role of roles){
        const tagged=players.filter(p=>p.signals.size===1&&p.signals.has(role));
        if(tagged.length===1&&tagged[0].champion)picks[role]=tagged[0].champion;
      }
      // Only infer solo farming lanes after identifying the jungler and support.
      if(picks.Jungle&&picks.Support){
        const inferred=players.filter(p=>!p.signals.size&&p.champion&&p.name).map(p=>{
          const positions=game.gold.filter(s=>s.second>=180&&s.second<=480)
            .flatMap(s=>s.players?.filter(m=>m.team===id&&m.name===p.name)??[])
            .filter(m=>m.x+m.y>6500&&m.x+m.y<23500);
          const votes=positions.map(({x,y})=>y-x>4000?'Top':x-y>4000?'Bot':Math.abs(x-y)<2000?'Mid':null);
          const lane=roles.find(r=>votes.length>=6&&votes.filter(v=>v===r).length/votes.length>=0.65);
          return {lane,champion:p.champion};
        });
        for(const {lane,champion} of inferred){
          if(lane&&!picks[lane]&&inferred.filter(x=>x.lane===lane).length===1)picks[lane]=champion;
        }
      }
      result[team]=picks;
    }
    return result;
  }
  /** The one player per team who holds jungle items, by team id. */
  junglers(game:GameTimeline):Record<string,{player:string;champion:string}>{
    const result:Record<string,{player:string;champion:string}>={};
    for(const id of Object.keys(game.teamNames??{})){
      const tagged=[...(this.byTeam.get(game.gameId+'/'+id)?.values()??[])].filter(p=>p.signals.size===1&&p.signals.has('Jungle'));
      if(tagged.length===1&&tagged[0].name&&tagged[0].champion)result[id]={player:tagged[0].name,champion:tagged[0].champion};
    }
    return result;
  }
}
