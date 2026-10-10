# Kalmar and Öland: real-world references for modelling

Coordinates are WGS84 lat/lon. "OSM" figures are bounding-box sizes (N-S x E-W) computed from `data/osm/kalmar-raw.json` or Overpass. They overestimate rotated buildings, so treat them as upper bounds.

Confidence tags: [V] verified from a fetched source; [OSM] from OpenStreetMap geometry/tags; [G] hex or detail is a visual guess or from memory, so check a photo before locking it in.

Scale note: Kvarnholmen (the old town island) is about 1 km wide, laid out as a rectilinear Dutch-style grid (Wärnschöld, 1651). Bastions and moat ring most of it. Kalmar slott sits on its own islet to the south.

---

## A. Already in the game

### A1. Kalmar slott (castle)
- Where: south edge of the centre, 56.6580, 16.3555 (OSM relation 1331955, building=castle, ~101 x 86 m incl. walls) [OSM]
- What: Renaissance castle on a medieval core, "Sweden's best-preserved Renaissance castle". Four big round corner towers added 1535+ (Henrik von Cöllen), a central older keep, courtyard with a well (1578), Golden Hall (1576) [V].
- Footprint: roughly square courtyard block, ~70-80 m a side, 3-4 storeys, towers rise higher than the wings [OSM/G].
- Facade: limewashed pale cream-white `#E8E0CC`, trim and window frames in light limestone grey `#B9B5AA`, brick red showing at some plinths `#9A4B3A` [G].
- Roof: steep dark red-brown tiles on wings `#8A4A3A`; towers capped with copper-green Renaissance domes/lanterns `#5E8F7B` [G].
- Materials: limestone and brick, plaster-rendered [V].
- Exaggerate: (1) four fat round corner towers with onion/dome caps, (2) one taller central keep tower, (3) moat/water all round with a small bridge, (4) tall gabled roofs with chimney clusters, (5) angular earth bastions with a ravelin on the land side.
- Around: water moat and Kalmarsund, grass ramparts, gravel paths, lawns. Slottsvägen leads in from the north.
- Sources: https://sv.wikipedia.org/wiki/Kalmar_slott ; https://www.kalmarslott.se

### A2. Kalmar domkyrka + Stortorget + rådhuset
- Where: Stortorget, Kvarnholmen, 56.6645, 16.3654 (OSM way 38319501, building=cathedral, baroque) [OSM]
- What: Nicodemus Tessin the Elder's baroque cathedral, built 1660-1703. Cross-shaped plan (apses east and west, cross arms north and south) with NO dome; four lantern-topped corner towers flank the cross arms [V].
- Footprint: ~46 x 55 m bbox, ~35-40 m ridge height to lantern tops [OSM/G]. Roughly 1 storey tall as a nave but monumental.
- Facade: yellow spray-plastered walls `#E3C46E` (warm mustard-yellow), light grey stone surrounds around windows and portals `#C4C4BC` [V colours; hex G].
- Roof: copper, weathered green `#6FA08C`; lanterns crowned with fire urns, cupola-roofed towers [V].
- Materials: Öland limestone, Gotland limestone details, plaster; copper roof.
- Exaggerate: (1) four small lantern towers at the corners, (2) big rounded central gable-roof with cross arms, (3) golden-yellow walls with pale window frames, (4) fire-urn finials, (5) tall arched windows in two rows.
- Stortorget: open square, grey cobbles/setts `#8C8A84`, with the cathedral on the north side and the baroque rådhus (town hall, c.1690, plastered pale yellow/cream with a hipped roof and small cupola) on the east; Rådhuset colours [G].
- Sources: https://sv.wikipedia.org/wiki/Kalmar_domkyrka ; https://www.visitkalmar.se

### A3. Lilla Torget
- Where: Kvarnholmen, 56.6629, 16.3669 (OSM square ~55 x 73 m) [OSM]
- What: small, intimate square near the east end of the old town.
- Facade colours: low 1-2 storey wooden/plaster houses in ochre `#D9B26A`, pink `#D9A5A0`, off-white `#EFE8D8`, with red tile roofs [G].
- Ground: cobbles and a few trees.
- Exaggerate: (1) pastel house row with small gables, (2) cobble paving, (3) a single tree/bench centre, (4) low eaves.
- Source: https://www.visitkalmar.se

### A4. Larmtorget + Vasabrunnen
- Where: 56.6628, 16.3610 (OSM square ~66 x 64 m); fountain node 56.66267, 16.36115 [OSM]
- What: central square on Kvarnholmen where the Kalmar Teater stands on one side. Vasabrunnen is tagged artwork by sculptor Nils Sjögren [OSM]. It's a Gustav Vasa-themed fountain/statue (bronze figure, stone basin) [G].
- Colours: bronze green-brown `#6E5A3A`, grey granite basin `#9A9A94`.
- Ground: cobbles and paving.
- Exaggerate: (1) round stone basin, (2) bronze figure on a tall plinth, (3) paving rings, (4) buildings in yellow around.
- Source: OSM node 9664281439.

### A5. Kalmar teater
- Where: Larmtorget, 56.6628, 16.3602 (OSM way 91265009, amenity=theatre, ~66 x 47 m bbox) [OSM]
- What: city theatre in a big neoclassic/early-1900s-style block. Colours likely pale plaster, light yellow `#E7D7A1`, with a prominent grey cornice and portico [G].
- Roof: hipped, dark slate/grey `#5A5D63` [G].
- Exaggerate: (1) pediment/portico on the front, (2) tall arched windows, (3) a mansard/hipped roof, (4) posters/lanterns at door.
- Source: OSM way 91265009 ; https://www.visitkalmar.se

### A6. "Unionsmonumentet" (what is it really?)
- OSM has a node `historic=monument; name=Unionsmonumentet` at 56.66209, 16.36035, inside Unionsparken (park ~63 x 133 m, 56.6622, 16.3598), right beside Larmtorget [OSM]. So the name exists.
- Separately `Unionsstenen` (historic=memorial) at 56.66047, 16.35163, near the castle road / Slottsvägen end [OSM]. This is a stone commemorating the Kalmar Union of 1397.
- Appearance: an upright stone/obelisk-type monument with inscription; low-poly: grey granite block on a stepped base `#8E8E88` [G].
- Around: lawn, trees, path.
- Source: OSM nodes 5442215023 and 1620666494.

### A7. Gamla vattentornet (old water tower)
- Where: Kvarnholmen, 56.6637, 16.3599; OSM footprint only ~13 x 16 m [OSM]
- What: disused brick water tower, converted to housing (building=residential, material=brick, height 65 m tagged -> too tall to trust; real is probably ~35-40 m) [OSM/G].
- Facade: red-brown brick `#9B4A38` with pale plastered bands [G].
- Roof: shaped cap, dark. Make it a slim brick tower with a bulging tank at top.
- Exaggerate: (1) thin brick shaft, (2) bulging tank at top, (3) small windows in rows, (4) skyline visibility.
- Source: OSM way 91072716.

### A8. Kattrumpan
- It is NOT a building: Kattrumpan is "the eastern, tapering part of Kvarnholmen" [V]. Includes a swimming spot where Holmporten gate stood, Klapphuset on the NW shore facing Varvsholmen, and the Sjöfartsmuseum (Södra Långgatan 81) [V].
- Make it a pointed peninsula/spit at the east end of the old-town island: small wooden houses, a bathing jetty, low cliffs/rocks, water on three sides.
- Source: https://sv.wikipedia.org/wiki/Kattrumpan

### A9. Tullhuset
- Customs-house type waterfront building near the harbour/Tullslätten (Tullbron 56.6624, 16.3571; Tullslätten 56.6637, 16.3552 per OSM street names) [OSM]. Could not verify a single building; treat as a classic port warehouse: 2-3 storeys, pale yellow or white plaster `#E6DBB5`, red tile roof `#A24A3A` [G].
- Exaggerate: gabled end facing the water, large loading doors, a flag pole.

### A10. Stadsparken
- Green belt on the old rampart/moat (Dryaden park ~88 x 153 m, 56.6625, 16.3567) [OSM]. Lawns, mature trees, ponds from the former moat, Bastion Dryaden bunker node at 56.6624, 16.3572 [OSM].
- Colours: lawn `#6FA64A`, deep tree green `#3F7A3C`, water `#4C86A8`, path gravel `#CBB98E` [G].
- Exaggerate: round trees, a curved pond, a little bridge, an earth bastion with sloped grass sides.

### A11. Kalmar konstmuseum
- Where: 56.6608, 16.3560 (OSM way 91931339, ~22 x 25 m, tagged museum) [OSM]
- What: modern gallery next to the castle area; built in the 1980s/90s with a clean, low-block look [G].
- Colours: white/grey render `#E3E1DA`, flat roof, large glass bays [G].
- Exaggerate: (1) flat roof slab, (2) big window wall, (3) sculpture out front.
- Around: lawn and gravel.

### A12. Kalmar centralstation
- Where: 56.6615, 16.3600 (OSM way 90965009, building=train_station, levels=2; footprint tagged only 19 x 25 m, probably the old hall; rail platforms extend) [OSM]
- What: 1870s-era brick/plaster station with extended platforms; yellow plaster with white trim is typical for Swedish stations [G].
- Colours: `#D9B76B` plaster, white trim `#F1ECE0`, roof dark tile/slate `#6A4B45`.
- Exaggerate: (1) clock face on gable, (2) low long platform canopies, (3) two tracks, (4) station name sign.

### A13. Linnéuniversitetet (Kalmar campus)
- Where: Universitetskajen on the waterfront, 56.6593, 16.3627 (OSM university area ~ 3 x 2 city blocks) [OSM]. Opened 2021 [V].
- Iconic: the **university library in the yellow building** [V]. Others include the student union building (Kårhuset) and pub Sjösjukan [V].
- Colours: strong mustard/yellow render `#E0B84A`, concrete and glass, flat or low-pitched roofs [G].
- Exaggerate: (1) big yellow block, (2) a glass facade, (3) quay edge with steps to the water, (4) guest harbour boats.
- Source: https://sv.wikipedia.org/wiki/Linnéuniversitetet

### A14. Krusenstiernska gården
- Not located in the OSM snapshot by name. It is a historic townhouse block on Kvarnholmen (Stora Dammgatan area), preserved as a museum home from the 1700s [G]. Make it a courtyard compound: 2-storey plastered main house in ochre/yellow `#D8B567`, white window frames, hipped roof in red tile `#9E4A36`, low wooden outbuildings in falu red `#8E2F22`, a cobbled yard.
- Exaggerate: (1) front gate/passage, (2) tall chimneys, (3) symmetrical windows, (4) small garden.

### A15. Guldfågeln Arena
- Where: 56.6908, 16.3153 (56°41'27"N 16°18'55"E) west of town [V].
- What: Kalmar FF football stadium, 2011, Tengbom architects; 150 x 118 x 21 m, two tiers on all sides, three on the west stand; 12,182 capacity [V].
- Facade: translucent polycarbonate shell that can change colour and show images (Allianz-Arena style). Base look: white-translucent `#EDEEF2` with red glowing `#D0212B` (Kalmar FF colours) [V/G].
- Exaggerate: (1) rounded-rectangular bowl, (2) glowing translucent skin, (3) floodlight masts, (4) oval green pitch 105 x 68 m.
- Around: parking, grass, road.
- Source: https://sv.wikipedia.org/wiki/Guldfågeln_Arena

### A16. Kalmarsundsbadet
- Swimming hall at the south end near the campus (Linnéuniversitetet is at 56.659, 16.363; Kalmarsundsbadet is close by) [G]. Modern, low, long block with a glassy side: white/light grey `#E2E4E6`, teal accents `#2E8FA3`, flat roof.
- Not verified from a source, keep it simple.

### A17. Ölandsbron (Öland Bridge)
- Where: from Kalmar mainland (south of town, ~56.6455, 16.38) east across Kalmarsund to Färjestaden ~56.658, 16.448 [G]. Runs roughly west-east.
- Dimensions: 6,072 m long, 13 m wide, 155 concrete spans, max height 41.69 m, min clearance 6.65 m, hump at the west end gives 36 m of sea clearance, six main spans of 130 m, opened 30 Sep 1972, reinforced concrete [V].
- Ratio: length 6072 : hump height 42 = ~145:1. In a tiny planet, compress length but keep the single hump on the Kalmar side and a long low flat run to Öland.
- Colours: pale concrete grey `#B9BBBD` with white edge railing/lights; slender piers (rows of two thin legs?) in same grey [G].
- Exaggerate: (1) one big arch hump near Kalmar (3-5x), (2) many evenly spaced thin piers, (3) low flat run to Öland, (4) lamp posts.
- Source: https://en.wikipedia.org/wiki/%C3%96land_Bridge

### A18. Jordbroporten / city wall / Bastion Dryaden
- Jordbroporten: 56.6617, 16.3644, a baroque-style gate in the old fortification (OSM info point) [OSM]. Bastion Dryaden: 56.6624, 16.3572, earth bastion with a bunker [OSM].
- Gate look: stone portal with an arched opening, pale stone/limestone `#D8D2BF` with a dark tiled cap; flanking earth ramparts of grass `#6FA64A`, a moat `#4C86A8` [G].
- Exaggerate: (1) pointed bastion arrowheads in plan, (2) arched gate with a small cupola, (3) sloped grass banks, (4) moat water.

---

## B. New candidates (full entries, ranked by visual interest)

### B1. Ångkvarnen / Kalmar läns museum
- Where: Skeppsbrogatan, 56.6644, 16.3705 (OSM way 91285833, ~71 x 61 m; surrounding "Kvarnen" area 113 x 132 m) [OSM]
- What: former steam mill (until c.1957), museum since 1987; Kronan warship exhibition occupies a floor, with cannons at entry [V].
- Likely look: big 5-6 storey industrial brick/plaster block with a tall central tower, gabled ends [G].
- Colours: brick red `#9A4A3B` with white window frames `#F2EEE5`, dark roof `#4E4B4A` [G].
- Exaggerate: (1) giant mill block with a taller tower, (2) rows of tall narrow windows, (3) a cannon out front, (4) Kronan flag/mast.
- Around: harbour quay, stone paving, water.
- Source: https://sv.wikipedia.org/wiki/Kalmar_läns_museum

### B2. Kalmar Sjöfartsmuseum
- Where: Södra Långgatan 81, Kattrumpan, ~56.665, 16.371 [V/G]
- What: 1889 villa built for stove maker Olof Andersson; museum since 1942, ~5,000 objects [V].
- Look: a small 2-storey Victorian villa with ornament. Colours cream `#EBDDB0`, red-brown roof `#8E4A3A`, white fretwork [G].
- Exaggerate: (1) an anchor, (2) ship model in the window, (3) steep gable roof, (4) porch with railings.
- Source: https://sv.wikipedia.org/wiki/Kalmar_sjöfartsmuseum

### B3. Stadsbiblioteket Kalmar
- Where: 56.6653, 16.3571 (OSM way 91265006, ~76 x 44 m) [OSM]
- Modern public library; I couldn't verify its look. Treat as a low, wide, light-coloured block with large windows `#DCD8CF` [G].
- Lower priority.

### B4. Fredriksskans
- Where: north tip of Kvarnholmen, ~56.6663, 16.3624 (Fredriksskansgatan, with bridge 56x45 m) [OSM]
- What: 17th-century earth fort; the old fortification now a park.
- Look: grassy star-shaped earthwork with a small stone gate; a flat green mound with trees `#6FA64A`.
- Exaggerate: star-fort silhouette, cannon, flagstaff.

### B5. Varvsholmen
- Where: 56.6695, 16.3763, an island/peninsula ~431 x 568 m [OSM]
- What: former shipyard island north-east of the old town, faces Kattrumpan across the strait [V].
- Look: flat industrial peninsula with sheds, crane, slipways. Sheds in falu red `#8E2F22` and grey `#9A9C9E`, tin roofs [G].
- Exaggerate: gantry crane, slipway ramp, small ship on stocks.

### B6. Ängö
- Where: 56.6719, 16.3697, island ~964 x 897 m [OSM]; connected by Ängöleden bridges [OSM].
- Look: a residential island of small wooden houses and gardens (2 storeys, wood panel in white, yellow, red).
- Colours: white `#F0ECE0`, yellow `#E3C46E`, red `#8E2F22`, roofs red/black [G].
- Exaggerate: row of gable-front wooden houses, white picket fences, tiny harbour.

### B7. Malmen (wooden houses)
- Area just outside the old wall (west of Västra Vallgatan), small wooden houses from the 1800s [G]. Not in OSM by name.
- Colours: falu red `#8E2F22`, ochre `#D3A94E`, light grey `#C8C6BD`, white trim; 1-2 storeys, steep roof, outhouses.
- Exaggerate: a lane of colourful narrow houses with picket fences.

### B8. Stensö
- Where: 56.6417, 16.3194 (56°38'30"N 16°19'10"E) [V]
- What: peninsula separated from the mainland by a canal; recreation with trails, camping, minigolf; landing place of Gustav Vasa on 31 May 1520, with a memorial boulder (1933) on small stones [V].
- Exaggerate: boulder-on-stones monument, a canal with a tiny bridge, pine trees, minigolf flags.
- Ground: sandy beach, pines, rocks.
- Source: https://sv.wikipedia.org/wiki/Stensö

### B9. Kalmar Nyckel (ship)
- Warning: the famous Kalmar Nyckel replica (1997, 28.3 m long, 7.62 m beam, 4 m draft) is homeported in Wilmington, Delaware, not Kalmar [V]. For a Kalmar ship use the Kronan (wreck exhibited at Kalmar läns museum) or a generic 17th-century galleon.
- Look: wooden hull in dark brown `#5A3B2A`, gold trim `#D8A93C`, cream sails `#EDE5CF`, three masts.
- Source: https://sv.wikipedia.org/wiki/Kalmar_Nyckel

### B10. Kalmar gamla kyrkogård
- Where: 56.6606, 16.3523 (OSM ~149 x 132 m) [OSM]. Leafy old cemetery with a chapel; trees, low gravestones, gravel paths.
- Colours: gravel `#CBB98E`, stones grey `#A8A8A2`, deep green trees.
- Exaggerate: row of tiny gravestones, round trees, a small chapel.

### B11. Skälby (green area)
- Skälby is "a green area in Kalmar" [V] (the disambiguation page did not describe the manor). A manor house is plausible but unverified. Skip unless confirmed.

### B12. Kalmar flygplats, Kalmar Dämme, Giraffen, Kulturhus, Kalmar sjukhus
- Not verified: no source found in this pass. Kalmar Airport is small, a plain terminal and runway west of the city [G]. Not recommended for the planet.

---

## C. Öland (north to south)

Island: 137 km long, up to 16 km wide, area 1,342 km2, highest point Högsrum 55 m; orientation N-S (slightly NNE-SSW), a thin long sausage in the Baltic east of Kalmarsund [V]. Roughly 8:1 length to width. The bridge lands at Färjestaden (largest settlement, ~56.658, 16.448), about 42% down from the north tip, a bit on the middle-south side. Two municipalities: Borgholm (north) and Mörbylånga (south) [V]. Stora Alvaret (limestone plain) occupies the south [V], UNESCO 2000.

North to south order: Byrum raukar (57.226, 16.955) -> Borgholms slott & Solliden (56.871, 16.643) -> Färjestaden (djurpark, bridge) -> windmills (scattered; Störlinge/Lerkaka and others, central-south) -> Eketorp -> Gettlinge -> Långe Jan.

### C1. Byrums raukar (sea stacks)
- Where: Byrum Sandvik, 57.2258, 16.9553 (57°13'33"N 16°57'19"E), NW-coast of north Öland [V].
- About 100 stacks along a 600 m beach strip; nature reserve since 1935, 2.86 ha; pine-covered dune behind [V].
- Look: weathered limestone pillars, grey-beige `#C9C3B2`, mushroom-like tops.
- Exaggerate: chunky pillars of varied heights, hole through one, pale sand `#E3D6A8`, sea blue `#4C86A8`.
- Source: https://sv.wikipedia.org/wiki/Byrums_raukar

### C2. Borgholms slottsruin
- Where: 56.8706, 16.6433 (56°52'14"N 16°38'36"E), by Borgholm [V].
- Stone ruin: medieval 1281, rebuilt as a bastion fort in the 1500s, big baroque palace 1669-1681 burned out in 1806 [V/en].
- Look: pale limestone walls `#D8D0BA`, no roof, empty window holes, round/rect corner towers, huge courtyard.
- Exaggerate: roofless window rows, a tall broken tower, gate arch, bare walls, lawn in the courtyard.
- Source: https://sv.wikipedia.org/wiki/Borgholms_slott

### C3. Solliden
- Where: 56.8653, 16.6344 (56°51'55"N 16°38'04"E), 1 km from the ruin [V].
- Royal summer villa, castle-like, by Torben Grut, 3 storeys [V]. White/cream plaster `#F1EBDD` with warm red-brown roofs `#8E4A3A` [G]. Italian garden, pergola, rose garden, English park, cottage, "Cavaljershuset" [V].
- Exaggerate: a tower, white walls with red roof, rose beds, pergola.
- Source: https://sv.wikipedia.org/wiki/Solliden

### C4. Ölands djurpark (Färjestaden)
- Where: Algutsrum, near Färjestaden and the bridge landing [V]. Founded 1974, ~30,000 m2 in Öland's largest oak forest [V]. About 350,000 visitors a year [V].
- Signature: ~100 species (tigers, lions, chimpanzees, lemurs, capybaras, zebras, flamingos, toucans), one roller coaster, 17 carousels, a Ferris wheel, and a water park [V].
- Look: colourful fairground in forest: bright reds, yellows, blues for rides.
- Exaggerate: (1) the rollercoaster loop poking out of oaks, (2) Ferris wheel, (3) tiger / flamingo statues, (4) entrance gate in bright colours.
- Source: https://sv.wikipedia.org/wiki/Ölands_djurpark

### C5. Ölands väderkvarnar (windmills)
- Öland has hundreds of windmills (a few hundred originally) [G]. Two main types: post mills (stubbkvarn) and Dutch mills (holländare). The post mill is a small wooden box with a pitched roof, black or tarred, on a stout post, with four sails; the Dutch mill has a round base with a rotating cap [G].
- Colours: falu red `#8E2F22` or black tar `#2B2622`, white sails/frame `#F1EEE6`; sometimes white-painted.
- Exaggerate: boxy body, big X-shaped sails, an A-frame post, a ladder, grass.
- Source: I could not verify via Wikipedia (404).

### C6. Eketorps borg (ring fort)
- Where: south-east Öland on Stora alvaret, Gräsgård parish [V]; ~56.2933, 16.4833 [G].
- Iron Age ring fort: circa 80 m diameter in phase II, dry-stacked limestone wall without mortar; 53 cells in phase II and a hundred timber houses in phase III (medieval) [V].
- Look: a circle of pale limestone wall `#CFC8B3` with small thatched wooden houses `#A88B55` and `#8A7550` inside, grass.
- Exaggerate: perfect round wall with a gate gap, thatched-roof huts inside in a spiral, flat alvar around.
- Source: https://sv.wikipedia.org/wiki/Eketorps_borg

### C7. Gettlinge gravfält (stone ship)
- Where: southern Öland, Södra Möckleby parish, between Gårdstorp, Gettlinge, Klinta; west coast ridge ~56.35, 16.4 [V/G].
- Stone ship 30 m long made of 23 upright granite blocks, ~250 graves originally, 200+ surviving, 2,000-year span (1000 BC to 1050 AD); big limestone slabs mark the site [V].
- Look: a boat-shaped outline of upright grey granite stones `#8F8F89`, ends higher, on grass.
- Exaggerate: ship outline with bow and stern stones, scattered round mounds, stone slabs.
- Source: https://sv.wikipedia.org/wiki/Gettlinge_gravfält

### C8. Stora Alvaret
- Landscape: huge flat limestone plain in the south, thin soil, sparse grass and shrubs, few trees, stone walls [V].
- Colours: dry yellow-grey grass `#B8B27A`, bare limestone `#D8D2C0`, spring flower patches yellow `#E8C83C`.
- Exaggerate: totally flat, long dry-stone walls, lone juniper bush, sheep, a windmill on the horizon.

### C9. Långe Jan (lighthouse)
- Where: south cape (Ottenby), 56.1961, 16.3986 (56°11'46"N 16°23'55"E) [V].
- Sweden's tallest lighthouse: 41.6 m, built 1785 (probably by Russian prisoners of war), painted white 1845. Cylindrical tower on a truncated round base, balcony, lantern [V].
- Colours: white tower `#F4F1E8`, one black band `#1F1F1F`, red lantern dome `#B3262B` [V].
- Around: Ottenby Bird Observatory buildings (low, white/red), flat grass, rocky shore.
- Exaggerate: super tall tapered white tower, a black stripe, red cap with ball, a small gallery.
- Source: https://en.wikipedia.org/wiki/Långe_Jan

---

## Palette (recurring Kalmar colours)

| Use | Hex |
|---|---|
| Baroque yellow plaster (cathedral) | `#E3C46E` |
| Warm ochre plaster | `#D9B26A` |
| Pale cream / limewash (castle) | `#E8E0CC` |
| Soft pink plaster | `#D9A5A0` |
| Off-white trim | `#F1ECE0` |
| Falu red (wooden sheds, houses) | `#8E2F22` |
| Roof tile red | `#9E4A36` |
| Dark slate / grey roof | `#5A5D63` |
| Copper green (domes, church roofs) | `#6FA08C` |
| Limestone pale grey | `#C4C4BC` |
| Granite / cobbles | `#8C8A84` |
| Brick | `#9B4A38` |
| Bridge concrete | `#B9BBBD` |
| Water (Kalmarsund) | `#4C86A8` |
| Grass / ramparts | `#6FA64A` |
| Gravel path | `#CBB98E` |
| Alvar limestone | `#D8D2C0` |

Most are visual guesses [G]; yellow/cream plaster and the copper roofs are the best-confirmed.

---

## Recommendation: 10 new places for the tiny planet

Ranked for silhouette variety and visibility from far:

1. **Ölandsbron** (hump + long thin run): the strongest landmark, ties the two landmasses together.
2. **Långe Jan**: tall white/black/red tower, instantly readable.
3. **Borgholms slottsruin**: roofless limestone ruin, great contrast to the intact castle.
4. **Eketorps borg**: a perfect round wall with small thatched houses.
5. **Ölands djurpark** (roller coaster + Ferris wheel): colourful, playful.
6. **Öland windmills** (post mill, X-shaped sails): small, repeatable.
7. **Gettlinge stone ship**: ground-level shape with strong identity.
8. **Byrums raukar**: bumpy stone pillars on a beach.
9. **Ångkvarnen / läns museum** (with Kronan cannons): big industrial brick block.
10. **Guldfågeln Arena**: glowing translucent oval bowl, unlike anything else.

Runners-up: Solliden, Varvsholmen (crane), Stensö (boulder + canal), Ängö wooden houses, Malmen lane, Fredriksskans star fort.

Not recommended without more research: Skälby, Kalmar Dämme, Giraffen, Kulturhus, Kalmar sjukhus, airport.
