// End-to-end test: finding, duplicating and linking tasks, Fit and the chart legend. Run all suites with `npm run e2e`.
const L = require('./lib.cjs'); const { step, eq, ok, proj, toast, row, tab, clean } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); await L.open(pg);
  const find = pg.locator('#find-task'), status = () => pg.locator('.findbar [role="status"]').innerText();
  const selected = () => pg.locator('table.grid tr.sel input.name').evaluateAll(es => es.map(e => e.value));
  const inView = () => pg.evaluate(() => { const r = document.querySelector('table.grid tr.sel').getBoundingClientRect(), p = document.querySelector('.grid-pane').getBoundingClientRect(); return r.top >= p.top + 39 && r.bottom <= p.bottom + 1; });
  const chart = () => pg.evaluate(() => { const c = document.querySelector('.chart-pane'), w = c.getBoundingClientRect(), bars = [...c.querySelectorAll('.gbar .bar, .gbar .sum, .gbar .ms')].map(e => e.getBoundingClientRect()); return { left: Math.min(...bars.map(r => r.left)) - w.left, right: w.left + c.clientWidth - Math.max(...bars.map(r => r.right)) }; });
  const zoom = () => pg.locator('.statusbar input[type=range]').inputValue();

  await step('Ctrl+F2 links the selected tasks, Ctrl+Shift+F2 unlinks them, Ctrl+Z undoes each step', async () => {
    const id = n => pg.locator('table.grid tbody tr:nth-child(' + n + ') td.id'), preds = async () => (await proj(pg)).tasks[3].preds;
    const start = await proj(pg), third = start.tasks[2].uid, linked = l => l.some(x => x.uid === third);
    await id(2).click(); await pg.keyboard.press('Control+F2'); await L.until(async () => /two or more/.test(await toast(pg)), 3000, 'no hint');
    await id(3).click(); await id(4).click({ modifiers: ['ControlOrMeta'] });
    eq((await selected()).length, 2, 'both tasks selected');
    await pg.keyboard.press('Control+Shift+F2'); const cut = await preds(); ok(!linked(cut), 'still linked');
    await pg.keyboard.press('Control+F2'); ok(linked(await preds()), 'not linked');
    await pg.keyboard.press('Control+z'); eq(await preds(), cut); });

  await step('Ctrl+F finds a task by name, Enter and Shift+Enter move between matches and wrap around', async () => {
    const names = (await proj(pg)).tasks.map(t => t.name).filter(n => /test/i.test(n)); ok(names.length >= 2, 'the sample needs two matches');
    await pg.keyboard.press('Escape'); await pg.keyboard.press('Control+f'); await L.until(() => find.evaluate(e => e === document.activeElement), 3000, 'box not focused'); await pg.keyboard.type('TEST');
    const seen = []; for (let i = 0; i < names.length; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(120); seen.push((await selected()).join()); ok(await inView(), 'row not in view: ' + seen[i]); eq(await status(), i + 1 + ' of ' + names.length); }
    eq(seen, names); await pg.keyboard.press('Enter'); eq(await selected(), [names[0]], 'wraps to the first'); await pg.keyboard.press('Shift+Enter'); eq(await selected(), [names[names.length - 1]], 'wraps to the last');
    await find.fill('zzzz'); eq(await status(), 'No matches'); return names.join(' | '); });
  await step('find opens the collapsed summary that hides a match; Escape closes the box', async () => {
    await tab(pg, 'View'); await pg.locator('.ribbon button[title="Show only top-level tasks"]').click(); const n0 = await pg.locator('table.grid tbody tr').count();
    await find.fill('test'); await find.press('Enter'); await pg.waitForTimeout(150); eq((await selected()).length, 1); ok(await pg.locator('table.grid tbody tr').count() > n0, 'summary still closed');
    await find.press('Escape'); await pg.waitForTimeout(150); eq(await pg.locator('.findbar').count(), 0); await pg.locator('.ribbon button[title="Show all subtasks"]').click(); });
  await step('find scrolls a long plan to the match, in a small window', async () => {
    await pg.setViewportSize({ width: 1200, height: 520 }); await pg.locator('.grid-pane').evaluate(e => { e.scrollTop = 0; });
    const last = (await proj(pg)).tasks.pop().name; await pg.keyboard.press('Control+f'); await find.fill(last); await find.press('Enter'); await pg.waitForTimeout(200);
    eq(await selected(), [last]); ok(await inView(), 'row not in view'); ok(await pg.locator('.grid-pane').evaluate(e => e.scrollTop) > 0, 'did not scroll');
    await find.press('Escape'); await pg.setViewportSize({ width: 1600, height: 950 }); });

  await step('Duplicate copies a summary with its subtasks, selects the copies, and one undo removes them', async () => {
    const before = await proj(pg), lv = before.tasks.map(t => t.level), i = lv.findIndex((l, k) => lv[k + 1] > l && k > 0); let end = i + 1; while (lv[end] > lv[i]) end++; const n = end - i;
    await row(pg, i + 1); await tab(pg, 'Task'); await pg.locator('.ribbon button', { hasText: 'Duplicate' }).click(); const p = await proj(pg);
    eq(p.tasks.length, before.tasks.length + n); eq(p.tasks.slice(end, end + n).map(t => t.name), before.tasks.slice(i, end).map(t => t.name)); ok(p.tasks.slice(end, end + n).every(t => !t.percent && !t.actualStart), 'progress was copied');
    eq((await selected()).length, n); await clean(pg); await pg.keyboard.press('Control+z'); eq((await proj(pg)).tasks, before.tasks); return n + ' tasks'; });

  await step('Fit shows the whole project, from the most detailed zoom and from the widest', async () => {
    const got = []; for (const z of ['0', '3']) { await pg.locator('.statusbar input[type=range]').fill(z); await pg.locator('.chart-pane').evaluate(e => { e.scrollLeft = 9999; });
      await pg.locator('.statusbar button[title="Fit the whole project in the chart"]').click(); await pg.waitForTimeout(200); const c = await chart(); ok(c.left >= 0 && c.right >= 0, JSON.stringify(c)); got.push(await zoom()); }
    eq(got[0], got[1], 'zoom depends on where it started'); return 'zoom ' + got[0]; });
  await step('Fit shows a hidden chart first, also from another view', async () => {
    await pg.locator('.split-btns button[title="Hide the chart"]').click(); await pg.locator('.statusbar button[title="Reports"]').click(); await tab(pg, 'View');
    await pg.locator('.ribbon button', { hasText: 'Entire Project' }).click(); await pg.waitForTimeout(300); const c = await chart(); ok(c.left >= 0 && c.right >= 0, JSON.stringify(c)); });

  await step('chart legend: lists the marks on the chart and follows the switches', async () => {
    await tab(pg, 'View'); const legend = async () => { await pg.locator('.ribbon button', { hasText: /Chart\s*Legend/ }).click(); const t = await pg.locator('.legend b').allInnerTexts(); await pg.keyboard.press('Escape'); return t; };
    const on = await legend(); ok(on.includes('Critical task') && on.includes('Summary task') && on.includes('Milestone'), on.join());
    await tab(pg, 'Format'); await pg.locator('.rcheck', { hasText: 'Critical Tasks' }).click(); await tab(pg, 'View'); const off = await legend(); ok(!off.includes('Critical task'), off.join()); return on.join(', '); });

  await step('on a phone: Fit switches to the chart, and the status bar does not overflow', async () => {
    const m = await L.fresh(b, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await L.open(m);
    await L.tab(m, 'View'); await m.locator('.ribbon button', { hasText: 'Entire Project' }).click(); await m.waitForTimeout(300); ok(await m.locator('.chart-pane').isVisible(), 'chart hidden');
    ok(await m.evaluate(() => document.querySelector('.statusbar').scrollWidth <= innerWidth), 'status bar overflows'); eq(m.errors, []); });
  await step('recurring task: a name with only spaces shows a message and keeps the dialog open', async () => {
    const before = (await proj(pg)).tasks.length;
    await tab(pg, 'Task'); await pg.locator('.ribbon button', { hasText: 'Recurring Task' }).click();
    const dlg = pg.locator('dialog[open]'), name = dlg.locator('input[name="name"]'), create = dlg.locator('.dlg-foot .btn.primary');
    await name.fill('   '); await create.click();
    await L.until(async () => /Give the recurring task a name/.test(await toast(pg)), 3000, 'no message for a blank name');
    eq(await dlg.count(), 1, 'dialog closed'); eq(await name.inputValue(), '   ', 'typed text was lost');
    eq((await proj(pg)).tasks.length, before, 'a task was made');
    await name.fill('Sprint review'); await create.click(); await L.until(async () => (await proj(pg)).tasks.length > before, 3000, 'a normal name did not create the task');
    return 'blank name refused'; });
  eq(pg.errors, []); console.log('\nSUMMARY', JSON.stringify(L.counts())); await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
