import {expect,test} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route(/youtube|googleapis|gstatic/,route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
  await page.goto('/');
});
test('a coach drafts a full game and plans the next one with the picks locked',async({page})=>{
  const room=page.locator('.draft-page');
  await expect(room.locator('.kicker')).toContainText('Game 1 of 5 · 0 champions locked');
  const pickOf=(side:number)=>room.locator('.board-side').nth(side).locator('.slots:not(.bans) li.set');
  for(let step=0;step<20;step++){
    await expect(page.locator('#ideas-heading')).toContainText('Step '+(step+1)+' of 20');
    await room.locator('.idea-head button').first().click();
  }
  await expect(page.locator('#ideas-heading')).toHaveText('Draft complete');
  await expect(pickOf(0)).toHaveCount(5);
  const taken=(await pickOf(0).first().innerText()).split('\n').at(-1)!;
  await page.getByRole('button',{name:'Lock picks, go to game 2'}).click();
  await expect(room.locator('.kicker')).toContainText('Game 2 of 5 · 10 champions locked');
  await page.getByLabel(/^Champion to ban/).fill(taken);
  await page.keyboard.press('Enter');
  await expect(room.getByRole('alert')).toBeVisible();
  await page.reload();
  await expect(room.locator('.kicker')).toContainText('Game 2 of 5');
});
test('typing a champion bans it and undo brings it back',async({page})=>{
  await page.getByLabel('Champion to ban for Cloud9').fill('kaisa');
  await page.keyboard.press('Enter');
  await expect(page.locator('.slots.bans li.set')).toContainText("Kai'Sa");
  await page.getByRole('button',{name:'Undo step'}).click();
  await expect(page.locator('.slots.bans li.set')).toHaveCount(0);
});
test('the ban question shows both samples and says how sure it is',async({page})=>{
  await page.getByRole('combobox',{name:'Opponent'}).selectOption('FlyQuest');
  await expect(page.getByRole('heading',{name:'How FlyQuest change through a series'})).toBeVisible();
  await expect(page.getByRole('table',{name:/^Results with and without/}).getByRole('row')).toHaveCount(3);
  await expect(page.locator('#ban-heading').locator('xpath=ancestor::section[1]')).toContainText(/ranges (overlap|do not overlap)/);
  await expect(page.getByText(/of our last \d+ picks and bans/)).toBeVisible();
});
test('the early jungle route opens a moment from the match',async({page})=>{
  await page.getByRole('button',{name:'Scouting',exact:true}).click();
  const jungle=page.locator('#jungle-heading').locator('xpath=ancestor::section[1]');
  await expect(jungle.getByRole('table',{name:'First camp side'})).toContainText('Bottom half');
  await jungle.locator('.example button').first().click();
  await expect(page.locator('#series')).toBeVisible();
});
