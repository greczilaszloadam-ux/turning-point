import {test,expect} from '@playwright/test';

// Optional integration check. Start npm run dev, then set TP_DEV_URL to its loopback URL.
// Playwright supplies a fresh browser context, so drawings never touch the coach's profile.
if(process.env.TP_DEV_URL){
  test('real broadcast, drawing persistence and cancelling Change video',async({page})=>{
    const url=new URL(process.env.TP_DEV_URL!);
    expect(['localhost','127.0.0.1']).toContain(url.hostname);
    page.on('pageerror',err=>console.warn(err.message));
    await page.addInitScript(()=>localStorage.setItem('tp.tour.v2','seen'));
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await expect(page.locator('#series')).toBeVisible({timeout:7500});
    const rows=page.locator('button.moment-row');
    await rows.first().click();
    const frame=page.locator('.player iframe');
    await expect(frame).toHaveAttribute('src',/youtube/, {timeout:15000});
    await expect(page.getByText(/player API ready/)).toBeVisible({timeout:15000});
    await page.getByRole('button',{name:'Draw on video'}).click();
    const surface=page.locator('.sketch.drawing');
    await surface.scrollIntoViewIfNeeded();
    const b=(await surface.boundingBox())!;
    await page.mouse.move(b.x+b.width*.25,b.y+b.height*.65);
    await page.mouse.down();
    await page.mouse.move(b.x+b.width*.6,b.y+b.height*.7,{steps:10});
    await page.mouse.up();
    await page.getByRole('button',{name:'Done drawing'}).click();
    await expect(page.locator('.sketch path')).toHaveCount(1);
    await rows.nth(1).click();
    await expect(page.locator('.sketch path')).toHaveCount(0);
    await rows.first().click();
    await expect(page.locator('.sketch path')).toHaveCount(1);
    await page.getByRole('button',{name:'Change video'}).click();
    await page.getByRole('button',{name:'Cancel'}).click();
    await expect(frame).toHaveAttribute('src',/youtube/);
  });
}
