import {expect,test} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route(url=>!['127.0.0.1','localhost'].includes(url.hostname),route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
  await page.goto('/');
});

test('champions follow opponent selection and the game header follows the current game',async({page})=>{
  const nav=page.getByRole('navigation',{name:'Main views'});
  await nav.getByText('Scouting').click();
  await page.locator('.pool-more summary').first().click();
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
  const trends=page.getByRole('group',{name:'Sample and record'});
  await expect(trends).toContainText('3 series · 4 games');
  await expect(page.getByRole('list',{name:'Red side'})).toContainText('Starfall');
  await expect(page.getByRole('list',{name:'Blue side'})).toContainText('Emberlyn');
  await page.locator('.pool-more summary').first().click();
  const bans=page.getByRole('list',{name:'Most banned'});
  const picks=page.getByRole('list',{name:'First picks'});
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

test('analyst view links role picks to game reviews and clips to their exact play',async({page})=>{
  const scout=page.getByRole('button',{name:'Scouting',exact:true});
  await scout.click();
  await expect(page.getByRole('table',{name:'Average gold difference'}).locator('tbody tr')).toHaveCount(3);
  await expect(page.getByRole('table',{name:'Results by gold position'})).toContainText('Lost after 3k lead');
  const facts=await page.locator('.scout-habits li').allTextContents();
  expect(facts.length).toBeGreaterThanOrEqual(3);
  expect(facts.length).toBeLessThanOrEqual(5);
  for(const fact of facts)expect(fact).toMatch(/\d+ of \d+ games\./);
  await page.getByRole('table',{name:'Role comfort'}).getByRole('button',{name:'Starfall'}).click();
  const matches=page.getByRole('dialog',{name:'Starfall games'});
  await expect(matches.getByRole('link')).toHaveCount(4);
  const game=matches.getByRole('link',{name:/103 G2/});
  await expect(game).toHaveAttribute('href','?series=103&game=2');
  await game.click();
  await expect(page.locator('#series')).toHaveValue('103');
  await expect(page.getByRole('group',{name:'Game 2 champions'})).toContainText('Starfall');
  await scout.click();
  const best=page.locator('.clip-list button').first();
  const time=await best.locator('strong').innerText();
  await best.click();
  await expect(page.locator('.moment-row[aria-pressed=true] .moment-time')).toHaveText(time);
});

test('downloads the selected opponent as a printable brief',async({page})=>{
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
  await expect(page.getByLabel('Summary')).toContainText('Threat rating');
  const moonwell=page.locator('tr').filter({has:page.locator('summary',{hasText:'Moonwell'})}).first();
  await expect(moonwell.locator('td')).toHaveText([/Moonwell/,'','4','0','100%']);
  await expect(page.locator('tr').filter({hasText:'First Dragon'}).locator('td')).toHaveText(['First Dragon','','0 / 4','0%']);
  await expect(page.locator('header')).toContainText('Red side 1 W / 2 L');
  await expect(page.locator('body')).toContainText('Vespera');
  await expect(page.locator('h2')).toHaveText([/^Prep pack/,/^Draft/,/^Macro/,/^Film to watch/]);
  await moonwell.locator('summary').click();
  const target=page.getByRole('link',{name:/103 G2/}).first();
  await expect(target).toHaveAttribute('href',/\?series=103&game=2$/);
  const href=await target.getAttribute('href');
  for(const format of ['A4','Letter']){
    const pdf=await page.pdf({format});
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,format).toBeLessThanOrEqual(3);
  }
  await page.goto(href!);
  await expect(page.getByRole('group',{name:'Game 2 champions'})).toContainText('Moonwell');
});

test('recent-series and patch filters narrow the scouting sample',async({page})=>{
  await page.getByRole('button',{name:'Scouting',exact:true}).click();
  const strip=page.getByRole('group',{name:'Sample and record'});
  await expect(strip).toContainText('3 series · 4 games');
  await page.getByLabel('Recent series').selectOption('1');
  await expect(strip).toContainText('1 series ·');
  await page.getByLabel('Recent series').selectOption('0');
  const patch=page.getByLabel('Patch');
  const first=await patch.locator('option').nth(1).getAttribute('value');
  await patch.selectOption(first!);
  await expect(strip.getByText('Patch range')).toContainText(first!);
  await expect(strip).not.toContainText('4 games');
});
