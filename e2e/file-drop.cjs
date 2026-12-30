// End-to-end test: a project file opens when it is dropped on the planner.
const L = require('./lib.cjs'); const { step, eq, ok, proj, toast, tab, clean } = L;
const XML = '<?xml version="1.0"?><Project xmlns="http://schemas.microsoft.com/project"><Name>From XML</Name><StartDate>2026-03-02T08:00:00</StartDate><Tasks><Task><UID>1</UID><ID>1</ID><Name>Only task</Name><OutlineLevel>1</OutlineLevel><Start>2026-03-02T08:00:00</Start><Finish>2026-03-03T17:00:00</Finish><Duration>PT16H0M0S</Duration></Task></Tasks></Project>';
(async () => {
  const b = await L.launch(), pg = await L.fresh(b); await L.open(pg);
  // Drags files over an element, as the browser does, and drops them when asked. Says if the page took the event.
  const drag = (files, { on = 'main', drop = true } = {}) => pg.evaluate(async ({ files, on, drop }) => {
    const dt = new DataTransfer(), el = document.querySelector(on);
    files.forEach(([name, text]) => dt.items.add(new File([text], name)));
    const send = type => !el.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
    const taken = [send('dragover')];
    await new Promise(r => setTimeout(r, 100));
    if (drop) taken.push(send('drop'));
    return taken;
  }, { files, on, drop });
  const hint = () => pg.locator('.file-drop').count(), names = async () => (await proj(pg)).tasks.map(t => t.name);
  const sample = await proj(pg), plan = JSON.stringify({ ...sample, name: 'Dropped plan', tasks: sample.tasks.slice(0, 1) });
  const restore = async () => { await pg.locator('.rtab.file').click(); await pg.locator('.bs-item', { hasText: 'Open' }).click(); await pg.locator('.bs-tile', { hasText: 'Restore Previous' }).click(); await pg.waitForTimeout(400); };
  await step('a border shows while a file is over the window, and goes away when it leaves', async () => {
    eq(await drag([['a.openplan', plan]], { drop: false }), [true]); eq(await hint(), 1, 'border'); await pg.screenshot({ path: L.OUT + 'shots_file_drop.png' });
    await pg.evaluate(() => document.body.dispatchEvent(new DragEvent('dragleave', { bubbles: true }))); await pg.waitForTimeout(100); eq(await hint(), 0, 'border'); });
  await step('a dropped project opens, and Restore Previous brings the plan back', async () => {
    eq(await drag([['a.openplan', plan]]), [true, true]); await L.until(async () => /Opened a\.openplan/.test(await toast(pg)), 3000, 'no message');
    await pg.waitForTimeout(400); eq((await proj(pg)).name, 'Dropped plan'); eq(await hint(), 0, 'border'); await restore(); eq((await proj(pg)).tasks.length, 22); });
  await step('a Microsoft Project XML file opens too', async () => {
    await drag([['b.xml', XML]]); await L.until(async () => /Imported b\.xml: 1 tasks/.test(await toast(pg)), 3000, 'no message'); await pg.waitForTimeout(400); eq(await names(), ['Only task']); await restore(); });
  for (const [what, files, re] of [
    ['a picture', [['photo.png', '\x89PNG']], /Could not open photo\.png\. Drop an OpenPlan project/],
    ['a file that is not a project', [['bad.json', '{"hello":1}']], /Not an OpenPlan project/],
    ['two files', [['a.openplan', plan], ['b.openplan', plan]], /one file at a time/]])
    await step(what + ' gives a clear message, and the plan stays', async () => {
      await drag(files); await L.until(async () => re.test(await toast(pg)), 3000, 'no message'); await pg.waitForTimeout(400); eq((await proj(pg)).tasks.length, 22); return toast(pg); });
  await step('with File open, a dropped project closes the File page', async () => {
    await pg.locator('.rtab.file').click(); await drag([['a.openplan', plan]], { on: '.backstage' }); await pg.waitForTimeout(500);
    eq(await pg.locator('.backstage:not([hidden])').count(), 0, 'File pages'); eq((await proj(pg)).name, 'Dropped plan'); await restore(); });
  await step('with a dialog open, nothing is opened and the browser does not take the file', async () => {
    await tab(pg, 'Project'); await pg.locator('.ribbon button', { hasText: /Project\s*Information/ }).click(); await pg.waitForSelector('dialog[open]');
    eq(await drag([['a.openplan', plan]], { on: 'dialog[open]' }), [true, true]); await pg.waitForTimeout(500);
    eq([await hint(), await pg.locator('dialog[open]').count(), (await proj(pg)).tasks.length], [0, 1, 22]); await pg.keyboard.press('Escape'); });
  await step('Task Board: a card can still be moved, and a file opens without marking a column', async () => {
    await tab(pg, 'View'); await pg.locator('.ribbon button', { hasText: /Task\s*Board/ }).click(); await pg.waitForSelector('.board-card');
    const col = i => pg.locator('.board-col').nth(i), count = i => col(i).locator('.board-card').count(), done = await pg.locator('.board-col').count() - 1;
    const from = await count(0) ? 0 : 1, n = await count(done);
    await col(from).locator('.board-card').first().dragTo(col(done)); await pg.waitForTimeout(400); eq(await count(done), n + 1, 'cards in the last column'); eq(await hint(), 0, 'border');
    await drag([['a.openplan', plan]], { on: '.board-col', drop: false }); eq([await pg.locator('.board-col.over').count(), await hint()], [0, 1]);
    await drag([['a.openplan', plan]], { on: '.board-col' }); await pg.waitForTimeout(500); eq((await proj(pg)).name, 'Dropped plan'); await clean(pg); });
  await step('dark mode', async () => { await pg.locator('button[aria-label="Toggle dark mode"]').click(); await pg.waitForTimeout(500); await drag([['a.openplan', plan]], { drop: false }); await pg.screenshot({ path: L.OUT + 'shots_file_drop_dark.png' }); });
  await step('no errors', async () => eq(pg.errors, []));
  console.log('SUMMARY ' + JSON.stringify(L.counts()));
  await b.close();
  process.exit(L.counts().fail ? 1 : 0);
})();
