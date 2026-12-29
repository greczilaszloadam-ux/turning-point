const sec=(A,h)=>A.f.locator(h).locator('xpath=ancestor::section[1]');
const load=async(A)=>{await A.b(/Load our last series/).click();await A.p.waitForTimeout(700)};
const card=(k,h,s='')=>`<div style="padding:150px 120px"><div style="font:500 15px 'JetBrains Mono',monospace;letter-spacing:.12em;color:#a09c94">${k}</div><div class=serif style="font-size:66px;line-height:1.1;margin:22px 0 26px">${h}</div><div style="font-size:25px;color:#b9b5ad;line-height:1.45;max-width:900px">${s}</div></div>`;
const PROMPT=`Task: let a coach copy the current draft plan as text.<br><br>1. Add web/src/draftPlan.ts with one pure function, draftPlanText(d) …<br>2. Add a “Copy plan” button at the end of .draft-tools in web/src/Draft.tsx …<br>3. Add web/test/draft-plan.test.ts with at least four tests …<br><br>Do not change any other behaviour. No new packages. Then run npm run typecheck and npm test, and report the results.`;
module.exports=[
{id:'01',setup:async A=>{await A.scroll('#ban-heading',70,0)},parts:[
  {say:'Should Cloud9 ban Ezreal against LYON?',act:A=>A.ring(A.f.locator('#ban-heading'),12)},
  {say:'LYON won seven of nine games with this pick.',act:A=>A.ring(sec(A,'#ban-heading').locator('tbody tr').nth(0),2)},
  {say:'When it was banned, they also won seven of nine.',act:A=>A.ring(sec(A,'#ban-heading').locator('tbody tr').nth(1),2)},
  {say:'So these games do not prove that the ban helps.',act:A=>A.ring(sec(A,'#ban-heading').getByText(/ranges overlap/),10)}]},
{id:'02',setup:A=>A.card(card('FOR LEAGUE OF LEGENDS COACHES','Turning Point','Draft prep, with the games behind it.'),0),parts:[
  {say:'This is Turning Point. It helps Cloud9 prepare a draft, and it shows the games behind each idea.'}]},
{id:'03',parts:[
  {say:'In Fearless Draft, a champion can be played only once in a series.',act:A=>A.move(A.b(/Load our last series/),1.4)},
  {say:'I load our last series against LYON.',act:A=>A.click(A.b(/Load our last series/),600)},
  {say:'Now we plan game four, and thirty champions are locked.',act:async A=>{await A.ring(A.f.locator('.draft-page .kicker').first(),10)}}]},
{id:'04',setup:async A=>{await load(A);await A.scroll('.draft-board',30,0)},parts:[
  {say:'The app suggests bans. LYON picked Nocturne in nine of the sixteen games where it was open.',act:A=>A.ring(A.f.locator('.idea-list>li').first(),6)},
  {say:'These links open the broadcasts of those games.',act:async A=>{await A.ring(A.f.locator('.idea-list>li').first().locator('.proofs'),5);await A.move(A.f.locator('.idea-list>li').first().locator('.proofs a').first(),.7)}},
  {say:'I ban it. Now the app shows what LYON usually ban next.',act:async A=>{await A.click(A.b('Ban Nocturne'),500);await A.ring(A.f.locator('#ideas-heading'),8)}}]},
{id:'05',setup:async A=>{await load(A);await A.scroll('#shift-heading',40,0)},parts:[
  {say:'How do LYON change later in a series?',act:A=>A.ring(sec(A,'#shift-heading').locator('table'),6)},
  {say:'They picked Azir in seven first games, but never in games three to five.',act:async A=>{await A.scroll('#shift-heading',-150,.7);await A.ring(sec(A,'#shift-heading').locator('.moves li').filter({hasText:'Azir'}),4)}},
  {say:'Their Pantheon bans went up, from five to ten.',act:A=>A.ring(sec(A,'#shift-heading').locator('.moves li').filter({hasText:'Pantheon'}),4)}]},
{id:'06',setup:async A=>{await load(A);const id=await A.f.getByText('What opponents can read about Cloud9').evaluate(e=>e.id);A.sid='#'+id;await A.scroll(A.sid,60,0)},parts:[
  {say:'We can check Cloud9 the same way.',act:A=>A.ring(A.f.locator(A.sid),10)},
  {say:'The model’s first three guesses include forty-three percent of our recent picks and bans.',act:A=>A.ring(A.f.getByText(/of our last \d+ picks and bans/).locator('xpath=..'),10)},
  {say:'These are the easiest ones to guess.',act:A=>{const l=sec(A,A.sid).getByRole('listitem').filter({hasText:'guessed'});return A.ring([l.first(),l.nth(4)],6)}}]},
{id:'07',setup:A=>A.card(`<div style="padding:70px 110px"><div class=serif style="font-size:46px">641 drafts the model had not seen</div>
  <div style="margin-top:44px;font-size:22px;color:#b9b5ad">Real next step is in the first three guesses</div>
  ${[['Our model',40,'#5b93d6'],['Popularity list',23,'#6d6a64']].map(([l,v,c])=>`<div style="display:flex;align-items:center;margin-top:16px;font-size:24px"><span style="width:210px">${l}</span><i style="display:block;height:34px;width:${v*14}px;background:${c}"></i><b style="margin-left:16px;font-size:30px">${v}%</b></div>`).join('')}
  <div id=win style="opacity:0"><div style="margin-top:44px;font-size:22px;color:#b9b5ad">Picks the winner</div>
  ${[['Our model',67,'#5b93d6'],['Team form alone',67,'#6d6a64']].map(([l,v,c])=>`<div style="display:flex;align-items:center;margin-top:16px;font-size:24px"><span style="width:210px">${l}</span><i style="display:block;height:34px;width:${v*10}px;background:${c}"></i><b style="margin-left:16px;font-size:30px">${v}%</b></div>`).join('')}</div>
  <div style="margin-top:36px;font-size:16px;color:#8d8981">2026 LCS and LEC drafts from Leaguepedia, CC BY-SA 3.0. Method: docs/DRAFT_MODEL.md</div></div>`,0),parts:[
  {say:'We tested the model on 641 drafts it had not seen.'},
  {say:'Its first three guesses included the real choice forty percent of the time. A popularity list got twenty-three.',cap:'Its first three guesses included the real choice 40% of the time. A popularity list got 23%.'},
  {say:'It picked the winner sixty-seven percent of the time. Team form alone did the same.',cap:'It picked the winner 67% of the time. Team form alone did the same.',act:A=>A.anim(.4,t=>A.p.evaluate(t=>{document.getElementById('win').style.opacity=t},t))}]},
{id:'08',badge:true,setup:async A=>{await A.b('Scouting').click();await A.p.waitForTimeout(900);await A.scroll('#jungle-heading',50,0)},parts:[
  {say:'The match pages in this demo use invented games. Here we see where the enemy jungler starts.',act:A=>A.ring(sec(A,'#jungle-heading').getByRole('table',{name:'First camp side'}),8)},
  {say:'I click an important moment.',act:async A=>{const l=A.f.locator('.clip-list button').filter({hasText:'29:50'});await A.ringOff();const id=await l.first().evaluate(e=>(e.id='xclip'));await A.scroll('#xclip',300,.9);await A.click(l,900)}},
  {say:'The review opens at that second, and shows why it matters.',act:async A=>{const m=A.f.locator('summary').filter({hasText:'Why this moment'}).nth(2);await m.evaluate(e=>{e.id='xwhy'});await A.scroll('#xwhy',150,.8);await A.click(m,500)}},
  {say:'With real match data, it also opens the broadcast.',act:async A=>{await A.ring(A.f.locator('details[open]').first(),4)}}]},
{id:'09',setup:A=>A.card(`<div style="padding:44px 90px"><div style="font:500 15px 'JetBrains Mono',monospace;letter-spacing:.12em;color:#a09c94">BUILT IN WEBSTORM</div><img src="${A.img('webstorm-project-20261218-215227015.png')}" style="height:500px;margin-top:22px;border:1px solid #34363a;border-radius:8px"></div>`,0),parts:[
  {say:'I built this in WebStorm, with AI agents.'},
  {say:'I gave Junie, the JetBrains coding agent, one prompt.',act:A=>A.card(`<div style="padding:40px 90px"><img src="${A.img('webstorm-junie-sessions-20261229.png')}" style="width:560px;border:1px solid #34363a;border-radius:8px;display:block"><div style="font-size:15px;color:#a09c94;margin:8px 0 14px">Junie in WebStorm, 20 December: its first task, five filter tests</div><div style="font-size:15px;color:#a09c94">Prompt for the Copy plan button, 29 December, Junie command line (shortened)</div><div style="font:400 16px/1.45 'JetBrains Mono',monospace;background:#141517;border:1px solid #25272b;border-radius:8px;padding:20px 26px;margin-top:8px;color:#d9d6cf">${PROMPT}</div></div>`,.4)},
  {say:'In under three minutes, it wrote this Copy plan button and four tests.',act:async A=>{await load(A);await A.f.locator('.draft-page').evaluate(()=>scrollTo(0,0));await A.p.evaluate(()=>{});await A.b('Ban Nocturne').click();await A.cardOff(.4);await A.f.evaluate(()=>{navigator.clipboard.writeText=async t=>{parent.__t=t}});await A.click(A.b('Copy plan'),200)}},
  {say:'We committed its code unchanged. A coach can paste the plan into the team chat.',act:async A=>{const t=await A.p.evaluate(()=>window.__t);await A.card(`<div style="padding:90px 90px"><div style="font:500 15px 'JetBrains Mono',monospace;letter-spacing:.12em;color:#a09c94">COPIED TEXT</div><div style="white-space:pre-wrap;font:400 19px/1.6 'JetBrains Mono',monospace;background:#141517;border:1px solid #25272b;border-radius:8px;padding:26px 30px;margin-top:20px">${t.replace(/</g,'&lt;')}</div></div>`,.4)}}]},
{id:'10',setup:A=>A.card(card('TRY IT IN YOUR BROWSER','Turning Point','greczilaszloadam-ux.github.io/turning-point<br>Code: github.com/greczilaszloadam-ux/turning-point · MIT<br><br><span style="font-size:18px;color:#8d8981">Drafts: Leaguepedia, CC BY-SA 3.0. Match pages in the demo are fictional.</span>'),0),parts:[
  {say:'Open the demo and check the games yourself. Thank you for watching.'}]},
];
