// Zone / planting-window lookups against the real sourced garden.json windows (Virginia Cooperative Extension
// SPES-673 etc. -- see crops.json's own "sources"). Pure (no three.js).
import { parseDate, dayOfYear } from '@avioweave/plants';

/** 'MM-DD' (from garden.json) -> day of year, using @avioweave/plants' own date parser (needs a dummy year). */
export function mmddToDoy(mmdd) {
  return dayOfYear(parseDate(`2001-${mmdd}`));
}

/**
 * A crop's real planting window(s) for a zone and season ('spring' | 'fall'), as day-of-year [start, end].
 * Returns null when garden.json has no recommended window for that zone/season/crop (its own "null window"
 * convention -- see crops.json's notes).
 */
export function plantingWindow(crop, zone, season) {
  const z = crop.planting?.[zone];
  const w = z?.[season];
  if (!w) return null;
  return [mmddToDoy(w[0]), mmddToDoy(w[1])];
}

/** Every real planting window for a crop/zone (both spring and fall, skipping nulls). */
export function plantingWindows(crop, zone) {
  const out = [];
  for (const season of ['spring', 'fall']) {
    const w = plantingWindow(crop, zone, season);
    if (w) out.push({ season, start: w[0], end: w[1] });
  }
  return out;
}

/** Is `doy` inside one of a crop's real planting windows for this zone? */
export function inPlantingWindow(crop, zone, doy) {
  return plantingWindows(crop, zone).some(({ start, end }) => doy >= start && doy <= end);
}
