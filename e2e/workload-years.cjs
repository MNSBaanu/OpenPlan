// End-to-end test: Resource Usage shows the year in its week columns when the plan runs into another year.
const L = require('./lib.cjs'); const { step, eq, ok, tab, clean } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); await L.open(pg);
  const usage = async () => { await tab(pg, 'View'); await pg.locator('.ribbon button', { hasText: /Resource\s*Usage/ }).click(); await pg.waitForSelector('table.heat'); };
  // The week columns, without "Resource" and "Max".
  const weeks = async () => (await pg.locator('table.heat thead th').allInnerTexts()).slice(2).map(t => t.trim());
  await step('a plan within one year: no week shows the year', async () => {
    await usage(); const w = await weeks();
    ok(w.length > 1, 'no week columns'); eq(w.filter(t => /\d+ \w+ \d+$/.test(t)), [], 'weeks with a year'); return w[0] + ' … ' + w[w.length - 1]; });
  await step('a plan into the next year: the first week and the first week of the new year show the year', async () => {
    await pg.locator('.statusbar button[title="Gantt Chart"], .statusbar button[aria-label="Gantt Chart"]').first().click();
    const d = pg.locator('[aria-label="Task 10 Duration"]'); await d.fill('300d'); await d.press('Enter'); await pg.waitForTimeout(300);
    await usage(); const w = await weeks(), withYear = w.filter(t => /\d+ \w+ \d+$/.test(t));
    eq(withYear, ['5 Jan 26', '4 Jan 27']);
    eq(w[0], '5 Jan 26'); eq(w[w.indexOf('4 Jan 27') - 1], '28 Dec');
    await pg.locator('table.heat thead th', { hasText: '4 Jan 27' }).scrollIntoViewIfNeeded(); await pg.screenshot({ path: L.OUT + 'shots_workload_years.png' }); return w.length + ' weeks'; });
  await step('no broken text', async () => clean(pg));
  console.log('SUMMARY ' + JSON.stringify(L.counts()));
  await b.close();
  process.exit(L.counts().fail ? 1 : 0);
})();
