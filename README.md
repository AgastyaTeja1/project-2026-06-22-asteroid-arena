# 🚀 Asteroid Arena

![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?style=flat-square&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-1.6-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Canvas API](https://img.shields.io/badge/Canvas-2D%20API-E44D26?style=flat-square)
![Web Audio](https://img.shields.io/badge/Web%20Audio-API-FF6B35?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

> **Classic Asteroids reimagined** — rotation-thrust inertial physics, asteroid splitting, hunting UFO AI, power-ups, and fully synthesized retro audio — all in your browser with zero dependencies at runtime.

---

## Problem Statement

The original Asteroids (1979) is a design masterpiece: pure rotation-thrust inertia, the addictive splitting asteroid mechanic, and that tense feeling when the small UFO locks on and aims at you. But modern browsers enable something the arcade cabinet never had — real-time procedural audio synthesis, glow-rendered vector graphics, and silky 60 fps physics with frame-rate independence.

Asteroid Arena preserves everything that made the original compelling — the "momentum" of floating in space, the escalating threat of splitting rocks, the pure terror of the small UFO — and wraps it in neon-glow vector aesthetics, four distinct power-ups with duration bars, local high score persistence, pause/mute support, and a game loop that degrades gracefully on slow devices.

The result is a zero-backend, zero-runtime-dependency browser game that loads in under a second, runs at native resolution on any screen from 320px mobile to 4K desktop, and ships as a single Docker container via nginx.

---

## Features

- **Rotation-thrust inertia physics** — your ship floats and drifts; holding thrust accelerates in the direction you face, with realistic momentum and friction
- **Asteroid splitting** — large → 2 medium → 2 small → destroyed; each split produces faster, more erratic fragments with increasing per-level speed bonus
- **UFO AI** — large UFOs fire randomly; small UFOs aim precisely at your position; both wobble sinusoidally and vanish off-screen
- **Four power-ups** — Rapid Fire (3× fire rate), Spread Shot (3-bullet fan), Shield (deflects one hit), Time Warp (slows the world to 35% speed)
- **Extra life system** — earn a life every 10,000 points; random power-up drops include a rare Extra Life pickup when lives < 3
- **Retro Web Audio synthesis** — engine thrust oscillator, bullet beeps, asteroid noise-burst explosions (duration/frequency by size), UFO warble, ascending fanfares — all synthesized procedurally with no audio files
- **Particle system** — colour-coded explosions for asteroids (grey sparks), UFOs (orange/red), ship (cyan/blue); burst and ring emission modes; alpha-fade and deceleration
- **Neon vector rendering** — double-pass `shadowBlur` glow on all entities; irregular asteroid polygons; animated UFO port-lights; thrust flame flicker
- **Persistent high score** — stored in `localStorage`; bonus "NEW HIGH SCORE!" animation on game over
- **Level progression** — waves get more asteroids, faster splits, more frequent UFOs, and a chance of small (accurate) UFOs from level 4+
- **Pause / Mute** — press P or ESC to pause; M to toggle audio; both accessible mid-game

---

## Tech Stack

| Technology | Purpose | Why chosen |
|---|---|---|
| **TypeScript 5.4 (strict)** | Full codebase type safety | Catches bugs at compile time; `noUncheckedIndexedAccess` prevents array OOB |
| **Vite 5** | Dev server + production bundler | Sub-100ms HMR; generates optimised ES2022 bundle with tree-shaking |
| **Canvas 2D API** | Game rendering | Zero-overhead direct GPU-backed pixel drawing; no library bloat |
| **Web Audio API** | Retro synthesized sound | All sounds generated procedurally — no audio files, no network requests |
| **Vitest 1.6** | Unit testing | Same TS config as source; fast parallel test runner; excellent mocking (`vi.spyOn`) |
| **ESLint 8 + Prettier 3** | Code quality | TypeScript-aware linting; consistent formatting enforced in CI |
| **nginx 1.25** | Static asset serving | Production-grade compression, cache headers, security headers |
| **Docker (multi-stage)** | Containerisation | Builder stage never ships to production; runner is minimal `nginx:alpine` |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (index.html)                     │
│  ┌──────────────┐   ┌───────────────┐   ┌────────────────────┐ │
│  │ InputHandler │   │    Renderer   │   │   AudioEngine      │ │
│  │  (keyboard)  │   │  (Canvas 2D)  │   │  (Web Audio API)   │ │
│  └──────┬───────┘   └───────┬───────┘   └────────┬───────────┘ │
│         │ InputState        │ render()            │             │
│         ▼                   │                     │             │
│  ┌──────────────────────────▼─────────────────────▼──────────┐  │
│  │                      GameState                            │  │
│  │  ┌────────┐  ┌──────────┐  ┌──────┐  ┌───────────────┐  │  │
│  │  │  Ship  │  │Asteroids │  │ UFOs │  │    Particles   │  │  │
│  │  └────────┘  └──────────┘  └──────┘  └───────────────┘  │  │
│  │  ┌─────────┐  ┌──────────┐  ┌──────────────────────────┐ │  │
│  │  │ Bullets │  │ PowerUps │  │    CollisionEngine        │ │  │
│  │  └─────────┘  └──────────┘  └──────────────────────────┘ │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  main.ts: requestAnimationFrame loop @ 60fps                    │
│    dt = min((now - prev) / 1000, 1/20)  ← capped delta time    │
│    state.update(dt, inputState)                                  │
│    renderer.render(state, dt)                                    │
└─────────────────────────────────────────────────────────────────┘
```

**Data flow per frame:**
1. `InputHandler.getState()` → snapshot of held keys
2. `GameState.update(dt, input)` → physics, AI, collisions, scoring
3. `Renderer.render(state, dt)` → canvas draw calls
4. `InputHandler.clearFrame()` → flush just-pressed events

---

## Project Structure

```
asteroid-arena/
├── index.html                  # Shell — canvas mount, loading screen
├── src/
│   ├── main.ts                 # Entry point, RAF game loop, resize handler
│   ├── types/
│   │   └── game.ts             # Enums (GameStatus, AsteroidSize, PowerUpType, UFOSize)
│   │                           # and constants (ASTEROID_RADIUS, ASTEROID_SPEED, scores)
│   ├── utils/
│   │   ├── vector.ts           # Vector2D class — all 2D math (add, scale, normalize, wrap-dist)
│   │   └── math.ts             # clamp, lerp, wrapValue, circlesOverlap, circlesOverlapWrapped
│   ├── entities/
│   │   ├── Ship.ts             # Rotation, thrust, inertia, power-up state, cooldowns
│   │   ├── Asteroid.ts         # Irregular polygon, spin, screen-wrap, split()
│   │   ├── Bullet.ts           # Player + UFO bullets, spread-shot factory, UFO-aim factory
│   │   ├── UFO.ts              # Sinusoidal wobble, fire timer, accurate vs random aim
│   │   ├── Particle.ts         # Alpha-fade spark, burst() and ring() factory methods
│   │   └── PowerUp.ts          # Hex-spin pickup, lifeRatio fade, randomType()
│   └── game/
│       ├── AudioEngine.ts      # Web Audio synthesis — thrust oscillator, noise explosions, arpeggios
│       ├── InputHandler.ts     # keydown/keyup listeners, justPressed tracking, clearFrame()
│       ├── CollisionEngine.ts  # Circle-circle with wrap detection; bullet/ship/UFO/powerup pairs
│       ├── GameState.ts        # Master simulation — level/life/score management, UFO spawning
│       └── Renderer.ts         # Canvas 2D draw — neon glow, particles, HUD, menu/pause/transition screens
├── tests/
│   ├── vector.test.ts          # 24 unit tests — all Vector2D operations including wrapped distance
│   ├── math.test.ts            # 18 unit tests — clamp, lerp, wrap, overlap, angleTo, random
│   ├── ship.test.ts            # 26 unit tests — rotation, thrust, shooting, power-ups, respawn
│   ├── asteroid.test.ts        # 16 unit tests — construction, movement, split logic
│   └── collision.test.ts       # 12 unit tests — all collision pairs including wrap-around
├── nginx.conf                  # Gzip, immutable cache headers, SPA fallback, security headers
├── Dockerfile                  # 3-stage: deps → builder → nginx:alpine runner
├── docker-compose.yml          # Production — port 3000, healthcheck
├── docker-compose.dev.yml      # Dev — volume-mounted live reload
├── package.json
├── tsconfig.json               # strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes
├── vite.config.ts
├── vitest.config.ts
├── eslint.config.js
└── .prettierrc
```

---

## Quick Start (Docker)

```bash
git clone https://github.com/AgastyaTeja1/project-2026-06-22-asteroid-arena.git
cd project-2026-06-22-asteroid-arena
cp .env.example .env
docker-compose up -d
```

Visit **http://localhost:3000** — the game loads instantly.

To stop: `docker-compose down`

---

## Local Dev Setup

### Prerequisites

- Node.js ≥ 20
- npm ≥ 10

### Install

```bash
git clone https://github.com/AgastyaTeja1/project-2026-06-22-asteroid-arena.git
cd project-2026-06-22-asteroid-arena
npm install
```

### Run development server

```bash
npm run dev
# → http://localhost:3000
```

Vite provides instant HMR — editing any `.ts` file hot-reloads the page in < 100ms.

### Build for production

```bash
npm run build
# output → dist/
npm run preview   # serve the production build locally
```

### Run tests

```bash
npm test          # single run, all 96 tests
npm run test:watch  # watch mode for TDD
```

### Lint & format

```bash
npm run lint      # ESLint with @typescript-eslint
npm run format    # Prettier (auto-fixes)
```

---

## Controls

| Action | Keys |
|---|---|
| Rotate left | `←` / `A` |
| Rotate right | `→` / `D` |
| Thrust | `↑` / `W` |
| Shoot | `Space` / `↓` / `S` |
| Pause / Resume | `P` / `Escape` |
| Toggle mute | `M` |
| Start / Restart | `Enter` / `Space` |

---

## Environment Variables

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `PORT` | No | `3000` | Docker host port mapping | `8080` |

No server-side environment variables are required — this is a pure client-side application. All state is held in-browser; high scores persist via `localStorage`.

---

## API Documentation

This project has no REST API — it is a fully client-side browser game. There are no network requests at runtime.

**Browser APIs used:**
- `CanvasRenderingContext2D` — rendering
- `AudioContext` — sound synthesis
- `localStorage` — high score persistence
- `requestAnimationFrame` — game loop
- `window.addEventListener('keydown'/'keyup')` — input

---

## Database Schema

No database. High score is stored in `localStorage` under the key `asteroid-arena-hiscore` as a plain integer string.

---

## Game Systems Detail

### Physics

All physics is delta-time based (seconds) for frame-rate independence. The main loop caps `dt` at `1/20s` to prevent tunnelling on slow frames.

- **Inertia**: velocity persists between frames; friction applied as `vel *= (1 - k)^dt`
- **Thrust**: `vel += fromAngle(shipAngle, THRUST_FORCE * dt)`, clamped to `MAX_SPEED`
- **Screen wrap**: `wrapValue(pos, 0, dimension)` for ship and bullets; asteroids use a padded range to avoid pop-in

### Collision Detection

All collisions use circle-circle tests with **wrapping distance** — enabling correct detection when an entity crosses a screen edge:

```
dx = |x2 - x1|; if dx > W/2, dx = W - dx   (same for dy)
overlap = dx² + dy² < (r1 + r2)²
```

### Scoring

| Event | Points |
|---|---|
| Large asteroid | 20 |
| Medium asteroid | 50 |
| Small asteroid | 100 |
| Large UFO | 200 |
| Small UFO | 1,000 |
| Extra life | Every 10,000 points |

### Level Progression

| Level | Asteroids | UFO interval | Small UFO chance |
|---|---|---|---|
| 1 | 4 | 18s | 0% |
| 2 | 5 | 16.8s | 0% |
| 3 | 6 | 15.6s | 0% |
| 4+ | N+3 | ↓1.2s/level | 50% |

---

## Design System

### Colour Palette

| Colour | Hex | Use |
|---|---|---|
| Void Black | `#000011` | Background, deep space |
| Neon Cyan | `#00d4ff` | Player ship, score, life icons |
| Plasma Orange | `#ff4400` | UFO, enemy bullets, explosions |
| Asteroid Grey | `#9aabb8` | Asteroid outlines |
| Shield Blue | `#00aaff` | Shield power-up glow |
| Rapid Red-Orange | `#ff6600` | Rapid-fire power-up |
| Spread Yellow | `#ffdd00` | Spread-shot power-up |
| Warp Purple | `#cc00ff` | Time-warp power-up |
| Extra Life Green | `#00ff88` | Extra life, level transition |

### Typography

Monospace (`"Courier New", monospace`) throughout — consistent with retro terminal/arcade aesthetics.

### Implemented Design Trends

1. **Neon Glow / Neubrutalism accents** — every entity is drawn twice: once with `ctx.shadowBlur` at `12–40px` for glow, once at reduced opacity for the core line; creates the classic vector-glow look without expensive shaders
2. **Motion micro-interactions** — ship thrust flame flickers with `Math.random()` each frame; UFO port-lights pulse with `Math.sin(time)`; power-ups rotate and pulse; stars twinkle individually
3. **Glassmorphism-inspired HUD** — power-up bars use translucent `rgba` fills over the game canvas; life indicators float in the corner without opaque panels
4. **Skeleton / Transition states** — level transition screen scales in with a `lerp(1.4, 1.0, t)` scale animation; menu title pulses brightness; "INITIALIZING..." loading state on first paint

---

## Performance

- **No garbage collector pressure**: Particle arrays are filtered in place each frame; entity pools could be added as future optimisation
- **Capped delta time**: `dt = Math.min(dt, 1/20)` prevents physics explosion on tab-hide/show
- **Starfield**: Generated once at startup as a `Star[]` array; redrawn each frame (fast: 180 arc draws)
- **Canvas state**: `ctx.save()/restore()` used per-entity to avoid state leaks; `shadowBlur = 0` reset before non-glow draws
- **Bundle size**: No runtime dependencies; Vite tree-shakes and minifies to ~12KB gzipped

---

## Security

- **No user input is evaluated** — all "input" is keyboard event codes, never eval'd
- **No network requests** — zero external calls at runtime (no CDN, no analytics, no APIs)
- **No server** — nginx serves static files; no user data ever reaches a server
- **Security headers** via nginx: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection`, `Referrer-Policy`
- **localStorage** stores only an integer (high score) — no PII

---

## Known Limitations

- **No mobile touch controls** — keyboard-only; a virtual joystick overlay would enable mobile play
- **No WebGL renderer** — Canvas 2D is fast but a WebGL/WebGPU renderer would unlock hundreds of particles
- **Single player only** — no multiplayer; WebSocket-based co-op is theoretically feasible
- **No audio on iOS** — Web Audio requires a user gesture; the first Enter/Space keypress to start the game triggers `AudioContext.init()` which satisfies the gesture requirement on most browsers, but iOS Safari has stricter rules
- **High score is local** — no global leaderboard
- **UFO pathfinding is simple** — UFOs move in a sine wave; a proper A* or flocking behaviour would be more interesting

---

## Deployment Guide

### Railway

```bash
railway login
railway init
railway up
```

Railway auto-detects the `Dockerfile` and deploys to a public URL.

### Fly.io

```bash
fly launch --dockerfile Dockerfile
fly deploy
```

### DigitalOcean App Platform

1. Connect your GitHub repo
2. Select **Dockerfile** as the build method
3. Set port to `80`
4. Deploy — DigitalOcean builds and serves the container

### VPS / Ubuntu

```bash
apt install docker.io docker-compose-plugin -y
git clone <repo>
cd <repo>
docker compose up -d
# Optionally put nginx reverse-proxy in front for HTTPS
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Write code + tests (maintain ≥ 90% coverage on new logic)
4. Run `npm test && npm run lint` — must pass
5. Open a PR against `main` with a clear description

**Coding standards:**
- Strict TypeScript — no `any`, no `!` non-null assertions without comment
- No comments explaining *what* (names do that); comments only for non-obvious *why*
- Entity classes are pure game logic — no DOM or Canvas references inside entities
- All randomness goes through `Math.random()` (mockable in tests via `vi.spyOn`)

---

## License

MIT — see [LICENSE](LICENSE) for details.
