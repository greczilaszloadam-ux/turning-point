import AxeBuilder from '@axe-core/playwright';
import {expect,test,type Page} from '@playwright/test';

const views=['Draft room','Scouting','Game review','Patterns','Search'];
async function visit(page:Page,path='/',saved:Record<string,string>={}){
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/youtube|googleapis|gstatic/,route=>route.abort());
  await page.addInitScript(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)},{'tp.tour.v2':'seen',...saved});
  await page.goto(path);
  return errors;
}
for(const [name,width,height] of [['desktop',1280,900],['phone',375,740],['small phone',320,640]] as const)
  test('all views meet WCAG A/AA checks and fit the screen: '+name,async({page})=>{
    await page.setViewportSize({width,height});
    const errors=await visit(page);
    for(const view of views){
      await page.getByRole('button',{name:view,exact:true}).click();
      await expect(page.locator(view==='Game review'?'.moment-row':'main h2').first()).toBeVisible();
      const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      expect(violations.map(v=>view+': '+v.id+' '+v.nodes[0].target)).toEqual([]);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),view).toBe(0);
    }
    expect(errors).toEqual([]);
  });
test('typing a champion that is already used explains why and adds nothing',async({page})=>{
  await visit(page);
  const set=page.locator('.slots li.set'),input=page.getByLabel(/^Champion to ban/);
  await input.fill('Vi');await input.press('Enter');
  await expect(set).toHaveCount(1);
  await input.fill('Vi');await input.press('Enter');
  await expect(page.locator('.draft-problem')).toHaveText('Vi is already taken in this draft.');
  await input.fill('123');await input.press('Enter');
  await expect(page.locator('.draft-problem')).toContainText('No open champion matches');
  await expect(set).toHaveCount(1);
});
test('damaged browser storage does not stop the app',async({page})=>{
  const errors=await visit(page,'/',{'tp-vods.v1':'[null,{"seriesId":"101"}]','tp.draft.v1':'{"us":"Cloud9","them":"FlyQuest","done":[],"steps":[],"first":"Ghost"}'});
  await expect(page.locator('#ideas-heading')).toContainText('Ban ideas for Cloud9');
  await page.getByRole('button',{name:'Game review',exact:true}).click();
  await expect(page.locator('.moment-row').first()).toBeVisible();
  expect(errors).toEqual([]);
});
test('a link to an unknown match gives demo visitors a way on',async({page})=>{
  await visit(page,'/?series=999');
  await expect(page.locator('.error')).toHaveText('This match is not part of the demo. Pick a series from the list above.');
});
test('closing a dialog returns focus to the button that opened it',async({page})=>{
  await visit(page);
  await page.getByRole('button',{name:'Game review',exact:true}).click();
  for(const name of ['Play film session','Replay live','Compare']){
    const button=page.getByRole('button',{name,exact:true});
    await button.press('Enter');
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
});
test('the guided tour keeps keyboard focus on its card',async({page})=>{
  await visit(page,'/',{'tp.tour.v2':'again'});
  await expect(page.locator('.tour-card')).toBeVisible();
  for(let i=0;i<6;i++){
    await page.keyboard.press('Tab');
    expect(await page.evaluate(()=>!!document.activeElement?.closest('.tour-card'))).toBe(true);
  }
});
