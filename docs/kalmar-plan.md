# Kalmar on a tiny planet — plan

Decisions so far (2026-10-09):
- **Audience:** friends; playful over accurate.
- **Places:** recognisable ones, with the castle a must.
- **World size:** a bigger planet is fine.
- **Shape:** keep the tiny planet.
- **Landmarks:** simple first, improved later.

## What the data says (OSM snapshot 2026-10-09, `data/osm/kalmar-raw.json`)

| | Count | Implication |
|---|---|---|
| Buildings in the bounding box | 855 ways + 133 relations; about 320 on Kvarnholmen itself | Light: about 8k outline vertices in total |
| `building:levels` / `height` tagged | 5% / 0% | We invent heights per building type. That fits "playful". |
| `roof:shape` / colours tagged | 2% / 0% | We assign roofs and façade palettes ourselves |
| Named landmarks | Kalmar slott (relation, about 90×100 m, on its own islet), Kalmar domkyrka, Larmtorget, Lilla Torget, Kalmar läns museum, Kalmar Teater, Stadsbiblioteket, Konstmuseum, Slottshotellet | Enough for zones, quests and NPC spots |
| City wall | 15 `barrier=city_wall` segments, Bastion Dryaden | Great recognisable silhouette, cheap to generate |
| Streets | 96 named streets; widths almost never tagged | Use a width per street class, with a minimum walkable width |
| Trees, parks, piers | 157 trees, about 23 parks/gardens, 14 piers | Enough greenery for the toon look |
| Geography | Kvarnholmen is an island. The castle islet lies about 940 m from the cathedral, across Slottsfjärden. | The island-in-the-sea shape suits a planet |

Stortorget is not tagged as a square. We derive it from the open area by the cathedral, or define it by hand in the overrides file.

## Key design decisions

**1. Scale comes from the character, not the planet.**
- The character is 1.1 units tall, so 1 unit ≈ 1.5 "real" metres.
- Real Kvarnholmen streets are 8–12 m wide.
- To stay walkable, streets must be at least about 2.5 units wide.

**2. Compress the layout playfully instead of scaling it evenly.**
- Use the real Kvarnholmen street grid at about 1 unit = 6–8 m.
- Force a minimum street width.
- Exaggerate landmarks (castle and cathedral at 1.5–2×).
- Pull the castle islet closer: keep its real direction (south-west), but shorten the gap.
- All of this is constants in one place, so we can tune it by walking around.

**3. Planet size.**
- Target radius is about 60–70, up from 20. Kvarnholmen and the castle sit on a cap around the north pole (the spawn point).
- The rest of the sphere is sea with a few small islets (Ängö, Varvsholmen); later Öland could be a teaser on the horizon.
- A radius above about 100 would lose the tiny-planet curvature, so treat that as the ceiling.

**4. Projection.**
- Use an azimuthal equidistant projection centred on Stortorget, then map it onto the sphere around the pole.
- Distances from the centre stay true, and distortion is negligible over the town cap.

**5. Data pipeline: offline, deterministic, committed.**
- Raw Overpass JSON, plus a build script, produce a compact `data/kalmar-world.json`. It holds local-metre outlines, building type, invented height, name, landmark flag, street class, parks, water and wall.
- A hand-edited `data/kalmar-overrides.json` covers landmark placement, dropped or merged buildings, Stortorget, district colour palettes, and the castle offset.
- The game never calls Overpass at runtime, so every multiplayer client gets the same world.

**6. Performance at the bigger size.**
- Buildings are grouped into chunks (merged meshes), with distance and back-of-planet culling, the same chunk idea Messenger uses.
- Grass only grows in parks and gardens, not everywhere.
- The shadow camera stays tight around the player.

**7. Attribution.** A small "© OpenStreetMap contributors" credit in the corner, as ODbL requires.

## Phases

| Phase | What | Who | Checkpoint |
|---|---|---|---|
| 0 | Feasibility data | done | this doc |
| 1 | Projection + scale constants + `kalmar-world.json` schema + build script + **grey-box** (island terrain, extruded boxes, flat roads), walkable | Opus (the core math and contracts), Haiku (data-cleaning script) | Screenshots and a walk-around; **tune scale with you** |
| 2a | Styled buildings: gabled and hipped roofs, pastel stucco palettes, windows and doors, variety by type | Sonnet | Visual review |
| 2b | Ground: streets, squares, parks, quays, piers, bridges, water edges, city wall + bastions | Sonnet (parallel with 2a) | Visual review |
| 3 | Landmarks v1, parametric: castle (towers with domed caps, curtain walls, gatehouse, moat), cathedral (cross plan, corner towers, lanterns) | Sonnet | "Is it recognisable?" |
| 4 | Re-theme: zone titles (Stortorget, Kalmar slott, Larmtorget…), NPCs at landmarks, 3 Kalmar quests | Sonnet; Haiku for text | Play-through |
| 5 | Polish and performance: chunk culling, grass in parks, lighting, landmark v2 (hand-made in Blender if wanted) | Sonnet / you | Friends playtest |

Phase 1 is the only risky one, because it decides scale and feel. Everything after it is parallel, contract-driven module work like the first build.

## Open questions
- UI language and place names: Swedish names in the world (Stortorget, Kalmar slott) with English UI? Or all Swedish?
- Include a bit of the mainland near the castle (Stadsparken, Slottsvägen bridge), or keep only islands joined by playful bridges?

## Status after phase 1 (2026-10-09)

Done:
- `scripts/build-kalmar.ts` turns `data/osm/kalmar-raw.json` and `data/kalmar-overrides.json` into `src/kalmar/kalmar-world.json`: 414 buildings, 446 road pieces, squares, parks, walls and trees, in local metres. Run it with `node scripts/build-kalmar.ts`.
- `src/kalmar/projection.ts` holds the tunable constants:
  - 1 unit = 7 m;
  - height exaggeration 1.7;
  - sea radius 90;
  - land top +0.6;
  - shallow sea floor −0.3, so players can wade and jump back onto land.

  The projection is azimuthal equidistant, centred at local point (50, 60).
- The grey-box planet (`kalmarPlanet.ts`) and town (`town.ts`) implement the existing `Planet` and props contracts, so the controller, camera, gameplay and multiplayer work unchanged.
- Swedish/English i18n (`src/i18n/`): Swedish by default, `?lang=en` or the SV | EN toggle switches.
- Preview map: `docs/kalmar-map-preview.png`.

Known issues, to pick up in phases 2–4:
- **Castle and bastions:** the walls are closed rings, so the castle courtyard can't be reached. Cut gates wherever a road or bridge crosses a wall (phase 2b).
- **Mainland edge:** the strip is cropped by a straight box. Give it an organic, rounded coastline (2b).
- **Ground colours:** roads are lighter than the ground and everything has a khaki cast. Roads should read as darker cobble or asphalt, with distinct squares and parks (2b).
- **Roofs:** all flat. Needs gabled and hipped roofs and window detail (2a).
- **Grass:** disabled. Re-enable it only inside parks (2b).
- **NPCs and quests:** still placed relative to the old radius-20 planet (phase 4).
- **Camera:** feels cramped in narrow streets. Try a shorter radius or higher pitch in town.
- **Shadow striping:** some façades showed it. The normal bias was raised to 0.12; check again after the styling pass.

## Rescale to a friendlier, Messenger-like world (2026-10-09)

Feedback: the radius-90 world was too big and not fun. Changes:
- **Scale:** 1 unit = 20 m and sea radius 38, so the town is about 60 units across, roughly a 15-second walk.
- **Toy blocks:** each of Kvarnholmen's ~40 OSM city blocks (`place=city_block`) is inset by 18 m, which widens the streets to about 2.4 units. Blocks are then sliced into rows of chunky houses (`houseStrips` in the build script).
- **Heights:** in toy units rather than metres: `0.5 + 0.45 × levels`.
- **Layout squeeze:** the empty middle of the Slottsvägen strip (`removedBand`) is cut out and the castle end (`southPod`) moved 200 m north. The castle stays full size and close to town.
- **Other buildings:** they get a minimum toy size and are de-overlapped. The cathedral is enlarged 1.8×.
- **Footpaths:** only real streets and bridges are drawn; footpaths are hidden.
- **Camera:** rises over obstacles before pulling in, and starts higher (pitch 0.45, radius 5.5).
- **Rendering fixes:**
  - The outline normal pass now uses front faces only; double-sided drawing produced ghost lines.
  - Outlines fade out by 48 units, before the fog hides geometry.
  - Tree crowns are added to the collider.
- **Preview:** `python3 scripts/preview-kalmar.py docs/kalmar-map-preview.png` regenerates the map preview.

## Connected world and Kalmar quests (2026-10-10)

- **Connected world** (`c67ddaa`):
  - Water exists only inside the hand-authored `harbourArea` (overrides), minus all real land (the full relocated mainland plus the town land).
  - The rest of the planet is countryside (`src/kalmar/ground/terrain.ts`, `countrysideMesh.ts`): flat near town, rolling up to +1.2 further out, with 1.5-unit beaches down to the sea floor.
  - Town slabs keep quay walls only where they face water.
  - Extra bridges (Östra, Norra and Södra bron) come from the overrides. Dirt paths, fields, forests and falu-red cottages are seeded.
- **Quests** (`02031c0`):
  - NPCs are defined by `{ place, offset }` against `kalmarWorld.places` (or `{ localPoint }`).
  - There are 9 Swedish NPCs and 4 three-step quests: "Kungens brev", "Glass till fiskaren", "Den vilsna turisten" and "Nyckeln i flaskan", all in sv and en.
- **Next:** a bigger, walkable castle (courtyard, open hall with a throne, a ramp to the ramparts) and tighter building footprints for NPC placement.

## Far-side landmarks (2026-10-10)

Feedback: generated filler streets felt empty. The planet is now Messenger-sized (sea radius 25, 1 unit = 20 m). The real town, harbour, mainland strip and castle are unchanged on one side. The other side holds a curated set of playful Kalmar landmarks, each in its own plot, joined by paved paths. Walking out over a town bridge, past the landmarks, over Ölandsbron and back in over another bridge ends in Kalmar again.

- **Plots** (`src/kalmar/farside/layout.ts`): each plot is a kit with `build` and `waterBodies`, placed by a point on the antipode chart (a tangent plane at the south pole) plus a rotation. `antipodeFrame.ts` turns chart points into sphere directions and plot-local tangent frames, so kits build with the same `surfacePoint` helpers as the town.
  - Ölandsbron: a long, gently arching deck over a strip of Kalmarsund, with ramps, a high middle section and a small Öland landing with a windmill.
  - Guldfågeln Arena: a red and white stadium with a walk-in pitch and the golden bird.
  - Kalmar centralstation: a station with clock tower, canopy, track and a short red train.
  - Linnéuniversitetet: a white and glass block with a quay on a bay.
  - Krusenstiernska gården: an ochre manor with a hedged garden.
  - Kalmarsundsbadet: a beach, a bathing pier and a striped bath house.
  - A lighthouse on a rocky point.
- **Paths** (`paths.ts`): paved ribbons through chart points, plot-local points or the far end of a town bridge (Östra, Norra and Södra bron). One path runs from the Öland landing past the beach and lighthouse to Norra bron, which makes the round trip.
- **Houses:** a few hand-placed rows (`houseRows.ts`) near the station and the university. There is no random fill.
- **Water:** `waterBodies.ts` samples each plot's water as a chain of circles. Terrain classification (`ground/terrain.ts`) asks it first, so `terrainRadiusAt`, beaches and shallow bands work on the far side. `waterMeshes.ts` builds the matching surface, shallows and foam.
- **Performance:** each plot is one merged chunk, hidden when it is beyond the horizon. About 190k triangles are visible at most, at 60 fps.
- **Chart limits:** the far-side island is bounded by harbour water about 45 chart units out. A chart point beyond that lands in the town.
