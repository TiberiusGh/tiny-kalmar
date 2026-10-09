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
