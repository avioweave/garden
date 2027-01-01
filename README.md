<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" alt="AvioWeave"></a>

# AvioWeave Garden

<img src="icon.svg" width="72" height="72" alt="icon" align="right">

Plan a rectangular vegetable bed in three.js with 40 food crops from Lewis’s
`AvioWeave-Garden.zip`. The planner uses outdoor planting dates for Warren County,
Virginia. It starts in **USDA zone 7a** and also supports 6b and 7b. Check your
particular site on the [USDA map](https://planthardiness.ars.usda.gov/).

## Try the demo

1. Search the [seed catalog](https://avioweave.github.io/garden/catalog/) by common or
   Latin name, or filter by group. Click a card to start a bed with that crop.
2. The [bed planner](https://avioweave.github.io/garden/planner/) opens directly with
   slicing tomato and carrot. Choose a zone and date or click **Today** for your local date.
3. Set width and depth in meters. Use **+ Add a row** to search for crops. Click **✕**
   to remove a row. Each row lists the recommended planting windows in the selected
   zone and approximate harvest months. A warning shows the required depth if the
   rows extend beyond the bed.
4. Drag to orbit and scroll to zoom. The scene needs WebGL 2 and loads three.js from
   jsDelivr. Changes last until you reload or leave the page.

## Reading the calendar

**In window** means the date falls within a recommended outdoor planting interval,
including both endpoints. A fall planting can start in summer. An omitted season
means the guide has no recommended planting for that crop and zone.

The image is a seasonal estimate. The planner has no individual sowing date, cultivar
maturity or weather history. The stage counts refer to rows.

- **Packet** appears outside the growing cycle, including gaps between crops.
- **Plant** appears from the start of a planting window until the estimated harvest.
- **Harvest** uses the middle of the listed start and end months as approximate
  boundaries, extending through the last planting date if necessary. It can overlap
  a planting window for another succession. Garlic grows across New Year. The
  asparagus harvest range applies to established plants only.

For crops with two harvest ranges, the later planting uses the second range. Where
cycles overlap the preview follows the later planting. February 29 uses February 28
on the recurring 365-day calendar. Check frost risk and actual maturity before
planting or harvesting.

## Data and implementation

[`src/crops.json`](src/crops.json) includes the source URLs, frost estimates, spacing,
pest examples, growing tips and succession notes. See the
[Virginia Cooperative Extension planting guide](https://www.pubs.ext.vt.edu/content/dam/pubs_ext_vt_edu/426/426-331/SPES-673.pdf)
for planting dates and spacing. Each crop has a packet photo and plant and harvest
cutouts in `assets/garden/<id>/` at 512 × 512 and 768 × 1024. The demo uses the
512-pixel set.

Garden places crops in user-selected rows. [AvioWeave Plants](https://github.com/avioweave/plants)
provides shared date and deterministic placement utilities. Garden looks up planting
windows directly by zone and computes its own vegetable stages in `src/stage.js`.
The layout uses the midpoint of each spacing range and centers each row in its
allocated strip. Ornamentals and multi-bed layouts are outside the current demo.

## Development

Use a modern Node.js release with JSON import attributes (Node 22.12+), Git and
Python 3. Serve the static site over HTTP.

```sh
npm ci
npm test
npx playwright install chromium
python3 -m http.server 8133 --bind 127.0.0.1 --directory docs
```

In another terminal, run `npm run test:browser` against the local server, or
`npm run test:browser -- https://avioweave.github.io/garden/` against Pages.
The browser check downloads both image sizes and requires network access to jsDelivr.

Keep the published copies in `docs/src/` and `docs/assets/` in sync with `src/`
and `assets/`. The tests check these copies. See [AUDIT.md](AUDIT.md) for verification
details and model limits.
