import {expect,test} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route(url=>!['127.0.0.1','localhost'].includes(url.hostname),route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
  await page.goto('/');
});

test('champions follow opponent selection and the game header follows the current game',async({page})=>{
  const nav=page.getByRole('navigation',{name:'Main views'});
  await nav.getByText('Scouting').click();
  const table=page.getByRole('table',{name:'Champion records for Blue Demo'});
  await expect(table.getByRole('row',{name:'Starfall 4 2 2'})).toBeVisible();
  await page.getByRole('button',{name:'Show all 8 champions'}).click();
  await expect(table.getByRole('row',{name:'Cloudhorn 1 1 0'})).toBeVisible();
  await page.getByLabel('Scout team').selectOption('Red Demo');
  await expect(page.getByRole('row',{name:'Moonwell 4 2 2'})).toBeVisible();
  await expect(table).toHaveCount(0);
  await nav.getByText('Game review').click();
  await page.locator('#series').selectOption('103');
  const first=page.getByRole('group',{name:'Game 1 champions'});
  await expect(first).toContainText('Cinderveil');
  await expect(first).toContainText('Moonwell');
  await page.getByRole('button',{name:/^Game 2/}).click();
  const second=page.getByRole('group',{name:'Game 2 champions'});
  await expect(second).toContainText('Cloudhorn');
  await expect(second).not.toContainText('Cinderveil');
});

test('draft tendencies follow the selected opponent and map side',async({page})=>{
  await page.getByRole('button',{name:'Scouting',exact:true}).click();
  const trends=page.getByRole('region',{name:'Draft tendencies'});
  const bans=trends.getByRole('list',{name:'Most banned'});
  const picks=trends.getByRole('list',{name:'First picks'});
  await expect(trends.locator('.rate-blue strong')).toHaveText('67%');
  await expect(trends.locator('.rate-red strong')).toHaveText('0%');
  await expect(bans.locator('li').first()).toHaveText(/Sunforge\s*4 \/ 4/);
  await expect(picks.locator('li').first()).toHaveText(/Starfall\s*2 \/ 4/);
  await page.getByLabel('Scout team').selectOption('Red Demo');
  await expect(trends.locator('.rate-blue strong')).toHaveText('100%');
  await expect(trends.locator('.rate-red strong')).toHaveText('33%');
  await expect(bans.locator('li').first()).toContainText('Mistcap');
  await expect(picks.locator('li').first()).toContainText('Vespera');
});

test('downloads the selected opponent as one printable page',async({page})=>{
  await page.getByRole('button',{name:'Scouting',exact:true}).click();
  await page.getByLabel('Scout team').selectOption('Red Demo');
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:/Scouting report/}).click();
  const download=await pending;
  expect(download.suggestedFilename()).toBe('scouting-report-red-demo.html');
  const stream=await download.createReadStream();
  let html='';
  for await(const part of stream.setEncoding('utf8'))html+=part;
  await page.setContent(html);
  await expect(page.getByRole('heading',{level:1})).toHaveText('Red Demo');
  await expect(page.locator('header')).toContainText('4 games · 2 W / 2 L');
  await expect(page.getByRole('row',{name:'Moonwell 4 2 2'})).toBeVisible();
  await expect(page.getByRole('row',{name:'First Dragon 0 / 4 0%'})).toBeVisible();
  await expect(page.getByRole('row',{name:'Red side 1 / 3 33%'})).toBeVisible();
  await expect(page.getByRole('row',{name:/First · Vespera/})).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Blue Demo');
  for(const format of ['A4','Letter']){
    const pdf=await page.pdf({format});
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g),format).toHaveLength(1);
  }
});
