// Growth-stage logic for a cultivated crop: which real image (packet / plant / harvest) a bed position should
// show on a given date, for a given USDA zone, built on the crop's real sourced planting-window + harvest-month
// data (crops.json). Reuses @avioweave/plants' date/day-of-year machinery (SEASONS/resolveDay/dayOfYear/
// parseDate) rather than reinventing calendar math -- see README "What this reuses from Plants" for why
// plantState() itself (Plants' perennial-wildflower phenology: budding/flowering/fall-color/winter-dormancy
// forms) is NOT reused here: an annual vegetable bed doesn't go through fall color or winter rosettes, forcing
// it through that state machine would produce nonsense stages for a zucchini or a carrot.
import { resolveDay, dayOfYear, parseDate } from '@avioweave/plants';
import { plantingWindows } from './zone.js';

const MONTH_MID_DOY = {
  jan: 15, feb: 45, mar: 74, apr: 105, may: 135, jun: 166,
  jul: 196, aug: 227, sep: 258, oct: 288, nov: 319, dec: 349,
};

/** 'Jul\u2013Oct' / 'Jul-Oct' (garden.json's `harvest` field) -> [startDoy, endDoy], both approximate mid-month. */
export function harvestWindow(crop) {
  const m = /([a-z]{3})[^a-z]+([a-z]{3})/i.exec(crop.harvest || '');
  if (!m) return null;
  const a = MONTH_MID_DOY[m[1].toLowerCase()];
  const b = MONTH_MID_DOY[m[2].toLowerCase()];
  if (a == null || b == null) return null;
  return [a, b];
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const wrap = (d) => ((d - 1) % 365 + 365) % 365 + 1;
// d inside the (possibly year-wrapping) window [a, b] -- same convention as Plants' phenology.js inWin()
const inWin = (d, a, b) => (a <= b ? d >= a && d <= b : d >= a || d <= b);
// fraction of the way through a (possibly year-wrapping) window [a, b] -- same convention as Plants' winT(),
// needed for overwintering crops like garlic (planted fall, harvested the following summer)
const ramp = (d, a, b) => { a = wrap(a); b = wrap(b); const span = ((b - a) % 365 + 365) % 365 || 365; return clamp01((((d - a) % 365 + 365) % 365) / span); };

/**
 * The real growth stage of a crop planted in its spring (or fall) window, for `zone` on `when` (anything
 * @avioweave/plants' resolveDay() accepts: a day-of-year number, a Date, 'YYYY-MM-DD', or a SEASONS key).
 * Returns { stage: 'packet' | 'plant' | 'harvest', grow, season, window, outOfSeason }:
 *   stage       which real image to show (packet/plant/harvest -- crops.json's images.*)
 *   grow        0..1 how far through the planting->harvest arc (only meaningful while stage === 'plant')
 *   season      'spring' | 'fall' | null -- which real planting window this reflects
 *   window      the [startDoy, endDoy] planting window used, or null
 *   outOfSeason true when `when` falls after the harvest window and before the NEXT real planting window for
 *               this zone -- i.e. nothing is actually in the ground; shown as 'packet' (not a fabricated
 *               harvest image) rather than guessing. See README's "crop whose window has passed" note.
 */
export function cropStage(crop, zone, when) {
  const doy = resolveDay(when);
  const hw = harvestWindow(crop);
  const windows = plantingWindows(crop, zone);
  if (!windows.length) return { stage: 'packet', grow: 0, season: null, window: null, outOfSeason: true };

  // pick whichever real window (spring/fall) gives the arc [plantStart, harvestEnd] that `doy` falls inside,
  // or -- when `doy` is in none of them -- the first real window (reported for reference; outOfSeason: true)
  let best = null;
  for (const w of windows) {
    const start = w.start;
    const end = hw ? hw[1] : w.end; // the real harvest-month end anchors the full growing arc when known
    if (inWin(doy, start, end)) { best = { ...w, end }; break; }
    if (!best) best = { ...w, end };
  }
  const { season, start, end } = best;
  const harvestStart = hw ? hw[0] : end;

  if (!inWin(doy, start, end)) {
    return { stage: 'packet', grow: 0, season, window: [start, end], outOfSeason: true };
  }
  if (inWin(doy, harvestStart, end)) {
    return { stage: 'harvest', grow: 1, season, window: [start, end], outOfSeason: false };
  }
  return { stage: 'plant', grow: ramp(doy, start, harvestStart), season, window: [start, end], outOfSeason: false };
}

export { dayOfYear, parseDate };
