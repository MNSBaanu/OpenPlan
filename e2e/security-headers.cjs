// End-to-end test: drives the built app in a real browser with the Vercel security headers applied.
const L = require('./lib.cjs'); const { step, eq, ok } = L;
const http = require('http'), fs = require('fs'), path = require('path');

const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
const security = config.headers.find(group => group.source === '/(.*)').headers;
const skip = new Set(['connection', 'content-encoding', 'content-length', 'transfer-encoding']);

function serveWithHeaders(port) {
  const server = http.createServer(async (req, res) => {
    try {
      const upstream = await fetch('http://localhost:4173' + req.url, { headers: { accept: req.headers.accept || '*/*' } });
      const headers = {};
      upstream.headers.forEach((value, key) => { if (!skip.has(key)) headers[key] = value; });
      for (const h of security) headers[h.key.toLowerCase()] = h.value;
      res.writeHead(upstream.status, headers);
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (e) {
      res.writeHead(502); res.end(String(e));
    }
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve(server)));
}

(async () => {
  const server = await serveWithHeaders(4174);
  const origin = 'http://localhost:4174';
  const b = await L.launch(); const pg = await L.fresh(b); const violations = [];
  pg.on('console', m => { if (/Content Security Policy|CSP/i.test(m.text())) violations.push(m.text().slice(0, 240)); });
  try {
    await step('security headers: landing page loads under the Vercel CSP without violations', async () => {
      await pg.goto(origin + '/'); await pg.waitForSelector('.landing'); await pg.waitForTimeout(500);
      ok(await pg.locator('.landing').isVisible(), 'landing page did not render');
      eq(violations, []);
    });
    await step('security headers: app and generated SVG charts load without CSP violations', async () => {
      await pg.goto(origin + '/?app#app'); await pg.waitForSelector('.ribbon-tabs'); await pg.waitForSelector('.view svg'); await pg.waitForTimeout(500);
      const before = await pg.evaluate(() => ({ svg: document.querySelectorAll('.view svg').length, width: getComputedStyle(document.querySelector('.grid-pane')).width }));
      ok(before.svg > 0 && parseFloat(before.width) > 100, 'app shell or Gantt chart did not render: ' + JSON.stringify(before));
      await pg.locator('.statusbar button[title="Network Diagram"], .statusbar button[aria-label="Network Diagram"]').first().click(); await pg.waitForTimeout(500);
      const network = await pg.locator('.view svg').count(); ok(network > 0, 'network diagram did not render');
      eq(violations, []);
    });
  } finally {
    await b.close(); server.close();
  }
  console.log('SUMMARY', JSON.stringify(L.counts()));
})();
