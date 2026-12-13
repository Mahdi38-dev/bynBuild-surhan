import type { Biome, ChapterPalette, LevelDef } from "../types";

export const GROUND_Y = 580;
export const WORLD_HEIGHT = 820;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform extends Rect {
  id: string;
  kind: "ground" | "stone" | "metal" | "wood" | "crystal" | "ruin";
  hidden?: boolean;
  motion?: { axis: "x" | "y"; amplitude: number; speed: number; phase: number };
}

export interface Hazard extends Rect {
  kind: "spikes" | "steam" | "electric" | "thorns";
}

export interface WaterZone extends Rect {
  id: string;
}

export interface Ladder extends Rect {
  id: string;
}

export interface Shrine {
  id: string;
  x: number;
  y: number;
}

export interface Mote {
  id: string;
  x: number;
  y: number;
  hidden?: boolean;
}

export interface Gate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "plate" | "relay";
  open: boolean;
}

export interface Plate {
  id: string;
  x: number;
  y: number;
  w: number;
  gateId: string;
  latching: boolean;
}

export interface Relay {
  id: string;
  x: number;
  y: number;
  gateId: string;
}

export interface EnemySpawn {
  id: string;
  x: number;
  y: number;
  min: number;
  max: number;
  height: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  index: number;
}

export interface BackProp {
  x: number;
  y: number;
  scale: number;
  type:
    | "tree"
    | "ruin"
    | "pipe"
    | "tank"
    | "tower"
    | "column"
    | "stalactite"
    | "ring"
    | "cliff"
    | "house";
  parallax: number;
  variant: number;
}

export interface ForegroundProp {
  x: number;
  y: number;
  scale: number;
  type: "grass" | "fern" | "rubble" | "crystal" | "lamp" | "flower" | "chain";
  variant: number;
}

export interface World {
  level: LevelDef;
  biome: Biome;
  width: number;
  palette: ChapterPalette;
  platforms: Platform[];
  hazards: Hazard[];
  water: WaterZone[];
  ladders: Ladder[];
  shrines: Shrine[];
  motes: Mote[];
  gates: Gate[];
  plates: Plate[];
  relays: Relay[];
  enemies: EnemySpawn[];
  checkpoints: CheckpointDef[];
  exit: { x: number; y: number; w: number; h: number };
  backProps: BackProp[];
  foreground: ForegroundProp[];
  spawn: { x: number; y: number };
  hint: string;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nearestSegment(
  segments: Platform[],
  ratio: number,
  width: number,
  exclude: Set<string>
): Platform | undefined {
  const target = width * ratio;
  const usable = segments.filter(
    (s) => !exclude.has(s.id) && s.w > 280 && s.x > 200 && s.x + s.w < width - 250
  );
  return usable.sort(
    (a, b) =>
      Math.abs(a.x + a.w / 2 - target) - Math.abs(b.x + b.w / 2 - target)
  )[0];
}

export function buildWorld(level: LevelDef, palette: ChapterPalette, biome: Biome): World {
  const random = mulberry32(level.seed);
  const width = level.width;
  const segments: Platform[] = [];
  const hazards: Hazard[] = [];
  const water: WaterZone[] = [];
  const ladders: Ladder[] = [];
  const platforms: Platform[] = [];
  const gates: Gate[] = [];
  const plates: Plate[] = [];
  const relays: Relay[] = [];
  const shrines: Shrine[] = [];
  const motes: Mote[] = [];
  const enemies: EnemySpawn[] = [];
  const checkpoints: CheckpointDef[] = [];
  const backProps: BackProp[] = [];
  const foreground: ForegroundProp[] = [];

  interface GapRecord {
    start: number;
    end: number;
    width: number;
    index: number;
    lift: boolean;
  }
  const gaps: GapRecord[] = [];
  const liftBiomes: Biome[] = ["factory", "station", "heart", "beyond"];
  const canHaveLift = liftBiomes.includes(biome);

  let cursor = 0;
  let segmentIndex = 0;
  while (cursor < width - 40) {
    let segmentWidth = Math.min(width - cursor, 360 + random() * 360);
    if (width - (cursor + segmentWidth) < 260) segmentWidth = width - cursor;
    const platform: Platform = {
      id: `ground-${segmentIndex}`,
      x: cursor,
      y: GROUND_Y,
      w: segmentWidth,
      h: WORLD_HEIGHT - GROUND_Y,
      kind: "ground",
    };
    segments.push(platform);
    cursor += segmentWidth;
    if (cursor >= width - 20) break;
    // One deliberate work-chasm per mechanical passage. The freight deck below
    // is authored *inside* this gap, so it can never sweep through ground or a
    // ladder the way a randomly amplified platform could.
    const lift = canHaveLift && gaps.length === 1;
    let gap = 76 + random() * 42 + (biome === "heart" || level.feature === "finale" ? 10 : 0);
    if (lift) gap = 212 + random() * 16;
    const gapStart = cursor;
    cursor += gap;
    if (biome === "drowned" || (biome === "beyond" && level.number === 2)) {
      water.push({
        id: `water-${segmentIndex}`,
        x: gapStart - 2,
        y: GROUND_Y + 2,
        w: gap + 12,
        h: WORLD_HEIGHT - GROUND_Y,
      });
    } else {
      hazards.push({
        x: gapStart + gap * 0.18,
        y: GROUND_Y + 52,
        w: gap * 0.64,
        h: 90,
        kind: biome === "forest" ? "thorns" : biome === "factory" ? "steam" : "spikes",
      });
    }
    gaps.push({ start: gapStart, end: gapStart + gap, width: gap, index: segmentIndex, lift });
    segmentIndex += 1;
  }
  if (segments.length === 0) {
    segments.push({
      id: "ground-0",
      x: 0,
      y: GROUND_Y,
      w: width,
      h: WORLD_HEIGHT - GROUND_Y,
      kind: "ground",
    });
  }

  // Floating ledges create a readable upper route and hold optional memories.
  segments.forEach((segment, index) => {
    if (index === 0 || index === segments.length - 1) return;
    if (segment.w < 300) return;
    const topCount = random() > 0.42 ? 2 : 1;
    for (let tier = 0; tier < topCount; tier += 1) {
      const w = Math.min(segment.w * 0.42, 150 + random() * 95);
      const x = segment.x + 24 + random() * Math.max(24, segment.w - w - 48);
      const y = GROUND_Y - 104 - tier * 96;
      const platform: Platform = {
        id: `ledge-${index}-${tier}`,
        x,
        y,
        w,
        h: 18,
        kind:
          biome === "factory" || biome === "station"
            ? "metal"
            : biome === "temple"
              ? "ruin"
              : biome === "caves" || biome === "heart"
                ? "crystal"
                : biome === "drowned"
                  ? "stone"
                  : "wood",
      };
      platforms.push(platform);
      if (
        (biome === "factory" || biome === "station" || biome === "temple") &&
        tier === 0 &&
        random() > 0.55
      ) {
        ladders.push({
          id: `ladder-${index}-${tier}`,
          x: x + (random() > 0.5 ? 10 : w - 26),
          y: y + 18,
          w: 15,
          h: GROUND_Y - y - 18,
        });
      }
      foreground.push({
        x: x + 12,
        y: y,
        scale: 0.7 + random() * 0.7,
        type: biome === "caves" ? "crystal" : biome === "forest" ? "fern" : "rubble",
        variant: Math.floor(random() * 5),
      });
    }
  });

  // A hidden bridge and a hidden memory alcove: optional, but rewarding.
  const midIndex = Math.max(1, Math.floor(segments.length * 0.48));
  const midSegment = segments[midIndex] ?? segments[1];
  if (midSegment) {
    const hiddenX = midSegment.x + midSegment.w * 0.28;
    platforms.push({
      id: "hidden-bridge",
      x: hiddenX,
      y: GROUND_Y - 88,
      w: 190,
      h: 16,
      kind: "crystal",
      hidden: true,
    });
    motes.push({
      id: "mote-hidden",
      x: hiddenX + 96,
      y: GROUND_Y - 132,
      hidden: true,
    });
    const hiddenTwo = Math.max(0, midIndex - 2);
    const lowerSegment = segments[hiddenTwo];
    if (lowerSegment) {
      platforms.push(
        {
          id: "hidden-alcove-a",
          x: lowerSegment.x + lowerSegment.w * 0.55,
          y: GROUND_Y - 96,
          w: 116,
          h: 15,
          kind: "crystal",
          hidden: true,
        },
        {
          id: "hidden-alcove-b",
          x: lowerSegment.x + lowerSegment.w * 0.55 + 42,
          y: GROUND_Y - 176,
          w: 128,
          h: 15,
          kind: "crystal",
          hidden: true,
        }
      );
    }
  }

  // A freight deck suspended entirely over its own chasm. Its travel is clamped
  // by the physical gap rather than an arbitrary amplitude, so it cannot clip the
  // banks, ladders, shrines, or gates.
  const liftGap = gaps.find((gap) => gap.lift);
  if (liftGap) {
    const deckWidth = 104;
    const clearance = 9;
    const span = Math.max(0, liftGap.width - deckWidth - clearance * 2);
    platforms.push({
      id: "moving-platform",
      x: liftGap.start + liftGap.width / 2 - deckWidth / 2,
      // A shallow raised bridge: Mira can walk aboard from either bank without
      // having to guess that the deck is boardable, and its surface still reads
      // clearly against the void beneath it.
      y: GROUND_Y - 4,
      w: deckWidth,
      h: 16,
      kind: "metal",
      motion: {
        axis: "x",
        amplitude: span / 2,
        // A steady work-lift cadence: it never leaves a player waiting more
        // than a few seconds at a bank.
        speed: 0.9 + level.number * 0.05,
        // Begin docked at the near bank so every player can board it.
        phase: -Math.PI / 2,
      },
    });
  }

  // Two physical gates: one pressure-latched, one answered by the Echo.
  const usedSegments = new Set<string>();
  const plateSegment = nearestSegment(segments, 0.4, width, usedSegments);
  if (plateSegment) {
    usedSegments.add(plateSegment.id);
    const gateX = plateSegment.x + plateSegment.w - 44;
    gates.push({
      id: "gate-plate",
      x: gateX,
      y: GROUND_Y - 166,
      w: 24,
      h: 166,
      kind: "plate",
      open: false,
    });
    plates.push({
      id: "plate-main",
      x: gateX - Math.min(152, plateSegment.w * 0.3),
      y: GROUND_Y - 12,
      w: 54,
      gateId: "gate-plate",
      latching: true,
    });
  }
  const relaySegment = nearestSegment(segments, 0.71, width, usedSegments);
  if (relaySegment) {
    usedSegments.add(relaySegment.id);
    const gateX = relaySegment.x + relaySegment.w - 38;
    gates.push({
      id: "gate-relay",
      x: gateX,
      y: GROUND_Y - 178,
      w: 26,
      h: 178,
      kind: "relay",
      open: false,
    });
    relays.push({
      id: "relay-main",
      x: gateX - Math.min(172, relaySegment.w * 0.34),
      y: GROUND_Y - 54,
      gateId: "gate-relay",
    });
  }

  // Keep authored mechanisms from sharing the same piece of floor. This is what
  // previously let a ladder render straight through a closed gate.
  const clearOfMechanisms = (x: number, margin = 64) => {
    for (const gate of gates) {
      if (x > gate.x - margin && x < gate.x + gate.w + margin) return false;
    }
    for (const plate of plates) {
      if (x > plate.x - margin && x < plate.x + plate.w + margin) return false;
    }
    for (const relay of relays) {
      if (Math.abs(x - relay.x) < margin) return false;
    }
    return true;
  };

  // Resonance shrines are always reachable from the main ground route.
  const shrineRatios = [0.16, 0.34, 0.55, 0.79, 0.9];
  const usedShrineX: number[] = [];
  for (let i = 0; i < level.shrines; i += 1) {
    const ratio = shrineRatios[i] ?? 0.87;
    const target = width * ratio;
    let segment = segments.find((s) => target >= s.x + 80 && target <= s.x + s.w - 80);
    if (!segment) {
      segment =
        segments[Math.min(segments.length - 1, i + 1)] ??
        segments[segments.length - 1];
    }
    if (!segment) continue;
    const fractions = [0.5, 0.24, 0.68, 0.4, 0.8];
    const candidates = [
      Math.max(segment.x + 72, Math.min(segment.x + segment.w - 72, target)),
      ...fractions.map((f) => {
        const span = Math.max(0, segment.w - 144);
        return segment.x + 72 + span * f;
      }),
    ];
    const useful = candidates.filter(
      (x) =>
        usedShrineX.every((used) => Math.abs(used - x) >= 92) &&
        !checkpoints.some((cp) => Math.abs(cp.x - x) < 40)
    );
    const chosen =
      useful.find((x) => clearOfMechanisms(x, 88)) ??
      useful[0] ??
      candidates[0] ??
      segment.x + segment.w / 2;
    shrines.push({ id: `shrine-${i}`, x: chosen, y: GROUND_Y });
    usedShrineX.push(chosen);
  }

  // Third memory shard near the end, the other two above/hidden.
  const nearEndSegment = [...segments].reverse().find((s) => s.x + s.w < width - 160);
  const highSegment = segments[Math.min(segments.length - 2, 2)];
  if (highSegment) {
    const sx = highSegment.x + highSegment.w * 0.46;
      platforms.push(
        {
          id: "secret-step-a",
          x: sx,
          y: GROUND_Y - 88,
          w: 108,
          h: 16,
          kind: "wood",
        },
        {
          id: "secret-step-b",
          x: sx + 46,
          y: GROUND_Y - 176,
          w: 108,
          h: 16,
          kind: "wood",
        }
      );
      motes.push({ id: "mote-high", x: sx + 98, y: GROUND_Y - 222 });
  }
  if (nearEndSegment) {
    const ex = nearEndSegment.x + nearEndSegment.w * 0.7;
    platforms.push({
      id: "secret-end-step",
      x: ex,
      y: GROUND_Y - 88,
      w: 124,
      h: 16,
      kind: "stone",
    });
    motes.push({ id: "mote-end", x: ex + 62, y: GROUND_Y - 136 });
  }

  // Checkpoints are placed on solid ground, never above a hazard, inside a
  // closed gate, or on top of a mechanism the player has to read. Search the
  // whole host segment rather than a fixed shortlist: dense mechanism clusters
  // must never force a checkpoint to fall back inside a gate.
  [0.37, 0.68].forEach((ratio, index) => {
    const target = width * ratio;
    const segment =
      segments.find((s) => target >= s.x + 40 && target <= s.x + s.w - 40) ??
      segments[Math.min(segments.length - 1, index + 1)];
    if (!segment) return;
    const raw = segment.x + Math.min(segment.w - 50, Math.max(48, target - segment.x));
    const minX = segment.x + 48;
    const maxX = segment.x + segment.w - 48;
    const scan: number[] = [];
    for (let x = minX; x <= maxX; x += 24) scan.push(x);
    scan.sort((a, b) => Math.abs(a - raw) - Math.abs(b - raw));
    const clearOfShrines = (x: number) =>
      !shrines.some((shrine) => Math.abs(shrine.x - x) < 70);
    const chosen =
      scan.find(
        (x) =>
          clearOfMechanisms(x, 96) &&
          Math.abs(x - (width - 118)) > 90 &&
          !checkpoints.some((cp) => Math.abs(cp.x - x) < 80) &&
          clearOfShrines(x)
      ) ??
      scan.find((x) => clearOfMechanisms(x, 96) && clearOfShrines(x)) ??
      scan.find((x) => clearOfMechanisms(x, 96)) ??
      raw;
    checkpoints.push({
      id: `checkpoint-${index + 1}`,
      x: chosen,
      y: GROUND_Y,
      index: index + 1,
    });
  });
  checkpoints.push({ id: "checkpoint-0", x: 92, y: GROUND_Y, index: 0 });
  // Passage order is spatial, never declaration order. A later ratio can
  // legitimately resolve to an earlier safe spot in an unusually long segment.
  checkpoints.sort((a, b) => a.x - b.x);
  checkpoints.forEach((checkpoint, index) => {
    checkpoint.index = index;
  });

  // Listeners patrol solid ground. They are dangerous but can be leapt over.
  const enemyCount =
    level.feature === "stealth" ? 3 : level.feature === "finale" ? 2 : 1 + (level.chapter % 2);
  const candidateSegments = segments.filter(
    (s) => s.x > width * 0.22 && s.x + s.w < width - 230 && s.w > 260
  );
  for (let i = 0; i < enemyCount; i += 1) {
    const segment =
      candidateSegments[Math.floor((i / Math.max(1, enemyCount)) * candidateSegments.length)] ??
      candidateSegments[i % Math.max(1, candidateSegments.length)];
    if (!segment) break;
    const x = segment.x + segment.w * (0.35 + (i % 3) * 0.16);
    enemies.push({
      id: `listener-${i}`,
      x,
      y: GROUND_Y,
      min: Math.max(segment.x + 26, x - 105),
      max: Math.min(segment.x + segment.w - 26, x + 105),
      height: 72 + (i % 2) * 9,
    });
  }

  const exit = {
    x: width - 118,
    y: GROUND_Y - 176,
    w: 72,
    h: 176,
  };

  // Ladders are climbable set dressing, not solids. Remove any that would sit
  // inside a gate, arch, shrine, checkpoint, or the suspended freight deck so
  // nothing appears to grow through a door or pass through the player.
  const clearLadders = ladders.filter((ladder) => {
    const center = ladder.x + ladder.w / 2;
    if (!clearOfMechanisms(center, 54)) return false;
    if (center > exit.x - 54 && center < exit.x + exit.w + 54) return false;
    if (shrines.some((shrine) => Math.abs(shrine.x - center) < 46)) return false;
    if (checkpoints.some((checkpoint) => Math.abs(checkpoint.x - center) < 62)) return false;
    if (
      platforms.some(
        (platform) =>
          Boolean(platform.motion) &&
          center > platform.x - platform.w - 40 &&
          center < platform.x + platform.w * 2 + 40
      )
    ) {
      return false;
    }
    return true;
  });

  // Foreground texture, vegetation, and small architectural clues.
  for (let i = 0; i < Math.floor(width / 120); i += 1) {
    const x = random() * width;
    foreground.push({
      x,
      y: GROUND_Y,
      scale: 0.4 + random() * 0.9,
      type:
        biome === "forest"
          ? random() > 0.5
            ? "grass"
            : "fern"
          : biome === "beyond"
            ? random() > 0.5
              ? "flower"
              : "grass"
            : biome === "caves" || biome === "heart"
              ? "crystal"
              : random() > 0.6
                ? "lamp"
                : "rubble",
      variant: Math.floor(random() * 6),
    });
  }

  // Parallax silhouettes. These are deliberately abstract and generated from
  // the passage seed, so repeated chapters never share a skyline.
  for (let i = 0; i < 25; i += 1) {
    const typeByBiome: Record<Biome, BackProp["type"][]> = {
      forest: ["tree", "tree", "ruin", "cliff"],
      factory: ["pipe", "tank", "house", "pipe"],
      drowned: ["tower", "tower", "ruin", "tank"],
      temple: ["column", "ruin", "ring", "tower"],
      station: ["house", "pipe", "tower", "ruin"],
      caves: ["stalactite", "stalactite", "ruin", "ring"],
      heart: ["ring", "pipe", "tower", "stalactite"],
      beyond: ["cliff", "ruin", "ring", "tree"],
    };
    const options = typeByBiome[biome];
    backProps.push({
      x: (i / 25) * width + random() * 130,
      y: GROUND_Y + 10,
      scale: 0.7 + random() * 1.7,
      type: options[Math.floor(random() * options.length)] ?? "ruin",
      parallax: 0.2 + random() * 0.36,
      variant: Math.floor(random() * 7),
    });
  }

  return {
    level,
    biome,
    width,
    palette,
    platforms: [...segments, ...platforms],
    hazards,
    water,
    ladders: clearLadders,
    shrines,
    motes,
    gates,
    plates,
    relays,
    enemies,
    checkpoints,
    exit,
    backProps,
    foreground,
    spawn: { x: 82, y: GROUND_Y - 52 },
    hint:
      level.feature === "hidden"
        ? "Send a pulse into the empty air."
        : level.feature === "stealth"
          ? "Crouch to soften your footsteps."
          : level.feature === "gate"
            ? "Stone remembers weight. Sound remembers intent."
            : "Every shrine must hear you before the gate will open.",
  };
}
