// End-to-end test: Resource Usage lists the tasks behind a cell with the mouse, the keyboard and on a phone.
const L = require('./lib.cjs'); const { step, eq, ok, tab, clean } = L;
(async () => {
  const b = await L.launch(); let pg = await L.fresh(b); await L.open(pg);
  const usage = async () => { await tab(pg, 'View'); await pg.locator('.ribbon button', { hasText: /Resource\s*Usage/ }).click(); await pg.waitForSelector('table.heat'); };
  const cells = () => pg.locator('table.heat .heat-btn'), panel = () => pg.locator('#workload-tasks');
  const focused = () => pg.evaluate(() => document.activeElement.id || document.activeElement.getAttribute('aria-label'));
  await usage();
  await step('every cell with tasks is a named button, the others are not', async () => {
    const names = await cells().evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
    ok(names.length > 0, 'no buttons'); eq(names.filter(n => !/^.+, week of \d+ \w+: \d+%, (overallocated, )?\d+ tasks?$/.test(n)), [], 'bad names');
    eq(await pg.locator('table.heat td:not(.has-tasks) button').count(), 0, 'buttons in cells without tasks');
    const wrong = await cells().evaluateAll(els => els.filter(e => +e.getAttribute('aria-label').match(/(\d+) tasks?$/)[1] !== e.closest('td').title.split('\n').length - 1).length);
    eq(wrong, 0, 'task counts that differ from the tooltip'); return names[0]; });
  await step('mouse: a press shows the same tasks as the tooltip, a second press closes them', async () => {
    const c = cells().first(), tip = (await c.locator('..').getAttribute('title')).split('\n').slice(1);
    await c.click(); eq(await panel().locator('li').allInnerTexts(), tip); eq(await c.getAttribute('aria-expanded'), 'true');
    ok((await c.getAttribute('aria-label')).startsWith(await panel().locator('h2').innerText()), 'the heading names another cell');
    await c.click(); eq(await panel().count(), 0, 'panels'); eq(await c.getAttribute('aria-expanded'), 'false'); return tip.join(', '); });
  await step('pressing another cell shows that cell', async () => {
    await cells().first().click(); const c = cells().last(); await c.click();
    ok((await c.getAttribute('aria-label')).startsWith(await panel().locator('h2').innerText()), 'the panel did not change');
    eq(await pg.locator('.heat-btn[aria-expanded=true]').count(), 1, 'open cells'); await c.click(); });
  await step('keyboard: Enter opens the list and moves to it, Escape goes back to the cell', async () => {
    const c = cells().first(), name = await c.getAttribute('aria-label');
    await c.focus(); await pg.keyboard.press('Enter'); await panel().waitFor(); eq(await focused(), 'workload-tasks');
    await pg.keyboard.press('Escape'); eq(await panel().count(), 0, 'panels'); eq(await focused(), name); });
  await step('keyboard: the Close button goes back to the cell too', async () => {
    const c = cells().last(), name = await c.getAttribute('aria-label');
    await c.focus(); await pg.keyboard.press('Enter'); await panel().waitFor();
    await pg.keyboard.press('Tab'); eq(await focused(), 'Close the task list'); await pg.keyboard.press('Enter');
    eq(await panel().count(), 0, 'panels'); eq(await focused(), name); });
  await step('keyboard: choosing a task selects it and opens its details', async () => {
    await cells().first().focus(); await pg.keyboard.press('Enter'); await panel().waitFor();
    const task = (await panel().locator('li').first().innerText()).replace(/^\d+\. /, '');
    await pg.keyboard.press('Tab'); await pg.keyboard.press('Tab'); await pg.keyboard.press('Enter');
    await pg.waitForSelector('aside.drawer'); eq(await pg.locator('aside.drawer input').first().inputValue(), task); return task; });
  await step('dark mode', async () => { await pg.locator('button[aria-label="Toggle dark mode"]').click(); await pg.screenshot({ path: L.OUT + 'shots_workload_tasks_dark.png' }); await clean(pg); });
  await step('phone: a tap shows the list on the screen', async () => {
    await usage(); await pg.locator('aside.drawer button[aria-label="Close panel"]').click();
    if (await panel().count()) await panel().locator('button').first().click();
    await pg.locator('button[aria-label="Toggle dark mode"]').click(); await pg.screenshot({ path: L.OUT + 'shots_workload_tasks_before.png' });
    await cells().first().click(); await pg.screenshot({ path: L.OUT + 'shots_workload_tasks.png' });
    pg = await L.fresh(b, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await L.open(pg); await usage();
    const c = cells().first(); await c.tap(); await panel().waitFor(); await pg.waitForTimeout(200);
    const box = await panel().boundingBox(); ok(box.y >= 0 && box.y < 844 && box.x >= 0 && box.x + box.width <= 391, 'panel is off the screen: ' + JSON.stringify(box));
    const h = (await c.boundingBox()).height; ok(h >= 40, 'cell is only ' + h + ' px high'); await pg.screenshot({ path: L.OUT + 'shots_workload_tasks_phone.png' }); await clean(pg); });
  await step('no errors', async () => eq(pg.errors, []));
  console.log('SUMMARY ' + JSON.stringify(L.counts()));
  await b.close();
  process.exit(L.counts().fail ? 1 : 0);
})();
