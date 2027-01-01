// A seasonal preview based on outdoor planting dates and approximate harvest months.
// The data has no individual sowing date or days-to-maturity model.
import { gardenDay, plantingWindows } from './zone.js';

const MONTH_MID_DOY = {
  jan: 15, feb: 45, mar: 74, apr: 105, may: 135, jun: 166,
  jul: 196, aug: 227, sep: 258, oct: 288, nov: 319, dec: 349,
};

/** Mid-month estimates. A single range applies to both planting seasons. */
export function harvestWindow(crop, season = 'spring') {
  const ranges = [...(crop.harvest || '').matchAll(/([a-z]{3})\s*[-–—]\s*([a-z]{3})/gi)];
  const m = (season === 'fall' && ranges[1]) || ranges[0];
  if (!m) return null;
  const start = MONTH_MID_DOY[m[1].toLowerCase()];
  const end = MONTH_MID_DOY[m[2].toLowerCase()];
  return start && end ? [start, end] : null;
}

/**
 * Return the estimated stage and its actual planting window (inclusive day numbers).
 * Outside a growing cycle, report the next planting window for reference.
 */
export function cropStage(crop, zone, when) {
  const doy = gardenDay(when);
  const windows = plantingWindows(crop, zone);
  // Prefer the later planting when the two cycles overlap (e.g. July carrots).
  for (const { season, start, end } of windows.slice().reverse()) {
    const harvest = harvestWindow(crop, season);
    const nextYear = crop.season === 'Overwintering';
    const day = nextYear && doy < start ? doy + 365 : doy;
    const offset = nextYear ? 365 : 0;
    const harvestStart = harvest ? harvest[0] + offset : Infinity;
    const lastDay = harvest ? Math.max(end, harvest[1] + offset) : end;
    if (day < start || day > lastDay) continue;

    const ready = day >= harvestStart;
    const grow = ready ? 1 : (day - start) / (harvestStart - start);
    return { stage: ready ? 'harvest' : 'plant', grow, season, window: [start, end], outOfSeason: false };
  }

  const next = windows.find(w => w.start > doy) ?? windows[0];
  return {
    stage: 'packet', grow: 0, season: next?.season ?? null,
    window: next ? [next.start, next.end] : null, outOfSeason: true,
  };
}

export { dayOfYear, parseDate } from '@avioweave/plants';
