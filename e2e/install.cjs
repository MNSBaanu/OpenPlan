// The "Install app" buttons. The test browser never offers an installation by itself, so the test sends the same events.
const L = require('./lib.cjs'); const { step, eq, ok, toast } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); await L.open(pg, '');
  const offer = p => p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__asked = (window.__asked || 0) + 1; return Promise.resolve({ outcome: 'dismissed' }); }; dispatchEvent(e); return e.defaultPrevented; });
  const buttons = p => p.locator('button', { hasText: /^Install app/ }).filter({ visible: true });
  await step('no install button while the browser does not offer it', async () => { eq(await buttons(pg).count(), 0); });
  await step('landing: the buttons appear without moving the page, and ask the browser once', async () => {
    const top = () => pg.locator('.lp-stage').evaluate(e => Math.round(e.getBoundingClientRect().top)); const before = await top();
    ok(await offer(pg), 'browser banner not held back'); eq(await buttons(pg).count(), 2); eq(await top(), before, 'page moved');
    await buttons(pg).first().click(); eq(await pg.evaluate(() => window.__asked), 1); eq(await buttons(pg).count(), 0, 'buttons after asking');
    await offer(pg); eq(await buttons(pg).count(), 2, 'buttons after a new offer'); });
  await step('File menu: Install app is on the Info page, and goes away once installed', async () => {
    await pg.locator('.lp-nav .lp-btn').click(); await pg.locator('.rtab.file').click(); await pg.locator('.bs-item', { hasText: 'Info' }).click();
    await buttons(pg).click(); eq(await pg.evaluate(() => window.__asked), 2); await offer(pg); eq(await buttons(pg).count(), 1);
    await pg.evaluate(() => dispatchEvent(new Event('appinstalled'))); eq(await buttons(pg).count(), 0); ok(/is installed/.test(await toast(pg)), 'no message'); });
  await step('phone: one button at the end of the page, and it fits', async () => {
    const p = await L.fresh(b, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }); await L.open(p, ''); await offer(p); eq(await buttons(p).count(), 1);
    const r = await p.evaluate(() => { const l = document.querySelector('.landing'); return l.scrollWidth - l.clientWidth; }); eq(r, 0); await p.context().close(); });
  await step('no errors', async () => { eq(pg.errors, []); });
  console.log('SUMMARY', JSON.stringify(L.counts())); await b.close();
})();
