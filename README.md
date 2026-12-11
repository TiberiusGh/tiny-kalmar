# Tiny Kalmar

Walk around a tiny-planet version of Kalmar and Öland in your browser, with friends.

![Tiny Kalmar: a toon planet with Kalmar castle, the old town and the Öland bridge](public/social-card.png)

## What's in it

- A walkable planet with Kalmar slott, Stortorget and the cathedral, Gamla stan, Ölandsbron, Borgholm, Eketorp, Ölands Djurpark and more.
- Delivery quests and townsfolk to talk to, in Swedish or English.
- Multiplayer: up to 15 players per room see each other walk, sit, row and emote.
- An outfit editor, benches to sit on, boats to row, a ferry and a roller coaster.
- Seasons that follow the calendar.

## Controls

| Keyboard and mouse | Touch |
|---|---|
| **WASD** move, **Shift** sprint, **Space** jump | Drag low on the screen to walk |
| Drag to look around | Drag high to look, pinch to zoom |
| **E** talk, **Q** quests, **L** outfit | Tap **Talk** when it appears |
| **1–5** emojis, **6–0** gestures | Tap yourself to emote |

## Run it locally

You need Node.js 26 (the version the Dockerfile uses). It is pinned in `.nvmrc`, so `nvm use` picks it up.

```bash
npm install
npm start        # game on http://localhost:5173, relay on port 3005
```

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server only (the game runs offline without the relay) |
| `npm run server` | Relay and static server on port 3005 |
| `npm run serve` | Production build, served by the relay on port 3005 |
| `npm test` | Vitest suite |
| `npm run typecheck` | TypeScript check |
| `npm run format` | Format the code with Prettier (CI runs `npm run format:check`) |

To deploy with Docker, run `docker compose up -d --build`. See [docs/deploy.md](docs/deploy.md) for proxies, logs and environment variables.

## How it is built

- **Rendering:** [three.js](https://threejs.org) with a toon pipeline: three-band toon shading, screen-space outlines and a tilt-shift intro camera (`src/render/`).
- **World:** the planet, town and Öland are generated in code from hand-placed "pockets" (`src/kalmar/`). The coastline and street shapes come from OpenStreetMap.
- **Physics:** gravity points to the planet's centre, and a capsule collides with the world through [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) (`src/character/`, `src/physics/`).
- **Multiplayer:** a small WebSocket relay (`server/relay.ts`) with a compact binary state format (`src/network/protocol.ts`). Only position, rotation, outfit and emotes are shared. Quests stay on your own device.

### Rebuilding the 3D models

The converted models are committed, so you only need this to change them. The scripts in `scripts/build-*.ts` read the original packs from `assets/`, which is git-ignored. To regenerate, download the packs listed in [CREDITS.md](CREDITS.md) into `assets/packs/<name>` and `assets/characters/`, then run the matching script, for example `node scripts/build-prop-models.ts`.

## Inspiration

Tiny Kalmar was inspired by [Messenger](https://messenger.abeto.co) by Abeto. It is an independent project and is not affiliated with Abeto.

## How it was made

Tiny Kalmar was built in about two and a half weeks in October 2026 as an experiment in building software with AI coding agents.

- **Building.** Most of the code was written by Claude Code agents, often several at once, each building its own part of the world from a shared brief (`docs/agent-brief.md`). Some smaller jobs ran on other models through Aider. Commits made with an agent carry a `Co-Authored-By` trailer.
- **Checking.** The agents' main feedback loop was the test suite, which covers walkability, collisions, placement, the relay and the protocol, plus a few headless-browser screenshots (`docs/browser-testing.md`).

## Credits and license

Tiny Kalmar stands on the work of many people: the artists behind the 3D models, the OpenStreetMap contributors, the font designer, and the authors of the libraries and tools it is built with. Every one of them is listed in [CREDITS.md](CREDITS.md) and under **Credits** in the game.

The code is released under the [MIT License](LICENSE). Third-party models, map data, the font and the libraries keep their own licenses. Production builds also include `licenses.txt` with the full license texts of the bundled libraries.
