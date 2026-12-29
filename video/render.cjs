// Renders the Turning Point demo video scene by scene from a local build of the public demo.
// node video/render.cjs <scene ids|all> [durations.json]   See video/README.md
const {chromium}=require('@playwright/test'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const SITE=process.env.SITE||'http://127.0.0.1:5210/turning-point/',OUT=process.env.OUT||path.join(__dirname,'../out/video'),FPS=30;
const REPO=process.env.REPO||path.join(__dirname,'..');
const real=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3])):{};
const SCENES=require('./scenes.cjs');
const words=s=>s.replace(/<[^>]+>/g,'').trim().split(/\s+/).filter(Boolean).length;
const img=f=>'data:image/png;base64,'+fs.readFileSync(path.join(REPO,'docs/img',f)).toString('base64');
const stage=`<!doctype html><meta charset=utf8><style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500&family=JetBrains+Mono:wght@400;500&display=swap');
#badge{position:absolute;left:18px;top:600px;background:#f2b544;color:#111;font-size:15px;font-weight:600;padding:6px 12px;border-radius:6px;display:none}
*{box-sizing:border-box}body{margin:0;background:#0e0f11;color:#eceae6;font-family:Inter,sans-serif;overflow:hidden;width:1280px;height:720px}
iframe{position:absolute;left:0;top:0;width:1280px;height:648px;border:0;background:#0e0f11}
#cap{position:absolute;left:0;top:648px;width:1280px;height:72px;background:#090a0b;border-top:1px solid #25272b;display:flex;align-items:center;justify-content:center;text-align:center;font-size:23px;font-weight:500;padding:0 70px;line-height:1.25}
#card{position:absolute;left:0;top:0;width:1280px;height:648px;background:#0e0f11;opacity:0;display:none;pointer-events:none}
#ring{position:absolute;border:2.5px solid #f2b544;border-radius:8px;opacity:0;box-shadow:0 0 0 2000px rgba(5,6,7,.42);clip-path:none;pointer-events:none}
#clip{position:absolute;left:0;top:0;width:1280px;height:648px;overflow:hidden;pointer-events:none}
#cur{position:absolute;left:0;top:0;width:26px;height:26px;pointer-events:none}
#rip{position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;border:3px solid #f2b544;opacity:0;pointer-events:none}
.serif{font-family:Newsreader,serif;font-weight:400}
</style><iframe id=app src="${SITE}"></iframe><div id=card></div><div id=clip><div id=ring></div><div id=rip></div>
<svg id=cur viewBox="0 0 24 24"><path d="M4 2l15 11-7 1.2L8.3 21z" fill="#fff" stroke="#000" stroke-width="1.4"/></svg></div><div id=badge>Fictional demo data</div><div id=cap></div>`;
async function run(id){
  const S=SCENES.find(s=>s.id===id),dir=path.join(OUT,id);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  const px=process.env.HTTPS_PROXY;
  const b=await chromium.launch({proxy:px?{server:px,bypass:'127.0.0.1,localhost'}:undefined});
  const c=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1.5});const p=await c.newPage();
  await p.route(/youtube|ytimg/,r=>r.abort());
  await p.route('**/__stage.html',r=>r.fulfill({contentType:'text/html',body:stage}));
  await p.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
  await p.goto(SITE+'__stage.html');
  const f=p.frames().find(x=>x!==p.mainFrame());await f.waitForLoadState();await f.locator('.draft-page').waitFor();
  await p.waitForTimeout(1200);await p.evaluate(()=>document.fonts.ready);
  const list=[];let n=0,cx=1180,cy=600,ring=null;
  const total=()=>list.reduce((a,x)=>a+x.d,0);
  const shot=async(d=1/FPS)=>{const file=String(n++).padStart(5,'0')+'.jpg';await p.screenshot({path:path.join(dir,file),type:'jpeg',quality:94});list.push({file,d})};
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const cur=()=>p.evaluate(([x,y])=>{document.getElementById('cur').style.transform=`translate(${x}px,${y}px)`},[cx,cy]);
  const box=async(l,pad=8)=>{const bs=[];for(const x of [l].flat()){const r=await x.first().boundingBox();if(r)bs.push(r)}
    if(!bs.length)throw Error('no box '+id);
    const x=Math.min(...bs.map(r=>r.x)),y=Math.min(...bs.map(r=>r.y));return {x:x-pad,y:y-pad,w:Math.max(...bs.map(r=>r.x+r.width))-x+2*pad,h:Math.max(...bs.map(r=>r.y+r.height))-y+2*pad}};
  const A={p,f,img,
    b:n=>f.getByRole('button',{name:n}),
    async anim(sec,fn){const k=Math.max(1,Math.round(sec*FPS));for(let i=1;i<=k;i++){await fn(ease(i/k));await shot()}},
    async hold(sec){if(sec<=0)return;if(!list.length)await shot();else list.at(-1).d+=sec},
    async move(l,sec=.7,dx=0,dy=0){const r=await l.first().boundingBox(),x0=cx,y0=cy,x1=r.x+r.width/2+dx,y1=r.y+r.height/2+dy;
      await A.anim(sec,async t=>{cx=x0+(x1-x0)*t;cy=y0+(y1-y0)*t;await cur()})},
    async click(l,after=350){await A.ringOff();await A.move(l);await p.evaluate(([x,y])=>{const r=document.getElementById('rip');r.style.left=x+'px';r.style.top=y+'px'},[cx,cy]);
      await l.first().click();await p.waitForTimeout(after);
      for(let i=1;i<=9;i++){await p.evaluate(t=>{const r=document.getElementById('rip');r.style.opacity=1-t;r.style.transform=`scale(${.4+t})`},i/9);await shot()}},
    async scroll(sel,off=20,sec=1.1){await A.ringOff();const [a,z]=await f.evaluate(([s,o])=>[scrollY,Math.min(document.documentElement.scrollHeight-innerHeight,document.querySelector(s).getBoundingClientRect().top+scrollY-o)],[sel,off]);
      if(sec===0){await f.evaluate(y=>scrollTo({top:y,behavior:'instant'}),z);return}
      await A.anim(sec,t=>f.evaluate(y=>scrollTo({top:y,behavior:'instant'}),a+(z-a)*t))},
    async ring(l,pad=8){const r=await box(l,pad),had=ring;ring=r;
      await A.anim(.35,t=>p.evaluate(([a,b,t,h])=>{const e=document.getElementById('ring'),m=(u,v)=>u+(v-u)*t,s=h?a:b;
        e.style.left=m(s.x,b.x)+'px';e.style.top=m(s.y,b.y)+'px';e.style.width=m(s.w,b.w)+'px';e.style.height=m(s.h,b.h)+'px';e.style.opacity=h?1:t},[had||r,r,t,!!had]))},
    async ringOff(){if(!ring)return;ring=null;await A.anim(.2,t=>p.evaluate(t=>{document.getElementById('ring').style.opacity=1-t},t))},
    async card(html,sec=.4){await A.ringOff();await p.evaluate(h=>{const c=document.getElementById('card');c.innerHTML=h;c.style.display='block';document.getElementById('cur').style.display='none'},html);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);await p.evaluate(()=>document.fonts.ready);
      if(sec)await A.anim(sec,t=>p.evaluate(t=>{document.getElementById('card').style.opacity=t},t));else await p.evaluate(()=>{document.getElementById('card').style.opacity=1})},
    async cardOff(sec=.4){await A.anim(sec,t=>p.evaluate(t=>{const c=document.getElementById('card');c.style.opacity=1-t;if(t===1){c.style.display='none';document.getElementById('cur').style.display=''}},t))},
  };
  if(S.badge)await p.evaluate(()=>{document.getElementById('badge').style.display='block'});
  await cur();if(S.setup)await S.setup(A);
  const W=S.parts.reduce((a,x)=>a+words(x.say),0);
  const target=real[id]??(W/2.1+S.parts.length*.25+.6);let at=0;const marks=[];
  for(const part of S.parts){
    await p.evaluate(t=>{document.getElementById('cap').innerHTML=t},part.cap||part.say);
    const from=total();at+=target*words(part.say)/W;marks.push({t:from,say:part.say});
    if(!list.length)await shot();else await shot();
    if(part.act)await part.act(A);
    await A.hold(at-total());
  }
  await b.close();
  fs.writeFileSync(path.join(dir,'l.txt'),list.map(x=>`file '${x.file}'\nduration ${x.d.toFixed(4)}`).join('\n')+`\nfile '${list.at(-1).file}'\n`);
  execFileSync('ffmpeg',['-y','-v','error','-f','concat','-i',path.join(dir,'l.txt'),'-t',total().toFixed(3),'-vf','fps=30,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-threads','2',path.join(OUT,id+'.mp4')]);
  fs.writeFileSync(path.join(OUT,id+'.json'),JSON.stringify({id,target,actual:total(),words:W,marks}));
  console.log(id,W+'w','target',target.toFixed(1),'actual',total().toFixed(1),'frames',n);
}
(async()=>{const ids=process.argv[2]==='all'?SCENES.map(s=>s.id):process.argv[2].split(',');for(const i of ids)await run(i)})().catch(e=>{console.error(e);process.exit(1)});
