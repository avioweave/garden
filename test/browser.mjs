// Run against a served docs/ tree or the deployed Pages URL. No network stubs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { CROPS, CROP_TABLE, cropStage } from '../src/index.js';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:8133/');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ timezoneId: 'America/New_York' });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => errors.push(r.failure().errorText + ' ' + r.url()));
  // Track images actually uploaded to WebGL, separately from sidebar thumbnails.
  await page.addInitScript(() => {
    window.uploads = new Set();
    for (const key of ['texImage2D', 'texSubImage2D']) {
      const original = WebGL2RenderingContext.prototype[key];
      WebGL2RenderingContext.prototype[key] = function (...args) {
        const result = original.apply(this, args);
        const image = args.at(-1);
        if (image instanceof HTMLImageElement) window.uploads.add(image.src);
        return result;
      };
    }
  });
  await page.clock.setFixedTime(new Date('2028-04-20T02:00:00Z')); // Apr 19 locally
  await page.goto(base.href);
  await page.locator('a[href$="#sources"]').click();
  await page.waitForSelector('#sources a');
  assert.deepEqual(await page.evaluate(async () => (await fetch('../src/crops.json')).json()), CROP_TABLE);
  const cards = await page.locator('.card').evaluateAll(cards => cards.map(a => ({
    name: a.querySelector('h2').textContent, latin: a.querySelector('.latin').textContent,
    labels: [...a.querySelectorAll('.badge')].map(el => el.textContent),
    href: a.href, images: [...a.querySelectorAll('img')].map(i => i.src),
  })));
  const kinds = ['packet', 'plant', 'harvest'];
  assert.deepEqual(cards, CROPS.map(c => ({
    name: c.name, latin: c.latin, labels: [c.group, c.season, 'Harvest ' + c.harvest],
    href: new URL('planner/index.html#crop=' + c.id, base).href,
    images: kinds.map(k => new URL(c.images[512][k], base).href),
  })));
  const images = CROPS.flatMap(c => Object.values(c.images).flatMap(set =>
    kinds.map(k => [new URL(set[k], base).href, set.width, set.height])));
  await page.evaluate(async queue => {
    while (queue.length) await Promise.all(queue.splice(0, 8).map(async ([src, w, h]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      if (image.naturalWidth !== w || image.naturalHeight !== h) throw Error('Wrong dimensions ' + src);
    }));
  }, images);
  console.log(base.href, cards.length, 'cards,', images.length, 'images decoded');
  await page.fill('#q', 'Solanum lycopersicum');
  assert.equal(await page.locator('.card:visible').count(), 1);
  await page.selectOption('#group', 'Alliums');
  assert.equal(await page.locator('.card:visible').count(), 0);
  await page.selectOption('#group', '');
  await page.locator('.card:visible').click();
  await page.waitForSelector('.row-item');
  assert.equal(await page.isVisible('#nogl'), false);
  assert.equal(await page.inputValue('#zone'), '7a');
  assert.equal(await page.inputValue('#date'), '2028-04-19');
  assert.equal(await page.innerText('.name'), 'Slicing tomato');
  assert.match(await page.innerText('#stats'), /^1 row, 4 plants/);
  assert.match(await page.innerText('.stage'), /out of season/);
  assert.match(await page.innerText('.windows'), /Spring Apr 20–Jun 20 · Fall Jun 20–Aug 1/);
  await page.fill('#date', '2028-04-20');
  assert.equal(await page.innerText('.stage'), 'plant · in window');
  await page.selectOption('#zone', '6b');
  assert.match(await page.innerText('.stage'), /out of season/);
  assert.match(await page.innerText('.windows'), /Spring May 10–Jun 10/);
  await page.selectOption('#zone', '7b');
  assert.match(await page.innerText('.windows'), /Spring Apr 10–Jun 20/);
  await page.selectOption('#zone', '7a');
  await page.setViewportSize({ width: 375, height: 760 });
  const bar = await page.locator('#bar').boundingBox();
  assert.ok((await page.locator('#rowsPanel').boundingBox()).y >= bar.y + bar.height);
  await page.click('#addRow');
  assert.equal(await page.locator('.picker-opt').count(), 40);
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#picker'), false);
  await page.click('#addRow');
  await page.fill('#pickerSearch', 'broccoli');
  await page.click('.picker-opt');
  await page.fill('#date', '2028-10-20');
  const last = page.locator('.row-item').last();
  assert.match(await last.innerText(), /Broccoli/);
  assert.match(await last.innerText(), /Fall Aug 1–Sep 1/);
  assert.equal(await last.locator('.stage').innerText(), 'harvest');
  await page.fill('#date', '');
  await page.locator('#date').blur();
  assert.equal(await page.inputValue('#date'), '2028-10-20');
  await page.click('#today');
  assert.equal(await page.inputValue('#date'), '2028-04-19');
  for (const [field, value, expected] of [
    ['bedDepth', '1', '1'], ['bedWidth', '2', '2'], ['bedWidth', '99', '2'], ['bedDepth', '', '1'],
  ]) {
    await page.fill('#' + field, value);
    await page.locator('#' + field).blur();
    assert.equal(await page.inputValue('#' + field), expected);
  }
  assert.equal(await page.isVisible('#fitWarning'), true);
  assert.match(await page.innerText('#stats'), /2 rows, 6 plants[\s\S]*2.0 × 1.0 m/);
  await last.locator('button').click();
  await last.locator('button').click();
  assert.equal(await page.isVisible('#fitWarning'), false);
  assert.match(await page.innerText('#stats'), /0 rows, 0 plants/);
  await page.click('#addRow');
  await page.fill('#pickerSearch', 'Allium sativum');
  await page.click('.picker-opt');
  assert.equal(await page.innerText('.windows'), 'Plant · Fall Oct 1–Oct 30');
  console.log('Catalog, planner controls and mobile layout passed');

  // Exercise all three textures for each crop in batches sharing a calendar date.
  const batches = new Map();
  for (const crop of CROPS) for (const kind of kinds) {
    let day = 1;
    while (day <= 365 && cropStage(crop, '7a', day).stage !== kind) day++;
    assert.ok(day <= 365, crop.id + '/' + kind);
    if (!batches.has(day)) batches.set(day, []);
    batches.get(day).push({ cropId: crop.id, url: new URL(crop.images[512][kind], base).href });
  }
  for (const [day, rows] of batches) {
    await page.evaluate(({ day, rows }) => {
      window.demo.state.date = new Date(2027, 0, day);
      window.demo.state.rows = rows;
      window.demo.rebuildScene();
    }, { day, rows });
    await page.waitForFunction(rows => rows.every(row => window.uploads.has(row.url)), rows);
  }
  console.log('All 120 crop/stage textures reached WebGL');
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
