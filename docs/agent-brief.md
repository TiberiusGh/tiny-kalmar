# Brief for pocket-kit agents (world v3)

## Round 2 rules (these override anything below)

1. **Only real places.** Every building, landmark and prop group must be based on a real Kalmar or Öland place described in `docs/kalmar-references.md`. Read your entries there, and match the real colours, roof shapes, materials and proportions (exaggerated for low-poly). Don't invent generic filler such as random shops, playgrounds or generic houses. Fill space with the real surroundings of the place instead: for example Malmen's wooden houses, Kvarnholmen's stucco rows, the alvar's stone walls. If you need something the doc lacks, use WebSearch or WebFetch on Wikipedia or OSM, and say what you used in your report.
2. **The tests are the acceptance gate.** Your work is done only when these pass for your pockets:
   ```sh
   POCKET=<id>,<id> npx vitest run tests/assets.test.ts tests/walk.test.ts
   npx vitest run tests/paths.test.ts tests/npcs.test.ts
   ```
   The last two are world-wide: only failures that mention your pocket ids are yours. Each failure prints the pocket id and the pocket-local `[east, north]` point, so go there and fix it.
   - **Content inside the disc:** every structure and tree must stay within `flatRadius + 0.5`. Your `flatRadius` is fixed by the layout solver, so don't change it.
   - **No floating pieces:** every piece must touch the ground, water or another piece (tolerance 0.12).
   - **No pieces inside other solids:** no pole through a roof, no tree in a house, no overlapping buildings.
   - **Trees:** nothing above a tree's crown.
   - **Lanes at the entrances:** each world path arrives at your **entrance points**, given in your task. A lane (`addLane`) must lie under each entrance point.
   - **Walk routes:** add `walkRoutes: UnitPoint[][]` to your kit. Give one route from **every entrance** to the pocket centre and to **every place**, as polylines along your lanes. The walk test drives a real character controller along them, so anything blocking a route fails.
3. **Look at your pocket properly** with `node scripts/pocket-views.mjs <yourChromePort> <pocketId> <scratchpad>/<name>.png`. It writes ONE image with four oblique views (from the south, west, north and east) of the whole pocket, with the HUD hidden. Start Chrome first with `scripts/launch-test-browser.sh <port> &`. Compare the image with the real photos described in `docs/kalmar-references.md` (entries marked [P] are photo-verified).
4. **Spend tokens wisely.** Iterate with the tests, which take seconds. Take **at most 3 screenshots in total**, for a final visual check of colours and composition.
5. **Places:** keep the given place names exactly. NPCs must end up within 1 unit of `place + offset` (see `src/gameplay/content.ts`). Roaming NPCs (`walkLoopRadius`) need an open circle around their spot.

Read `docs/world-v3-plan.md` first. Then work as follows.

**Setup**
- Repo: `/Users/tiberius/Developer/Playground/rea/game`, branch `world-v3`.
- Stack: Vite + TypeScript + three.js tiny-planet game.
- **Do not commit, switch branches or run git commands that change state.** Several agents edit this tree at the same time.
- **Only edit the files your task says you own.** If you need a change in a shared file (`layout.ts`, `pocketKit.ts`, `world.ts`, `terrain.ts`, `furniture.ts`, `decor.ts`, `buildings/houses.ts`, `buildings/primitives.ts`), don't make it. Describe it in your final report.

## How a pocket works

- A **pocket** is a `PocketKit` (`src/kalmar/world/pocketKit.ts`) placed on the globe by latitude and longitude in `src/kalmar/world/layout.ts`.
- `build(parts)` runs inside the pocket's tangent frame. Every `UnitPoint` `[east, north]` you pass to a helper is in **pocket-local units**, and the origin is the pocket centre.
- The planet radius is 25. The character is 1.1 units tall. A comfortable street is 2–3 units wide.
- Everything inside `flatRadius` is flat ground at height 0. Outside it, gentle meadow hills begin, so keep content inside `flatRadius + ~1`.
- Height arguments are relative to the ground (`surfacePoint(point, height)`). The water surface is at height −0.6 (`SEA_LEVEL_HEIGHT` in `furniture.ts`).

**Parts**
- `parts.structure`: solid things. They cast shadows and **collide** with the player.
- `parts.details`: decals, windows, paving and flowers. They do **not** collide.
- `parts.trees`: use `addTree` / `addTrees` from `decor.ts`. Trunks collide.
- `parts.footprints`: circles that keep NPCs out of buildings. Push `buildingFootprints(outline)` for every building.
- `parts.grassRoots`: use `addMeadowGrass(parts, frame, count, seed)`. Keep it to at most ~200 blades per pocket.
- `parts.interiorRoofs`: roofs hidden while the player is inside (the castle hall uses this).

**Water bodies**
- `waterBodies` are chains of circles in pocket-local units: `points` plus `radii`, with `closed` for rings.
- They carve the ground into sea with beaches. Shallows and foam are drawn for you.

**Places**
- `places` are named anchors. Quest NPCs stand at `{ place, offset }`, so keep the place names you are given exactly.
- Keep the spot at and around each place open and walkable, with no building within about 1.5 units.

## Reusable builders

All under `src/kalmar/`. Read their signatures, and copy patterns from the existing kits in `world/pockets/` (`station.ts`, `manor.ts` and `lighthouse.ts` are good examples).

- **`buildings/houses.ts`:** `addHouse(structure, details, outlineRing, style, { hasChimney, hasDoor, roofShape: 'gable' | …, streetFacing })` gives a chunky toon house.
- **`world/houseRows.ts`:**
  - `addHouseRow(parts, { start, headingDegrees, widths, depth, levels, palette: 'pastel' | 'falu' | 'ochre' })` builds a whole terrace.
  - `houseStyle(palette, index, levels)` returns one house style.
- **`buildings/primitives.ts`:**
  - `prism`, `lathe` (round towers and domes), `hippedRoof`, `pyramidRoof`, `flatCap`, `wallBand`;
  - `surfacePoint(point, height)` returns a `Vector3`.
- **`buildings/orientedFrame.ts`:** `rectangleRing(frame)`, `circleRing`, `pointFromFrame`, `subFrame`.
- **`world/decor.ts`:**
  - `frameAt(centre, halfLength, halfWidth, headingDegrees)`;
  - `addPad` and `addDiscPad` for ground decals; use lift `PLAZA_LIFT` or `LAWN_LIFT`;
  - `addBench`, `addLampPost`, `addHedge`, `addFlowerBed`, `addTree(s)`, `addBlossomTree`, `addMeadowGrass`.
- **`world/furniture.ts`** (another agent is upgrading the visuals; the **signatures are fixed**):
  - `addLane(details, points, halfWidth, style)`: cobbled or flagstone streets;
  - `addSquare`, `addFence(points, style)`, `addPlanter`, `addBike`, `addSignpost`, `addFlagPole`, `addMarketStall(frame, awningColor)`;
  - `addCrates`, `addBarrel`, `addBusStop`, `addBoat(point, heading, length, hullColor)`, `addJetty(start, end, halfWidth)`.
- **`world/slantedBox.ts`:** `addSlantedBox` for ramps, decks and stairs (one segment; chain several for curves).
- **`buildings/facade.ts`:** `addWindowRow`, `addDoor`.

## Quality bar: Messenger-style

- **Dense and lived-in.** No empty lawn bigger than about 4×4 units. Mix buildings, small squares, lanes, street furniture, trees, flowers and props.
- **Recognisable but playful.** Exaggerate silhouettes and use chunky shapes. Kalmar pastel stucco and ochre, falu red in the countryside, red-brown roofs.
- **Connected.** Lay a lane (`addLane`) from each **entrance** point you are given to the centre of your pocket. Paths from the rest of the world arrive exactly at those points.
- **Walkable.**
  - Nothing must block the entrances or the places.
  - Steps higher than 0.35 need ramps.
  - Collision is exact triangle geometry, so avoid thin gaps narrower than 0.6 that trap the player.
- **Budget.** A major pocket should stay at or under about 30k triangles, a vignette at or under about 8k. Use few lathe segments (6–10).

## Code style (the user's hard rules)

- **Names:** full descriptive identifiers with no abbreviations (`index`, not `idx`). Tiny lambda parameters may stay short. Function names say what they do or return.
- **Shape:** guard clauses and early returns. No nested ternaries. Each function does one thing.
- **Extraction:** extract rule-like logic into named helpers, even single-use ones. Keep single-use static data inline, as `const` tables at the top of the file, like the existing kits.
- **Comments:** zero, unless a non-obvious *why* needs one (one line at most).
- **Format:** match the existing code: no semicolons, 2-space indent, single quotes.
- **Size:** keep files under about 200 lines; split a big pocket into a folder of files.

## Verification (required before you report)

1. `npx tsc --noEmit`. Errors in files you don't own may come from other agents mid-edit; mention them but don't fix them.
2. A Vite dev server should already be running on http://localhost:5199. If `curl -s localhost:5199` fails, start one with `npx vite --port 5199 --strictPort &`.
3. Start your own headless Chrome on **your assigned port**: `scripts/launch-test-browser.sh <port> &`.
4. Drive it with `node scripts/drive-browser.mjs <port> <url|-> <outputPrefix> <steps...>`. See `docs/browser-testing.md`, and write the screenshots into the scratchpad `/private/tmp/claude-501/-Users-tiberius-Developer-Playground-rea/79c37ee4-1110-4e22-a08d-1add01f12b6b/scratchpad/<your-name>/`.
5. Teleport into your pocket with an `eval:` step. URL-encode it with `node -e "console.log(encodeURIComponent(process.argv[1]))" '<js>'`:
   ```js
   (async()=>{const g=await import('/src/kalmar/world/globe.ts');const L=await import('/src/kalmar/world/layout.ts');const t=window.tinyPlanet;const d=g.placementMapping(L.pockets['POCKET_ID']).directionAt([EAST,NORTH]);t.controller.teleport(t.planet.surfacePosition(d).addScaledVector(d,0.3));return 'ok'})()
   ```
6. Take screenshots on foot from several spots (use `drag:` to orbit the camera), plus one overview.
   - For the overview, teleport about 8 units above the centre (`addScaledVector(d, 8)`) and look down with `drag:0:300`.
   - **Look at your screenshots** and fix what looks wrong, empty or broken. Walk (`hold:w:2000`) from each entrance to the centre to prove it isn't blocked.
7. Other agents' pockets may look unfinished. Ignore them.
8. Kill your Chrome when done: `pkill -f "remote-debugging-port=<port>"`.

## Final report

Under 200 words:
- the files you changed or created;
- what the pocket contains;
- the final triangle count (log `parts.structure` and `parts.details` triangle counts once, then remove the logging);
- the paths of 2–3 screenshots;
- any requests for shared-file or layout changes;
- known issues.
