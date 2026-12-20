import {signedGold,type ScoutSummary} from './scouting.js';

const clamp=(n:number)=>Math.max(0,Math.min(100,Math.round(n)));
const share=(r:{count:number;total:number})=>r.total?100*r.count/r.total:null;

/**
 * Four plain-language ratings on a 0-100 scale, where 50 means even.
 * Each one is a share of games (or a gold average) so a reader can check it against the tables below.
 */
export function ratings(s:ScoutSummary){
  const gold15=s.macro.gold.find(r=>r.minute===15);
  const objectiveTotals=s.firsts.reduce((a,r)=>({count:a.count+r.count,total:a.total+r.total}),{count:0,total:0});
  const rows=[
    {key:'early',name:'Early game',value:gold15?.average==null?null:clamp(50+gold15.average/60),
      basis:gold15?.average==null?'No gold data at 15 minutes.':
        'Average gold difference at 15:00 is '+signedGold(gold15.average)+' over '+gold15.total+' games. ±3,000 gold maps to 100 or 0.'},
    {key:'objectives',name:'Objective control',value:share(objectiveTotals)==null?null:clamp(share(objectiveTotals)!),
      basis:objectiveTotals.total?'Took '+objectiveTotals.count+' of '+objectiveTotals.total+' first dragons, heralds and grubs.':'No recorded first objectives.'},
    {key:'closing',name:'Closing games',value:share(s.macro.ahead)==null?null:clamp(share(s.macro.ahead)!),
      basis:s.macro.ahead.total?'Won '+s.macro.ahead.count+' of '+s.macro.ahead.total+' games when ahead at 15 minutes.':'Never ahead at 15 minutes in this sample.'},
    {key:'resilience',name:'Comeback threat',value:share(s.macro.rallies)==null?null:clamp(share(s.macro.rallies)!),
      basis:s.macro.rallies.total?'Won '+s.macro.rallies.count+' of '+s.macro.rallies.total+' games after falling 3,000 gold behind.':'Never fell 3,000 gold behind in this sample.'}
  ];
  const known=rows.filter(r=>r.value!==null) as (typeof rows[number]&{value:number})[];
  const overall=known.length?clamp(known.reduce((a,r)=>a+r.value,0)/known.length):null;
  const verdict=overall===null?'Not enough data':overall>=65?'Dangerous opponent':overall>=50?'Solid opponent':overall>=35?'Beatable opponent':'Weak opponent';
  const sorted=[...known].sort((a,b)=>b.value-a.value);
  const reading=sorted.length>1?'Strongest: '+sorted[0].name.toLowerCase()+' ('+sorted[0].value+'). Weakest: '+
    sorted.at(-1)!.name.toLowerCase()+' ('+sorted.at(-1)!.value+').':'';
  return {rows,overall,verdict,reading};
}

