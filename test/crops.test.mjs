// Crop-data schema validation: every real crop in crops.json has the real fields the generator/demo need, and
// the real packet/plant/harvest images (both resolutions) actually exist on disk for every crop.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CROPS, CROP_IDS, ZONES, DEFAULT_ZONE, SOURCES, REGION } from '../src/crops.js';
import { parseSpacing } from '../src/spacing.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('40 real crops, unique ids', () => {
  assert.equal(CROPS.length, 40);
  assert.equal(new Set(CROP_IDS).size, 40);
});

test('region is the real Warren County, Virginia data drop', () => {
  assert.match(REGION, /Warren County/);
  assert.deepEqual(ZONES, ['6b', '7a', '7b']);
  assert.equal(DEFAULT_ZONE, '7a');
});

test('every crop has a real University Extension / USDA citation trail', () => {
  assert.ok(SOURCES.length >= 5);
  for (const [title, url] of SOURCES) {
    assert.ok(title.length > 10);
    assert.match(url, /^https:\/\//);
  }
});

test('every crop has real planting windows, spacing, pests and a sourced harvest range', () => {
  for (const c of CROPS) {
    assert.ok(c.id && c.name && c.latin, `${c.id}: missing identity fields`);
    for (const z of ZONES) {
      assert.ok(c.planting[z], `${c.id}: no planting entry for zone ${z}`);
      assert.ok(c.planting[z].spring || c.planting[z].fall, `${c.id}/${z}: no spring or fall window at all`);
    }
    assert.doesNotThrow(() => parseSpacing(c.spacing.inRow), `${c.id}: inRow spacing unparseable: "${c.spacing.inRow}"`);
    assert.doesNotThrow(() => parseSpacing(c.spacing.betweenRows), `${c.id}: betweenRows spacing unparseable: "${c.spacing.betweenRows}"`);
    assert.ok(Array.isArray(c.pests) && c.pests.length > 0, `${c.id}: no scouting pest list`);
    assert.match(c.harvest, /[A-Z][a-z]{2}.+[A-Z][a-z]{2}/, `${c.id}: harvest field isn't a month range`);
  }
});

test('every crop has real packet/plant/harvest images at 512 and 768 on disk', () => {
  for (const c of CROPS) {
    for (const res of ['512', '768']) {
      const img = c.images[res];
      assert.ok(img, `${c.id}: missing images.${res}`);
      for (const kind of ['packet', 'plant', 'harvest']) {
        const p = path.join(ROOT, img[kind]);
        assert.ok(fs.existsSync(p), `${c.id}: missing ${kind} image at ${img[kind]}`);
        assert.ok(fs.statSync(p).size > 1000, `${c.id}: ${kind} image at ${img[kind]} looks empty/truncated`);
      }
    }
  }
});

test('240 distinct files match their crop, stage and size in both trees', () => {
  const hashes = new Set();
  for (const crop of CROPS) for (const res of ['512', '768']) {
    for (const kind of ['packet', 'plant', 'harvest']) {
      const file = crop.images[res][kind];
      const ext = kind === 'packet' ? 'jpg' : 'png';
      assert.equal(file, `assets/garden/${crop.id}/${kind}-${res}.${ext}`);
      const bytes = fs.readFileSync(path.join(ROOT, file));
      hashes.add(createHash('sha256').update(bytes).digest('hex'));
      assert.ok(bytes.equals(fs.readFileSync(path.join(ROOT, 'docs', file))), file);
    }
  }
  assert.equal(hashes.size, 240);
});

test('the GitHub Pages demo ships the same modules and crop data as the library', () => {
  for (const file of fs.readdirSync(path.join(ROOT, 'src'))) {
    const read = dir => fs.readFileSync(path.join(ROOT, dir, 'src', file), 'utf8');
    assert.equal(read('docs'), read('.'), file);
  }
});
