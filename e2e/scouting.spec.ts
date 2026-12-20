import {expect,test} from '@playwright/test';
import type {ScoutGame} from '../src/scout.js';

test.beforeEach(async({page})=>{
  await page.route(url=>!['127.0.0.1','localhost'].includes(url.hostname),route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
  // Only the test receives these fictional drafts. The standard demo has no recorded picks.
  await page.route('**/api/scout',async route=>{
    const response=await route.fetch();
    const games:ScoutGame[]=await response.json();
    for(const g of games){
      g.draft={
        'Blue Demo':['North','Sea','Hill','Star',g.gameNumber===1?'Leaf':'Cloud'],
        'Red Demo':['West','Dawn','Tree','Moon','Lake']
      };
    }
    await route.fulfill({response,json:games});
  });
  await page.goto('/');
});

test('champions follow opponent selection and the game header follows the current game',async({page})=>{
  const nav=page.getByRole('navigation',{name:'Main views'});
  await nav.getByText('Scouting').click();
  const table=page.getByRole('table',{name:'Champion records for Blue Demo'});
  await expect(table.getByRole('row',{name:'Star 4 2 2'})).toBeVisible();
  await page.getByRole('button',{name:'Show all 6 champions'}).click();
  await expect(table.getByRole('row',{name:'Cloud 1 1 0'})).toBeVisible();
  await page.getByLabel('Scout team').selectOption('Red Demo');
  await expect(page.getByRole('row',{name:'Lake 4 2 2'})).toBeVisible();
  await expect(table).toHaveCount(0);
  await nav.getByText('Game review').click();
  await page.locator('#series').selectOption('103');
  const first=page.getByRole('group',{name:'Game 1 champions'});
  await expect(first).toContainText('Leaf');
  await expect(first).toContainText('Lake');
  await page.getByRole('button',{name:/^Game 2/}).click();
  const second=page.getByRole('group',{name:'Game 2 champions'});
  await expect(second).toContainText('Cloud');
  await expect(second).not.toContainText('Leaf');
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
  await expect(page.getByRole('row',{name:'Lake 4 2 2'})).toBeVisible();
  await expect(page.getByRole('row',{name:'First Dragon 0 / 4 0%'})).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Blue Demo');
  for(const format of ['A4','Letter']){
    const pdf=await page.pdf({format});
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g),format).toHaveLength(1);
  }
});
