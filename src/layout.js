// Bed/row layout: place a cultivated crop selection into an actual garden bed using its real in-row /
// between-row spacing (spacing.js, sourced from crops.json). Unlike @avioweave/plants' scatterPlants()
// (world-anchored random placement from a habitat's species weights), this is deliberate: a bed outline plus an
// explicit crop-per-row list, rows laid out front-to-back at the crop's real between-row spacing and plants
// spaced along each row at its real in-row spacing. Pure (no three.js).
import { seedFromLocation, mulberry32, hash32 } from '@avioweave/plants';
import { spacingFor } from './spacing.js';

/**
 * Lay real crops into a rectangular bed.
 *  bed: { width, depth, x = 0, z = 0 } meters -- width runs along a row (x), depth across rows (z)
 *  rows: [{ crop, zone }, ...] one entry per row, in planting order front (z=0) to back
 *  opts: { jitter = 0.15 } -- jitter is a fraction of in-row spacing (position noise only, never
 *        placement decisions -- same "structure decides position, jitter never reorders" rule Plants follows)
 * Returns { rows: [{ crop, z, spacingM, plants: [{ x, z, u }] }], depth } where `u` is a per-plant random in
 * [0, 1) from @avioweave/plants' own seedFromLocation()+mulberry32() (so revisits place identically).
 */
export function layoutBed(bed, rows, opts = {}) {
  const jitter = opts.jitter ?? 0.15;
  const x0 = bed.x ?? 0, z0 = bed.z ?? 0;
  let depth = 0;
  const out = [];
  for (let r = 0; r < rows.length; r++) {
    const { crop, zone } = rows[r];
    const sp = spacingFor(crop);
    const rowSpacing = sp.betweenRows.mid;
    const inRow = sp.inRow.mid;
    const count = Math.max(1, Math.floor(bed.width / inRow));
    // Each crop gets its own strip. Jitter around its center, never the bed edge.
    const z = z0 + depth + rowSpacing / 2;
    const plants = [];
    for (let i = 0; i < count; i++) {
      const px = x0 + bed.width / 2 + (i - (count - 1) / 2) * inRow;
      const seed = seedFromLocation({ x: px, y: z }, crop.id, r);
      const rng = mulberry32(seed);
      const u = rng();
      const jx = (rng() - 0.5) * 2 * jitter * Math.min(inRow, bed.width);
      const jz = (rng() - 0.5) * 2 * jitter * rowSpacing;
      plants.push({ x: px + jx, z: z + jz, u, seed });
    }
    out.push({ crop, zone, row: r, z, spacingM: { inRow, betweenRows: rowSpacing }, plants });
    depth += rowSpacing;
  }
  return { rows: out, depth, seedBase: hash32(x0 * 100 | 0, z0 * 100 | 0, 3) };
}

/** Which rows actually fit a bed's depth (so a planner can warn before overflowing the bed). */
export function fitsBed(bed, rows) {
  const layout = layoutBed(bed, rows);
  return layout.depth <= bed.depth;
}
