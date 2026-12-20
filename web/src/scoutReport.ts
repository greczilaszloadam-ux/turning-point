import {esc,printDocument} from './share.js';
import {clock} from './playlist.js';
import {clipLabel,opponent,percentage,reviewPath,signedGold,type ScoutSummary} from './scouting.js';

/* Two data colours, validated for colour-blind separation and contrast on white:
   blue = picks, leads and wins for the scouted team; rust = bans, deficits and losses. */
const BLUE='#2a64a8',RUST='#c0642f',TRACK='#e7e5e1',INK='#1b1b1b',MUTED='#6b6862';

const css=`
@page{size:A4;margin:12mm}
body{max-width:760px;color:${INK};font:13px/1.45 "Helvetica Neue",Helvetica,Arial,system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:28px 24px}
h1,h2,.score-big{font-family:Georgia,"Times New Roman",serif;font-weight:normal}
.kicker,.label,th,footer{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:${MUTED}}
header{display:grid;grid-template-columns:1fr auto;gap:4px 24px;align-items:end;border-bottom:1px solid ${INK};padding-bottom:10px}
h1{font-size:34px;line-height:1.05;margin:4px 0 2px}
.meta{margin:0;color:${MUTED}}
.record{text-align:right}.record b{display:block;font-size:20px;color:${INK};letter-spacing:0;text-transform:none;font-weight:600}
h2{font-size:19px;margin:22px 0 8px;padding-top:6px;border-top:1px solid #cfccc6}
h2 small{font:11px "Helvetica Neue",Helvetica,Arial,sans-serif;color:${MUTED};margin-left:8px;letter-spacing:.04em}
h3{font-size:12px;margin:0 0 6px;font-weight:600}
p{margin:4px 0}
.summary{display:grid;grid-template-columns:170px 1fr;gap:22px;margin-top:14px}
.score-big{font-size:64px;line-height:1}.score-big span{font-size:18px;color:${MUTED}}
.verdict{font-weight:600;margin-top:4px}
.scores{display:grid;grid-template-columns:1fr 1fr;gap:10px 22px}
.score-row .top{display:flex;justify-content:space-between;align-items:baseline}
.score-row strong{font-size:15px}
.score-row p{font-size:11.5px;color:${MUTED};margin:2px 0 0}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:22px}
table{width:100%;border-collapse:collapse}
th{font-weight:normal;text-align:right;padding:0 4px 4px;border-bottom:1px solid #cfccc6}
td{text-align:right;padding:4px;border-bottom:1px solid #eeece8}
th:first-child,td:first-child{text-align:left;padding-left:0}
td.bar{width:42%}
.reads{margin:6px 0 0;padding-left:18px}.reads li{margin:3px 0}
.note{font-size:11px;color:${MUTED}}
.fearless{margin-top:12px;padding:8px 10px;background:#f4f2ee;border-left:3px solid ${INK}}
.legend{display:flex;gap:14px;font-size:11px;color:${MUTED};margin:2px 0 6px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
svg{display:block;overflow:visible}
svg text{font:10.5px "Helvetica Neue",Helvetica,Arial,sans-serif;fill:${MUTED}}
svg text.value{fill:${INK};font-weight:600}
a,summary{color:inherit;text-decoration:underline;text-decoration-color:#b9b5ad;cursor:pointer}
details{display:inline}details[open]{display:block}
summary{display:inline;list-style:none}summary::-webkit-details-marker{display:none}summary::marker{content:""}
details a{display:block;padding:3px 0 3px 10px;font-size:11.5px}
td,th{white-space:nowrap}td:first-child{white-space:normal}
.comfort td:nth-child(2),.comfort th:nth-child(2){text-align:left}
footer{border-top:1px solid ${INK};margin-top:22px;padding-top:6px;display:flex;justify-content:space-between;gap:12px}
@media screen and (max-width:640px){header,.summary,.scores,.grid2{grid-template-columns:1fr}.record{text-align:left}}
@media print{
 body{font-size:9pt;padding:0;max-width:none}
 h1{font-size:26px}.score-big{font-size:50px}
 h2{margin:12px 0 6px}
 section,tr,li,.score-row{break-inside:avoid}
 details>div{display:none!important}
 summary{display:block;list-style:none;text-decoration:none}
 summary::marker{content:""}
 .fearless{-webkit-print-color-adjust:exact;print-color-adjust:exact}
 svg{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
`;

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

/** A thin horizontal bar with an optional reference tick (for example at 50%). */
function meter(value:number|null,{color=BLUE,tick=50,width=240}={}){
  const w=value===null?0:Math.max(value?3:0,width*value/100);
  return `<svg width="${width}" height="10" viewBox="0 0 ${width} 10" role="img" aria-label="${value===null?'No data':value+' out of 100'}">
<rect x="0" y="2" width="${width}" height="6" rx="3" fill="${TRACK}"/>
${w?`<rect x="0" y="2" width="${w.toFixed(1)}" height="6" rx="3" fill="${color}"/>`:''}
<line x1="${width*tick/100}" x2="${width*tick/100}" y1="0" y2="10" stroke="${INK}" stroke-width="1"/></svg>`;
}

/** Picks then bans on one row, separated by a 2px gap. */
function presenceBar(picks:number,bans:number,games:number,width=200){
  const scale=games?width/games:0,p=picks*scale,b=bans*scale;
  return `<svg width="${width}" height="10" viewBox="0 0 ${width} 10" role="img" aria-label="${picks} picks, ${bans} bans">
<rect x="0" y="2" width="${width}" height="6" rx="3" fill="${TRACK}"/>
${p?`<rect x="0" y="2" width="${p.toFixed(1)}" height="6" rx="3" fill="${BLUE}"/>`:''}
${b?`<rect x="${(p+(p?2:0)).toFixed(1)}" y="2" width="${Math.max(0,b-(p?2:0)).toFixed(1)}" height="6" rx="3" fill="${RUST}"/>`:''}</svg>`;
}

/** Gold difference at 10, 15 and 20 minutes with a zero line: above the line means the team led. */
function goldChart(rows:ScoutSummary['macro']['gold']){
  const W=300,H=150,L=44,R=14,T=14,B=24;
  const known=rows.filter(r=>r.average!==null) as {minute:number;average:number;total:number}[];
  if(!known.length)return '<p class="note">No gold samples at 10, 15 or 20 minutes.</p>';
  const max=Math.max(1000,...known.map(r=>Math.abs(r.average)));
  const top=Math.ceil(max/1000)*1000;
  const x=(m:number)=>L+(m-10)/10*(W-L-R);
  const y=(v:number)=>T+(top-v)/(2*top)*(H-T-B);
  const grid=[top,0,-top].map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="${v?'#eeece8':'#8f8b84'}" stroke-width="1"/>
<text x="${L-6}" y="${y(v)+3.5}" text-anchor="end">${v?(v>0?'+':'−')+Math.abs(v/1000)+'k':'0'}</text>`).join('');
  const path=known.map((r,i)=>(i?'L':'M')+x(r.minute).toFixed(1)+' '+y(r.average).toFixed(1)).join(' ');
  const dots=known.map(r=>`<circle cx="${x(r.minute)}" cy="${y(r.average)}" r="4" fill="${r.average>=0?BLUE:RUST}" stroke="#fff" stroke-width="2"/>
<text class="value" x="${x(r.minute)}" y="${y(r.average)+(r.average>=0?-9:16)}" text-anchor="middle">${signedGold(r.average)}</text>`).join('');
  const ticks=[10,15,20].map(m=>`<text x="${x(m)}" y="${H-6}" text-anchor="middle">${m}:00</text>`).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Average gold difference: ${
    known.map(r=>r.minute+' minutes '+signedGold(r.average)).join(', ')}">${grid}
<path d="${path}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${dots}${ticks}</svg>`;
}

const rateRow=(r:{name:string;count:number;total:number},color=BLUE)=>`<tr><td>${esc(r.name)}</td>
<td class="bar">${meter(share(r)===null?null:clamp(share(r)!),{color,width:110})}</td><td>${r.count} / ${r.total}</td><td>${percentage(r.count,r.total)}</td></tr>`;

export function htmlScouting(s:ScoutSummary,synthetic:boolean,appUrl?:string,scope=''){
  const home=appUrl&&/^https?:\/\//i.test(appUrl)?appUrl:undefined;
  const champion=(name:string)=>{
    const games=s.picked.get(name);
    if(!home||!games?.length)return esc(name);
    const links=games.map(g=>'<a href="'+esc(new URL(reviewPath(g),home).href)+'">'+
      esc(g.seriesId+' G'+g.gameNumber+' vs '+opponent(g,s.team))+'</a>').join('');
    return '<details><summary>'+esc(name)+'</summary><div>'+links+'</div></details>';
  };
  const r=ratings(s);
  const dates=s.from&&s.to?esc(s.from===s.to?s.from:s.from+' – '+s.to):'';
  const presence=s.presence.slice(0,5).map(c=>`<tr><td>${champion(c.name)}</td><td class="bar">${presenceBar(c.picks,c.bans,s.count,150)}</td>
<td>${c.picks}</td><td>${c.bans}</td><td>${percentage(c.count,s.count)}</td></tr>`).join('');
  const comfort=s.trends.comfort.map(({role,choices:[c]})=>`<tr><td>${esc(role)}</td><td>${c?champion(c.name):'—'}</td><td>${c?c.count+' / '+c.total:'—'}</td></tr>`).join('');
  const openings=s.trends.bySide.map(({side,choices})=>`<p><span class="label">First picks · ${side} side</span><br>${
    choices.map(c=>esc(c.name)+'&nbsp;<span class="note">'+c.count+'/'+c.total+'</span>').join(' · ')||'—'}</p>`).join('');
  const clips=s.clips.map(c=>`<tr><td>${esc(c.game.seriesId+' G'+c.game.gameNumber+' vs '+opponent(c.game,s.team))}</td>
<td>${clock(c.at)}</td><td>${esc(clipLabel(c))}</td><td>${c.score.toLocaleString('en-US')}</td><td>${c.url?'<a href="'+esc(c.url)+'">Watch</a>':'Local'}</td></tr>`).join('');
  const scoreRows=r.rows.map(x=>`<div class="score-row"><div class="top"><span>${esc(x.name)}</span><strong>${x.value??'—'}</strong></div>
${meter(x.value,{width:240})}<p>${esc(x.basis)}</p></div>`).join('');
  return printDocument('Scouting report · '+s.team,css,`
<header>
  <div><div class="kicker">Turning Point · Scouting report${synthetic?' · Synthetic demo':''}</div>
    <h1>${esc(s.team)}</h1>
    <p class="meta">${s.series} series · ${s.count} games · ${s.wins} W / ${s.losses} L · Patch ${esc(s.patch)}${dates?' · '+dates:''}</p>
    ${scope?'<p class="meta">Filter: '+esc(scope)+'</p>':''}</div>
  <div class="record label">${s.trends.sides.map(x=>`${x.side==='blue'?'Blue':'Red'} side <b>${x.wins} W / ${x.total-x.wins} L</b>`).join('')}</div>
</header>
${s.small?'<p class="note">Small sample · Fewer than 8 games. Treat every number below as a lead to check on film.</p>':''}

<section class="summary" aria-label="Summary">
  <div><div class="label">Threat rating</div>
    <div class="score-big">${r.overall??'—'}<span> / 100</span></div>
    <div class="verdict">${esc(r.verdict)}</div><p class="note">${esc(r.reading)}</p>
    <p class="note">Average of the four ratings. 50 means even: the team wins these situations as often as it loses them.</p></div>
  <div class="scores">${scoreRows}</div>
</section>
${s.habits.length?`<h3 style="margin-top:14px">What to expect</h3><ul class="reads">${s.habits.map(h=>'<li>'+esc(h)+'</li>').join('')}</ul>`:''}

<section><h2>Draft<small>Picks and bans by ${esc(s.team)}</small></h2>
  <div class="grid2"><div>
    <h3>Highest presence</h3>
    <div class="legend"><span><i style="background:${BLUE}"></i>Picked</span><span><i style="background:${RUST}"></i>Banned</span></div>
    ${presence?`<table><thead><tr><th>Champion</th><th>Share of games</th><th>Picks</th><th>Bans</th><th>Share</th></tr></thead><tbody>${presence}</tbody></table>`:'<p>No champion records available.</p>'}
  </div><div>
    <h3>Comfort picks by role</h3>
    <table class="comfort"><thead><tr><th>Role</th><th>Most played</th><th>Games</th></tr></thead><tbody>${comfort}</tbody></table>
    ${openings}
  </div></div>
  <p class="note">${synthetic?'Fictional champions and roles.':'Roles are estimated from items and early lanes; uncertain games are left out.'}</p>
  ${s.fearless?'<p class="fearless">'+esc(s.fearless)+'</p>':''}
</section>

<section><h2>Macro<small>How their games unfold</small></h2>
  <div class="grid2"><div>
    <h3>Average gold difference</h3>
    <p class="note">Above the line: ${esc(s.team)} is ahead.</p>
    ${goldChart(s.macro.gold)}
  </div><div>
    <h3>First objectives taken</h3>
    <table><thead><tr><th>Objective</th><th></th><th>Games</th><th>Rate</th></tr></thead><tbody>${s.firsts.map(f=>rateRow(f)).join('')}</tbody></table>
    <h3 style="margin-top:12px">Results by situation</h3>
    <table><thead><tr><th>Situation</th><th></th><th>Games</th><th>Rate</th></tr></thead><tbody>${
      s.macro.results.map(x=>rateRow(x,/^Lost/.test(x.name)?RUST:BLUE)).join('')}</tbody></table>
  </div></div>
  <p class="note">The tick on each bar marks 50%. Each rate counts only games where the situation happened. Ties at 15 minutes are left out.</p>
</section>

<section><h2>Film to watch<small>Highest-impact moments, either team</small></h2>
  ${clips?`<table><thead><tr><th>Game</th><th>Clock</th><th>Play</th><th>Impact</th><th>Video</th></tr></thead><tbody>${clips}</tbody></table>`:'<p>No ranked clips for this team.</p>'}
</section>

<footer><span>Turning Point · Macro scouting &amp; draft prep</span><span>${synthetic?'Fictional games':'Local analysis · Keep private'}</span></footer>`);
}
