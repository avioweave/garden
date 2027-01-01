// Zone / planting-window lookups against the real sourced garden.json windows (Virginia Cooperative Extension
// SPES-673 etc. -- see crops.json's own "sources"). Pure (no three.js).
import { parseDate, dayOfYear, resolveDay, SEASONS } from '@avioweave/plants';

/** Validate the recurring MM-DD dates before Date can silently roll them into another month. */
export function mmddToDoy(mmdd) {
  const date = parseDate(`2001-${mmdd}`);
  if (!/^\d{2}-\d{2}$/.test(mmdd) || date.getMonth() + 1 !== +mmdd.slice(0, 2) ||
      date.getDate() !== +mmdd.slice(3)) {
    throw new RangeError(`Invalid planting date: ${mmdd}`);
  }
  return dayOfYear(date);
}

/** Map local calendar dates onto the same 365-day scale as the planting table. */
export function gardenDay(when) {
  if (when?.date != null && !Number.isFinite(when.dayOfYear)) return gardenDay(when.date);
  if (typeof when === 'string' && !SEASONS.some(s => s.key === when)) {
    const date = parseDate(when);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(when) || date.getFullYear() !== +when.slice(0, 4) ||
        date.getMonth() + 1 !== +when.slice(5, 7) || date.getDate() !== +when.slice(8)) {
      throw new RangeError(`Invalid calendar date: ${when}`);
    }
    return gardenDay(date);
  }
  if (!(when instanceof Date)) return resolveDay(when);
  if (!Number.isFinite(when.getTime())) throw new RangeError('Invalid calendar date');
  // Treat Feb 29 like Feb 28 and keep March through December on their normal dates.
  const month = when.getMonth();
  return dayOfYear(new Date(2001, month, month === 1 ? Math.min(28, when.getDate()) : when.getDate()));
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
  const [start, end] = w.map(mmddToDoy);
  if (w.length !== 2 || start > end) throw new RangeError(`Invalid ${season} window for ${crop.id}/${zone}`);
  return [start, end];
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

/** Is `when` inside one of a crop's real planting windows for this zone? */
export function inPlantingWindow(crop, zone, when) {
  const doy = gardenDay(when);
  return plantingWindows(crop, zone).some(({ start, end }) => doy >= start && doy <= end);
}
