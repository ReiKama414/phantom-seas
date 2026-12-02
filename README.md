# Phantom Seas

**English** · [繁體中文](./README.zh-TW.md)

> A **real-time WebGL seascape**: a phantom galleon between sunset and ghost light, with a sea you can push and a camera you can place.

<p align="center">
  <img src="./docs/preview.png" alt="Phantom galleon on a sunset sea, with the control panel open" width="720" />
</p>

<p align="center">
  <a href="https://github.com/ReiKama414/phantom-seas">Star</a>
  ·
  <a href="https://reikama414.vercel.app/">Portfolio</a>
  ·
  <a href="#quick-start">Quick start</a>
  ·
  <a href="#license--rights">License</a>
</p>

---

## Why

The ship should feel like it is crossing water, not sitting on a still texture. Sunset and ghost light are two ends of the same voyage.

---

## Highlights

- **Two moods** — Sunset and Ghost crossfade the sky, water, sails, and lights
- **A built galleon** — hull, rigging, tattered sails, skull flags, lanterns, and a wake
- **A camera that stays put** — presets, drag, and wheel zoom; Auto Orbit steps aside when a preset is chosen
- **Sea controls** — wind, waves, and speed
- **Quality steps** — Low, Medium, and High

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18 · TypeScript · Vite |
| 3D | Three.js · React Three Fiber · Drei · Postprocessing |
| Motion | GSAP |
| State | Zustand |
| Debug | Leva, only with `?debug` |

---

## Quick start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Typecheck and production build |
| `npm run preview` | Preview the build |

---

## Usage

| Action | Behavior |
| --- | --- |
| Sunset / Ghost | Crossfade the whole scene |
| Stern, Port, Starboard, Bow, Overhead | Move to that camera and turn Auto Orbit off |
| Drag the view | Orbit freely |
| Wheel | Zoom |
| Auto Orbit | Circle the ship; turning it on clears the camera preset |
| Wind, Waves, Speed | Drive sail, sea, and travel, from 0 to 2 |
| Quality | Low, Medium, or High |
| Hide UI, or `H` | Hide the panel; the corner button brings it back |
| `?debug` | Show the Leva panel |

On a narrow screen the panel sits as a bottom sheet, so the sails stay in view.

---

## Project structure

```
phantom-seas/
├── docs/preview.png     # README image
├── public/              # Favicon
├── src/
│   ├── scene/           # Ocean, ship, sky, sails, birds, particles, camera, effects
│   ├── ui/              # Control panel
│   ├── App.tsx
│   ├── store.ts
│   ├── waves.ts
│   ├── glsl.ts
│   ├── shared.ts
│   └── main.tsx
├── LICENSE
├── README.md
└── README.zh-TW.md
```

| Path | Role |
| --- | --- |
| `src/scene/Ocean.tsx` | Sea surface |
| `src/scene/Ship.tsx` | Hull, masts, flags, wake |
| `src/scene/Sails.tsx` | Cloth, and the ghost sail look |
| `src/scene/Sim.tsx` | Time, palette blend, lights |
| `src/scene/CameraRig.tsx` | Presets, drag, orbit |
| `src/ui/Panel.tsx` | On-screen controls |
| `src/store.ts` | Mode, camera, sea, quality |

---

## Third-party code

Dependencies in `package.json` stay under their own licenses. This repository does not relicense them. The ship, shaders, and interface belong to this project.

---

## Links

| | |
| --- | --- |
| Repository | [phantom-seas](https://github.com/ReiKama414/phantom-seas) |
| Author | [ReiKama414](https://github.com/ReiKama414) |
| Portfolio | [Personal site](https://reikama414.vercel.app/) |
| Full license text | [LICENSE](./LICENSE) |

---

## License / Rights

Copyright (c) ReiKama414. All rights reserved.

This project is provided for personal viewing and learning only.
Without the copyright holder's written consent, you may not use, copy, modify,
distribute, or incorporate it into other projects (including non-commercial use).

- [GitHub](https://github.com/ReiKama414/phantom-seas)
- [Portfolio](https://reikama414.vercel.app/)
- [Full license text](./LICENSE)

---

<sub>Phantom Seas · ReiKama414 · All rights reserved</sub>
