// End-to-end test: the person details dialog needs at least one working day, and its day group is not a label.
const L = require('./lib.cjs'); const { step, eq, ok, proj, toast, clean } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); await L.open(pg);
  await pg.locator('.statusbar button[title="Resource Sheet"], .statusbar button[aria-label="Resource Sheet"]').first().click();
  await pg.waitForSelector('table.data tbody tr');
  await pg.locator('button[aria-label="Resource details"]').first().click();
  await pg.waitForSelector('dialog[open]');
  ok((await proj(pg)).resources[0].kind === 'Work', 'the first resource is not a work resource');
  const days = () => pg.locator('dialog[open] input[name=wd]');
  await step('the working days are a named group, not inside a label', async () => {
    const g = pg.locator('dialog[open] [role=group][aria-label="Working days"]');
    ok(await g.count() === 1, 'no group named "Working days"');
    // Only the seven day boxes' own labels may contain a day box: the outer label was the bug.
    eq(await pg.locator('dialog[open] label:has(input[name=wd])').count(), 7, 'labels around day boxes'); });
  await step('clicking the words "Working days" changes nothing', async () => {
    const before = await days().first().isChecked();
    await pg.locator('dialog[open] [role=group] > span').click(); await pg.waitForTimeout(150);
    eq(await days().first().isChecked(), before, 'Monday toggled'); });
  await step('untick every day and save: message shown, dialog stays open, person keeps days', async () => {
    const before = (await proj(pg)).resources[0].workDays.join();
    for (const d of await days().all()) if (await d.isChecked()) await d.uncheck();
    await pg.locator('dialog[open] .btn.primary').click(); await pg.waitForTimeout(300);
    ok(await pg.locator('dialog[open]').count() === 1, 'dialog closed');
    const t = await L.until(async () => { const x = await toast(pg); return /Choose at least one working day/.test(x) && x; }, 6000, 'no message');
    eq((await proj(pg)).resources[0].workDays.join(), before, 'days were saved'); return t; });
  await step('tick Monday and save: dialog closes and the days are kept', async () => {
    await days().first().check();
    await pg.locator('dialog[open] .btn.primary').click(); await pg.waitForTimeout(300);
    ok(await pg.locator('dialog[open]').count() === 0, 'dialog still open');
    eq((await proj(pg)).resources[0].workDays, [1]); });
  await step('no broken text', async () => clean(pg));
  console.log('SUMMARY ' + JSON.stringify(L.counts()));
  await b.close();
  process.exit(L.counts().fail ? 1 : 0);
})();
