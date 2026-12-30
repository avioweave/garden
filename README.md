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

Reuses [AvioWeave Plants](https://github.com/avioweave/plants) as a dependency for the parts that genuinely
transfer: the per-species date/zone/seed growth-stage engine (`plantState`, `phenology`, `climateShift`,
`seedFromLocation`, `mulberry32`/`hash32`, `SEASONS`/`resolveDay`, wind sway) — a tomato plant or a rose bush
still goes through budding, flowering, fruiting and dormancy on a calendar shaped by date and USDA zone, and
there's no reason to reinvent that machinery. What's new here is everything about *placement* and *species
data*: a bed/row/border layout system, planter/raised-bed/trellis/fence/mulch/path geometry, and a species table
of cultivated ornamentals and food crops (a different sourcing problem: cultivar names, days-to-harvest, bloom
color by variety — not USDA native-range data).

### Open questions

- Exact scope: ornamental garden beds only, or also food/vegetable gardens (tomato rows, raised veggie beds)?
  Current lean: both, since the placement and structure problems (beds, rows, supports) are the same either way
  — just different species tables.
- How much of Plants' `species.json` schema to mirror vs. diverge from, given cultivars need different fields
  (variety name, not native-range sourcing).
- Whether bed/row layout should be hand-authored (a scene author places beds explicitly) or itself
  seed-generated (a location seed picks a plausible garden layout) — leaning hand-authored first, since "a
  person planted this" is the whole point, unlike Plants' habitat scatter.

## Status

Repo scaffold only: no generator code yet. Depends on `@avioweave/plants` (peer) once that's published.
