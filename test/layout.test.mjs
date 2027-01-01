// Spacing math: real "18-36 in" / "3-4 ft" strings parsed to meters, and bed/row layout using them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSpacing, spacingFor } from '../src/spacing.js';
import { CROPS, getCrop } from '../src/crops.js';
import { layoutBed, fitsBed } from '../src/layout.js';

test('parseSpacing: real inch/foot strings to meters', () => {
  const s = parseSpacing('18-36 in');
  assert.ok(Math.abs(s.min - 0.4572) < 1e-6);
  assert.ok(Math.abs(s.max - 0.9144) < 1e-6);
  const ft = parseSpacing('3-4 ft');
  assert.ok(Math.abs(ft.min - 0.9144) < 1e-6);
  assert.ok(Math.abs(ft.max - 1.2192) < 1e-6);
});

test('every real crop spacing parses without throwing', () => {
  for (const c of CROPS) {
    const sp = spacingFor(c);
    assert.ok(sp.inRow.mid > 0, `${c.id}: non-positive inRow spacing`);
    assert.ok(sp.betweenRows.mid > 0, `${c.id}: non-positive betweenRows spacing`);
  }
});

test('layoutBed: tomato row count matches real spacing for the bed width', () => {
  const tomato = getCrop('tomato');
  const sp = spacingFor(tomato);
  const bed = { width: 3, depth: 10 }; // 3 m wide bed
  const layout = layoutBed(bed, [{ crop: tomato, zone: '7a' }]);
  const expectedCount = Math.floor(bed.width / sp.inRow.mid);
  assert.equal(layout.rows[0].plants.length, expectedCount);
  assert.equal(layout.rows.length, 1);
});

test('layoutBed: each row is centered within its own between-row spacing', () => {
  const carrot = getCrop('carrot');
  const beet = getCrop('beet');
  const bed = { width: 2, depth: 10 };
  const layout = layoutBed(bed, [{ crop: carrot, zone: '7a' }, { crop: beet, zone: '7a' }]);
  assert.equal(layout.rows.length, 2);
  const spCarrot = spacingFor(carrot);
  const spBeet = spacingFor(beet);
  assert.equal(layout.rows[0].z, spCarrot.betweenRows.mid / 2);
  assert.equal(layout.rows[1].z, spCarrot.betweenRows.mid + spBeet.betweenRows.mid / 2);
  assert.equal(layout.depth, spCarrot.betweenRows.mid + spBeet.betweenRows.mid);
});

test('layoutBed: positions stay within the bed width plus jitter, deterministic across calls', () => {
  const tomato = getCrop('tomato');
  const bed = { width: 3, depth: 10 };
  const a = layoutBed(bed, [{ crop: tomato, zone: '7a' }]);
  const b = layoutBed(bed, [{ crop: tomato, zone: '7a' }]);
  assert.deepEqual(a.rows[0].plants, b.rows[0].plants, 'same bed+crop must place identically (seeded, not re-rolled)');
  for (const p of a.rows[0].plants) {
    assert.ok(p.x >= -0.5 && p.x <= bed.width + 0.5, 'plant x should stay roughly inside the bed');
  }
});

test('fitsBed: flags a bed too shallow for the real row spacing of many crops', () => {
  const rows = ['pumpkin', 'watermelon', 'sweet_corn'].map((id) => ({ crop: getCrop(id), zone: '7a' }));
  assert.equal(fitsBed({ width: 4, depth: 1 }, rows), false);
  assert.equal(fitsBed({ width: 4, depth: 20 }, rows), true);
});

test('mixed rows keep every plant center within its own strip, even in narrow beds', () => {
  const bed = { x: 5, z: -2, width: 1, depth: 100 };
  const rows = CROPS.map(crop => ({ crop }));
  const layout = layoutBed(bed, rows);
  let front = bed.z;
  for (const row of layout.rows) {
    const back = front + row.spacingM.betweenRows;
    for (const p of row.plants) {
      assert.ok(p.x >= bed.x && p.x <= bed.x + bed.width, row.crop.id);
      assert.ok(p.z >= front && p.z <= back, row.crop.id);
    }
    front = back;
  }
});
