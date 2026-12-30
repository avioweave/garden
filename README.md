<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" alt="AvioWeave"></a>

# AvioWeave Garden

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Cultivated, deliberately planted plants for three.js: ornamentals and food crops set out by a person in beds,
rows and borders — roses, hostas, tulips, tomatoes and vegetable rows, cultivars bred for color and yield rather
than the wild native species [AvioWeave Plants](https://github.com/avioweave/plants) scatters by habitat.

AvioWeave Garden. Part of the AvioWeave family of browser-based flight simulator projects. AvioWeave is a
collection of open-source libraries that connects physical flight simulator hardware to web browsers, enabling
cross-platform cockpit integration without manufacturer-specific desktop software. This library is what a
person plants on purpose: beds, borders, rows and the structures around them.

**All AvioWeave libraries:** https://github.com/avioweave (site: https://avioweave.github.io/)

## Vision

### Why a new repo instead of extending AvioWeave Plants

AvioWeave Plants already has a `garden` *habitat* tag — but it names something different from what this repo is
for. Reading `scatterPlants`/`communityWeights` in that repo: its `garden` habitat currently lists 7 **native**
pollinator species (black-eyed Susan, purple coneflower, butterfly weed, wild bergamot, blanket flower,
lanceleaf coreopsis, muhly grass) — the straightforward reading is "plants that commonly turn up in or near a
garden plot," still scattered by Plants' habitat-weighted random placement, same as a meadow or roadside. That's
a fundamentally different thing from cultivated ornamentals and food crops:

| | AvioWeave Plants | AvioWeave Garden (this repo) |
| --- | --- | --- |
| **Placement** | Scattered by habitat-weighted random placement on a world-anchored grid (`scatterPlants`): no person decided where any individual plant goes | Deliberately planted by a person: beds, rows, borders, planters — an explicit layout, not a probability field |
| **Species** | Curated to 41 species native (or long-naturalized) to Virginia / the Mid-Atlantic / the Southeast, each with real USDA zone, native-status and invasive-rank sourcing | Cultivated ornamentals and food crops: often non-native exotics and bred cultivars (hybrid tea roses, hosta cultivars, tulip varieties, tomato/pepper varieties) — a completely different sourcing problem (cultivar names and bloom/harvest data, not USDA PLANTS native-range data) |
| **What's around them** | Nothing structural — plants stand directly on habitat ground | Needs adjacent structures Plants has no reason to model: raised/planter beds, trellises, garden fencing, mulch, stepping-stone paths |
| **The question "where does it go"** | Answered by a habitat community + random scatter | Answered by a bed/row layout tool — a different kind of function entirely, not a tunable parameter on `scatterPlants` |

None of that is a style preference — it's that `scatterPlants`'s whole contract (world-anchored cells, a
habitat's species community, independent random placement, zone-filtered natives) doesn't fit a planted bed, and
forcing cultivated ornamentals into Plants' `species.json` would blur its actual, sourced scope (USDA PLANTS /
NC State Extension Toolbox / Lady Bird Johnson Wildflower Center citations, native-status and VA invasive-rank
flags) with an unrelated, unsourced category of garden-center cultivars.

### What this repo builds on

Depends on [AvioWeave Plants](https://github.com/avioweave/plants) (a real `dependencies` entry, not just an
aspiration) for the date/zone/seed machinery that genuinely transfers: `SEASONS`/`resolveDay`/`dayOfYear`/
`parseDate` for calendar math, `climateShift`/`zoneValue`/`zoneName` for USDA-zone shifts, and
`seedFromLocation`/`mulberry32`/`hash32` for deterministic per-plant placement jitter. **Not** reused:
`plantState` itself. That function's phenology model (budding, flowering, fall color, seed release, winter
dormancy forms) is built for perennial wildflowers going through a full year outdoors — an annual vegetable bed
doesn't have a "fall color" or "winter rosette" phase, so forcing tomatoes or carrots through it would produce
nonsense. Garden has its own `cropStage()` (`src/stage.js`) for the real packet &rarr; plant &rarr; harvest arc,
built from the real sourced planting-window and harvest-month data, but it reuses Plants' date/zone/seed
primitives rather than reinventing calendar math. What's new here: a bed/row layout system (`src/layout.js`)
using each crop's real in-row/between-row spacing, and a species table of cultivated food crops sourced to
University Extension and USDA data (not USDA PLANTS native-range data).

### Open questions (resolved)

The blocker noted below in an earlier version of this README was stale: @avioweave/plants' `src/index.js`
already exports everything this repo needs (confirmed directly against its source, not assumed) — **this repo
was never actually blocked.** Scope is food crops for now (40 real Warren County, Virginia vegetable crops);
ornamentals (roses, hostas, tulips) are a separate, not-yet-sourced species table for later. Bed/row layout is
hand-authored (a scene author or the demo UI places beds explicitly), not itself seed-generated, matching "a
person planted this" being the whole point.

## Crop data

`src/crops.json` is Lewis's real University Extension / USDA-sourced vegetable crop data for Warren County,
Virginia (USDA zones 6b/7a/7b): 40 crops, each with real spring/fall planting-date windows per zone, real
in-row/between-row spacing, succession-planting flags, pest-scouting lists, growing tips, companion-planting
ideas and a packet/plant/harvest cutout image at 512px and 768px (`assets/garden/<crop>/`). Sources (see
`crops.json`'s own `sources` array for the full list with URLs):

- Virginia Cooperative Extension &bull; SPES-673 (planting windows, frost dates, spacing)
- USDA &bull; Plant Hardiness Zone Map
- Virginia Cooperative Extension &bull; home vegetable pest guide, container vegetable gardening
- University of Maryland Extension &bull; succession planning/garden layout, garlic

## Demo

- **[Seed catalog](https://avioweave.github.io/garden/catalog/)** &mdash; all 40 crops with their real packet,
  plant and harvest artwork; click a card to open it in the bed planner.
- **[Garden bed planner](https://avioweave.github.io/garden/planner/)** &mdash; pick a USDA zone and a date,
  lay out a bed with real crops, and see them rendered at their real growth stage for that day (packet before
  the planting window, growing through it, harvest-ready once the real sourced harvest month range begins). A
  crop whose planting window has already passed for the chosen date is shown back at `packet` stage labeled
  "out of season" rather than guessing at a fabricated growth state.

## Status

Real: 40-crop data, bed/row layout and growth-stage logic (`src/`), a live two-view demo (`docs/`), and tests
covering crop-data schema/image presence, spacing math, growth-stage timelines and zone/planting-window lookups.
Depends on `@avioweave/plants` (a real dependency) for its date/zone/seed engine.
