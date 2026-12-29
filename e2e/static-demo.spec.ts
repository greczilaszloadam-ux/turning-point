import {expect,test} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';

test('the judge build reads only synthetic matches and public drafts below the host subdirectory',async({page})=>{
  const site=new URL('http://127.0.0.1:5200/turning-point/');
  const failures:string[]=[];
  const files=new Set<string>();
  page.on('pageerror',e=>failures.push(e.message));
  await page.route('**/*',route=>{
    const request=route.request();
    const url=new URL(request.url());
    if(url.origin!==site.origin)return route.abort();
    if(!url.pathname.startsWith(site.pathname)||request.method()!=='GET'){
      failures.push(request.method()+' '+url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  page.on('response',response=>{
    const path=new URL(response.url()).pathname;
    if(!response.ok())failures.push(path);
    if(path.startsWith(site.pathname+'api/')){
      // Vite can return index.html for a missing route. A 200 alone isn't sufficient.
      if(!response.headers()['content-type']?.includes('application/json'))failures.push(path);
      files.add(path.slice(site.pathname.length));
    }
  });

  await page.goto(site.href);
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Skip tour').click();
  // Skipping the tour lands judges in the draft room, on real public drafts.
  await expect(button('Draft room')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.credit')).toContainText('CC BY-SA 3.0');
  await expect(page.locator('.idea-list>li')).toHaveCount(3);
  await expect(page.locator('.idea-list a').first()).toHaveAttribute('href',/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}&t=\d+s$/);
  await button('Scouting').click();
  await expect(page.locator('footer')).toContainText('SYNTHETIC');
  await expect(page.getByRole('heading',{name:'Blue Demo · 4 games'})).toBeVisible();
  await expect(page.getByLabel('Fearless Draft')).toContainText('champions are locked');
  // The AI prep pack is shown only after its fact check passes against the numbers on the page.
  await expect(page.locator('.prep-pack')).toContainText('Ban');
  await expect(page.locator('.prep-check')).toContainText('Fact-checked');
  await button('Game review').click();
  await expect(page.locator('button.moment-row')).toHaveCount(10);
  await expect(page.locator('#series')).toHaveValue('101');
  await expect(page.getByRole('group',{name:'Game 1 champions'})).toContainText('Starfall');
  await button('Patterns').click();
  await expect(page.getByRole('heading',{name:'2 wins / 2 losses'})).toBeVisible();
  await button('Scouting').click();
  await expect(page.getByRole('heading',{name:'Blue Demo · 4 games'})).toBeVisible();
  await expect(page.locator('.scout-head .kicker')).toContainText('16.9 – 16.10');
  await expect(page.getByRole('table',{name:'Role comfort'})).toContainText('Starfall');
  await expect(page.locator('.clip-list button')).toHaveCount(5);
  await page.locator('.pool-more summary').first().click();
  await expect(page.getByRole('row',{name:'Emberlyn 2 2 0'})).toBeVisible();
  await expect(page.getByRole('list',{name:'Most banned'})).toContainText('Sunforge');
  await expect(page.getByRole('list',{name:'First picks'})).toContainText('Starfall');
  await button('Search').click();
  await expect(page.getByText('40 moments · 0 linked')).toBeVisible();
  await button('Game review').click();
  await button('Compare').click();
  await page.getByLabel('Compare with').selectOption('102/1');
  await expect(page.locator('.compare-table')).toBeVisible();
  await button('Close').click();
  await page.locator('#series').selectOption('103');
  await page.getByRole('button',{name:/^Game 2/}).click();
  await expect(page.getByRole('group',{name:'Game 2 champions'})).toContainText('Cloudhorn');
  await expect(page.locator('button.moment-row')).toHaveCount(10);
  await expect(page.locator('.plot-mark')).toHaveCount(10);
  expect([...files].sort()).toEqual([
    'briefs','drafts','patterns','points/101','points/102','points/103','scout',
    'series/101','series/102','series/103','teams','vods'
  ].map(key=>'api/'+key+'.json'));
  expect(failures).toEqual([]);
});

test('the judge build carries no model fitted on GRID data',()=>{
  const model=JSON.parse(readFileSync('src/winprob-model.json','utf8')) as {weights:number[]};
  const assets=readdirSync('dist-demo/assets').filter(f=>f.endsWith('.js'));
  expect(assets.length).toBeGreaterThan(0);
  for(const file of assets){
    const code=readFileSync('dist-demo/assets/'+file,'utf8');
    // Minifying drops the leading zero, so compare the digits.
    for(const w of model.weights)expect(code).not.toContain(String(Math.abs(w)).replace(/^0/,''));
  }
});
