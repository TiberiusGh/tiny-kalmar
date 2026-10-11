# Kalmar and Öland: real-world references for modelling

Coordinates are WGS84 lat/lon. "OSM" figures are bounding-box sizes (N-S x E-W) computed from `data/osm/kalmar-raw.json` or Overpass. They overestimate rotated buildings, so treat them as upper bounds.

Confidence tags: [P] verified by looking at real Wikimedia Commons photos (file names listed per entry); [V] verified from a fetched text source; [OSM] from OpenStreetMap geometry/tags; [G] visual guess or from memory, no photo found, so check before locking it in.

Hex values tagged [P] are read from the photo thumbnails (pixel samples where marked 'sampled', otherwise eyeballed from a lit facade). Shadow and white balance shift them by roughly 10%, so treat them as the right hue family, not exact paint codes.

Scale note: Kvarnholmen (the old town island) is about 1 km wide, laid out as a rectilinear Dutch-style grid (Wärnschöld, 1651). Bastions and moat ring most of it. Kalmar slott sits on its own islet to the south.

---

## A. Already in the game

### A1. Kalmar slott (castle)
- Where: south edge of the centre, 56.6580, 16.3555 (OSM relation 1331955, building=castle, ~101 x 86 m incl. walls) [OSM]
- What: Renaissance castle on a medieval core, "Sweden's best-preserved Renaissance castle". Four big round corner towers added 1535+ (Henrik von Cöllen), a central older keep, courtyard with a well (1578), Golden Hall (1576) [V].
- Footprint: roughly square courtyard block, ~70-80 m a side, 3-4 storeys, towers rise higher than the wings [OSM/G].
- Facade [P]: NOT cream-white. Walls are salmon / apricot-pink render `#D09F73` (sampled; lit parts `#E6B07E`), the tall central keep and the round corner towers are the same pink-beige, with lighter pinkish-sand ashlar stone `#C69C74`. The outer walls and ramparts are grey-brown rough stone `#8A8478`.
- Roof [P]: low-pitched dark grey slate/zinc on the wings `#6D6A5F`; towers and keep capped with verdigris copper domes `#A9CEBD` (light mint-green) with slim spires and small lanterns.
- Materials: pink-rendered brick/limestone, grey-stone outer walls, copper domes [P].
- Distinctive [P]: (1) three/four fat round corner towers with bulbous green domes, (2) taller square central keep with a lantern dome and spire, (3) water moat all round with a small timber drawbridge, (4) low grass ramparts and a round stone bastion on the land side, (5) very few windows on the outer faces.
- Around [P]: still dark moat water, mown grass banks, gravel footpath curving in, tall reeds, a few round-crowned trees.
- Sources (Commons): "Kalmar castle (by Pudelek).JPG", "...03.JPG", "...02.JPG"; https://sv.wikipedia.org/wiki/Kalmar_slott ; https://www.kalmarslott.se

### A2. Kalmar domkyrka + Stortorget + rådhuset
- Where: Stortorget, Kvarnholmen, 56.6645, 16.3654 (OSM way 38319501, building=cathedral, baroque) [OSM]
- What: Nicodemus Tessin the Elder's baroque cathedral, built 1660-1703. Cross-shaped plan (apses east and west, cross arms north and south) with NO dome; four lantern-topped corner towers flank the cross arms [V][P].
- Footprint: ~46 x 55 m bbox, ~35-40 m ridge height to lantern tops [OSM/G].
- Facade [P]: walls are warm ochre / orange-yellow render, NOT pale grey and not lemon: about `#D9A25E` in sun (sampled `#C19163` in shade). All pilasters, window surrounds, cornices, quoins and the plinth are pale sandstone grey-beige `#B7A999`, so the building reads as an ochre box with a grey stone "frame" grid. Plinth is rough grey stone `#81745F`. Doors are dark green-grey wood.
- Roof [P]: main hipped roofs are dark slate / near-black `#3E352E` (mostly hidden behind the gables); the four tower caps, small cupolas and lanterns are verdigris green `#8BB4B5` with dark spires and urn finials; triangular pediments over the north/south gables.
- Materials: plastered limestone with sandstone/granite dressings; copper domes [P].
- Distinctive [P]: (1) four square corner towers with green onion/lantern caps (one clock), (2) big triangular pediments on cross-arm gables with a round window, (3) two rows of tall arched windows between pilasters, (4) urn/obelisk finials along the cornice, (5) small columned portal with dark green double doors.
- Stortorget [P]: large open square paved with grey setts `#8C8A84`, pinkish-grey stone strips; planters, lamp posts. Cathedral on the north side.
- Rådhuset [P]: baroque town hall (1690) on the square, 2-storey wide block, pale cream-yellow plaster `#E3D3A0` (older photos grey-beige) with a horizontal-board / shiplap look and brown ornamental window bands and dark brown-framed windows; central pediment with round window and coat of arms; steep hipped roof of red-brown tile `#8A4E38` with two chimneys; plain central door. The tall tower with green cupola in the second photo belongs to the Stadshotell, not the rådhus.
- Sources (Commons): "Kalmar domkyrka i juli 2009, bild 1.JPG", "Kalmar domkyrka, juli 2015d/f/b.jpg"; "Kalmar rådhus, Stortorget, Kvarnholmen, 2015.jpg", "Kalmar rådhus och Calmar Stadshotell vid Stortorget, 2015.jpg", "Kalmar rådhus ny.jpg", "Kalmar - KMB - 16001000278004.jpg"; https://sv.wikipedia.org/wiki/Kalmar_domkyrka

### A3. Lilla Torget
- Where: Kvarnholmen, 56.6629, 16.3669 (OSM square ~55 x 73 m) [OSM]
- What: small, intimate square near the east end of the old town.
- Facade colours: low 1-2 storey wooden/plaster houses in ochre `#D9B26A`, pink `#D9A5A0`, off-white `#EFE8D8`, with red tile roofs [G].
- Ground: cobbles and a few trees.
- Exaggerate: (1) pastel house row with small gables, (2) cobble paving, (3) a single tree/bench centre, (4) low eaves.
- Source: https://www.visitkalmar.se

### A4. Larmtorget + Vasabrunnen
- Where: 56.6628, 16.3610 (OSM square ~66 x 64 m); fountain node 56.66267, 16.36115 [OSM]
- What: central square on Kvarnholmen where the Kalmar Teater stands on one side. Vasabrunnen is tagged artwork by sculptor Nils Sjögren [OSM].
- Fountain [P]: patinated bronze, dark green-black `#2F4A3C` with brown highlights, a low round basin with relief panels around the rim, a tall dark column/pedestal and a small dynamic bronze figure on top (arm raised with sword/spear).
- Square [P]: wide open pavement of grey-pink setts and stone strips `#9C9690`, no greenery in the middle, bare trees at the edges, cafe awnings and bikes.
- Buildings around [P]: not yellow. The long facades on the square are WHITE plaster `#F2F2EE`, 2-3 storeys, with mint-green copper mansard roofs `#7FA593`; the old photo shows the same houses with dark grey mansard roofs and dormers. A yellow ochre building appears at the left edge, red-tiled houses on the far side.
- Exaggerate: (1) tall dark fountain column with a bronze figure on top, (2) round basin with relief, (3) open paving, (4) white buildings with green roofs.
- Sources (Commons): "Larmtorget in Kalmar Sweden with Vasabrunnen and Kalmar Theatre May 2022.jpg", "Ludvigshuset Kalmar Larmtorget May 2022 01.jpg", "Storgatan Larmtorget 1904.jpg"; OSM node 9664281439.

### A5. Kalmar teater
- Where: Larmtorget, 56.6628, 16.3602 (OSM way 91265009, amenity=theatre, ~66 x 47 m bbox) [OSM]
- Facade [P]: bright WHITE plaster `#F2F2EE` (not yellow), neoclassical, 2 storeys with a higher central block and a small clock/crest at the gable, grey granite plinth `#8C928D`. Ground floor has a row of round-arched openings (three tall dark red-brown double doors under an arcade, with "KALMAR TEATER" lettering and wall lanterns); upper floor has tall arched windows with dark red-brown frames and glazing bars.
- Roof [P]: low hipped roof, barely visible, dark grey; no portico or pediment on the front, just a flat facade with shallow cornice.
- Exaggerate: (1) white block with a taller stage tower in the middle, (2) rows of arched windows with dark red frames, (3) three arched doorways with steps, (4) lanterns by the door.
- Sources (Commons): "Kalmar theatre Larmtorget Kalmar Sweden May 2022 01.jpg", "Kalmar Theatre Larmtorget Kalmar Sweden entrance May 2022 02.jpg", "Olof Palmes gata Kalmar teater Frimurarehuset Kalmar Sweden May 2022 01.jpg"; OSM way 91265009.

### A6. "Unionsmonumentet"
- OSM has a node `historic=monument; name=Unionsmonumentet` at 56.66209, 16.36035, inside Unionsparken (park ~63 x 133 m, 56.6622, 16.3598), right beside Larmtorget [OSM].
- Appearance [P]: NOT an obelisk. It is a bronze group by Roj Friberg: about a dozen standing robed figures (kings, bishops, nobles of the 1397 union) shoulder to shoulder in a shallow crescent, in front of a tall, slightly curved wall of rough grey-brown concrete/stone `#8E8478` (~3 m high, roughly 8 m wide). Figures are brown bronze `#8A5A3C`, with one taller crowned figure in the middle in green patina `#4F7F6A`. A ring of cobblestones edges the base, set on a gravel path with lawn and big trees behind; a yellow plaster building shows through the trees.
- Separately `Unionsstenen` (historic=memorial) at 56.66047, 16.35163 near Slottsvägen [OSM, no photo].
- Source (Commons): "Unionsmonumentet - Roj Friberg-1.jpg"; OSM nodes 5442215023 and 1620666494.

### A7. Gamla vattentornet (old water tower)
- Where: Kvarnholmen, 56.6637, 16.3599; OSM footprint only ~13 x 16 m [OSM]
- Shape [P]: slim round (cylindrical, very slightly tapering) red-brick tower about 8-10x taller than wide; a pale stone-coloured arcade frieze of small arches and a ring of corbels just below the top, then a crenellated brick parapet with flag poles on top. Not a bulging tank: the tank is hidden inside the same drum, the top is only slightly wider than the shaft.
- Facade [P]: red brick `#A45742` (sampled, sunlit side; shaded side `#7D4231`), thin pale bands and dark window slits in vertical rows (4-5 columns of narrow windows), pale limestone cornice and trim `#C9B9A0`. At the foot sit a low brick annex and a small stone gate beside the water; the tower rises from trees and the old moat.
- Roof [P]: none visible; flat crenellated top, no cone.
- Exaggerate: (1) tall slim brick cylinder, (2) crenellated/arcaded crown with flags, (3) rows of narrow dark windows, (4) skyline visibility from everywhere.
- Sources (Commons): "00 4123 Kalmar gamla vattentorn.jpg", "Kalmar gamla vattentorn, Kvarnholmen, 2015.jpg", "Kalmar gamla vattentorn 1.JPG", "Kalmar gamla vattentorn 2.JPG"; OSM way 91072716.

### A8. Kattrumpan
- It is NOT a building: Kattrumpan is "the eastern, tapering part of Kvarnholmen" [V]. Includes a swimming spot where Holmporten gate stood, Klapphuset on the NW shore facing Varvsholmen, and the Sjöfartsmuseum (Södra Långgatan 81) [V].
- Look [P]: a quiet street of low 1-2 storey wooden houses, many in falu-red board `#7A3B2C` with white window frames, others pale butter yellow `#E7D7A4` or pink, all with orange-red clay-tile roofs `#B8573C`, set directly on cobbled streets. Climbers (ivy) on the red houses. At the north-east shore, a flat grass park with a stone ramparts wall, a red-roofed yellow villa (Klapphuset area, yellow plaster `#E4D08A` with red tile roof and a little green-copper turret), benches, a black steel cat sculpture, and water beyond. Next door sit the grey Sjöfartsmuseum and the tall brick Ångkvarnen.
- Make it a pointed peninsula/spit at the east end of the old-town island: small wooden houses, a bathing jetty, low stone walls, water on three sides.
- Sources (Commons): "SWE Kalmar, Norra Langgatan 004.jpg", "Bastionen Regeringen Kalmar.jpg", "Bengt Silfverstrand Kattpar.jpg", "Kalmar sjöfartsmuseum, 2015b.jpg"; https://sv.wikipedia.org/wiki/Kattrumpan

### A9. Tullhuset
- Where: Tullhamnen / Skeppsbrogatan quay, harbour side of Kvarnholmen, built 1886 by Carl Herman Öhnell [P title]; near Tullbron 56.6624, 16.3571 [OSM].
- Look [P]: a long, 2-storey neoclassical customs house facing the quay: warm off-white / pale cream plaster `#EFEBDD` with pilaster strips and projecting gabled bays (a pair of triangular-pedimented bays in the front), regular rows of tall white-framed windows, dark green-grey awnings over the ground-floor arcade, a lower 1-storey wing to the right. Low-pitched roof of grey-blue sheet metal `#6E767A` with a few chimneys.
- Around [P]: wide stone quay with a timber fender edge, open water in front.
- Exaggerate: wide white block with two gabled bays, row of dark awnings, grey roof, chimney pair.
- Sources (Commons): "Tullhuset Kalmar 1886 Carl Herman Öhnell - May 2022.jpg", "Kalmar Tullhamnen Skeppsbrogatan with Tullhuset from 1886 on the right - May 2022.jpg", "SWE Kalmar, Kavaljersparken 001.jpg"

### A10. Stadsparken
- Green belt on the old rampart/moat (Dryaden park ~88 x 153 m, 56.6625, 16.3567) [OSM]. Bastion Dryaden bunker node at 56.6624, 16.3572 [OSM].
- Look [P]: wide mown lawns `#6FA64A`, tall mature broadleaf trees incl. weeping willows and a few conifers (deep green `#3F7A3C`), still ponds of the former moat `#4C86A8`, a small stream lined with big rounded boulders (grey `#A8A8A2`) and reeds/irises, flowerbeds (pink/purple rhododendrons), curved gravel paths `#CBB98E`.
- Signature props [P]: oversize wooden mushroom shelters: a honey-oak hollow trunk `#D9A24A` with a bench inside and a dark green-grey rounded cap `#5C6B62`; a white-walled glass pavilion with an open beamed ceiling (concert hall); the grey stone castle wall and keep show above the trees.
- Exaggerate: round trees, curved pond, boulder-edged stream, mushroom hut, earth bastion with sloped grass sides.
- Sources (Commons): "SWE Kalmar, Stadsparken 006.jpg", "SWE Kalmar, Stadsparken 004.jpg", "SWE Kalmar, Stadsparken 002.jpg", "Musik, Stadsparken Kalmar - 20250715 - 04.jpg"

### A11. Kalmar konstmuseum
- Where: 56.6608, 16.3560 (OSM way 91931339, ~22 x 25 m, tagged museum) [OSM]
- Look [P]: not white. A near-black cube clad in overlapping scale-like dark panels `#2A2D33` (blue-black, shingled), 3-4 storeys, flat roof, stepped block volumes, only a few small square punched windows plus a ribbon of glass at ground and top (clerestory). Low 1-storey pale pavilion with white walls and a light roof beside it.
- Around [P]: sits in Stadsparken on a lawn beside the moat pond, tall trees, red flowerbeds, flagpoles with banners.
- Exaggerate: (1) black shingled cube, (2) glass band on top, (3) tall flagpoles, (4) lawn and water.
- Sources (Commons): "Kalmar Konstmuseum 01.JPG", "Kalmar Konstmuseum 2008 maj.jpg", "Kalmar. Kalmar konstmuseum 0.JPG"

### A12. Kalmar centralstation
- Where: 56.6615, 16.3600 (OSM way 90965009, building=train_station, levels=2) [OSM]
- Look [P]: 2-3 storey station building in cream / pale-yellow plaster `#E6D9A8` (platform side slightly more ochre `#D9BE7C`) with white window frames and arched ground-floor openings. The central block has a tall dark mansard (steep, slate-black `#1C1E27`) with dormers, a small round clock under the gable and a little corner turret with pointed cap; the long wing beside it has a lower hipped roof clad in green copper `#A6B6AF`. Blue awnings over the ground floor, a long flat platform canopy on the track side.
- Around [P]: paved forecourt with square setts, small trees, grey/black commuter trains with rounded fronts on the tracks.
- Exaggerate: (1) black mansard with clock and turret, (2) green-roofed wing, (3) long platform canopy, (4) train.
- Sources (Commons): "Sweden-Kalmar Central Station.jpg", "Kalmar centralstation maj 2022.jpg", "Kalmar centralstation, 2021.jpg", "Öresundståg at Kalmar Centralstation - panoramio.jpg"

### A13. Linnéuniversitetet (Kalmar campus)
- Where: Universitetskajen on the waterfront, 56.6593, 16.3627 (OSM university area ~ 3 x 2 city blocks) [OSM]. Opened 2021 [V].
- Library [P]: a long, low 3-storey box clad in mustard / golden-yellow faceted panels `#D9A81C` (eyeballed, sampled in shade `#977219`) with a thin dark grid of joints, dark ribbon windows and a big glass section in the upper middle, flat roof, "Linnéuniversitetet" lettering on top. Directly on the quay, with a row of blue-painted posts standing in the water `#2F7FD0`. A tall dark grey/brown-brick tower with a lattice of windows rises behind it.
- Other building [P]: an older library photo shows a light timber-and-glass pavilion: wood-clad box `#B07A4E` under a grey metal pitched roof with white eaves and full-height glazing.
- Exaggerate: (1) big yellow faceted block, (2) glass facade bands, (3) quay with blue posts, (4) guest-harbour boats.
- Sources (Commons): "Linneuniversitetets bibliotek Kalmar maj 2022.jpg", "UniversityLibraryKalmar1702101.jpg"; https://sv.wikipedia.org/wiki/Linnéuniversitetet

### A14. Krusenstiernska gården
- No usable photo of the building found on Commons (search returned only people and a garden with a red timber fence) [G]. It is a historic townhouse block on Kvarnholmen, preserved as a museum home from the 1700s. Make it a courtyard compound: 2-storey plastered main house in ochre/yellow `#D8B567`, white window frames, hipped roof in red tile `#9E4A36`, low wooden outbuildings in falu red `#8E2F22`, a cobbled yard [G].
- Exaggerate: (1) front gate/passage, (2) tall chimneys, (3) symmetrical windows, (4) small garden.

### A15. Guldfågeln Arena
- Where: 56.6908, 16.3153 (56°41'27"N 16°18'55"E) west of town [V].
- What: Kalmar FF football stadium, 2011, Tengbom architects; 150 x 118 x 21 m, two tiers on all sides, three on the west stand; 12,182 capacity [V].
- Facade [P]: a translucent polycarbonate skin, in daylight a dull milky grey `#899495` showing the structure behind, with big gold lettering "GuldFägeln Arena" and a gold rooster crest. At dusk the same skin glows saturated red `#C0302A` (Kalmar FF) along the whole low, long facade. Low profile (about 21 m): roof is a thin white canopy on grey steel trusses, floodlights on the rim, pitch bright green.
- Exaggerate: (1) rounded-rectangular low bowl, (2) glowing red translucent skin, (3) floodlights on the rim, (4) green pitch with white lines.
- Sources (Commons): "Guldfågeln Arena 2010-11-22 001.jpg", "Guldfageln arena fasad.jpg", "Guldfageln arena.jpg"; https://sv.wikipedia.org/wiki/Guldfågeln_Arena

### A16. Kalmarsundsbadet
- Correction [P]: Kalmarsundsbadet is a public BEACH, not a swimming hall. Flat sand beach `#C9A877` with dry grass behind, a long wooden pier running out into the sound with a small pavilion at its end, reeds `#9AA05A`, grass lawn with a paved path, and the castle silhouette visible across the water. Sand-sculpture events are held here; red-timber houses and trees back the shore.
- Look: low and flat, very wide; water blue-grey `#4C86A8`.
- Exaggerate: long timber pier with a round pavilion, sand, reeds.
- Sources (Commons): "Kalmarsundsbadet augusti 2022.jpg", "Sandslott, Kalmarsundsbadet - 20250715 - 03.jpg", "SWE Kalmar, Kalmarsundsbadet 001.jpg"

### A17. Ölandsbron (Öland Bridge)
- Where: from Kalmar mainland (south of town, ~56.6455, 16.38) east across Kalmarsund to Färjestaden ~56.658, 16.448 [G]. Runs roughly west-east.
- Dimensions: 6,072 m long, 13 m wide, 155 concrete spans, max height 41.69 m, min clearance 6.65 m, hump at the west end gives 36 m of sea clearance, six main spans of 130 m, opened 30 Sep 1972, reinforced concrete [V].
- Ratio: length 6072 : hump height 42 = ~145:1. In a tiny planet, compress length but keep the single hump on the Kalmar side and a long low flat run to Öland.
- Look [P]: pale beige-grey concrete `#BDB9A8` (sampled lit pier `#B2AE94`, shaded `#736B58`). The deck is a thin slab with a light steel railing and a continuous row of tall slim lamp posts on the side. The piers are chunky tapering rectangular columns, in tall pairs on the hump (near the Kalmar end the columns are heavy, pairs joined by a haunched beam) and singles on the long low run. Seen from far the hump is a smooth shallow arch and the rest a very thin straight line.
- Exaggerate: (1) one big arch hump near Kalmar (3-5x), (2) many evenly spaced piers, (3) low flat run to Öland, (4) lamp posts.
- Sources (Commons): "00 2674 Öland bridge - Schweden.jpg", "Ölandsbron 02.JPG", "Ölandsbron augusti 2018.jpg"; https://en.wikipedia.org/wiki/%C3%96land_Bridge

### A18. Jordbroporten / city wall / Bastion Dryaden
- Jordbroporten: 56.6617, 16.3644, a baroque-style gate in the old fortification (OSM info point) [OSM]. Bastion Dryaden: 56.6624, 16.3572, earth bastion with a bunker [OSM].
- Gate look: stone portal with an arched opening, pale stone/limestone `#D8D2BF` with a dark tiled cap; flanking earth ramparts of grass `#6FA64A`, a moat `#4C86A8` [G].
- Exaggerate: (1) pointed bastion arrowheads in plan, (2) arched gate with a small cupola, (3) sloped grass banks, (4) moat water.

---

## B. New candidates (full entries, ranked by visual interest)

### B1. Ångkvarnen / Kalmar läns museum
- Where: Skeppsbrogatan, 56.6644, 16.3705 (OSM way 91285833, ~71 x 61 m; surrounding "Kvarnen" area 113 x 132 m) [OSM]
- What: former steam mill (until c.1957), museum since 1987; Kronan warship exhibition occupies a floor, with cannons at entry [V].
- Look [P]: big 5-6 storey red-brick industrial block `#A8604C` (sampled warm brick `#B17260`) with pale sandstone-coloured bands, arches and corner trim `#C9B896`, rows of tall narrow arched windows, a stepped/pedimented gable and a taller square brick tower with a crenellated top and pale arched belfry openings at the west end. Roofs are low and dark. In front stands a separate pale sage-green neoclassical building `#AFC6BC` with green awnings and a hipped roof.
- Around [P]: cobbled forecourt with parked cars, a red-painted timber fence, quay and red/yellow harbour boats in the water.
- Exaggerate: (1) giant mill block with a taller crenellated tower, (2) rows of tall narrow windows, (3) pale banding on brick, (4) cannon out front.
- Sources (Commons): "Kalmar läns museum (f.d. ångkvarnen i Kalmar) i juli 2009.JPG", "Kalmar läns Museum 2015 02.JPG", "Kalmar Tullhamnen Skeppsbrogatan with Tullhuset ... May 2022.jpg" (distant view); https://sv.wikipedia.org/wiki/Kalmar_läns_museum

### B2. Kalmar Sjöfartsmuseum
- Where: Södra Långgatan 81, Kattrumpan, ~56.665, 16.371 [V/G]
- What: 1889 villa built for stove maker Olof Andersson; museum since 1942, ~5,000 objects [V].
- Look [P]: NOT a cream villa with a steep gable. A 2-storey Italianate palazzo in grey-taupe plaster `#9A9484` (eyeballed, shade-affected) with a rusticated lower storey (horizontal grooved bands) in a slightly lighter grey, rows of round-arched upper windows with balustrade sills, one corner balcony on a bay, a deep bracketed cornice and a very low hipped roof with terracotta-red eaves and tall chimneys. Dark brown window frames; ship models visible in a ground-floor window. A tall plain plank fence in light grey-beige runs along part of the street side.
- Around [P]: cobbled street, next to the red-brick Ångkvarnen.
- Exaggerate: (1) corner balcony, (2) arched windows, (3) bracketed cornice, (4) ship model in the window.
- Sources (Commons): "Kalmar sjöfartsmuseum.jpg", "Kalmar sjöfartsmuseum, 2015a.jpg", "Kalmar sjöfartsmuseum, 2015b.jpg", "Sjöfartsmuseet Kalmar sept 2024.jpg"; https://sv.wikipedia.org/wiki/Kalmar_sjöfartsmuseum

### B3. Stadsbiblioteket Kalmar
- Where: 56.6653, 16.3571 (OSM way 91265006, ~76 x 44 m) [OSM]
- Look [P, ambiguous]: Commons shows two different buildings. (a) "Kalmar stadsbibliotek, Kalmar public library, 2011.jpg": a low, wide red-brick `#9A5B44` building with white-painted board cladding on the upper band, shed/flat roofs and a taller brick stair-tower behind, a "STADSBIBLIOTEK" sign, gravel forecourt. (b) "Kalmar stadsbibliotek.jpeg": a pale grey modernist box clad in grid panels `#C9CCC6` with a thin green copper-edged hipped roof, "BIBLIOTEK" sign and orange-brown wooden doors, which looks like the older library. Use (a) as the current look; (b) as an alternative. Which one stands at OSM way 91265006 is not confirmed.
- Lower priority.
- Sources (Commons): "Kalmar stadsbibliotek, Kalmar public library, 2011.jpg", "Kalmar stadsbibliotek.jpeg", "Kalmar stadsbibliotek, 1949.jpg"

### B4. Fredriksskans
- Where: north tip of Kvarnholmen, ~56.6663, 16.3624 (Fredriksskansgatan, with bridge 56x45 m) [OSM]
- What: 17th-century earth fort site; today it is occupied by the Fredriksskans IP sports ground [P].
- Look [P]: the photographed landmarks are the athletics/football ground: a long low stand with a pale roof and red-brown seats `#B05A4A`, bright green pitch, red running track `#B8503F`, white floodlight masts, and the entrance gate: a gable-roofed gate house with a pale pinkish-grey painted gable `#C9B4B8`, white trim, terracotta tile roof `#C4503A` on sandstone-yellow brick pillars `#C4A47E` and dark plank double gates. No star-shaped fort silhouette is visible in the photos; the ramparts are not photographed.
- Exaggerate: gate house with red tiles, track and pitch, floodlight masts.
- Sources (Commons): "Fredriksskans IP Augusti 2021.jpg", "Fredriksskans.JPG", "Fredriksskans.jpg"

### B5. Varvsholmen
- Where: 56.6695, 16.3763, an island/peninsula ~431 x 568 m [OSM]
- What: former shipyard island north-east of the old town, faces Kattrumpan across the strait [V].
- Look [P]: now a modern waterfront, not industrial sheds. The Science Park building is a curved 3-storey block in cream-white render `#E6DABB` with bands of teal-framed ribbon windows, a round corner tower with a flat disc roof, and a deep-blue end wall `#2D4A8C`; a marina of sailing yachts and red buoys lies in front. The shore is grass and reeds, with a tree-covered knoll and a skyline of new white/grey apartment blocks across the water. A causeway road with a cycle lane links it.
- Exaggerate: curved cream building with teal windows, marina masts, wooded knoll.
- Sources (Commons): "Kalmar - Varvsholmen-1 21082015-AP.JPG", "Varvsholmen Kalmar.jpg", "Kalmar - Varvsholmen-2 21082015-AP.JPG", "Science Park, Varvsholmen, Kalmar juni 2009.jpg"

### B6. Ängö
- Where: 56.6719, 16.3697, island ~964 x 897 m [OSM]; connected by Ängöleden bridges [OSM].
- Look [P, distant only]: a shoreline row of 3-storey housing in pale yellow / cream plaster `#E1C9A3` (some `#C0A780` ochre) under orange-red tile roofs `#B8573C`, set behind a grass shore, reeds and a sand heap/jetty. Not obviously wooden. No close-up photo found, so the 1-2 storey wooden cottage idea stays [G].
- Exaggerate: row of gable-front houses with red roofs along the water, small jetty.
- Source (Commons): "Ängö från Kvarnholmen Kalmar.jpg" (other results were unrelated)

### B7. Malmen (wooden houses)
- Area just outside the old wall (west of Västra Vallgatan), small wooden houses from the 1800s [G]. No photo found on Commons (search returned nothing); the falu-red and yellow wooden houses seen in the Kattrumpan photos (A8) are a good stand-in.
- Colours: falu red `#8E2F22`, ochre `#D3A94E`, light grey `#C8C6BD`, white trim; 1-2 storeys, steep roof, outhouses [G].
- Exaggerate: a lane of colourful narrow houses with picket fences.

### B8. Stensö
- Where: 56.6417, 16.3194 (56°38'30"N 16°19'10"E) [V]
- What: peninsula separated from the mainland by a canal; recreation with trails, camping, minigolf; landing place of Gustav Vasa on 31 May 1520, with a memorial boulder (1933) on small stones [V].
- Look [P, weak]: one old black-and-white photo shows a huge grey boulder balanced on stones at the top of a rounded grass mound (the memorial), dry tall grass around. Nearby streets have small wooden houses in yellow `#E4D08A` and green `#7E9A6A` with red tile roofs. Aside from that no usable photos (results were a lighthouse sign and fish).
- Exaggerate: boulder-on-stones monument on a grass hill, a canal with a tiny bridge, pine trees, minigolf flags.
- Ground: sandy beach, pines, rocks [G].
- Sources (Commons): "Stensö udde - KMB - 16000300028808.jpg", "Stensö övre ensfyr oktober 2022.jpg"; https://sv.wikipedia.org/wiki/Stensö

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
- Look [P]: darker than guessed. Thick-layered limestone, stacked like pancakes: grey-brown `#6A6258` with pale grey-beige `#A29482` on lit layers, orange and white lichen patches, some stacks with broader flat "mushroom" tops, others tall thick columns up to ~5 m; bare pale flat limestone platform `#BDB5A2` between them, pools, and a rocky shoreline with grey-blue sea `#4C86A8`. Behind: green shrubs, a flagpole and a white house.
- Exaggerate: chunky layered pillars of varied heights, mushroom caps, flat pale rock floor, sea.
- Sources (Commons): "Byrums raukar april 2021 01.jpg", "Byrums raukar, Öland 04.jpg", "Byrums raukar, Öland 03.jpg"; https://sv.wikipedia.org/wiki/Byrums_raukar

### C2. Borgholms slottsruin
- Where: 56.8706, 16.6433 (56°52'14"N 16°38'36"E), by Borgholm [V].
- Stone ruin: medieval 1281, rebuilt as a bastion fort in the 1500s, big baroque palace 1669-1681 burned out in 1806 [V/en].
- Look [P]: roofless walls in weathered grey-tan limestone `#A8997F` (warm beige-grey, not pale white), glowing yellow-tan in low sun; rows of empty rectangular and arched window holes, a big round corner tower with two openings, battered (sloped) lower walls of rough ashlar and a stepped bastion edge. Huge empty courtyard of grass and gravel `#7A7A4A`; long dry grass and wildflowers (pasque flowers) around the base.
- Exaggerate: roofless window rows, a tall round tower, sloping bastion walls, grass courtyard.
- Sources (Commons): "Borgholms slott Sk09 C.jpg", "Borgholm castle ruin.jpg", "Borgholms slotts ruin.jpg", "Backsippa vid Borgholms slott.jpg"; https://sv.wikipedia.org/wiki/Borgholms_slott

### C3. Solliden
- Where: 56.8653, 16.6344 (56°51'55"N 16°38'04"E), 1 km from the ruin [V].
- Royal summer villa by Torben Grut, 3 storeys [V]. Look [P]: Italianate villa in WHITE plaster `#F3E5E3` (very pale pink-white; no red roof) with a low hipped roof of grey sheet metal and tall white chimneys, an arched loggia and arcade on the garden side, small arched windows, a stepped composition of cubic volumes with a flat-roofed side wing.
- Garden [P]: very formal: clipped round topiary balls and cones, red and yellow flower beds `#C73A3A`, hedges, a large terracotta urn, a gravel forecourt with a small fountain `#CBB98E`, wide lawn.
- Exaggerate: white cube villa with arched loggia, round clipped bushes, red beds.
- Sources (Commons): "Solliden.JPG", "Schloss Solliden-4 21082015-AP.JPG", "Solliden Sk12 C.jpg", "Solliden Sk13 C.jpg"; https://sv.wikipedia.org/wiki/Solliden

### C4. Ölands djurpark (Färjestaden)
- Where: Algutsrum, near Färjestaden and the bridge landing [V]. Founded 1974, ~30,000 m2 in Öland's largest oak forest [V]. About 350,000 visitors a year [V].
- Signature: ~100 species (tigers, lions, chimpanzees, lemurs, capybaras, zebras, flamingos, toucans), one roller coaster, 17 carousels, a Ferris wheel, and a water park [V].
- Look [P]: the entrance is a low yellow wooden building `#E3C46E` with a dark roof and a huge inflatable clown in a red jacket `#C8302F` and black top hat, giraffe and elephant statues, clipped cypress in pots. The water park has turquoise pools `#3FB5D0` and bright blue spiral slides `#2D7DD2` among green trees, with a large car park beside. Tigers (orange, black stripes) and crested macaques are the signature animals.
- Exaggerate: (1) inflatable clown at the gate, (2) blue spiral slides, (3) giraffe / elephant statues, (4) the rollercoaster loop poking out of oaks [V, not seen in photos].
- Sources (Commons): "Djurpark Öland.JPG", "Ölands Djur & Nöjesparks Vattenland - panoramio.jpg", "Macaca nigra in Ölands Zoo.jpg", "2010-05-22 06-05 Schweden 0896 Öland, Färjestaden, Djurpark (4731695195).jpg"; https://sv.wikipedia.org/wiki/Ölands_djurpark

### C5. Ölands väderkvarnar (windmills)
- Öland has hundreds of windmills (a few hundred originally) [G]. The classic Öland mill is the post mill (stubbkvarn) [P]: a tall, narrow wooden box body on a stout central post braced by four slanting trestle legs, a small ladder at the back, and a pitched shingle/board roof.
- Look [P]: body clad in vertical boards, either tarred black `#262427` or weathered silver-grey wood `#8C8478`; roof black or grey shingles; four long open lattice sails (crossed slats) on a wooden shaft, set in an X, black/dark brown `#3A2F28`, not white. Surroundings: short grass, a red timber cottage nearby, sometimes modern buildings behind. Dutch/round mills were not found in the photos.
- Exaggerate: boxy body on slanting legs, big lattice X-sails, ladder, grass.
- Sources (Commons): "Kvarnkungen, stubbkvarn i Björnhovda, Öland.jpg", "Väderkvarn-1 - Flickr - Ragnhild & Neil Crawford.jpg", "Väderkvarn, Borgholm - 20250712 - 10.jpg"

### C6. Eketorps borg (ring fort)
- Where: south-east Öland on Stora alvaret, Gräsgård parish [V]; ~56.2933, 16.4833 [G].
- Iron Age ring fort: circa 80 m diameter in phase II, dry-stacked limestone wall without mortar; 53 cells in phase II and a hundred timber houses in phase III (medieval) [V].
- Look [P]: the reconstructed wall is dry-stacked limestone in warm tan-pink-grey `#A38B72` (pale in sun `#C2B49A`), about 5 m high with a crenellated top (square merlons) and a timber walkway with a plank rail inside; a gatehouse, a small stone tower with a pitched roof of dark red-brown tile `#6E4040` and an arched opening; turf-roofed low huts `#6B7A45` inside; grass `#7FA050` and flat alvar outside. The wall is a ring seen as long horizontal bands.
- Exaggerate: perfect round wall with a gate gap and a small tiled gatehouse, crenellations, grass-roofed huts inside, flat alvar around.
- Sources (Commons): "Eketorps borg 23.JPG", "Eketorps borg 36.JPG", "Eketorps borg 10.JPG", "Eketorps borg 21.JPG"; https://sv.wikipedia.org/wiki/Eketorps_borg

### C7. Gettlinge gravfält (stone ship)
- Where: southern Öland, Södra Möckleby parish, between Gårdstorp, Gettlinge, Klinta; west coast ridge ~56.35, 16.4 [V/G].
- Stone ship 30 m long made of 23 upright granite blocks, ~250 graves originally, 200+ surviving, 2,000-year span (1000 BC to 1050 AD); big limestone slabs mark the site [V].
- Look [P]: rows of upright rounded boulders, grey granite with lichen `#8F8F89` and pink-grey tinge, heights from knee to chest, with a few much bigger slab stones at the ends (bow/stern), standing in dry straw-yellow grass `#B8B27A` and bare sandy patches `#BDB08A`. A tiny windmill and the sea are on the horizon; a black info board stands at the entrance.
- Exaggerate: ship outline with taller bow and stern stones, scattered round stones, dry grass.
- Sources (Commons): "Gettlinge Gravfält, Gettlinge, Mörbylånga, Kalmar 02.jpg", "...03.jpg", "...04.jpg", "...05.jpg"; https://sv.wikipedia.org/wiki/Gettlinge_gravfält

### C8. Stora Alvaret
- Landscape: huge flat limestone plain in the south, thin soil, sparse grass and shrubs, few trees, stone walls [V].
- Colours: dry yellow-grey grass `#B8B27A`, bare limestone `#D8D2C0`, spring flower patches yellow `#E8C83C`.
- Exaggerate: totally flat, long dry-stone walls, lone juniper bush, sheep, a windmill on the horizon.

### C9. Långe Jan (lighthouse)
- Where: south cape (Ottenby), 56.1961, 16.3986 (56°11'46"N 16°23'55"E) [V].
- Sweden's tallest lighthouse: 41.6 m, built 1785 (probably by Russian prisoners of war), painted white 1845. Cylindrical tower on a truncated round base, balcony, lantern [V].
- Look [P]: confirmed. White tower `#F4F1E8` with ONE broad black band `#1F1F1F` about two-thirds up, a small gallery and a red lantern dome `#C8331F` with a tiny finial. Around it: low red-timber cottages `#B3302A` with black roofs and white trim, green trees, a flat pebble beach `#9A9486` and shallow lagoons; the cape is a low, flat grass-and-gravel spit `#A89E5A` (dry olive-tan) surrounded by shallow blue-green water.
- Exaggerate: super tall tapered white tower, a black stripe, red cap, small red cottages at its foot.
- Sources (Commons): "Ölands södra udde 04.jpg", "Ölands södra udde 03.jpg", "Ölands södra udde 02.jpg", "Ölands södra udde - KMB - 16000700026779.jpg"; https://en.wikipedia.org/wiki/Långe_Jan

---

## Palette (recurring Kalmar colours)

| Use | Hex | Basis |
|---|---|---|
| Cathedral wall ochre-orange plaster | `#D9A25E` | [P] domkyrka |
| Rådhus pale cream-yellow plaster | `#E3D3A0` | [P] |
| Castle salmon / apricot render | `#D09F73` | [P] sampled |
| Pale sandstone trim (cathedral) | `#B7A999` | [P] |
| Warm ochre plaster (Kattrumpan houses) | `#E7D7A4` | [P] |
| Station cream plaster | `#E6D9A8` | [P] |
| White plaster (Larmtorget, teater, Solliden) | `#F2F2EE` | [P] |
| Falu red (timber houses) | `#7A3B2C` | [P] |
| Roof tile red-orange | `#B8573C` | [P] |
| Dark slate roof (cathedral, castle, station) | `#3E352E` to `#6D6A5F` | [P] |
| Copper green (domes, mansards) | `#A9CEBD` light / `#8BB4B5` | [P] |
| Red brick (water tower, Ångkvarnen) | `#A45742` | [P] sampled |
| Brick tower pale bands | `#C9B896` | [P] |
| Konstmuseum black cladding | `#2A2D33` | [P] |
| Linnéuniversitetet library yellow | `#D9A81C` | [P] |
| Granite / setts | `#8C8A84` | [P] |
| Weathered concrete (Ölandsbron) | `#BDB9A8` | [P] |
| Water (Kalmarsund, moat) | `#4C86A8` | [G] |
| Grass / ramparts | `#6FA64A` | [G] |
| Gravel path | `#CBB98E` | [G] |
| Alvar / dry grass | `#B8B27A` | [P] Gettlinge |
| Limestone ruin / raukar | `#A8997F` / `#6A6258` | [P] |

Corrections from the photo pass: the cathedral is ochre-orange with grey stone trim (not mustard-yellow, not pale grey); the castle is salmon-pink with grey roofs and green domes (not cream with brown roofs); Larmtorget, the theatre and Tullhuset are white; the art museum is black; Sjöfartsmuseum is grey; windmill sails are black lattice; Byrums raukar are dark grey-brown; Solliden has no red roof.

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

## Psykiatrins hus (house 36), Länssjukhuset Kalmar [researched]

- The new psychiatry building ("Nya psykiatrisjukhuset", house 36) stands inside the Länssjukhuset grounds, on former parking land; it opened in stages from March 2022 (Barometern, 12 Mar 2022), with later moves in 2025 (Nerven 2-2025, Sveriges Radio 6149424).
- Eight storeys, roughly 25,000 m2 (SVT "Här invigs Kalmars nya psykiatrilokaler"; Krook & Tjäder).
- Facade: white cast-in-place concrete with gold-coloured copper sheeting as sun and privacy screens, "white and gold" (Barometern; krooktjader.se/projekt/vard-omsorg/nya-psykiatrisjukhuset-kalmar).
- Shape: low horizontal volume with soft rounded corners, three courtyard formations tied together by a central lift and stair hub (Krook & Tjäder). Part of the roof is a rehabilitation garden, other roofs are green roofs.
- Deliberately placed inside the hospital campus (reduce stigma); won Kalmar's architecture and urban design prize in 2022.
- Game version: two white courtyard blocks with gold vertical fins and green roofs, a taller hub with the entrance and canopy, joined to the main hospital wing by a glass link.
