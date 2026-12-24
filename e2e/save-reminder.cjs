// The reminder to save a file, and asking the browser to keep the data.
const L = require('./lib.cjs'); const { step, eq, ok, until } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b);
  await pg.addInitScript(() => { window.__kept = 0; navigator.storage.persisted = async () => false; navigator.storage.persist = async () => { window.__kept++; return true; }; });
  await L.open(pg); const box = p => p.locator('.save-reminder');
  const rename = async (p, text) => { const i = p.locator('[aria-label="Task 5 name"]'); await i.fill(text); await i.press('Enter'); await until(() => p.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Task 6 name'), 4000, 'cursor in the next row'); };
  // As if the person had made 24 changes, the first one an hour ago.
  const worked = p => p.evaluate(() => { const v = JSON.parse(localStorage.getItem('openplan.backup') || '{}'); localStorage.setItem('openplan.backup', JSON.stringify({ ...v, edits: 24, since: Date.now() - 3600e3 })); });
  await step('opening the app asks for nothing; the first change asks the browser once to keep the data', async () => {
    eq(await pg.evaluate(() => window.__kept), 0); await rename(pg, 'One'); await rename(pg, 'Two'); await until(async () => (await pg.evaluate(() => window.__kept)) === 1, 3000, 'asked'); eq(await box(pg).count(), 0, 'no reminder yet'); });
  await step('after enough work the reminder shows, and saving a file closes it', async () => {
    await worked(pg); await rename(pg, 'Three'); await box(pg).waitFor(); const [d] = await Promise.all([pg.waitForEvent('download'), box(pg).getByRole('button', { name: 'Save a file' }).click()]);
    ok(/\.openplan$/.test(d.suggestedFilename()), d.suggestedFilename()); await until(async () => (await box(pg).count()) === 0, 3000, 'closed'); await rename(pg, 'Four'); eq(await box(pg).count(), 0); });
  await step('"Not now" keeps it away, also after a reload and more changes', async () => {
    await worked(pg); await rename(pg, 'Five'); await box(pg).getByRole('button', { name: 'Not now' }).click(); eq(await box(pg).count(), 0); await pg.reload(); await pg.waitForSelector('.ribbon-tabs'); await rename(pg, 'Six'); eq(await box(pg).count(), 0); });
  await step('opening another plan starts the count again', async () => {
    const p = await L.fresh(b); await L.open(p); await worked(p); await p.locator('.rtab.file').click(); await p.locator('.bs-item', { hasText: 'New' }).click(); await p.locator('.bs-card', { hasText: 'Sample Project' }).click(); await L.confirm(p); await rename(p, 'Seven'); eq(await box(p).count(), 0); await p.context().close(); });
  await step('phone: the reminder fits on the screen and does not cover the status bar', async () => {
    const p = await L.fresh(b, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }); await L.open(p); await worked(p); await p.locator('[aria-label="Task 5 name"]').fill('Phone'); await p.locator('[aria-label="Task 5 name"]').press('Enter'); await box(p).waitFor();
    const r = await box(p).boundingBox(), s = await p.locator('.statusbar').boundingBox(); ok(r.x >= 0 && r.x + r.width <= 360, JSON.stringify(r)); ok(r.y + r.height <= s.y, 'covers the status bar'); await p.context().close(); });
  await step('no errors', async () => { eq(pg.errors, []); });
  console.log('SUMMARY', JSON.stringify(L.counts())); await b.close();
})();
