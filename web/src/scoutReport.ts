import {esc,printDocument} from './share.js';
import {clock} from './playlist.js';
import {clipLabel,opponent,percentage,reviewPath,signedGold,type ScoutSummary} from './scouting.js';

const css=`
@page{margin:10mm}
body{color:#161616;font:14px/1.3 system-ui;font-variant-numeric:tabular-nums;padding:18px}
header{border-top:4px solid;padding-top:6px}
header>strong,footer{text-transform:uppercase;letter-spacing:.07em;font-size:.82em}
h1{font-size:1.75em;margin:3px 0}
h2{font-size:1.12em;margin:10px 0 5px;padding-top:4px;border-top:1.5px solid}
h3,p,ul{margin:3px 0}h3{font-size:1em}
.strip,.columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.strip{align-items:center}
table{width:100%;border-collapse:collapse;font-size:.94em}
th,td{text-align:right;border-bottom:1px solid #bbb;padding:3px 2px}
th:first-child,td:first-child{text-align:left}
thead th{border-bottom:1px solid #444}
.notes,footer,.hint{font-size:.86em}
.fearless{border-left:3px solid #7c5cff;padding-left:.5em}
ul{padding-left:17px}
footer{border-top:1px solid;margin-top:8px;padding-top:4px}
a,summary{color:inherit;text-decoration:underline;cursor:pointer}
details a{display:block;padding:4px 0}
.openings{margin-top:4px}.openings details{display:inline-block;vertical-align:top}
@media screen and (max-width:620px){.columns,.strip{grid-template-columns:1fr}}
@media print{
 body{font-size:9pt;line-height:1.18;padding:0;max-width:none;color:black}
 h2{margin:6px 0 3px;padding-top:3px}
 th,td{padding:1.6px 2px}
 tr,li{break-inside:avoid}
 details>div{display:none!important}
 summary{display:block;list-style:none;text-decoration:none}
 summary::marker{content:""}
}
`;

const table=(heads:string[],rows:string[][])=>'<table><thead><tr>'+
  heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const metric=(r:{name:string;count:number;total:number})=>
  [esc(r.name),r.count+' / '+r.total,percentage(r.count,r.total)];

export function htmlScouting(s:ScoutSummary,synthetic:boolean,appUrl?:string,scope=''){
  const home=appUrl&&/^https?:\/\//i.test(appUrl)?appUrl:undefined;
  const champion=(name:string)=>{
    const games=s.picked.get(name);
    if(!home||!games?.length)return esc(name);
    const links=games.map(g=>'<a href="'+esc(new URL(reviewPath(g),home).href)+'">'+
      esc(g.seriesId+' G'+g.gameNumber+' vs '+opponent(g,s.team))+'</a>').join('');
    return '<details><summary>'+esc(name)+'</summary><div>'+links+'</div></details>';
  };
  const top=s.presence.slice(0,5).map(c=>[champion(c.name),String(c.picks),String(c.bans),percentage(c.count,s.count)]);
  const comfort=s.trends.comfort.map(({role,choices:[c]})=>[role,c?champion(c.name):'—',c?c.count+' / '+c.total:'—']);
  const openings=s.trends.bySide.map(({side,choices})=>'<div><b>First picks · '+side+' side</b><br>'+
    (choices.map(c=>champion(c.name)+' '+c.count+'/'+c.total).join(', ')||'—')+'</div>').join('');
  const clips=s.clips.map(c=>[
    esc(c.game.seriesId+' G'+c.game.gameNumber+' vs '+opponent(c.game,s.team)),
    clock(c.at),esc(clipLabel(c)),
    c.score.toLocaleString('en-US'),c.url?'<a href="'+esc(c.url)+'">VOD</a>':'Local'
  ]);
  const dates=s.from&&s.to?esc(s.from===s.to?s.from:s.from+' – '+s.to):'';
  return printDocument('Scouting report · '+s.team,css,`
    <header><strong>Turning Point · Scouting report${synthetic?' · Synthetic demo':''}</strong>
      <div class="strip"><div><h1>${esc(s.team)}</h1>
        <b>${s.series} series · ${s.count} games · ${s.wins} W / ${s.losses} L</b>
        <p>Patch ${esc(s.patch)} · ${dates}</p>${scope?'<p class="notes">Filter: '+esc(scope)+'</p>':''}</div>
        ${table(['Side','Wins','Rate'],s.trends.sides.map(r=>metric({name:r.side==='blue'?'Blue side':'Red side',count:r.wins,total:r.total})))}
      </div>
      ${s.small?'<p class="notes">Small sample · Fewer than 8 games.</p>':''}
      ${s.fearless?'<p class="fearless">'+esc(s.fearless)+'</p>':''}
    </header>
    <h2>Draft tendencies</h2>
    <div class="columns"><div><h3>Highest presence</h3>
      ${top.length?table(['Champion','Picks','Bans','Share'],top):'<p>No champion records available.</p>'}
    </div><div><h3>Comfort picks by role</h3>${table(['Role','Champion','Games'],comfort)}</div></div>
    <div class="columns openings">${openings}</div>
    <p class="notes">Presence counts team picks or bans. ${synthetic?'Fictional roles.':'Roles estimated from items and early lanes. Ambiguous assignments excluded.'}</p>
    <h2>Macro profile</h2>
    <div class="columns"><div>${table(['Gold diff','Mean','Games'],s.macro.gold.map(r=>[r.minute+':00',signedGold(r.average),String(r.total)]))}</div>
    <div>${table(['First objective','Games','Rate'],s.firsts.map(metric))}</div></div>
    ${table(['Win rate, throws and comebacks','Games','Rate'],s.macro.results.map(metric))}
    <p class="notes">Each rate uses games meeting that condition. Ties at 15 minutes are excluded.</p>
    <h2>Exploitable habits</h2>
    <ul>${s.habits.map(h=>'<li>'+esc(h)+'</li>').join('')}</ul>
    <h2>Recommended VOD clips</h2>
    ${table(['Game','Clock','Play','Impact','Video'],clips)}
    <footer>Macro scouting &amp; draft management · ${synthetic?'Fictional games':'Local analysis · Keep private'}</footer>`);
}
