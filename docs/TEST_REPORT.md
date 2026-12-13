# Sadeem — testing report

**Edition tested:** browser/Android-web edition
**Build target:** Vite production single-page application
**Test date:** final delivery session

## Automated validation

`npx tsx scripts/validate-worlds.ts`

| Check | Result |
| --- | --- |
| Eight chapters, five passages each | PASS (8 / 40) |
| Every passage has a unique layout signature | PASS (40 unique) |
| Every passage has 2–4 resonance shrines on the main route | PASS |
| Every passage has automatic mid-level checkpoints | PASS |
| No checkpoint intersects a hazard | PASS |
| Every passage has two physical gate puzzles | PASS (80 gates) |
| Every passage has hidden geometry | PASS (120 hidden routes) |
| Moving decks stay entirely inside their chasms | PASS (20 decks / 40 passages) |
| Moving decks are clear of ground, ladders, gates and interactives | PASS |
| Moving decks dock within walking distance of both banks | PASS |
| Ladders never intersect gates, shrines or checkpoints | PASS |
| Checkpoints never sit inside a closed gate | PASS |
| Physical gates open automatically when every shrine is awake | PASS (engine rule) |
| Gates behind a restored checkpoint start open (no backtrack soft-lock) | PASS (engine rule) |
| Every passage has three recoverable echo shards | PASS (120 shards) |
| Every passage has listeners | PASS (76 listeners) |
| Exits are planted on the ground near the end | PASS |
| Shrines, relays, checkpoints and shards have a supporting route | PASS |
| TypeScript type check | PASS |
| Production build | PASS |

## Interaction audit

The UI supports desktop, tablet, and landscape phone layouts with an explicit
portrait-and-touch rotation prompt. The headless browser available in this
environment could not start because host graphics/NSS libraries were unavailable,
and package installation was blocked. The interaction table below therefore
records the **implemented and code-reviewed contracts**, not a completed
hardware playtest. A device should be used to repeat this checklist before store
submission.

| Flow | Status |
| --- | --- |
| Title screen renders original key art, continue/new/archive/journal/settings/credits | Wired and reviewed |
| Continue restores chapter, passage, checkpoint, shards, settings and language | Wired and reviewed |
| New journey resets progression only after confirmation | Wired and reviewed |
| Chapter archive selects all eight chapters and starts any passage | Wired and reviewed |
| Level completion records best time, shards and falls, then advances | Wired and reviewed |
| Replaying an older passage cannot erase a deeper checkpoint | Wired and reviewed |
| Checkpoints write automatically and persist after a refresh | Wired and reviewed |
| Death from hazards and listeners respawns at the last checkpoint | Wired and reviewed |
| Echo pulse respects cooldown and cannot be spammed | Wired and reviewed |
| Pulse reveals hidden platforms; shrines and relays respond | Wired and reviewed |
| Stone gate opens from a latched pressure plate | Wired and reviewed |
| Sonic gate opens from an echo-sensitive relay | Wired and reviewed |
| Exit remains barred until every shrine is awake | Wired and reviewed |
| Three shards are collectible per passage (one hidden, one elevated) | Wired and reviewed |
| Touch controls pointer-down/up and cancellation release input | Wired and reviewed |
| Audio sliders and mute propagate immediately | Wired and reviewed |
| Quality and 30/60 FPS options are applied to the canvas renderer | Wired and reviewed |
| English ↔ Arabic switch applies RTL and persists | Wired and reviewed |
| Reduced-motion and hints toggles are respected | Wired and reviewed |
| Pause from header or Escape stops simulation and dims audio | Wired and reviewed |
| Settings overlay over a paused game does not resume simulation | Wired and reviewed |
| Returning from settings, archive or title is non-destructive | Wired and reviewed |
| Completion panel continues, retries, opens archive or endings | Wired and reviewed |
| Third ending is gated behind 60% shards and finale completion | Wired and reviewed |
| All endings record in the journal and save | Wired and reviewed |
| Browser refresh resumes local progress | Wired and reviewed |
| Restricted storage fails gracefully without crashing | Wired and reviewed |
| Canvas `roundRect` fallback for older browsers | Wired and reviewed |
| Service worker caches the landscape shell for offline play | Wired and reviewed |

## Regression fix — freight-deck clipping (Chapter 2.2)

The original deck amplitude was derived from a hazard rectangle rather than its
host chasm, allowing the platform to swing back over solid ground. It also only
resolved collision when Mira landed on its top, so a moving deck could sweep
through a stationary player or through a ladder rendered on the bank.

The fix:

1. Every mechanical passage now contains one deliberate 212–228 unit work-chasm.
2. The freight deck's base and amplitude are calculated from that chasm:
   `amplitude = (gapWidth − deckWidth − 18) / 2`. Its full travel envelope is
   therefore 9 units inside each bank at every phase.
3. The deck now sits 4 units above the ground line, so it can be boarded by
   walking from either bank; it begins docked at the near bank.
4. Riders are carried before gravity is applied and their delta is rejected if it
   would carry them into a wall.
5. Any residual deck overlap is resolved after vertical collision; side sweeps
   eject Mira to the leading edge instead of passing through her.
6. Ladders are filtered away from gates, plates, relays, shrines, checkpoints,
   the exit, and lift chasms. Checkpoints are found by scanning the entire host
   segment, then sorted spatially and re-indexed.
7. Activating every shrine opens all physical gates in the passage. This is a
   guaranteed return path, and it resolves the Chapter 2.2 state where all
   shrines were lit but a non-responsive relay gate still blocked the player.
   Physical gates also open early via their own plate/relay puzzle.
8. Gates behind a restored checkpoint begin open, so a resumed save cannot strand
   the player on the wrong side of a gate.

## Known limitations of this edition

- The engine is Canvas/TypeScript, not Unity/C#. There is no APK, AAB, Unity scene
  set, imported skeletal animation clips, or recorded audio stem set.
- Climbing is fully available with the keyboard (`W` / up); touch players can
  complete every required objective without ladders. Ladders primarily lead to
  optional ledges.
- Play time is accumulated at passage completion rather than every frame.
- Level prose and level titles are English in-world; chapter names, objectives,
  interface, journal, settings and endings are fully bilingual.
- Real Android hardware performance must be measured on target devices; the
  renderer caps device pixel ratio and offers light/balanced/cinematic modes.

## Not executed in this environment

- Chromium/WebKit visual regression screenshots.
- Real-device touch latency and Bluetooth controller pairing.
- Android low/mid/high-tier frame-time profiling.
- Physical orientation lock and installed PWA launch.

## Reproduction

```bash
npm install
npx tsc --noEmit
npx tsx scripts/validate-worlds.ts
npm run build
npm run preview
```
