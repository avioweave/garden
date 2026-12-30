// Growth-stage-timeline correctness using @avioweave/plants' real phenology/date machinery, and zone/planting-
// window lookups matching the real sourced garden.json windows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayOfYear, parseDate, resolveDay, SEASONS } from '@avioweave/plants';
import { getCrop } from '../src/crops.js';
import { plantingWindow, plantingWindows, inPlantingWindow, mmddToDoy } from '../src/zone.js';
import { cropStage, harvestWindow } from '../src/stage.js';

test('mmddToDoy matches @avioweave/plants own dayOfYear/parseDate for the real MM-DD windows', () => {
  assert.equal(mmddToDoy('01-01'), 1);
  assert.equal(mmddToDoy('04-20'), dayOfYear(parseDate('2001-04-20')));
  assert.equal(mmddToDoy('12-31'), 365);
});

test('tomato: real 7a spring window (04-20 to 06-20) matches garden.json verbatim', () => {
  const tomato = getCrop('tomato');
  const w = plantingWindow(tomato, '7a', 'spring');
  assert.deepEqual(w, [mmddToDoy('04-20'), mmddToDoy('06-20')]);
  assert.equal(inPlantingWindow(tomato, '7a', mmddToDoy('05-15')), true);
  assert.equal(inPlantingWindow(tomato, '7a', mmddToDoy('01-15')), false);
});

test('garlic: no spring window (null in the real data), only a real fall window', () => {
  const garlic = getCrop('garlic');
  assert.equal(plantingWindow(garlic, '7a', 'spring'), null);
  const windows = plantingWindows(garlic, '7a');
  assert.equal(windows.length, 1);
  assert.equal(windows[0].season, 'fall');
});

test('harvestWindow parses the real "Mon\u2013Mon" harvest field', () => {
  const tomato = getCrop('tomato');
  assert.deepEqual(harvestWindow(tomato), [196, 288]); // Jul (mid) .. Oct (mid)
});

test('cropStage: packet before planting, plant while growing, harvest once in the sourced harvest range', () => {
  const tomato = getCrop('tomato');
  assert.equal(cropStage(tomato, '7a', '2026-03-01').stage, 'packet');
  const mid = cropStage(tomato, '7a', '2026-05-15');
  assert.equal(mid.stage, 'plant');
  assert.ok(mid.grow > 0 && mid.grow < 1);
  assert.equal(cropStage(tomato, '7a', '2026-08-01').stage, 'harvest');
  assert.equal(cropStage(tomato, '7a', '2026-12-25').stage, 'packet');
});

test('cropStage: growth fraction increases monotonically through the real planting window', () => {
  const carrot = getCrop('carrot');
  const days = ['2026-04-01', '2026-04-15', '2026-05-01'];
  const grows = days.map((d) => cropStage(carrot, '7a', d).grow);
  for (let i = 1; i < grows.length; i++) assert.ok(grows[i] >= grows[i - 1], `grow should not decrease: ${grows}`);
});

test('cropStage: an overwintering crop (garlic) spans the new year without resetting to 0 at Jan 1', () => {
  const garlic = getCrop('garlic');
  const novStage = cropStage(garlic, '7a', '2026-11-15');
  const janStage = cropStage(garlic, '7a', '2027-01-15');
  assert.equal(novStage.stage, 'plant');
  assert.equal(janStage.stage, 'plant');
  assert.ok(janStage.grow > novStage.grow, 'growth should keep advancing across the Jan 1 boundary');
});

test('cropStage reuses @avioweave/plants SEASONS/resolveDay inputs directly (season key, Date, day number)', () => {
  const tomato = getCrop('tomato');
  const byKey = cropStage(tomato, '7a', 'summer');
  const bySeasonDoy = SEASONS.find((s) => s.key === 'summer').doy;
  const byNumber = cropStage(tomato, '7a', bySeasonDoy);
  assert.deepEqual(byKey, byNumber);
  const byDate = cropStage(tomato, '7a', new Date(2026, 6, 9)); // Jul 9, same doy as summer season key
  assert.equal(resolveDay(new Date(2026, 6, 9)), bySeasonDoy);
  assert.deepEqual(byDate, byKey);
});

test('every crop/zone combination produces a valid, non-throwing stage for a full year of days', async () => {
  const { CROPS, ZONES } = await import('../src/crops.js');
  for (const c of CROPS) {
    for (const z of ZONES) {
      for (let doy = 1; doy <= 365; doy += 11) {
        const st = cropStage(c, z, doy);
        assert.ok(['packet', 'plant', 'harvest'].includes(st.stage), `${c.id}/${z}/day${doy}: bad stage ${st.stage}`);
        assert.ok(st.grow >= 0 && st.grow <= 1, `${c.id}/${z}/day${doy}: grow out of range ${st.grow}`);
      }
    }
  }
});
