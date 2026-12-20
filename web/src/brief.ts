import {clock} from './playlist.js';
import {ratings} from './ratings.js';
import {clipLabel,fearless,opponent,percentage,signedGold,type ScoutSummary} from './scouting.js';
import type {ScoutGame} from '../../src/scout.js';

/**
 * The AI prep pack.
 *
 * The app measures; an AI agent interprets. `evidence()` turns a scouting summary into a small pack of
 * measured facts. An agent (Claude, Codex or Junie in JetBrains Air) reads that pack and writes a `Brief`:
 * how the opponent wins and loses, a ban plan, film to watch and practice for the week. `checkBrief()`
 * then rejects any figure, champion or game clock that is not in the pack. Briefs are written ahead of
 * time and stored as JSON, so the app never calls a language model while it runs.
 */
export type Brief={
  team:string;
  sample:string;
  generatedBy:string;
  generatedAt:string;
  headline:string;
  howTheyWin:string[];
  howTheyLose:string[];
  draft:{bans:{champion:string;why:string;short?:string}[];note:string};
  /** Optional headline figures for the page: a figure from the evidence and a few words after it. */
  keys?:{win:{stat:string;text:string}[];lose:{stat:string;text:string}[]};
  film:{clip:number;watchFor:string}[];
  practice:string[];
};
export type Evidence=ReturnType<typeof evidence>;

const rate=(r:{count:number;total:number})=>r.count+' of '+r.total+' ('+percentage(r.count,r.total)+')';

export function evidence(s:ScoutSummary,games:ScoutGame[]){
  const r=ratings(s);
  const f=fearless(games,s.team);
  return {
    team:s.team,
    sample:s.series+' series · '+s.count+' games',
    record:s.wins+' W / '+s.losses+' L',
    patch:s.patch,
    dates:s.from&&s.to?s.from+' – '+s.to:'',
    smallSample:s.small,
    sides:s.trends.sides.map(x=>({side:x.side,record:x.wins+' W / '+(x.total-x.wins)+' L',rate:percentage(x.wins,x.total)})),
    threatRating:{overall:r.overall,verdict:r.verdict,parts:r.rows.map(x=>({name:x.name,score:x.value,basis:x.basis}))},
    presence:s.presence.slice(0,8).map(c=>({champion:c.name,picks:c.picks,bans:c.bans,share:percentage(c.count,s.count)})),
    comfortByRole:s.trends.comfort.map(({role,choices:[c]})=>({role,champion:c?.name??null,games:c?c.count+' of '+c.total:null})),
    mostBanned:s.trends.bans.map(c=>({champion:c.name,games:c.count+' of '+c.total})),
    firstPicks:s.trends.bySide.map(x=>({side:x.side,choices:x.choices.map(c=>({champion:c.name,games:c.count+' of '+c.total}))})),
    goldDifference:s.macro.gold.map(g=>({minute:g.minute,clock:g.minute+':00',average:g.average===null?null:signedGold(g.average),games:g.total})),
    firstObjectives:s.firsts.map(x=>({objective:x.name.replace(/^First /,''),taken:rate(x)})),
    situations:s.macro.results.map(x=>({situation:x.name,result:rate(x)})),
    habits:s.habits,
    fearless:f&&{series:f.seriesId,opponent:f.opponent,date:f.date,games:f.games,locked:f.used,stillOpen:f.open},
    clips:s.clips.map((c,i)=>({clip:i,game:c.game.seriesId+' G'+c.game.gameNumber+' vs '+opponent(c.game,s.team),
      clock:clock(c.at),play:clipLabel(c),impact:c.score})),
  };
}

/** Every champion name in the loaded games (picks and bans), used to spot names the evidence lacks. */
export function knownChampions(games:ScoutGame[]){
  return new Set(games.flatMap(g=>[...Object.values(g.draft??{}).flat(),...Object.values(g.selections??{}).flatMap(x=>x?.bans??[])]).filter(Boolean));
}

/** Numbers as they may be written: "1,575", "+1,575", "50%", "3,000". */
const NUMBER=/[+\u2212-]?\d[\d,]*(?:\.\d+)?%?/g;
const CLOCK=/\b\d{1,2}:\d{2}\b/g;
const normal=(token:string)=>token.replace(/^[+\u2212-]/,'').replace(/,/g,'');

function numbersIn(text:string){
  const out=new Set<string>();
  for(const m of text.replace(CLOCK,' ').match(NUMBER)??[]){
    const n=normal(m);
    out.add(n);
    if(n.endsWith('%'))out.add(n.slice(0,-1));
  }
  return out;
}
function textOf(b:Brief){
  const keys=[...(b.keys?.win??[]),...(b.keys?.lose??[])].map(k=>k.stat+' '+k.text);
  return [b.headline,...b.howTheyWin,...b.howTheyLose,...b.draft.bans.flatMap(x=>[x.why,x.short??'']),b.draft.note,...b.film.map(x=>x.watchFor),...b.practice,...keys];
}

/**
 * Deterministic fact guard. Every number and game clock in the brief must appear in the evidence pack,
 * every champion it names must be one the pack mentions, and every film entry must point at a real clip.
 * Numbers that only count things in the brief itself (one to five) are allowed.
 */
export function checkBrief(b:Brief,e:Evidence,knownChampions:Iterable<string>=[]){
  const problems:string[]=[];
  if(b.team!==e.team)problems.push('Brief is for '+b.team+', evidence is for '+e.team+'.');
  const packed=JSON.stringify(e);
  const allowed=numbersIn(packed);
  for(const n of ['1','2','3','4','5'])allowed.add(n);
  const clocks=new Set(packed.match(CLOCK)??[]);
  const champions=new Set<string>([
    ...e.presence.map(x=>x.champion),...e.comfortByRole.flatMap(x=>x.champion?[x.champion]:[]),
    ...e.mostBanned.map(x=>x.champion),...e.firstPicks.flatMap(x=>x.choices.map(c=>c.champion)),
    ...(e.fearless?[...e.fearless.locked,...e.fearless.stillOpen]:[])
  ]);
  let figures=0,names=0,times=0;
  for(const text of textOf(b)){
    for(const t of text.match(CLOCK)??[]){
      times++;
      if(!clocks.has(t))problems.push('Game clock '+t+' is not in the measured data.');
    }
    for(const n of numbersIn(text)){
      figures++;
      if(!allowed.has(n))problems.push('Figure '+n+' is not in the measured data.');
    }
    for(const name of knownChampions){
      if(new RegExp('\\b'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(text)){
        names++;
        if(!champions.has(name))problems.push(name+' is not in this team\'s data.');
      }
    }
  }
  for(const ban of b.draft.bans){
    names++;
    if(!champions.has(ban.champion))problems.push('Ban '+ban.champion+' is not in this team\'s data.');
  }
  for(const f of b.film)if(!e.clips[f.clip])problems.push('Film entry points at clip '+f.clip+', which does not exist.');
  if(!packed.includes(b.sample))problems.push('Sample "'+b.sample+'" does not match the evidence.');
  return {ok:!problems.length,problems:[...new Set(problems)],checked:{figures,names,times}};
}

/** Instructions for the agent that writes a brief. Kept here so the CLI and the docs show the same text. */
export const BRIEF_PROMPT=`You are an experienced League of Legends analyst writing a one-week prep pack for a coach.
Read the evidence JSON. It holds every fact you may use about the opponent.
Write JSON matching the Brief type in web/src/brief.ts:
- headline: one sentence a coach can say to the players.
- howTheyWin, howTheyLose: two or three sentences each, each tied to a figure from the evidence ("X of Y").
- draft.bans: up to three champions from the evidence with a one-sentence reason.
- draft.note: one sentence on picks or side choice.
- keys.win and keys.lose: three each, {stat, text}: stat is one figure from the evidence ("4 / 4", "+3,478", "29:50"), text is at most six words.
- each ban may carry short: at most six words.
- film: three to five entries; clip is the index from evidence.clips; watchFor says what the players should notice.
- practice: three concrete drills for the week, each linked to a weakness or habit in the evidence.
Rules: use only numbers, champions and game clocks that appear in the evidence. Write "TBD" rather than guess.
Plain English, short sentences, no hype. Copy team and sample exactly from the evidence.`;
