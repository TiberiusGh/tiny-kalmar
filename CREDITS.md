# Credits

Tiny Kalmar is built on the work of many people: free 3D models, open map data, an open font, and open-source libraries and tools. Thank you all! The same list is in the game: press **Credits** on the title screen.

| Used for | Work | Author | License |
|---|---|---|---|
| Player and townsfolk characters | [Ultimate Modular Men & Women](https://quaternius.com) | Quaternius | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Sitting, jumping, dancing and talking animations | [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) | Quaternius | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Trees, bushes, rocks, plants and grass | [Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) | Quaternius | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Zebra | [Farm Animals Pack](https://opengameart.org/content/lowpoly-animated-farm-animal-pack) | Quaternius | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Tiger (colours simplified to match the game) | [Running Tiger](https://sketchfab.com/3d-models/running-tiger-fc2c7fd74dd04e39935803b884c77258) | Amil (francescolima74) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Cars, vans, taxis and ambulances | [Car Kit](https://kenney.nl/assets/car-kit) | Kenney | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Park benches (simplified and recoloured) | [Classic Park Bench (Low Poly)](https://sketchfab.com/3d-models/classic-park-bench-low-poly-01a5b64427984632bb44242da3813bb1) | Berk Gedik | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Park benches (simplified and recoloured) | [Bench](https://sketchfab.com/3d-models/bench-07fb4d364c0c4555a14c86e915542378) | Spark | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Park benches (simplified and recoloured) | [Bench Wooden 01](https://sketchfab.com/3d-models/bench-wooden-01-1400c9340d5049589deb43601462ac55) | randombug | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Park benches (simplified and recoloured) | [Park Bench](https://sketchfab.com/3d-models/park-bench-2ee2bc87756d4bf0932d83ab860ddb8f) | RBG_illustrations | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Moored and beached boats (simplified and recoloured) | [Boat](https://sketchfab.com/3d-models/boat-5cdc4fc134e84a8d97fb2d3ffaf5c5fb) | DJMaesen | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Moored and beached boats (simplified and recoloured) | [Wooden Boat](https://sketchfab.com/3d-models/wooden-boat-55118b23a5494e4b81eed831b9f8c871) | o0ozexo0o | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Moored and beached boats (simplified and recoloured) | [Rowing Boat](https://sketchfab.com/3d-models/rowing-boat-748e9f5262a24a489d10af0d87e0e9f7) | J.J.West | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Picnic tables (simplified and recoloured) | [Picnic Table - Low Poly](https://sketchfab.com/3d-models/picnic-table-low-poly-fe35acda3a5245da8459d1a062e28190) | Derek Flanagan | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Picnic tables (simplified and recoloured) | [wooden bench Wooden chair](https://sketchfab.com/3d-models/wooden-bench-wooden-chair-15mb-2fea1f718c14460882014d80b4b64ccd) | adventurer | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Coastline and street shapes | [OpenStreetMap](https://www.openstreetmap.org/copyright) | OpenStreetMap contributors | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Title font | [Lilita One](https://fonts.google.com/specimen/Lilita+One) | Juan Montoreano | [SIL OFL 1.1](https://openfontlicense.org) |
| 3D engine | [three.js](https://threejs.org) | three.js authors | [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) |
| Collision detection | [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Garrett Johnson | [MIT](https://github.com/gkjohnson/three-mesh-bvh/blob/main/LICENSE) |
| Multiplayer server | [ws](https://github.com/websockets/ws) | ws contributors | [MIT](https://opensource.org/license/mit) |
| Simplifying the 3D models and unpacking them in your browser | [meshoptimizer](https://github.com/zeux/meshoptimizer) | Arseny Kapoulkine | [MIT](https://opensource.org/license/mit) |
| Converting the 3D models | [glTF-Transform](https://gltf-transform.dev) | Don McCurdy | [MIT](https://opensource.org/license/mit) |
| Processing the textures | [sharp](https://sharp.pixelplumbing.com) | Lovell Fuller | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| Turning map data into shapes | [polygon-clipping](https://github.com/mfogel/polygon-clipping) | Mike Fogel | [MIT](https://opensource.org/license/mit) |
| Building and testing the game | [Vite](https://vite.dev) | Vite contributors | [MIT](https://opensource.org/license/mit) |
| Building and testing the game | [TypeScript](https://www.typescriptlang.org) | Microsoft | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| Building and testing the game | [Vitest](https://vitest.dev) | Vitest contributors | [MIT](https://opensource.org/license/mit) |

## Changes to the models

The build scripts in `scripts/` convert the models listed above into the files the game ships in `public/` and `src/**/*Models.json`. They simplify the meshes and bake their colours into small palettes. The avatars are also split into parts and retargeted onto one skeleton. The CC BY 4.0 models are used in this modified form.

## Map data

`data/osm/` holds an OpenStreetMap extract, and `src/kalmar/kalmar-world.json` is derived from it. Both are © OpenStreetMap contributors and available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

## Font

Lilita One is bundled from the [`@fontsource/lilita-one`](https://fontsource.org/fonts/lilita-one) package, so players' browsers never contact Google Fonts.

## Full license texts

`npm run build` writes `dist/licenses.txt` with the full license text of every library bundled into the game. The live game serves it at `/licenses.txt`, and the in-game credits link to it.

## Inspiration

Tiny Kalmar was inspired by [Messenger](https://messenger.abeto.co) by Abeto. It is an independent project and is not affiliated with Abeto.
