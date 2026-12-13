# SADEEM — The World Beyond the Silence

An original, complete, browser-playable 2.5D atmospheric puzzle-platformer. The
delivery in this repository is the **browser/Android-web edition** of the game
specification: no engine download, no prototype screens, and no external runtime
services. It runs from a single production page and keeps all progress locally.

## What is included

- **Eight chapters and forty authored passages.** Each passage is deterministically
  generated from its own seed and validated for reachable shrines, checkpoints,
  shards, gates, exits, and unique layouts.
- **A real side-scrolling engine** written for this project: acceleration,
  coyote time, variable jumps, ladders, crouch/stealth, swimming and diving,
  moving platforms, latched pressure plates, sonic relays, gates, listeners,
  hazards, checkpoints, falling, death, and respawn.
- **The Echo Device:** six harmonic levels with a cooldown, real pulse feedback,
  hidden-geometry reveal, shrine activation, relay activation, listener
  repulsion, and two optional memory shards per passage.
- **Forty unique level records** across the Silent Forest, Abandoned Factory,
  Drowned City, Temple of Echoes, Last Station, Memory Caves, Heart of Silence,
  and Beyond the Silence.
- **Local save data:** current passage, checkpoint, completed levels, collected
  shards, endings, decisions, settings, language, and play time.
- **Bilingual UI:** English and Arabic, with a full right-to-left layout.
- **Original generative audio:** ambient beds, footsteps, jumps, landings, water,
  gates, shrines, device pulses, listeners, death, and completion, all synthesized
  from the Web Audio API with no downloaded recordings.
- **Touch and keyboard controls:** adjustable touch size/opacity, left-handed
  layout, sensitivity, pause/resume, and an in-world onboarding hint.
- **Three endings**, each with its own scene and narrative resolution. The third
  requires at least 60% of the 120 echo shards.
- **Installable offline shell:** a web app manifest and service worker cache the
  landscape game shell and every environment plate for offline play after the
  first load.

## Play locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite. Headphones are recommended. The first tap or key
press starts the generative score, as required by browser autoplay policies.

## Production build

```bash
npm run build
npm run preview
```

The deployable output is `dist/`. Serve the directory (not only the HTML file) so
that `/images`, the manifest, and the service worker resolve correctly.

## World validation

```bash
npx tsx scripts/validate-worlds.ts
```

This checks all 40 passages for unique layouts, reachable objectives,
checkpoints outside hazards, at least two physical gates, hidden geometry, three
shards, and a final gate planted on the ground.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` / `D` or arrows | Left / right circles |
| Jump / swim up | `Space`, `Z`, or `K` | Amber jump button |
| Echo pulse | `E`, `J`, or `Shift` | Ringed cyan echo button |
| Crouch / descend | `S` or down arrow | Small downward button |
| Climb | `W` or up arrow | Keyboard recommended |
| Pause | `Esc` | Header pause control |

## Architecture

- `src/game/world.ts` — seeded passage composition and collision geometry.
- `src/game/engine.ts` — player, interactions, enemies, rendering, puzzle state.
- `src/game/GameCanvas.tsx` — canvas lifecycle boundary.
- `src/components/GameShell.tsx` — play HUD, pause, completion, touch controls.
- `src/store.ts` — versioned, defensive local saves and progression helpers.
- `src/data/chapters.ts` — the authored chapter/level catalogue and narrative.
- `src/audio.ts` — generative score and feedback synthesis.
- `src/i18n.ts` — complete English/Arabic interface dictionary.
- `src/components/*` — title, archive, journal, settings, credits, endings.

## Scope note

The original specification targets a Unity/C# Android build with APK/AAB
deliverables, imported character animations, and recorded audio. This environment
builds and serves a React/Vite application, so the game is delivered as a fully
playable, installable browser edition with original canvas character
illustration, eight original painterly environment plates, procedural audio, and
the complete 40-passage journey. No Unity source, APK, AAB, or recorded audio
stems are claimed here. All visible art and audio in this repository are original
or generated for this project; no assets from LIMBO or any other game are used.
