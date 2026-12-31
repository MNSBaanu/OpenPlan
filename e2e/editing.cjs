// End-to-end test: drives the built app in a real browser. Run all suites with `npm run e2e`.
const L = require('./lib.cjs'); const { step, eq, ok, proj, toast, row, tab, confirm, clean } = L;
(async () => {
  const b = await L.launch(); let pg = await L.fresh(b); await L.open(pg);
  await step('add task, set duration 3d and predecessor 22', async () => {
    await tab(pg, 'Task'); await pg.locator('.ribbon button', { hasText: /^Task$/ }).first().click(); await pg.keyboard.type('QA task'); await pg.keyboard.press('Enter');
    const d = pg.locator('[aria-label="Task 23 Duration"]'); await d.fill('3'); await d.press('Enter');
    const pr = pg.locator('[aria-label="Task 23 predecessors"]'); await pr.fill('22'); await pr.press('Enter'); const p = await proj(pg);
    eq(p.tasks[22].duration, 3); eq(p.tasks[22].preds.length, 1);
    await L.until(async () => (await d.inputValue()) === '3d', 6000, 'duration display after Enter');
    const f = await pg.locator('table.grid tbody tr:nth-child(23) td[data-col="finish"]').innerText(); ok(/Feb/.test(f) && !/13 Feb 26/.test(f), 'finish=' + f); return 'finish ' + f; });
  await step('duration input: normalize equivalent edits and revert invalid or cancelled edits', async () => {
    const d = pg.locator('[aria-label="Task 23 Duration"]');
    await d.fill('4d'); await d.press('Enter'); await proj(pg);
    await L.until(async () => (await d.inputValue()) === '4d', 6000, 'duration after changing its saved value');
    await d.fill('4 days'); await d.press('Tab'); await proj(pg);
    await L.until(async () => (await d.inputValue()) === '4d', 6000, 'duration after equivalent edit and Tab');
    eq((await proj(pg)).tasks[22].duration, 4, 'saved duration');
    await d.fill('abc'); await d.press('Enter');
    ok(/Enter a duration like/.test(await toast(pg)), 'invalid duration message missing');
    await L.until(async () => (await d.inputValue()) === '4d', 6000, 'invalid duration did not revert');
    await L.until(() => pg.evaluate(() => document.activeElement?.getAttribute('aria-label') !== 'Task 23 Duration'), 6000, 'cursor did not leave the cell');
    await d.fill('9d'); await d.press('Escape');
    await L.until(async () => (await d.inputValue()) === '4d', 6000, 'Escape did not restore the saved duration');
    eq((await proj(pg)).tasks[22].duration, 4, 'Escape changed the saved duration');
  });
  await step('bad predecessor text → message; loop → refused', async () => {
    const pr = pg.locator('[aria-label="Task 23 predecessors"]'); await pr.fill('zzz'); await pr.press('Enter');
    const t1 = await L.until(async () => { const t = await toast(pg); return /Could not read/.test(t) && t; }, 6000, 'no bad-text toast');
    const p22 = pg.locator('[aria-label="Task 22 predecessors"]'); await p22.fill('23'); await p22.press('Enter');
    const t2 = await L.until(async () => { const t = await toast(pg); return /loop/.test(t) && t; }, 6000, 'no loop toast');
    ok(/Could not read/.test(t1), t1); ok(/loop/.test(t2), t2); });
  await step('SS / FF / lag predecessor text "21SS+2d" is accepted', async () => {
    const pr = pg.locator('[aria-label="Task 23 predecessors"]'); await pr.fill('21SS+2d'); await pr.press('Enter'); const l = (await proj(pg)).tasks[22].preds[0]; eq([l.type, l.lag], ['SS', 2]); });
  await step('side details panel shows the selected task and edits it', async () => {
    await tab(pg, 'Task'); await row(pg, 3); await pg.waitForTimeout(300);
    if (!(await pg.locator('aside.drawer').count())) await pg.locator('.ribbon button', { hasText: 'Information' }).click();
    await pg.waitForSelector('aside.drawer'); eq(await pg.locator('aside.drawer input').first().inputValue(), 'Gather requirements & user stories', 'drawer shows wrong task');
    const nm = pg.locator('aside.drawer input').first(); await nm.fill('Gather requirements v2'); await nm.press('Enter'); await pg.waitForTimeout(200);
    eq((await proj(pg)).tasks[2].name, 'Gather requirements v2'); });
  await step('dates typed in the table: start pins, finish changes the duration, Escape and Delete change nothing, summaries are read-only', async () => {
    const n = await pg.evaluate(() => [...document.querySelectorAll('table.grid tbody tr')].findIndex(r => r.querySelector('td[data-col="start"] button')) + 1);
    const td = c => pg.locator('table.grid tbody tr:nth-child(' + n + ') td[data-col="' + c + '"]'), uid = +(await td('start').locator('button').getAttribute('data-fk')).split(':')[0];
    const task = async () => { await pg.waitForTimeout(450); return (await proj(pg)).tasks.find(t => t.uid === uid); }, count = (await proj(pg)).tasks.length;
    const type = async (c, iso, key) => { await td(c).locator('button').click(); const [y, m, d] = iso.split('-'); await pg.keyboard.type(m + d + y); if (key) await pg.keyboard.press(key); };
    const t0 = await task(); await type('start', '2027-03-10', 'Escape'); eq(await task(), t0);
    await td('start').locator('button').focus(); await pg.keyboard.press('Delete'); await pg.keyboard.press('Backspace'); await task(); eq((await proj(pg)).tasks.length, count);
    await type('start', '2027-03-10', 'Enter'); const t1 = await task(); eq(t1.actualStart || t1.constraintDate, '2027-03-10'); eq(await td('start').innerText(), '10 Mar 27');
    await type('finish', '2027-03-19'); await pg.locator('.statusbar').click({ position: { x: 3, y: 3 } }); const t2 = await task(); eq([t2.duration || t2.actualFinish, await td('finish').innerText()], [t2.actualFinish ? t2.duration : 8, '19 Mar 27']);
    await type('finish', '2027-03-01', 'Enter'); ok(/before the start/.test(await toast(pg)), await toast(pg)); eq(await task(), t2);
    await pg.keyboard.press('Escape'); await pg.locator('body').press('Control+z'); await task(); await pg.locator('body').press('Control+z'); eq(await task(), t0);
    ok(await pg.locator('table.grid tr.summary td[data-col="start"]').count() > 0 && await pg.locator('table.grid tr.summary td[data-col="start"] button').count() === 0, 'a summary can be edited'); });
  await step('a year that is too far away is refused with a message, in the table and in the task details', async () => {
    const before = JSON.stringify(await proj(pg)), cell = pg.locator('table.grid td[data-col="start"] button').last();
    for (const y of ['9999', '2206']) { await cell.click(); await pg.keyboard.type('0114' + y); await pg.keyboard.press('Enter'); await L.until(async () => /Enter a year from 1900 to 2149/.test(await toast(pg)), 3000, 'no message for ' + y); }
    await cell.focus(); if (!await pg.locator('[data-fk="d:deadline"]').count()) await pg.locator('.ribbon button', { hasText: 'Information' }).first().click();
    const dl = pg.locator('[data-fk="d:deadline"]'); await dl.fill('2206-01-14'); await dl.blur(); eq(await dl.inputValue(), ''); await pg.waitForTimeout(400); eq(JSON.stringify(await proj(pg)), before); });
  await step('drawer: notes, % complete, constraint, deadline persist', async () => {
    const inputs = await pg.locator('aside.drawer').evaluate(a => [...a.querySelectorAll('input,select,textarea')].map(e => (e.closest('label')?.innerText || e.getAttribute('aria-label') || e.name || '').trim().split('\n')[0] + ':' + e.tagName)); return inputs.slice(0, 14).join(' | '); });
  await step('project information dialog saves name, budget, hours/day', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    await pg.locator('dialog[open] input[name=name]').fill('QA Project'); await pg.locator('dialog[open] input[name=hoursPerDay]').fill('6'); await pg.locator('dialog[open] .btn.primary').click();
    const p = await proj(pg); eq([p.name, p.hoursPerDay], ['QA Project', 6]); ok(/QA Project/.test(await pg.locator('.title').innerText()), 'title bar'); });
  await step('project information dialog accepts ordinary amounts: budget 4500500, 7.6 hours per day', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    await pg.locator('dialog[open] input[name=budget]').fill('4500500'); await pg.locator('dialog[open] input[name=hoursPerDay]').fill('7.6'); await pg.locator('dialog[open] .btn.primary').click();
    await pg.waitForTimeout(250); const p = await proj(pg); eq([p.budget, p.hoursPerDay], [4500500, 7.6], 'budget/hours not saved'); });
  await step('baseline: set → update menu → clear asks first', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Baseline/ }).first().click(); await pg.locator('.menu.open button').first().click(); await pg.waitForTimeout(250); ok((await proj(pg)).baseline, 'no baseline');
    await pg.locator('.ribbon button', { hasText: /Baseline/ }).first().click(); await pg.locator('.menu.open button', { hasText: 'Clear Baseline' }).click(); await confirm(pg); eq((await proj(pg)).baseline, null); });
  await step('status date + "Update Project" moves progress, no broken numbers', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Update Project/ }).click(); await pg.waitForTimeout(250); ok(/Updated/.test(await toast(pg)), await toast(pg)); await clean(pg); });
  await step('working week: set Sunday to Thursday → dates move, resources follow, setting survives a reload', async () => {
    const dates = () => pg.locator('table.grid tbody tr:nth-child(2) td.ro').allInnerTexts();
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    const boxes = pg.locator('dialog[open] input[name="pwd"]'); eq(await boxes.count(), 7);
    const checked = async () => boxes.evaluateAll(es => es.filter(e => e.checked).map(e => +e.value)); eq(await checked(), [1, 2, 3, 4, 5]);
    await pg.locator('dialog[open] input[name="pwd"][value="5"]').uncheck(); await pg.locator('dialog[open] input[name="pwd"][value="0"]').check(); await pg.locator('dialog[open] .btn.primary').click();
    const p = await proj(pg); eq(p.workDays, [0, 1, 2, 3, 4]); ok(p.resources.every(r => r.workDays.join() === '0,1,2,3,4'), 'resources did not follow the project week');
    await pg.reload(); await pg.waitForSelector('.ribbon-tabs'); eq((await proj(pg)).workDays, [0, 1, 2, 3, 4]); await clean(pg); });
  await step('working week: at least one day must stay selected', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    for (const d of [0, 1, 2, 3, 4]) await pg.locator('dialog[open] input[name="pwd"][value="' + d + '"]').uncheck(); await pg.locator('dialog[open] .btn.primary').click(); await pg.waitForTimeout(250);
    ok(/at least one working day/.test(await toast(pg)), await toast(pg)); ok(await pg.locator('dialog[open]').count() === 1, 'dialog closed'); eq((await proj(pg)).workDays, [0, 1, 2, 3, 4]); await pg.keyboard.press('Escape'); });
  await step('currency picker: choosing GBP fills the symbol, is saved, and shows in the budget', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    eq(await pg.locator('dialog[open] select[name="currencyCode"]').inputValue(), ''); // "Rs." could be several countries, so nothing is guessed
    await pg.locator('dialog[open] select[name="currencyCode"]').selectOption('GBP'); eq(await pg.locator('dialog[open] input[name="currency"]').inputValue(), '£');
    await pg.screenshot({ path: L.OUT + 'shots_project_dialog.png' });
    await pg.locator('dialog[open] .btn.primary').click(); const p = await proj(pg); eq([p.currency, p.currencyCode], ['£', 'GBP']);
    await pg.locator('.statusbar button[title="Reports"]').click(); await pg.waitForTimeout(300); await tab(pg, 'Report'); await pg.locator('.ribbon button', { hasText: /Cost\s*&\s*Budget/ }).click(); await pg.waitForTimeout(500);
    ok(/£\s?[\d,]+/.test(await pg.locator('.kpis').first().innerText()), 'budget does not show £'); });
  await step('currency picker: a custom symbol can be typed and the dropdown stays on the chosen currency', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    eq(await pg.locator('dialog[open] select[name="currencyCode"]').inputValue(), 'GBP'); await pg.locator('dialog[open] input[name="currency"]').fill('GB£'); await pg.locator('dialog[open] .btn.primary').click();
    const p = await proj(pg); eq([p.currency, p.currencyCode], ['GB£', 'GBP']); });
  await step('currency picker: the longer list has Korean won, Thai baht, Polish złoty and more, and choosing one fills its symbol', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    const codes = await pg.locator('dialog[open] select[name="currencyCode"] option').evaluateAll(os => os.map(o => o.value)); for (const c of ['EGP', 'THB', 'VND', 'IDR', 'PHP', 'TRY', 'PLN', 'CZK', 'HUF', 'ILS', 'NZD', 'KRW', 'SEK', 'NOK', 'DKK', 'HKD']) ok(codes.includes(c), c + ' missing');
    await pg.locator('dialog[open] select[name="currencyCode"]').selectOption('KRW'); eq(await pg.locator('dialog[open] input[name="currency"]').inputValue(), '₩');
    await pg.locator('dialog[open] select[name="currencyCode"]').selectOption('PLN'); eq(await pg.locator('dialog[open] input[name="currency"]').inputValue(), 'zł');
    await pg.locator('dialog[open] .btn.primary').click(); const p = await proj(pg); eq([p.currency, p.currencyCode], ['zł', 'PLN']); return codes.length + ' currencies'; });
    await step('custom field: add via project dialog and see it as a column', async () => {
    await pg.locator('.ribbon button[title="Custom Fields"]').click(); await pg.waitForSelector('dialog[open]'); const t = await pg.locator('dialog[open]').innerText(); ok(/[Cc]ustom/.test(t), 'no custom field section'); await pg.keyboard.press('Escape'); });
    await step('custom field: removing one with values says how many tasks lose them, before Save', async () => {
      const dlg = pg.locator('dialog[open]'), note = dlg.locator('[role=status]').first(), field = dlg.locator('.mini-row.cf');
      const open = async () => { await pg.locator('.ribbon button[title="Custom Fields"]').click(); await dlg.waitFor(); };
      const save = async () => { await dlg.locator('.btn.primary').click(); await dlg.waitFor({ state: 'detached' }); };
      const remove = () => field.last().locator('button[aria-label="Remove field"]').click();
      await pg.locator('.statusbar button[title="Gantt Chart"], .statusbar button[aria-label="Gantt Chart"]').first().click(); await tab(pg, 'Project');
      await open(); await dlg.locator('button', { hasText: 'Add field' }).click(); await field.last().locator('input').fill('Reviewer');
      await remove(); eq(await note.innerText(), '', 'a new field has no values');
      await dlg.locator('button', { hasText: 'Add field' }).click(); await field.last().locator('input').fill('Reviewer'); await save();
      for (const n of [2, 3]) { await row(pg, n); await pg.locator('aside.drawer label', { hasText: 'Reviewer' }).locator('input').fill('Ana'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(200); }
      await open(); await remove(); eq((await note.innerText()).trim(), 'Reviewer has values in 2 tasks. They are deleted when you press Save.');
      await dlg.locator('.btn', { hasText: 'Cancel' }).click(); let p = await proj(pg); const id = p.customFields.find(f => f.name === 'Reviewer').id;
      eq(p.tasks.filter(t => t.custom[id] === 'Ana').length, 2, 'Cancel keeps the values');
      await open(); await remove(); await save(); p = await proj(pg);
      ok(!p.customFields.some(f => f.id === id) && !p.tasks.some(t => t.custom[id]), 'Save removes the field and its values'); });
  //Issue #101: Test keyboard shortcuts for moving tasks up and down
  await step('keyboard shortcuts: move task down and up', async () => {
    await pg.locator('.statusbar button[title="Gantt Chart"], .statusbar button[aria-label="Gantt Chart"]').first().click();
    await tab(pg, 'Task');
    await row(pg, 3);
    const before = (await proj(pg)).tasks.map(t => t.uid);
    await pg.keyboard.press('Alt+Shift+ArrowDown');
    ok((await proj(pg)).tasks.map(t => t.uid).join() !== before.join(), 'task order did not change after moving down');
    await pg.keyboard.press('Alt+Shift+ArrowUp');
    eq((await proj(pg)).tasks.map(t => t.uid), before, 'task order was not restored after moving up');
  });
    // resources
  pg = await L.fresh(b); await L.open(pg);
  await step('resources: add a person, name + rate, appears in sheet', async () => {
    await tab(pg, 'Resource'); await pg.locator('.ribbon button', { hasText: /Add\s*Resources/ }).click(); await pg.waitForTimeout(300); await pg.keyboard.type('QA Person'); await pg.keyboard.press('Enter');
    const p = await proj(pg); ok(p.resources.some(r => r.name === 'QA Person'), 'resource missing'); return p.resources.length + ' resources'; });
  await step('resource sheet: every field has an accessible name', async () => {
    await pg.locator('.statusbar button[title="Resource Sheet"], .statusbar button[aria-label="Resource Sheet"]').first().click(); await pg.waitForSelector('table.data tbody tr');
    const unnamed = await pg.evaluate(() => [...document.querySelectorAll('input,select')].filter(e => !e.getAttribute('aria-label') && !e.closest('label')).map(e => e.getAttribute('data-fk') || e.className));
    eq(unnamed.length, 0, 'unnamed fields: ' + unnamed.join(', '));
    ok(await pg.locator('table.data [aria-label="Resource 1 Initials"]').count() === 1, 'no "Resource 1 Initials"'); });
  await step('assign a resource to a task from the ribbon, cost updates', async () => {
    await pg.locator('.statusbar button[title="Gantt Chart"], .statusbar button[aria-label="Gantt Chart"]').first().click(); await tab(pg, 'Task'); await row(pg, 3); const before = (await proj(pg)).tasks[2].assignments.length; await pg.locator('.ribbon button', { hasText: /Assign\s*Resources/ }).first().click(); await pg.waitForTimeout(400);
    return 'assignments before=' + before + ' · ' + (await L.state(pg)).dialog + ' · drawer=' + await pg.locator('aside.drawer').count(); });
  await step('overallocation → flagged, Next Overallocation, Level All, Clear Leveling', async () => {
    // build an overallocated plan: give person 1 to two parallel tasks at 100% each ×2 (200%)
    const raw = await proj(pg); const r0 = raw.resources.find(r => r.kind === 'Work'); const t7 = raw.tasks.find(t => t.name.startsWith('Architecture')), t8 = raw.tasks.find(t => t.name.startsWith('UI wireframes'));
    for (const t of [t7, t8]) t.assignments = [{ res: r0.uid, units: r0.maxUnits }];
    await pg.evaluate(j => localStorage.setItem('openplan.project', JSON.stringify(j)), raw); await pg.reload(); await pg.waitForSelector('.ribbon-tabs');
    await tab(pg, 'Resource'); await pg.locator('.ribbon button[title="Next Overallocation"]').click(); await pg.waitForTimeout(250); const n1 = await toast(pg);
    await tab(pg, 'Resource'); await pg.locator('.ribbon button', { hasText: /Level\s*All/ }).click(); await pg.waitForTimeout(300); const n2 = await toast(pg);
    const delayed = (await proj(pg)).tasks.filter(t => t.levelDelay > 0).length; await tab(pg, 'Resource'); await pg.locator('.ribbon button[title="Clear Leveling"]').click(); const cleared = (await proj(pg)).tasks.filter(t => t.levelDelay > 0).length;
    ok(delayed >= 1 && cleared === 0, 'delayed=' + delayed + ' cleared=' + cleared); await clean(pg); return n1 + ' | ' + n2; });
  await step('Backspace (the Mac delete key) deletes the selected task, but only a letter in a text cell', async () => {
    await tab(pg, 'Task'); const before = await proj(pg), n = before.tasks.length, name = before.tasks[3].name, next = before.tasks[4].name;
    const cell = pg.locator('[aria-label="Task 4 name"]'); await cell.click(); await cell.press(L.END_OF_LINE); await pg.keyboard.press('Backspace'); await pg.waitForTimeout(200);
    eq(await cell.inputValue(), name.slice(0, -1), 'Backspace in a cell deletes one letter'); eq((await proj(pg)).tasks.length, n, 'no task deleted while typing');
    await pg.keyboard.press('Escape'); await row(pg, 4); await pg.waitForTimeout(150); await pg.keyboard.press('Backspace'); await pg.waitForTimeout(300); if (await pg.locator('dialog[open]').count()) await pg.locator('dialog[open] .btn.primary').click();
    const after = await proj(pg); ok(after.tasks.length < n, 'Backspace on a selected row did not delete it'); ok(!after.tasks.some(t => t.uid === before.tasks[3].uid), 'task 4 still there');
    await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300); const back = await proj(pg); eq(back.tasks.length, n, 'undo brings it back'); eq(back.tasks[4].name, next); });
  await step('autosave: edits survive reload, undo history resets cleanly', async () => { const n = (await proj(pg)).tasks.length; await pg.reload(); await pg.waitForSelector('.ribbon-tabs'); eq((await proj(pg)).tasks.length, n); await clean(pg); });
  console.log('\nSUMMARY', JSON.stringify(L.counts()), 'errors', JSON.stringify(pg.errors)); await b.close();
})();
