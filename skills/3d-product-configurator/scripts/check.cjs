#!/usr/bin/env node
// Opens the configurator in a real browser and checks it the way a shopper would use it.
//
//   node check.cjs <folder with index.html> [--out <folder for pictures and report>] [--port <number>]
//
// It fails (exit code 1) on: a page error, a file that did not load, a wrong price, a product that is not on
// screen, or a part that does not move in "Take apart". It warns when two choices of one group look the same.
// Then LOOK at the pictures it saves. A script cannot tell you whether the product looks right.
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { console.error('Playwright is not installed. Run:  npm install playwright && npx playwright install chromium'); process.exit(2); }

const args = process.argv.slice(2), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1]; };
const outArg = opt('out'), port = +(opt('port') || 0),   // 0 = any free port
   root = path.resolve(args[0] || '.'), out = path.resolve(outArg || path.join(root, 'check'));
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('No index.html in ' + root); process.exit(2); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p); if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, buf) => { if (e) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(buf); });
});

const fails = [], warns = [], notes = [];
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// how much of the picture is the product, and how different two pictures are (0 to 255)
const cover = p => { let n = 0; for (let i = 3; i < p.data.length; i += 4) if (p.data[i] > 250) n++; return n / (p.w * p.h); };
const differ = (a, b) => { if (a.data.length !== b.data.length) return 255; let n = 0; for (let i = 0; i < a.data.length; i++) n += Math.abs(a.data[i] - b.data[i]); return n / a.data.length; };

(async () => {
  await new Promise(r => server.listen(port, '127.0.0.1', r));
  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) if (/^\d\d-.*\.png$/.test(f) || f === 'report.md') fs.unlinkSync(path.join(out, f));   // last run's pictures
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const open = async (viewport, query = '?calm') => {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    page.on('pageerror', e => fails.push('Page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') fails.push('Console error: ' + m.text()); });
    page.on('requestfailed', r => fails.push('Did not load: ' + r.url() + ' (' + (r.failure() || {}).errorText + ')'));
    page.on('response', r => { if (r.status() >= 400) fails.push('Did not load: ' + r.url() + ' (' + r.status() + ')'); });
    await page.goto(base + query, { waitUntil: 'load' });
    await page.waitForFunction(() => window.configurator && window.configurator.ready, null, { timeout: 90000 });
    return page;
  };
  const shot = async (page, name) => { await page.evaluate(() => configurator.idle()); await page.waitForTimeout(150); await page.screenshot({ path: path.join(out, name + '.png') }); };

  let page;
  try { page = await open({ width: 1440, height: 900 }); }
  catch (e) { fails.push('The page never became ready: ' + e.message.split('\n')[0]); return finish(browser); }

  const { groups, product, spots, parts, triangles, size } = await page.evaluate(() => ({ groups: configurator.groups, product: configurator.product, spots: configurator.spots, parts: configurator.parts(), triangles: configurator.triangles(), size: configurator.size ? configurator.size() : null }));
  const priced = await page.evaluate(() => configurator.priced || 'sum');
  if (priced === 'table') notes.push('Prices come from priceFor() in data.js, one per combination. The checker cannot add those up: check them against the maker by hand.');
  notes.push(`${product.brand || ''} ${product.name || ''}: ${groups.length} groups, ${groups.reduce((n, g) => n + g.choices.length, 0)} choices, ${parts.length} parts, ${triangles.toLocaleString('en-US')} triangles`);
  if (size) notes.push(`Size as drawn: ${size.width} mm wide, ${size.height} mm tall, ${size.depth} mm deep. Compare with the spec sheet.`);

  /* the data itself */
  const ids = new Set();
  for (const g of groups) {
    if (ids.has(g.id)) fails.push(`Two groups share the id "${g.id}"`); ids.add(g.id);
    if (!g.choices || !g.choices.length) { fails.push(`Group "${g.id}" has no choices`); continue; }
    if (g.look && !spots.includes(g.look)) warns.push(`Group "${g.id}" looks at "${g.look}", which is not a camera spot in product.js`);
    const cs = new Set(); for (const c of g.choices) { if (cs.has(c.id)) fails.push(`Group "${g.id}" has two choices with the id "${c.id}"`); cs.add(c.id); if (c.price != null && typeof c.price !== 'number') fails.push(`${g.id}/${c.id}: price is not a number`); if (g.kind === 'colour' && !c.colour && !c.swatch) warns.push(`${g.id}/${c.id}: a colour choice with no colour to show`); }
  }
  if (!spots.includes('whole')) fails.push('product.js has no camera spot called "whole"');
  if (!parts.length) warns.push('No part has userData.part, so "Take apart" and "Play build" do nothing');
  if (triangles > 1500000) warns.push(`${triangles.toLocaleString('en-US')} triangles is heavy for a phone. Aim for under about 500,000`);
  if (product.brand === 'Sample' && product.name === 'Desk Lamp') warns.push('data.js is still the sample lamp');

  /* the first view */
  const p0 = await page.evaluate(() => configurator.pixels()), c0 = cover(p0);
  if (c0 < 0.02) fails.push(`The product fills only ${(c0 * 100).toFixed(1)}% of the first view. It is missing, tiny or off screen (check units are millimetres and y = 0 is the floor)`);
  if (c0 > 0.8) warns.push(`The product fills ${(c0 * 100).toFixed(0)}% of the first view. It may be cut off`);
  await shot(page, '00-first-view');

  /* every choice: the price must add up, and the picture should change */
  for (const g of groups) {
    const seen = [];
    if (g.apart) await page.evaluate(() => configurator.apart(1));   // this group shows inside the product
    for (const c of g.choices) {
      await page.evaluate(([a, b]) => configurator.set(a, b), [g.id, c.id]);
      const { state, total, shown } = await page.evaluate(() => ({ state: configurator.state, total: configurator.total(), shown: document.querySelector('#price').textContent }));
      const picked = groups.map(x => x.choices.find(y => y.id === state[x.id]) || {});
      const unknown = product.base.price === null || picked.some(y => y.price === null);
      const want = picked.reduce((n, y) => n + (y.price || 0), product.base.price || 0);
      if (priced === 'table' || unknown) {
        // a price that is not known must not show a number, and a known one must
        if (priced !== 'table' && total !== null) fails.push(`${g.id}/${c.id}: a choice has no price, but the page shows ${total}`);
        if ((total === null) === /\d/.test(shown)) fails.push(`${g.id}/${c.id}: the page shows "${shown}" but the price is ${total === null ? 'not known' : total}`);
      } else {
        if (Math.abs(total - want) > 0.005) fails.push(`${g.id}/${c.id}: the page says ${total}, the data adds up to ${want}`);
        if (!/\d/.test(shown)) fails.push(`${g.id}/${c.id}: no price on the page`);
      }
      // compare from the whole view and from the close-up this group looks at
      await page.evaluate(() => configurator.look('whole'));
      const px = await page.evaluate(() => configurator.pixels());
      await page.evaluate(n => configurator.look(n), g.look || 'whole');
      const near = await page.evaluate(() => configurator.pixels());
      for (const s of seen) if (differ(px, s.px) < 0.02 && differ(near, s.near) < 0.02) warns.push(`${g.id}: "${c.id}" looks the same as "${s.id}". Is that choice wired to the 3D?`);
      seen.push({ id: c.id, px, near });
      await shot(page, `${String(groups.indexOf(g) + 1).padStart(2, '0')}-${slug(g.id)}-${slug(c.id)}`);
    }
    await page.evaluate(([a, b]) => configurator.set(a, b), [g.id, g.choices[0].id]);
    if (g.apart) await page.evaluate(() => configurator.apart(0));
  }

  /* take apart: every part should move */
  await page.evaluate(() => configurator.look('whole'));
  const still = await page.evaluate(() => configurator.pixels());
  const fixed = parts.filter(p => !p.explode || !p.explode.some(v => v));   // one part may stay put: the others come off it
  if (fixed.length > 1) warns.push(`${fixed.length} parts have no explode direction and stay put in "Take apart": ${fixed.map(p => p.name).join(', ')}. One anchor is normal; more is usually a mistake`);
  await page.evaluate(() => configurator.apart(1));
  const open1 = await page.evaluate(() => configurator.pixels());
  if (parts.length && differ(still, open1) < 0.3) fails.push('"Take apart" barely changes the picture');
  if (cover(open1) < 0.01) fails.push('Taken apart, the product leaves the view');
  await shot(page, '90-taken-apart');
  await page.evaluate(() => configurator.apart(0));

  /* a shared link opens the same build */
  const pick = Object.fromEntries(groups.map(g => [g.id, g.choices[g.choices.length - 1].id]));
  for (const [g, c] of Object.entries(pick)) await page.evaluate(([a, b]) => configurator.set(a, b), [g, c]);
  const link = await page.evaluate(() => location.hash);
  const again = await open({ width: 1440, height: 900 }, '?calm' + link);
  const back = await again.evaluate(() => configurator.state);
  if (JSON.stringify(back) !== JSON.stringify(pick)) fails.push('A shared link did not open the same build: ' + link);
  await shot(again, '91-last-choices-from-link'); await again.close();

  /* flat views, for laying over photos */
  for (const v of ['front', 'side', 'top']) { const f = await open({ width: 1200, height: 900 }, '?calm&view=' + v); await shot(f, '92-flat-' + v); await f.close(); }

  /* a phone */
  const phone = await open({ width: 390, height: 844 });
  const pc = cover(await phone.evaluate(() => configurator.pixels()));
  if (pc < 0.02) fails.push('On a phone the product is missing or tiny');
  const wide = await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); if (wide) warns.push('On a phone the page scrolls sideways');
  await shot(phone, '93-phone'); await phone.addStyleTag({ content: '#sum { position: static !important } #stage { position: relative !important }' }); await phone.screenshot({ path: path.join(out, '94-phone-full-page.png'), fullPage: true }); await phone.close();

  await finish(browser);
})().catch(e => { console.error(e); process.exit(2); });

async function finish(browser) {
  await browser.close(); server.close();
  const uniq = a => [...new Set(a)], F = uniq(fails), Wn = uniq(warns);
  const report = ['# Configurator check', '', ...notes, '', `## ${F.length ? 'FAILED' : 'Passed'}: ${F.length} problem${F.length === 1 ? '' : 's'}, ${Wn.length} warning${Wn.length === 1 ? '' : 's'}`, '',
    ...F.map(x => '- FAIL: ' + x), ...Wn.map(x => '- Warning: ' + x), '', 'Pictures are next to this file. Open them: a script cannot tell you whether the product looks right.', ''].join('\n');
  fs.writeFileSync(path.join(out, 'report.md'), report); console.log(report); console.log('Saved to ' + out);
  process.exit(F.length ? 1 : 0);
}
