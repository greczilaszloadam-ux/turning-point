import {THRESHOLDS as cfg} from '../../src/detect.js';
import {goldCurve} from '../../src/gold.js';
import type {Game,Moment} from './model.js';

const rules:Record<string,[string,string]>={
  'gold-swing':['Sustained gold swing', 'At least '+cfg.goldSwing.toLocaleString('en-US')+' gold in '+cfg.goldWindow+'s, held for '+cfg.holdSeconds+'s within ±'+cfg.holdTolerance*100+'%.'],
  'throw-comeback':['Lead reversal','A peak lead of '+cfg.throwLead.toLocaleString('en-US')+' gold or more changes hands. A tie alone does not count.'],
  objective:['Unanswered objective','No opposing major objective within '+cfg.objectiveWindow+'s. Grubs taken within '+cfg.grubCampWindow+'s form one camp.'],
  teamfight:['Teamfight',cfg.teamfightKills+' or more kills within '+cfg.teamfightWindow+'s.'],
  ace:['Ace','Five distinct enemy players eliminated within '+cfg.teamfightWindow+'s.'],
  inhibitor:['Inhibitor','One destroyed inhibitor without a linked push.'],
  'base-push':['Base push','Multiple inhibitors within '+cfg.pushWindow+'s, or an inhibitor after a won fight or Baron within '+cfg.setupWindow+'s.'],
  'base-race':['Base race','A Nexus destroyed within '+cfg.raceWindow+'s of losing an inhibitor.']
};

export function explain(p:Moment,g:Game){
  const [rule,threshold]=rules[p.type]??[p.type,'No threshold recorded'];
  const score=p.score.toLocaleString('en-US');
  const formula=p.detail?p.detail.description+' · '+p.detail.base+' + '+p.detail.extra:
    p.type==='teamfight'?p.score/500+' kills × 500':
    ['gold-swing','throw-comeback'].includes(p.type)?'Absolute change in gold difference':
    p.type==='objective'?'Objective value':p.type==='base-push'?'Strongest event + 250 per linked event':'Fixed rule value';
  const start=Math.max(0,p.gameClockSecond-60),end=Math.min(g.durationSeconds,p.gameClockSecond+60);
  const gold=goldCurve(g.gold).filter(s=>s.second>=start&&s.second<=end);
  const scale=Math.max(1,...gold.map(s=>Math.abs(s.difference)));
  const x=(t:number)=>6+(t-start)/Math.max(1,end-start)*288;
  const line=gold.map(s=>x(s.second)+','+(44-s.difference/scale*36)).join(' ');
  const snapshot=p.mapSource?.includes('snapshot');
  const players=[...new Set((p.players??[]).map(a=>a.name))];
  return {rule,threshold,score,formula,start,end,gold,line,marker:x(p.gameClockSecond),players,snapshot};
}
