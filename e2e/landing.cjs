// End-to-end test: drives the built app in a real browser. Run all suites with `npm run e2e`.
const L = require('./lib.cjs'); const { step, eq, ok } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); const failed = [];
  // Only the app's own files count: an outside image such as the BuiltList badge can fail to load on the test machine.
  pg.on('requestfailed', r => { if (new URL(r.url()).host === 'localhost:4173') failed.push(r.url()); }); await L.open(pg, '');
  await step('landing: 5 preview tabs each show a loaded, full-size screenshot', async () => { const seen = [];
    for (const t of ['Gantt chart', 'Network diagram', 'WBS', 'Budget', 'Reports']) { await pg.locator('.lp-tabs button', { hasText: t }).click(); await pg.waitForTimeout(500); seen.push(await pg.evaluate(() => { const i = document.querySelector('.lp-shot img'); return i && i.complete && i.naturalWidth === 2400 && i.alt.length > 40 ? 'ok' : 'BROKEN'; })); }
    eq(seen, ['ok', 'ok', 'ok', 'ok', 'ok']); });
  await step('landing: image keeps its shape (no layout jump between tabs)', async () => { const hs = []; for (const t of ['Gantt chart', 'Budget', 'Reports']) { await pg.locator('.lp-tabs button', { hasText: t }).click(); await pg.waitForTimeout(300); hs.push(await pg.evaluate(() => Math.round(document.querySelector('.lp-shot img').getBoundingClientRect().height))); } ok(new Set(hs).size === 1, JSON.stringify(hs)); });
  await step('landing: no failed requests, no page errors', async () => { eq(failed, []); eq(pg.errors, []); });
  await step('landing: phone view scrolls the screenshot sideways and the page does not overflow', async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }); const p = await c.newPage(); await p.goto('http://localhost:4173/'); await p.waitForSelector('.landing'); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const l = document.querySelector('.landing'), s = document.querySelector('.lp-shot'); return { page: l.scrollWidth - l.clientWidth, shot: s.scrollWidth > s.clientWidth, img: document.querySelector('.lp-shot img').getBoundingClientRect().width }; });
    eq(r.page, 0); ok(r.shot && r.img >= 760, JSON.stringify(r)); await c.close(); });
  await step('landing: on phones the preview tabs are one line each, at least 44 px tall, and fit the screen', async () => {
    for (const w of [320, 360, 390, 430]) {
      const c = await b.newContext({ viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true }); const p = await c.newPage(); await p.goto('http://localhost:4173/'); await p.waitForSelector('.lp-tabs'); await p.waitForTimeout(500);
      const r = await p.evaluate(() => [...document.querySelectorAll('.lp-tabs button')].map(x => { const q = x.getBoundingClientRect(), t = x.querySelector('span'), line = parseFloat(getComputedStyle(x).lineHeight) || 20; return { name: x.getAttribute('aria-label'), shown: x.innerText.trim(), h: Math.round(q.height), clipped: x.scrollWidth > x.clientWidth + 1, oneLine: t.getBoundingClientRect().height < line * 1.6, right: Math.round(q.right) }; }));
      ok(r.length === 5, w + 'px: expected 5 tabs'); for (const x of r) { ok(x.h >= 44, w + 'px ' + x.name + ' only ' + x.h + ' px tall'); ok(!x.clipped, w + 'px ' + x.name + ' is cut off'); ok(x.oneLine, w + 'px ' + x.name + ' wraps'); ok(x.right <= w, w + 'px ' + x.name + ' is off screen'); }
      eq(r.map(x => x.shown), ['Gantt', 'Network', 'WBS', 'Budget', 'Reports']); eq(r.map(x => x.name), ['Gantt chart', 'Network diagram', 'WBS', 'Budget', 'Reports']);
      await c.close();
    } });
  // The "How it works" story: scroll a step to the line that makes it the current one.
  const toStep = (p, i, at) => p.evaluate(([i, at]) => { const r = document.querySelector('.landing'), q = document.querySelectorAll('.st-steps li')[i].getBoundingClientRect(); r.scrollTo({ top: r.scrollTop + q.top + q.height / 2 - innerHeight * at, behavior: 'instant' }); }, [i, at]);
  const story = p => p.evaluate(() => ({ step: [...document.querySelectorAll('.st-steps li')].findIndex(x => x.classList.contains('on')) + 1, facts: [...document.querySelectorAll('.st-facts dd')].map(x => x.textContent), pill: (document.querySelector('.st-pill') || {}).textContent || '', red: document.querySelectorAll('.st-bar.c').length, net: !!document.querySelector('.st-win.net') }));
  await step('landing: the story follows the scrolling, and its dates, critical path and costs are right', async () => {
    const want = [['–', '–', '–'], ['26 Jan 26', '–', '–'], ['26 Jan 26', '16 days', '–'], ['26 Jan 26', '16 days', '$ 3,200'], ['28 Jan 26', '18 days', '$ 3,520'], ['26 Jan 26', '16 days', '$ 3,200']];
    for (let i = 0; i < 6; i++) { await toStep(pg, i, 0.54); await L.until(async () => { const s = await story(pg); return s.step === i + 1 && JSON.stringify(s.facts) === JSON.stringify(want[i]) && s.red === (i < 2 ? 0 : 5) && s.pill === ['', '', '', '', '2 days late', 'On time'][i]; }, 6000, 'step ' + (i + 1)); }
    await toStep(pg, 6, 0.54); await L.until(async () => (await story(pg)).net, 4000, 'network diagram');
    await toStep(pg, 4, 0.54); await L.until(async () => { const s = await story(pg); return !s.net && s.pill === '2 days late'; }, 4000, 'going back up'); eq(pg.errors, []); });
  await step('landing: the story fits phones, and the picture stays visible while its steps scroll', async () => {
    for (const w of [320, 360, 430]) {
      const c = await b.newContext({ viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true }); const p = await c.newPage(); await p.goto('http://localhost:4173/'); await p.waitForSelector('.st-win');
      for (const i of [2, 6]) { await toStep(p, i, 0.74); await L.until(async () => (await story(p)).step === i + 1, 4000, w + 'px step ' + (i + 1)); await p.waitForTimeout(1500);
        const r = await p.evaluate(() => { const l = document.querySelector('.landing'), q = document.querySelector('.st-win').getBoundingClientRect(); return { over: l.scrollWidth - l.clientWidth, top: q.top, bottom: q.bottom, cut: [...document.querySelectorAll('.st-win.net .st-node b')].filter(x => x.scrollWidth > x.parentElement.clientWidth).map(x => x.textContent) }; });
        eq([r.over, r.cut], [0, []], w + 'px'); ok(r.top >= 66 && r.bottom < 450, w + 'px picture at ' + r.top + ' to ' + r.bottom); }
      await c.close(); } });
  await step('landing: with reduced motion the story changes without moving', async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const p = await c.newPage(); await p.goto('http://localhost:4173/'); await p.waitForSelector('.st-win'); await toStep(p, 5, 0.54);
    await L.until(async () => (await story(p)).pill === 'On time', 3000, 'live step'); eq(await p.evaluate(() => document.querySelector('.st-win').getAnimations({ subtree: true }).length), 0); eq(await p.locator('.st-stage').getAttribute('aria-hidden'), 'true'); await c.close(); });
  console.log('SUMMARY', JSON.stringify(L.counts())); await b.close();
})();
