import {esc,printDocument} from './share.js';
import type {ScoutSummary} from './scouting.js';

const css=`
@page{margin:12mm}
body{font-variant-numeric:tabular-nums;line-height:1.35}
header{border-top:5px solid #116988;padding-top:12px}
header strong,footer{font-size:.83em;letter-spacing:.07em;color:#185471;text-transform:uppercase}
h1{font-size:2.1em;margin:4px 0 6px;line-height:1.15}
h2{font-size:1.16em;margin:0 0 4px;color:#114967}
p{margin:5px 0}.hint,section p{font-size:.9em;color:#415a6b}
.warning{border-left:3px solid #a05c0a;padding-left:9px}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 24px;margin:20px 0}
section{break-inside:avoid;border-top:2px solid #7396ac;padding-top:8px}
table{width:100%;border-collapse:collapse;font-size:.94em}
td,th{padding:6px 2px;text-align:right;border-bottom:1px solid #cfdae0}
th:first-child{text-align:left}thead{color:#415a6b;font-size:.88em}
footer{border-top:1px solid #7396ac;padding-top:8px}
@media screen and (max-width:620px){main{grid-template-columns:1fr}body{padding:1rem}}
@media print{main{gap:5mm;margin:5mm 0}td,th{padding:1.5mm 0.5mm}}
`;

function metrics(title:string,note:string,rows:Pick<ScoutSummary['firsts'][number],'name'|'count'|'total'>[]){
  const body=rows.map(({name,count,total})=>
    `<tr><th scope="row">${esc(name)}</th><td>${count} / ${total}</td><td>${total?Math.round(count/total*100)+'%':'—'}</td></tr>`
  ).join('');
  return `<section><h2>${esc(title)}</h2><p>${esc(note)}</p>`+
    (body?`<table><thead><tr><th>Measure</th><th>Count</th><th>Rate</th></tr></thead><tbody>${body}</tbody></table>`:
      '<p>No ranked moments recorded.</p>')+'</section>';
}

/** Bounded aggregate tables only. No raw events, video requests or external assets. */
export function htmlScouting(s:ScoutSummary,synthetic:boolean){
  const sides=s.trends.sides.map(r=>({name:r.side==='blue'?'Blue side':'Red side',count:r.wins,total:r.total}));
  const choices=[...s.trends.bans.slice(0,2).map(r=>({...r,name:'Ban · '+r.name})),
    ...s.trends.openings.slice(0,2).map(r=>({...r,name:'First · '+r.name}))];
  const dates=s.from&&s.to?' · '+esc(s.from===s.to?s.from:s.from+' – '+s.to):'';
  const picks=s.champions.slice(0,5).map(c=>
    `<tr><th scope="row">${esc(c.name)}</th><td>${c.games}</td><td>${c.wins}</td><td>${c.losses}</td></tr>`
  ).join('');
  return printDocument('Scouting report · '+s.team,css,`
    <header><strong>Turning Point · Scouting report${synthetic?' · Synthetic demo':''}</strong>
      <h1>${esc(s.team)}</h1>
      <p><b>${s.count} games · ${s.wins} W / ${s.losses} L</b>${dates}</p>
      ${s.small?'<p class="warning">Small sample · Fewer than 8 games. Review the plays before drawing conclusions.</p>':''}
    </header>
    <main>
      ${metrics('Side win rates','Wins / games with a recorded side.',sides)}
      ${choices.length?metrics('Draft tendencies','Team bans and opening picks / recorded games.',choices):'<section><h2>Draft tendencies</h2><p>No recorded draft choices.</p></section>'}
      ${metrics('First objectives','Games with a recorded first capture.',s.firsts)}
      <section><h2>Champion pool</h2>${picks?`
        <p>Most played · Records for ${s.recorded} of ${s.count} games.</p>
        <table><thead><tr><th>Champion</th><th>Games</th><th>W</th><th>L</th></tr></thead><tbody>${picks}</tbody></table>`:
        '<p>No champion records available.</p>'}</section>
      ${metrics('Decisive lead','Phases use games with a known decisive point. Comeback wins use all games.',[...s.timing,s.comeback])}
      ${metrics('Top turning points','Share of ranked moments credited to this team.',s.top)}
    </main>
    <footer>Macro scouting &amp; draft management · ${synthetic?'Fictional games':'Local analysis · Keep private'}</footer>`);
}
