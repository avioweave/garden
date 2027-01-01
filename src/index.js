// AvioWeave Garden: cultivated food-crop beds/rows for three.js, using calendar and seed utilities from @avioweave/plants.
export const VERSION = '0.1.0';

export { CROP_TABLE, CROPS, CROP_IDS, REGION, ZONES, DEFAULT_ZONE, FROST, NOTES, SOURCES, getCrop } from './crops.js';
export { parseSpacing, spacingFor } from './spacing.js';
export { mmddToDoy, plantingWindow, plantingWindows, inPlantingWindow } from './zone.js';
export { harvestWindow, cropStage } from './stage.js';
export { layoutBed, fitsBed } from './layout.js';

// re-exported from @avioweave/plants so a garden host doesn't need two imports for shared calendar/zone/seed math
export { SEASONS, resolveDay, dayOfYear, parseDate, zoneValue, zoneName, climateShift, seedFromLocation, mulberry32, hash32 } from '@avioweave/plants';
