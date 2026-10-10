# World v3: a Messenger-style tiny Kalmar

Decisions (2026-10-10):
- **Old town:** hand-built vignette, not the OSM grid.
- **Pockets:** every Kalmar landmark gets its own pocket.
- **Öland:** an island with windmills and the Borgholm ruin, reached over Ölandsbron.
- **Quests:** the content stays. Only NPC positions move.

## Why the current map feels wrong

From orbit, the north cap is the whole real street grid: about 400 buildings, packed tight. The southern half is mostly empty meadow with long paths and lone landmarks. Messenger instead has small, evenly dense neighbourhoods all around the globe. Each one has a clear identity and a silhouette you can see on the horizon, and there are no dead fields between them.

## Target layout

Planet radius 25, unchanged. Spawn is at the north pole. Pockets are placed by latitude and longitude, and each is a flat disc about 8–11 units in radius. Between pockets the ground is gentle rolling meadow with copses, joined by paved paths. A ring of sea (Kalmarsund) circles the south cap, and Öland is the island inside it.

| # | Pocket | Lat, lon | Contents | Quest places |
|---|---|---|---|---|
| 1 | **Gamla stan** (spawn) | 90, – | Stortorget, Kalmar domkyrka, Lilla Torget, Jordbroporten, crooked lanes, a piece of the city wall, about 25 chunky houses | Stortorget, Kalmar domkyrka, Lilla Torget, Jordbroporten |
| 2 | **Övre staden** | 50, 210 | Larmtorget with Vasabrunnen, Unionsmonumentet, Gamla vattentornet on a little hill, houses | Larmtorget, Unionsmonumentet, Gamla vattentornet |
| 3 | **Slottet** | 35, 270 | Kalmar slott on its islet in Slottsfjärden with a bridge; Stadsparken with ponds, a bandstand and Konstmuseet | Kalmar slott, Stadsparken |
| 4 | **Kattrumpan** | 45, 110 | Fishing harbour: piers, boats, Tullhuset, sheds, nets | Kajen |
| 5 | Centralstation | 10, 30 | The existing kit, plus surrounding houses | |
| 6 | Linnéuniversitetet | 5, 150 | The existing kit, on a bay | |
| 7 | Krusenstiernska gården | 0, 225 | The existing kit | |
| 8 | Guldfågeln Arena | 0, 320 | The existing kit | |
| 9 | Kalmarsundsbadet + lighthouse | −35, 70 | The existing beach and lighthouse kits, side by side | |
| 10 | Ölandsbron | −45, 180 | The bridge rises out of the meadow and spans the Kalmarsund ring | |
| 11 | **Öland** | −90, – | Island cap: a row of windmills, the Borgholm castle ruin on a limestone cliff, alvar meadow, stone walls | |

The latitudes and longitudes are a first guess. They get tuned on a grey-box checkpoint, from orbit and on foot.

**Density rule:** every pocket holds one landmark and 6–25 houses or props, plus street furniture: lamps, benches, fences, flower boxes, bikes, signposts and boats. No pocket should be an empty lawn.

**Routes:**
- A loop path circles the globe through pockets 5–8.
- Spokes run from that loop up to Gamla stan (2, 3, 4 and the old town) and down to the beach and the bridge.
- Walking around the globe always passes through town.

## Architecture

The far-side plot system becomes the whole world. The OSM town is dropped from runtime; `data/osm` and the build script stay as reference.

- `src/kalmar/world/globe.ts`:
  - `GlobePlacement { latitude, longitude, rotationDegrees }` gives a direction and tangent axes.
  - The axes are safe at the poles, with a fixed east vector there.
  - It replaces `antipodeFrame.ts`.
- `src/kalmar/world/layout.ts`: the pocket registry, as kit + placement. Paths use waypoints that are either `{ pocket, point }` or `{ latitude, longitude }`.
- **Kit contract**, extending `PlotKit`:
  - `build(parts)`, as today;
  - `flatRadius`, the disc kept flat and free of meadow hills;
  - `waterBodies`;
  - `places: Record<string, UnitPoint>`, named anchors for NPCs and zone titles.
- `src/kalmar/world/water.ts`:
  - It covers the whole sphere, built from the current circle-chain water.
  - Chains can be closed, which is how the Kalmarsund ring is made.
- `src/kalmar/ground/terrain.ts`, rewritten:
  - Meadow height = gentle noise hills, faded to flat within `flatRadius` of each pocket and near paths.
  - Water chains carve the seabed and beaches.
- `kalmarPlanet.ts` becomes a displaced icosphere ground with vertex colours, plus water surfaces.
- Paths follow the terrain height.
- NPC locations become `{ place, offset }` in units against the kit `places`. `placement.ts` resolves them through the layout.
- Reused builders: castle, cathedral, houses, palette, trees, grass and the six existing plot kits. They already build in local units through `withSurfaceMapping`.

## Phases and who does what

| Phase | Work | Who | Checkpoint |
|---|---|---|---|
| 0 | Mobile controls and collapsible quest panel | Sonnet (started) | Phone screenshots |
| 1 | Globe placement, terrain, water, paths, places contracts; grey-box pockets (named boxes); OSM runtime removed; loop walk test | Opus | **You review orbit shots and a walk** |
| 2 | Street-furniture kit: lamps, benches, fences, flower boxes, bikes, signposts, boats | Sonnet | |
| 3 | Pocket kits in parallel: Gamla stan · Övre staden · Slottet + Stadsparken · Kattrumpan · Öland + bridge · the six existing kits re-sited and densified | 5–6 Sonnet agents, one file set each | Visual review |
| 4 | NPC positions remapped to the new places, zone titles, docs | Haiku | Play all 4 quests |
| 5 | Integration, performance pass (chunk culling, mobile frame rate), polish | Opus + Sonnet | Friends playtest |

## Status (2026-10-10)

Phases 0–3 are done on branch `world-v3`. The world runs at 60 fps in desktop Chrome.

**Pockets**
- Gamla stan: Stortorget, a baroque domkyrka, the rådhus, Lilla Torget, Jordbroporten and the wall.
- Övre staden: Larmtorget with Vasabrunnen, Kalmar teater, Unionsmonumentet and Gamla vattentornet on a mound.
- Slottet:
  - the castle on a moated islet, with a bridge, the courtyard, a walk-in hall and rampart ramps;
  - Stadsparken and Konstmuseet next to it.
- Kattrumpan: a harbour basin with quays, boats, Tullhuset and fishing huts.
- Öland: windmills, the Borgholm ruin on a plateau, alvar, and the Kalmarsund ring around it.
- Ölandsbron: a 12.4-unit arched bridge.
- The six earlier landmarks, now with surrounding neighbourhoods.
- Six vignettes: allotments, midsummer, kiosk, windmill, playground and picnic.

**How it fits together**
- **Pockets:** each one is a kit in `src/kalmar/world/pockets/`, placed in `layout.ts`.
- **Paths:**
  - Paths join pocket entrances, pinned in `pocketEntrances`.
  - Vignettes connect by spurs (`{ joinNearestPath: true }`) to the nearest existing path.
- **Shared props:** in `world/furniture*.ts`.
- **Meadows:** between pockets they have gentle hills (`world/terrain.ts`) and seeded groves (`world/meadow.ts`).
- **Agents:** subagents work from `docs/agent-brief.md`.

**Mobile**
- `src/input/touchControls.ts`: a floating joystick, drag to look, pinch to zoom, and jump, talk and emote buttons.
- The quest log is a collapsible pill (Q toggles it).
- Touch devices use pixel ratio 1.25 and 1024 shadow maps.
- Not yet tested on a real phone.

**Still open**
- Playtest on a real phone, then tune performance there.
- The online badge's layout on small screens.
- Merge into `main` after a playtest.
