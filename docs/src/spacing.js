// Spacing math: real "18-36 in" / "3-4 ft" strings from garden.json's sourced spacing fields, turned into
// meters for bed/row layout. Pure (no three.js).

const IN_TO_M = 0.0254;
const FT_TO_M = 0.3048;

// normalize en/em dashes to '-'; turn a simple fraction like '3/4' into a decimal so it matches the number regex
function normalize(str) {
  return String(str || '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/(\d+)\/(\d+)/g, (_, a, b) => String(+a / +b));
}

/**
 * A real sourced spacing string -> { min, max, mid, unit } in meters. Handles the plain case ('18-36 in') and
 * the real data's descriptive variants ('Thin to 1.5-2 in', '3/4-1 in', 'Sow 1-2 in apart and thin to 6 in',
 * '0.5-1 in thin to 4 in') by taking the LAST number-or-range + unit in the string -- university extension
 * copy consistently gives the sow density first and the final thinned/mature spacing last.
 */
export function parseSpacing(str) {
  const s = normalize(str);
  const re = /([\d.]+)(?:\s*-\s*([\d.]+))?\s*(in|ft)\b/gi;
  let m, last = null;
  while ((m = re.exec(s))) last = m;
  if (!last) throw new Error(`avioweave-garden: unrecognized spacing "${str}"`);
  const unit = last[3].toLowerCase();
  const k = unit === 'ft' ? FT_TO_M : IN_TO_M;
  const min = +last[1] * k;
  const max = (last[2] != null ? +last[2] : +last[1]) * k;
  return { min, max, mid: (min + max) / 2, unit };
}

/** A crop's real spacing field (inRow/betweenRows), parsed to meters. */
export function spacingFor(crop) {
  return {
    inRow: parseSpacing(crop.spacing.inRow),
    betweenRows: parseSpacing(crop.spacing.betweenRows),
  };
}
