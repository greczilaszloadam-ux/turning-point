import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {scout} from '../src/scouting.js';
import {checkBrief,evidence,knownChampions,type Brief} from '../src/brief.js';
import {htmlScouting} from '../src/scoutReport.js';
import {demoGames} from '../../scripts/brief-data.js';

const briefs=JSON.parse(readFileSync(resolve(__dirname,'../briefs/demo.json'),'utf8')) as Record<string,Brief>;

describe('AI prep pack fact guard',async()=>{
  const games=await demoGames();
  const known=knownChampions(games);
  const pack=(team:string)=>{const group=games.filter(g=>g.teams.includes(team));return {s:scout(group,team,[]),e:evidence(scout(group,team,[]),group)}};

  for(const team of Object.keys(briefs)){
    it('accepts the shipped prep pack for '+team,()=>{
      const r=checkBrief(briefs[team],pack(team).e,known);
      expect(r.problems).toEqual([]);
      expect(r.checked.figures).toBeGreaterThan(10);
    });
  }
  it('rejects invented figures, champions, clocks and clips',()=>{
    const b:Brief=structuredClone(briefs['Blue Demo']);
    b.howTheyWin=['They won 9 of 11 games on Cinderveil.','The fight at 12:34 decided it.'];
    b.draft.bans=[{champion:'Nobody',why:'x'}];
    b.film=[{clip:42,watchFor:'x'}];
    const r=checkBrief(b,pack('Blue Demo').e,known);
    expect(r.ok).toBe(false);
    expect(r.problems).toEqual(expect.arrayContaining([
      'Figure 9 is not in the measured data.','Figure 11 is not in the measured data.',
      'Cinderveil is not in this team\'s data.','Game clock 12:34 is not in the measured data.',
      'Ban Nobody is not in this team\'s data.','Film entry points at clip 42, which does not exist.'
    ]));
  });
  it('rejects a brief for another team or sample',()=>{
    const b={...briefs['Blue Demo'],sample:'9 series · 30 games'};
    const r=checkBrief(b,pack('Red Demo').e,known);
    expect(r.problems[0]).toContain('Brief is for Blue Demo');
    expect(r.problems.some(p=>p.startsWith('Sample'))).toBe(true);
  });
  it('prints the prep pack in the report, escaped',()=>{
    const {s,e}=pack('Blue Demo');
    const b={...briefs['Blue Demo'],headline:'<b>bold</b> plan'};
    const html=htmlScouting(s,true,undefined,'',{brief:b,evidence:e});
    expect(html).toContain('Prep pack');
    expect(html).toContain('&lt;b&gt;bold&lt;/b&gt; plan');
    expect(html).toContain('103 G1 vs Red Demo · 31:20');
  });
});
