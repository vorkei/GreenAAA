import { expect, test, type Page } from '@playwright/test';

async function workspace(page: Page) {
  await page.goto('http://localhost:5174/');
  await expect(page.locator('#homeInput')).toBeVisible({timeout:30000});
  await page.evaluate(async () => {
    const store = window.__forgeStore;
    store.getState().newProject();
    const snap = store.getState().createSnapshot('manual','Test','<p>Test</p>');
    store.setState({liveId:snap.id,liveHtml:snap.html});
    store.getState().setMode('work');
    if (!await store.getState().persistNow()) throw new Error('fixture save failed');
  });
}

for (const width of [390, 1024, 1280]) {
  for (const mode of ['conflict', 'recovery', 'error', 'offline'] as const) {
    test('navigation ' + width + ' ' + mode, async ({page,context}, info) => {
      await page.setViewportSize({width,height:844});
      await workspace(page);
      if (mode === 'offline') await context.setOffline(true);
      else await page.evaluate(mode => {
        const store = window.__forgeStore;
        if (mode === 'recovery') store.setState({recovery:{key:'test',time:1,projectId:store.getState().projectId,projectTitle:'Test',promptDraft:'Text'}});
        else store.setState({saveStatus:mode});
      },mode);
      const bar = page.locator('.save-indicator.expanded');
      await expect(bar).toBeVisible();
      const mobile = await page.locator('[data-view="chat"]').isVisible();
      const nav = page.locator(mobile ? '.mtabs' : '.canvas-tabs');
      const rect = await bar.boundingBox();
      expect(rect!.y + rect!.height).toBeLessThanOrEqual((await nav.boundingBox())!.y + 0.5);
      await page.screenshot({path:info.outputPath(mode+'-'+width+'.png')});
      if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
        const data = (await page.screenshot({clip:{x:0,y:0,width,height:260},type:'jpeg',quality:60})).toString('base64');
        for (let i=0;i<data.length;i+=2000) console.log('SHOT-'+width+'-'+mode+'-'+i+'='+data.slice(i,i+2000));
      }
      if (mobile) {
        await page.locator('[data-view="chat"]').click();
        await page.locator('[data-view="canvas"]').click();
      }
      for (const tab of ['preview','raw','console','diff']) {
        const button = page.locator('[data-tab="'+tab+'"]');
        await button.click({timeout:5000});
        await expect(button).toHaveClass(/active/);
      }
      if (mobile) await page.locator('[data-view="chat"]').click();
      else await page.locator('#promptInput').click();
    });
  }
}

test('conflict offers explicit discard, copy or cancel and keeps chat', async ({page}) => {
  await workspace(page);
  await page.evaluate(() => {
    const store = window.__forgeStore;
    store.setState({saveStatus:'conflict'});
    store.getState().setPromptDraft('Môj ďalší krok');
  });
  const load = page.getByRole('button',{name:'Načítať novšiu'});
  await load.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Uložiť kópiu')).toBeVisible();
  await dialog.getByText('Zrušiť').click();
  await expect(load).toBeVisible();
  await load.click();
  await dialog.getByText('Načítať a zahodiť').click();
  await expect(load).toHaveCount(0);
  await expect(page.locator('#promptInput')).toHaveValue('Môj ďalší krok');
});
