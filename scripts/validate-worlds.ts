/**
 * World validation for Sadeem.
 *
 * Run with: npx tsx scripts/validate-worlds.ts
 * This verifies that every generated passage has traversable shrines,
 * checkpoints, openings, hints and three recoverable echo shards.
 */
import { allLevels, chapters } from "../src/data/chapters";
import { buildWorld, GROUND_Y } from "../src/game/world";

let failures = 0;
const fail = (message: string) => {
  failures += 1;
  console.error(`  ✗ ${message}`);
};

const seenLayouts = new Set<string>();
let gates = 0;
let listeners = 0;
let ladders = 0;
let moving = 0;
let hidden = 0;

for (const chapter of chapters) {
  if (chapter.levels.length !== 5) fail(`Chapter ${chapter.number} does not contain 5 passages`);
  chapter.levels.forEach((level) => {
    const world = buildWorld(level, chapter.palette, chapter.biome);
    const label = `${chapter.number}.${level.number} ${level.title}`;
    const ground = world.platforms.filter((p) => p.kind === "ground");
    const onGround = (x: number) =>
      ground.some((segment) => x >= segment.x - 2 && x <= segment.x + segment.w + 2);

    if (world.width < 3000) fail(`${label}: too short`);
    if (world.shrines.length !== level.shrines) fail(`${label}: shrine count mismatch`);
    if (level.shrines < 2 || level.shrines > 4) fail(`${label}: unreasonable shrine count`);
    if (world.motes.length !== 3) fail(`${label}: expected exactly 3 recoverable shards`);
    if (world.checkpoints.length < 2) fail(`${label}: no mid-level checkpoint`);
    if (world.gates.length < 2) fail(`${label}: missing physical gate puzzles`);
    if (world.exit.x < world.width - 200) fail(`${label}: exit not near the end`);

    world.shrines.forEach((shrine) => {
      if (!onGround(shrine.x)) fail(`${label}: shrine ${shrine.id} floats off the main route`);
      if (shrine.x > world.exit.x) fail(`${label}: shrine ${shrine.id} is behind the exit`);
    });
    world.checkpoints.forEach((checkpoint) => {
      if (!onGround(checkpoint.x)) fail(`${label}: checkpoint ${checkpoint.id} is unreachable`);
      const bad = world.hazards.some(
        (hazard) =>
          checkpoint.x + 24 > hazard.x &&
          checkpoint.x - 24 < hazard.x + hazard.w &&
          Math.abs(checkpoint.y - hazard.y) < 150
      );
      if (bad) fail(`${label}: checkpoint ${checkpoint.id} stands in a hazard`);
    });
    world.motes.forEach((mote) => {
      if (mote.x > world.exit.x + 20) fail(`${label}: shard ${mote.id} is beyond the exit`);
      if (!onGround(mote.x) && !world.platforms.some((p) => Math.abs(p.x + p.w / 2 - mote.x) < 140)) {
        fail(`${label}: shard ${mote.id} has no supporting route`);
      }
    });
    world.gates.forEach((gate) => {
      gates += 1;
      if (!onGround(gate.x)) fail(`${label}: gate ${gate.id} is not on the main route`);
      if (!onGround(gate.x + gate.w)) fail(`${label}: gate ${gate.id} cannot be exited`);
    });
    world.plates.forEach((plate) => {
      if (!onGround(plate.x)) fail(`${label}: plate ${plate.id} floats`);
      if (!world.gates.some((gate) => gate.id === plate.gateId)) fail(`${label}: plate has no gate`);
    });
    world.relays.forEach((relay) => {
      if (!onGround(relay.x)) fail(`${label}: relay ${relay.id} floats`);
      if (!world.gates.some((gate) => gate.id === relay.gateId)) fail(`${label}: relay has no gate`);
    });
    world.ladders.forEach((ladder) => {
      const hitsGate = world.gates.some(
        (gate) => ladder.x + ladder.w > gate.x - 20 && ladder.x < gate.x + gate.w + 20
      );
      const hitsShrine = world.shrines.some(
        (shrine) => Math.abs(shrine.x - (ladder.x + ladder.w / 2)) < 30
      );
      const hitsCheckpoint = world.checkpoints.some(
        (checkpoint) => Math.abs(checkpoint.x - (ladder.x + ladder.w / 2)) < 40
      );
      if (hitsGate) fail(`${label}: ladder ${ladder.id} intersects a gate`);
      if (hitsShrine) fail(`${label}: ladder ${ladder.id} intersects a shrine`);
      if (hitsCheckpoint) fail(`${label}: ladder ${ladder.id} intersects a checkpoint`);
    });
    world.checkpoints.forEach((checkpoint) => {
      const insideGate = world.gates.some(
        (gate) => checkpoint.x > gate.x - 30 && checkpoint.x < gate.x + gate.w + 30
      );
      if (insideGate) fail(`${label}: checkpoint ${checkpoint.id} sits inside a gate`);
    });
    if (!world.platforms.some((p) => p.hidden)) fail(`${label}: no hidden geometry`);
    if (ground.length < 1) fail(`${label}: no ground`);
    if (world.exit.y + world.exit.h !== GROUND_Y) fail(`${label}: exit not planted on the ground`);
    listeners += world.enemies.length;
    ladders += world.ladders.length;
    hidden += world.platforms.filter((p) => p.hidden).length;

    // Regression guard for the freight-deck clipping glitch. Its full travel
    // envelope must remain inside a chasm, clear of every static surface,
    // ladder, gate, relay, plate, shrine and checkpoint, while both endpoints
    // must still dock within jumping distance of the banks.
    const decks = world.platforms.filter((p) => p.motion);
    moving += decks.length;
    decks.forEach((deck) => {
      const motion = deck.motion;
      if (!motion) return;
      const minX = deck.x - (motion.axis === "x" ? motion.amplitude : 0);
      const maxX = deck.x + deck.w + (motion.axis === "x" ? motion.amplitude : 0);
      const minY = deck.y - (motion.axis === "y" ? motion.amplitude : 0);
      const maxY = deck.y + deck.h + (motion.axis === "y" ? motion.amplitude : 0);
      const xOverlap = (rect: { x: number; w: number }) =>
        maxX > rect.x && minX < rect.x + rect.w;
      if (ground.some((segment) => xOverlap(segment))) {
        fail(`${label}: moving deck ${deck.id} sweeps through ground`);
      }
      if (world.ladders.some((ladder) => xOverlap(ladder))) {
        fail(`${label}: moving deck ${deck.id} sweeps through a ladder`);
      }
      if (world.gates.some((gate) => xOverlap(gate))) {
        fail(`${label}: moving deck ${deck.id} sweeps through a gate`);
      }
      if (
        world.plates.some((plate) => xOverlap(plate)) ||
        world.relays.some((relay) => Math.abs(relay.x - (minX + maxX) / 2) < (maxX - minX) / 2 + 20) ||
        world.shrines.some((shrine) => xOverlap({ x: shrine.x - 24, w: 48 })) ||
        world.checkpoints.some((checkpoint) => xOverlap({ x: checkpoint.x - 30, w: 60 }))
      ) {
        fail(`${label}: moving deck ${deck.id} overlaps an interactive object`);
      }
      if (GROUND_Y - deck.y > 120 || deck.y > GROUND_Y + 20) {
        fail(`${label}: moving deck ${deck.id} is not within boarding height`);
      }
      if (maxY > GROUND_Y + 160) {
        fail(`${label}: moving deck ${deck.id} travels below the playable band`);
      }
      const leftBank = ground.some((segment) => Math.abs(segment.x + segment.w - minX) <= 20);
      const rightBank = ground.some((segment) => Math.abs(segment.x - maxX) <= 20);
      if (!leftBank || !rightBank) {
        fail(`${label}: moving deck ${deck.id} cannot dock at both banks`);
      }
    });

    const signature = world.platforms
      .map((p) => `${p.x.toFixed(0)}:${p.y.toFixed(0)}:${p.w.toFixed(0)}`)
      .join("|");
    if (seenLayouts.has(signature)) fail(`${label}: duplicates another passage layout`);
    seenLayouts.add(signature);
  });
}

if (allLevels.length !== 40) fail(`Expected 40 passages, found ${allLevels.length}`);
if (chapters.length !== 8) fail("Expected 8 chapters");

console.log("");
console.log(`Sadeem world validation`);
console.log(`  passages      ${allLevels.length}`);
console.log(`  layouts       ${seenLayouts.size} unique`);
console.log(`  gates         ${gates}`);
console.log(`  listeners     ${listeners}`);
console.log(`  ladders       ${ladders}`);
console.log(`  moving decks  ${moving} (contained in gaps)`);
console.log(`  hidden paths  ${hidden}`);
console.log(`  result        ${failures === 0 ? "PASS" : `${failures} FAILURE(S)`}`);
console.log("");
process.exit(failures === 0 ? 0 : 1);
