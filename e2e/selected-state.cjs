// Screen readers must be told which view, report or option is selected (issue #216).
const L = require('./lib.cjs'); const { step, eq, ok, tab } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); await L.open(pg);
  const stat = n => pg.locator('.statusbar button[title="' + n + '"]').first().click();
  // Status-bar view buttons open a page, so the selected one gets aria-current.
  await step('status bar: the selected view has aria-current="page", the others none', async () => {
    await stat('Task Board'); await pg.waitForTimeout(250);
    eq(await pg.locator('.sb-views button.active').getAttribute('aria-current'), 'page', 'active view');
    const others = await pg.locator('.sb-views button:not(.active)').evaluateAll(els => els.map(e => e.getAttribute('aria-current')));
    ok(others.every(v => v === null), 'other views: ' + JSON.stringify(others)); });
  // Report list: the selected report gets aria-current="page".
  await step('reports: the selected report has aria-current="page"', async () => {
    await stat('Reports'); await pg.waitForTimeout(250);
    const names = await pg.locator('.rpt-nav button').count(); ok(names > 1, 'no reports');
    await pg.locator('.rpt-nav button').nth(1).click(); await pg.waitForTimeout(250);
    eq(await pg.locator('.rpt-nav button.active').getAttribute('aria-current'), 'page', 'active report');
    eq(await pg.locator('.rpt-nav button').nth(0).getAttribute('aria-current'), null, 'first report'); });
  // File menu pages: the selected page gets aria-current="page".
  await step('file menu: the selected page has aria-current="page"', async () => {
    await pg.locator('.rtab.file').click(); await pg.waitForTimeout(200);
    await pg.locator('.bs-item', { hasText: 'Info' }).click(); await pg.waitForTimeout(150);
    eq(await pg.locator('.bs-nav button.on').count(), 1, 'on count');
    const cur = await pg.locator('.bs-nav button.on').getAttribute('aria-current');
    eq(cur, 'page', 'active page'); });
  // Diagram toggles are pressed buttons, like the Gantt Table/Chart buttons.
  await step('network: Day numbers / Dates expose aria-pressed', async () => {
    await pg.locator('.backstage .bs-back').click().catch(() => {}); await pg.waitForTimeout(150);
    await stat('Network Diagram'); await pg.waitForTimeout(300);
    const dn = pg.locator('.seg button', { hasText: 'Day numbers' }), dt = pg.locator('.seg button', { hasText: 'Dates' });
    eq(await dn.getAttribute('aria-pressed'), 'true', 'day numbers default');
    eq(await dt.getAttribute('aria-pressed'), 'false', 'dates default');
    await dt.click(); await pg.waitForTimeout(250);
    eq(await dt.getAttribute('aria-pressed'), 'true', 'dates after click');
    eq(await dn.getAttribute('aria-pressed'), 'false', 'day numbers after click'); });
  // WBS levels are pressed buttons: the one shown as selected has aria-pressed="true", the others "false".
  await step('wbs: the selected level has aria-pressed="true"', async () => {
    await tab(pg, 'View'); await pg.locator('.ribbon button', { hasText: /WBS\s*Chart/ }).click(); await pg.waitForTimeout(300);
    const lv = pg.locator('.view .seg').first().locator('button'); const n = await lv.count(); ok(n > 0, 'no level buttons');
    await lv.nth(n - 1).click(); await pg.waitForTimeout(200);
    eq(await lv.nth(n - 1).getAttribute('aria-pressed'), 'true', 'clicked level');
    const states = await lv.evaluateAll(els => els.map(e => [e.classList.contains('on'), e.getAttribute('aria-pressed')]));
    ok(states.every(([on, p]) => p === String(on)), 'levels: ' + JSON.stringify(states)); });
  console.log('\nSUMMARY', JSON.stringify(L.counts()), 'errors', JSON.stringify(pg.errors)); await b.close();
})();
