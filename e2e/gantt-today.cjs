// The sample plan starts in January 2026. Use a fixed local day in each case.
const L = require('./lib.cjs'); const { step, eq, ok, until } = L;
(async () => {
  const b = await L.launch();
  const pg = await L.fresh(b, { timezoneId: 'UTC', viewport: { width: 1440, height: 840 } });
  const chart = pg.locator('.chart-pane');
  const today = pg.getByRole('button', { name: 'Today', exact: true });
  const offset = (pane = chart) => pane.evaluate(el => el.querySelector('line.today').getBoundingClientRect().left - el.getBoundingClientRect().left);
  const taskBounds = () => chart.evaluate(el => {
    const bars = [...el.querySelectorAll('.gbar .bar, .gbar .sum, .gbar .ms')].map(e => e.getBoundingClientRect());
    const x = el.getBoundingClientRect().left;
    return { start: Math.min(...bars.map(r => r.left)) - x, end: Math.max(...bars.map(r => r.right)) - x, width: el.clientWidth };
  });

  await pg.clock.setFixedTime(new Date('2026-01-19T12:00:00Z'));
  await L.open(pg);
  await step('Today brings the line into view without changing the selected task', async () => {
    await L.row(pg, 2);
    const selection = pg.locator('table.grid tbody tr.sel td.id');
    const id = await selection.innerText();
    await chart.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    ok(await offset() < 0, 'the line should start off screen');
    await today.click();
    await until(async () => Math.abs(await offset() - 60) <= 1);
    eq(await selection.innerText(), id);
  });

  await step('Today refreshes the date line if the plan was left open overnight', async () => {
    const line = chart.locator('line.today');
    const yesterday = await line.getAttribute('x1');
    await pg.clock.setFixedTime(new Date('2026-01-20T12:00:00Z'));
    await today.click();
    await until(async () => await line.getAttribute('x1') !== yesterday && Math.abs(await offset() - 60) <= 1);
  });

  await step('from Reports, Today reopens a hidden chart alongside the task table', async () => {
    await chart.evaluate(el => { el.scrollLeft = 0; });
    await pg.getByRole('button', { name: 'Hide the chart', exact: true }).click();
    await chart.waitFor({ state: 'hidden' });
    await pg.locator('.statusbar button[title="Reports"]').click();
    await L.tab(pg, 'Task');
    await today.click();
    await until(async () => Math.abs(await offset() - 60) <= 1);
    ok(await pg.locator('.grid-pane').isVisible(), 'the table should still be visible');
  });

  await step('on a phone, Today switches from the table to the chart', async () => {
    const phone = await L.fresh(b, { timezoneId: 'UTC', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await phone.clock.setFixedTime(new Date('2026-01-19T12:00:00Z'));
    await L.open(phone);
    const pane = phone.locator('.chart-pane');
    ok(await pane.isHidden(), 'the phone should start on the table');
    await L.tab(phone, 'Task');
    await phone.getByRole('button', { name: 'Today', exact: true }).tap();
    await until(async () => await pane.isVisible() && Math.abs(await offset(pane) - 60) <= 1);
    eq(phone.errors, []);
  });

  await step('Today stays visible even in a very narrow split', async () => {
    if (await pg.locator('aside.drawer.open').count()) await pg.getByRole('button', { name: 'Information', exact: true }).click();
    await pg.setViewportSize({ width: 667, height: 840 });
    await chart.evaluate(el => { el.scrollLeft = 0; });
    await today.click();
    await until(async () => {
      const x = await offset();
      return x >= 0 && x < await chart.evaluate(el => el.clientWidth);
    });
  });

  await step('before the plan, Today shows the start and explains why', async () => {
    await pg.setViewportSize({ width: 1050, height: 840 });
    await pg.getByRole('slider', { name: 'Timescale zoom' }).fill('0');
    await pg.clock.setFixedTime(new Date('2025-12-01T12:00:00Z'));
    await chart.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    await today.click();
    await until(async () => (await L.toast(pg)).includes('before the project'));
    const { start, width } = await taskBounds();
    ok(start >= 0 && start < width, 'the first task should be in view');
  });

  await step('after the plan, Today shows the end and explains why', async () => {
    await pg.clock.setFixedTime(new Date('2028-01-01T12:00:00Z'));
    await today.click();
    await until(async () => (await L.toast(pg)).includes('after the project'));
    const { end, width } = await taskBounds();
    ok(end > 0 && end <= width, 'the last task should be in view, not just the empty days after it');
    eq(pg.errors, []);
  });

  console.log('\nSUMMARY', JSON.stringify(L.counts())); await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
