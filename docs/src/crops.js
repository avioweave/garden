// AvioWeave Garden: cultivated vegetable crop data, Warren County, Virginia (USDA zones 6b/7a/7b).
// GENERATED from Lewis's real garden.json drop (University Extension / USDA sourced); do not hand-edit the
// data itself here — edit crops.json and keep this file's shape in sync (mirrors @avioweave/plants' species.js).
import crops from './crops.json' with { type: 'json' };

export const CROP_TABLE = crops;
export const CROPS = crops.crops;
export const CROP_IDS = CROPS.map((c) => c.id);
export const REGION = crops.region;
export const ZONES = crops.zones;
export const DEFAULT_ZONE = crops.defaultZone;
export const FROST = crops.frost;
export const NOTES = crops.notes;
export const SOURCES = crops.sources;

const byId = new Map(CROPS.map((c) => [c.id, c]));

/** Look up a crop entry by id (string key, e.g. 'tomato'). */
export function getCrop(id) {
  return byId.get(id);
}
