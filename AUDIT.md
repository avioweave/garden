# Garden audit · 2027-01-01

## Live baseline

Checked [GitHub Pages](https://avioweave.github.io/garden/) at `7bc5831` in headless
Chromium with WebGL 2. The home page, catalog and planner loaded without JavaScript
or module errors. Chromium logged software-rendering performance warnings about
ReadPixels. The home page linked to a missing `SOURCES.html` (HTTP 404). The link
now opens the catalog’s source list.

The live crop table matched `src/crops.json`. All 40 cards had the expected names,
Latin names, groups, seasons, harvest labels, image paths and planner links. All
240 live images decoded at the declared dimensions. Visual review of the two
sets of packet, plant and harvest images found no obvious swaps or placeholders.
All 240 files have distinct hashes and match their published copies in `docs/`.
No replacement artwork is needed.

## Calendar

- [Warren County’s comprehensive plan, chapter 3](https://www.warrencountyva.gov/DocumentCenter/View/2498/Chapter-3-Natural-Resources)
  identifies 7a as the county reference. [ZIP 22630](https://www.plantmaps.com/22630)
  also includes 6b and 7b. Use the [USDA map](https://planthardiness.ars.usda.gov/)
  for a particular garden.
- Compared all 40 crops × 3 zones × 2 seasons by `guideCrop` against tables 2 and 3
  in [Virginia Cooperative Extension SPES-673](https://www.pubs.ext.vt.edu/content/dam/pubs_ext_vt_edu/426/426-331/SPES-673.pdf).
  All 189 date pairs and 51 omitted plantings matched. The three frost ranges
  matched table 1. No changes to Lewis’s data were required.
- The old stage calculation reused the first harvest for both seasons on 15 crops.
  For example, broccoli appeared to grow in January and missed its October harvest.
  Separate ranges now follow their planting seasons. Only overwintering garlic
  carries into the next year. The stage result returns the planting interval
  instead of extending it to the end of harvest.
- The calendar rejects impossible dates and reversed windows. Leap years retain
  the published month/day boundaries. Today uses local time. See the
  [README](README.md#reading-the-calendar) for the mid-month approximation and
  how overlapping cycles are displayed. Harvest months are estimates from the
  supplied data. The guide’s planting tables do not predict individual maturity.

## Catalog and planner

The catalog count changed while CSS kept filtered cards visible. The planner
showed a badge without dates, positioned the first row on the border and silently
expanded shallow beds. On narrow screens the rows could cover controls. The fixes
make filtering visible, show planting and harvest dates, center rows, preserve
the requested dimensions, warn on overflow and keep the controls accessible.
Cleared or invalid fields revert to their last valid values.

The planner now shares the crop billboard renderer, disposes replaced geometry
and materials, and redraws on scene changes and image loads. The three.js CDN
import map remains in place. Commit `7bc5831` already deleted `renamed-test.js`
and all seven `size-test-*.mjs` files from `1288962` and `485fdac`. No code or
documentation depended on those files when checked.

## Repeatable checks

- `npm test` checks data, asset identity, published copies, placement, date
  boundaries and all 43,800 combinations of crop, zone and calendar day.
- [Run the browser check](README.md#development) to decode both image sets,
  exercise catalog filtering, deep links, row addition and removal, zone and date
  changes, bed dimensions and a phone viewport. It checks WebGL uploads for all
  120 crop/stage textures and fails on console errors, exceptions or failed requests.
