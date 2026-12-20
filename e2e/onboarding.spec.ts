import {test,expect} from '@playwright/test';

test.describe('first visit',()=>{
  test.beforeEach(async({page})=>{
    await page.route(url=>!['127.0.0.1','localhost'].includes(url.hostname),route=>route.abort());
  });
  test('guided tour can be walked, skipped and replayed',async({page})=>{
    await page.goto('/');
    const tour=page.getByRole('dialog',{name:'Welcome to Turning Point'});
    await expect(tour).toBeVisible();
    await page.getByRole('button',{name:'Next'}).click();
    await expect(page.getByRole('heading',{name:'Pick a series'})).toBeVisible();
    await page.getByRole('button',{name:'Back'}).click();
    await expect(page.getByRole('heading',{name:'Welcome to Turning Point'})).toBeVisible();
    await page.getByRole('button',{name:'Skip tour'}).click();
    await expect(page.locator('.tour')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.tour')).toHaveCount(0);
    await page.getByRole('button',{name:'Keyboard shortcuts'}).click();
    await page.getByRole('button',{name:'Take the guided tour'}).click();
    await expect(page.getByRole('heading',{name:'Welcome to Turning Point'})).toBeVisible();
  });
  test('a YouTube video can be linked to a game',async({page})=>{
    await page.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
    await page.goto('/');
    await page.getByRole('button',{name:'Game review'}).click();
    await page.getByLabel(/YouTube link for game 1/).fill('not a link');
    await page.getByRole('button',{name:'Add video'}).click();
    await expect(page.getByText('Paste a YouTube link')).toBeVisible();
    await page.getByLabel(/YouTube link for game 1/).fill('https://youtu.be/j5W1x85HrLg?t=6091');
    await page.getByRole('button',{name:'Add video'}).click();
    await expect(page.getByText('Video saved in this browser.')).toBeVisible();
    await expect(page.getByText('VOD second 6091')).toBeVisible();
    await page.reload();
    await page.getByRole('button',{name:'Game review'}).click();
    await expect(page.getByText('VOD second 6091')).toBeVisible();
  });
});
