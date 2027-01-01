// End-to-end test: the person details dialog needs at least one working day, its day group is not a label, and rate changes need a real date.
const L = require('./lib.cjs'); const { step, eq, ok, proj, toast, clean } = L;
(async () => {
  const b = await L.launch(); const pg = await L.fresh(b); await L.open(pg);
  await pg.locator('.statusbar button[title="Resource Sheet"], .statusbar button[aria-label="Resource Sheet"]').first().click();
  await pg.waitForSelector('table.data tbody tr');
    const checkResourceButtons = async (row, name) => {
    const details = row.getByRole('button', {
      name: `Details of ${name}`,
      exact: true
    });
    const remove = row.getByRole('button', {
      name: `Delete ${name}`,
      exact: true
    });
    eq(await details.count(), 1, `Incorrect details label for ${name}`);
    eq(await remove.count(), 1, `Incorrect delete label for ${name}`);
  };
    await step('resource buttons include the resource name', async () => {
    const resources = (await proj(pg)).resources;
    const rows = pg.locator('table.data tbody tr');
    ok(resources.some(r => r.name.trim()), 'No named resources found');
    for (const [i, resource] of resources.entries()) {
      const name = resource.name.trim();
      if (!name) continue;
      await checkResourceButtons(rows.nth(i), name);
    }
  });
      await step('unnamed resources use numbered button labels', async () => {
    const row = pg.locator('table.data tbody tr').first();
    const input = row.locator('input').first();
    const originalName = await input.inputValue();
    for (const value of ['', '   ']) {
      try {
        await input.fill(value);
        await input.press('Enter');
        await L.until(async () =>
          (await proj(pg)).resources[0].name.trim() === ''
        );
        await checkResourceButtons(row, 'Resource 1');
      } finally {
        await input.fill(originalName);
        await input.press('Enter');
        await L.until(async () =>
          (await proj(pg)).resources[0].name === originalName
        );
      }
    }
  });
  await pg.locator('button[aria-label^="Details of "]').first().click();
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
  await step('a rate change on a date that does not exist is named and not saved, the others are kept', async () => {
    await pg.locator('button[aria-label^="Details of "]').first().click(); await pg.waitForSelector('dialog[open]');
    await pg.locator('dialog[open] textarea[name=rates]').fill('2026-02-31 45\n2026-03-01 45\n2026-13-01 50');
    await pg.locator('dialog[open] .btn.primary').click();
    const t = await L.until(async () => { const x = await toast(pg); return /rate line/.test(x) && x; }, 6000, 'no message');
    ok(t.includes('2 rate line(s): 2026-02-31 45, 2026-13-01 50'), 'message: ' + t);
    eq((await proj(pg)).resources[0].rates, [{ from: '2026-03-01', rate: 45 }]); return t; });
  await step('computer and phone: a message is in front of the open dialog and covers none of its buttons', async () => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const p = await L.fresh(b, { viewport }); await L.open(p);
      await p.locator('.statusbar button[aria-label="Resource Sheet"], .statusbar button[title="Resource Sheet"]').first().click();
      await p.locator('button[aria-label^="Details of "]').first().click(); await p.waitForSelector('dialog[open]');
      for (const d of await p.locator('dialog[open] input[name=wd]').all()) if (await d.isChecked()) await d.uncheck();
      await p.locator('dialog[open] .btn.primary').click(); await p.waitForSelector('.toast.show'); await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const t = document.querySelector('.toast.show'), a = t.getBoundingClientRect(), dlg = document.querySelector('dialog[open]');
        const hit = [...dlg.querySelectorAll('.btn')].filter(e => { const c = e.getBoundingClientRect(); return c.left < a.right && c.right > a.left && c.top < a.bottom && c.bottom > a.top; });
        return { front: document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2) === t, inside: dlg.contains(t), covered: hit.map(e => e.textContent), shown: document.querySelectorAll('.toast.show').length };
      });
      eq(r, { front: true, inside: true, covered: [], shown: 1 }, viewport.width + ' px'); await p.context().close(); } });
  await step('no broken text', async () => clean(pg));
  console.log('SUMMARY ' + JSON.stringify(L.counts()));
  await b.close();
  process.exit(L.counts().fail ? 1 : 0);
})();
