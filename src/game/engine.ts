import { audio } from "../audio";
import type { Chapter, HudState, LevelDef, LevelResult, Settings } from "../types";
import {
  buildWorld,
  GROUND_Y,
  type EnemySpawn,
  type Hazard,
  type Platform,
  type Rect,
  type World,
} from "./world";

export type GameControl = "left" | "right" | "jump" | "down" | "up" | "pulse";
export type GameEventName =
  | "checkpoint"
  | "death"
  | "shrine"
  | "shard"
  | "hidden"
  | "gate"
  | "stunned"
  | "lockedGate"
  | "lockedDevice";

export interface EngineCallbacks {
  onHud: (hud: HudState) => void;
  onEvent: (event: GameEventName, data?: Record<string, number>) => void;
  onComplete: (result: LevelResult) => void;
}

interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number;
  onGround: boolean;
  coyote: number;
  jumpBuffer: number;
  crouching: boolean;
  climbing: boolean;
  swimming: boolean;
  anim: number;
  stepTimer: number;
  dead: boolean;
  deadTimer: number;
  ridingId: string | null;
  deviceTimer: number;
}

interface Enemy {
  id: string;
  x: number;
  y: number;
  spawnX: number;
  min: number;
  max: number;
  w: number;
  h: number;
  dir: number;
  state: "patrol" | "alert" | "chase" | "return" | "stunned";
  timer: number;
  anim: number;
  stun: number;
  seen: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  kind: "dust" | "rain" | "bubble" | "ember" | "mote";
  sway: number;
}

interface Pulse {
  x: number;
  y: number;
  radius: number;
  max: number;
  life: number;
  maxLife: number;
}

interface MotionOffset {
  x: number;
  y: number;
}

const GRAVITY = 1580;
const RUN_SPEED = 252;
const JUMP_VELOCITY = -615;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export class SadeemEngine {
  readonly world: World;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private chapter: Chapter;
  private level: LevelDef;
  private settings: Settings;
  private callbacks: EngineCallbacks;
  private player: Player;
  private enemies: Enemy[] = [];
  private checkpointIndex = 0;
  private shrineActive: boolean[] = [];
  private moteCollected: boolean[] = [];
  private revealed = new Set<string>();
  private gateOpen = new Map<string, boolean>();
  private gateProgress = new Map<string, number>();
  private plateActive = new Set<string>();
  private relayActive = new Set<string>();
  private pulse: Pulse | null = null;
  private pulseCooldown = 0;
  private deviceLevel = 1;
  private secrets = 0;
  private deaths = 0;
  private elapsed = 0;
  private time = 0;
  private cameraX = 0;
  private viewW = 1200;
  private viewH = 720;
  private scale = 1;
  private cssW = 1280;
  private cssH = 720;
  private dpr = 1;
  private worldLift = 0;
  private image: HTMLImageElement | null = null;
  private imageLoaded = false;
  private raf = 0;
  private lastFrame = 0;
  private lastRender = 0;
  private running = false;
  private paused = false;
  private completed = false;
  private hudTimer = 0;
  private hintTimer = 0;
  private shake = 0;
  private flash = 0;
  private levelIntroTimer = 0;
  private particles: Particle[] = [];
  private motionOffsets = new Map<string, MotionOffset>();
  private prevMotionOffsets = new Map<string, MotionOffset>();
  private input = {
    left: false,
    right: false,
    jump: false,
    down: false,
    up: false,
    pulse: false,
  };
  private queuedJump = false;
  private queuedPulse = false;
  private random: () => number;
  private bgDeco: { x: number; y: number; size: number; depth: number; type: number }[] = [];
  private listeners: Array<{ target: EventTarget; type: string; fn: EventListener; opts?: AddEventListenerOptions }> = [];
  private resizeObserver: ResizeObserver | null = null;
  private stepAudioTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    chapter: Chapter,
    level: LevelDef,
    settings: Settings,
    callbacks: EngineCallbacks,
    initialCheckpoint = 0
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
    this.ctx = ctx;
    this.chapter = chapter;
    this.level = level;
    this.settings = settings;
    this.callbacks = callbacks;
    this.deviceLevel = level.deviceLevel;
    this.random = seeded(level.seed + 71);
    this.world = buildWorld(level, chapter.palette, chapter.biome);
    this.checkpointIndex = clamp(initialCheckpoint, 0, this.world.checkpoints.length - 1);
    const checkpoint =
      this.world.checkpoints.find((c) => c.index === this.checkpointIndex) ??
      this.world.checkpoints[0];
    this.player = {
      x: checkpoint?.x ?? this.world.spawn.x,
      y: (checkpoint?.y ?? GROUND_Y) - 52,
      w: 25,
      h: 52,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyote: 0,
      jumpBuffer: 0,
      crouching: false,
      climbing: false,
      swimming: false,
      anim: 0,
      stepTimer: 0,
      dead: false,
      deadTimer: 0,
      ridingId: null,
      deviceTimer: 0,
    };
    this.shrineActive = this.world.shrines.map(() => false);
    this.moteCollected = this.world.motes.map(() => false);
    this.world.gates.forEach((gate) => {
      // A save can resume just beyond a latch. Open anything already behind the
      // spawn so backtracking to a missed shrine can never soft-lock the run.
      const behindSpawn = gate.x + gate.w < this.player.x - 6;
      this.gateOpen.set(gate.id, behindSpawn);
      this.gateProgress.set(gate.id, behindSpawn ? 1 : 0);
    });
    this.enemies = this.world.enemies.map((spawn) => this.createEnemy(spawn));
    this.bgDeco = Array.from({ length: 54 }, (_, index) => ({
      x: this.random() * this.world.width,
      y: this.random(),
      size: 24 + this.random() * 120,
      depth: 0.15 + this.random() * 0.55,
      type: Math.floor(this.random() * 5) + index % 2,
    }));
    this.image = new Image();
    this.image.src = chapter.art;
    this.image.onload = () => {
      this.imageLoaded = true;
    };
    this.bindInput();
    this.resize();
    this.attachResize();
    this.cameraX = this.clampCamera(this.player.x - this.viewW * 0.36);
    if (settings.hints) this.levelIntroTimer = 4.2;
    this.fireHud(true);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.listeners.forEach(({ target, type, fn, opts }) => {
      target.removeEventListener(type, fn, opts);
    });
    this.listeners = [];
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  pause(value: boolean) {
    this.paused = value;
    if (value) this.clearControls();
    else this.lastFrame = performance.now();
  }

  restartFromCheckpoint() {
    this.respawn();
    this.fireHud(true);
  }

  updateSettings(settings: Settings) {
    this.settings = settings;
    if (settings.hints) this.levelIntroTimer = Math.max(this.levelIntroTimer, 0.1);
  }

  setControl(control: GameControl, pressed: boolean) {
    if (!(control in this.input)) return;
    const wasPressed = this.input[control];
    this.input[control] = pressed;
    if (pressed && !wasPressed) {
      if (control === "jump") this.queuedJump = true;
      if (control === "pulse") this.queuedPulse = true;
      if (control === "up" || control === "down") this.queuedJump = false;
    }
  }

  clearControls() {
    this.input = { left: false, right: false, jump: false, down: false, up: false, pulse: false };
    this.queuedJump = false;
    this.queuedPulse = false;
  }

  private bindInput() {
    const keyMap: Record<string, GameControl | "pause"> = {
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
      ArrowUp: "up",
      KeyW: "up",
      ArrowDown: "down",
      KeyS: "down",
      Space: "jump",
      KeyZ: "jump",
      KeyK: "jump",
      KeyE: "pulse",
      KeyJ: "pulse",
      ShiftLeft: "pulse",
      ShiftRight: "pulse",
    };
    const onKeyDown = (event: Event) => {
      const key = event as KeyboardEvent;
      if (key.repeat) return;
      const mapped = keyMap[key.code];
      if (!mapped) return;
      key.preventDefault();
      if (mapped === "pause") return;
      this.setControl(mapped, true);
      if (mapped === "pulse") audio.ensure();
    };
    const onKeyUp = (event: Event) => {
      const key = event as KeyboardEvent;
      const mapped = keyMap[key.code];
      if (!mapped || mapped === "pause") return;
      event.preventDefault();
      this.setControl(mapped, false);
    };
    const onBlur = () => this.clearControls();
    this.addListener(window, "keydown", onKeyDown);
    this.addListener(window, "keyup", onKeyUp);
    this.addListener(window, "blur", onBlur);
  }

  private addListener(
    target: EventTarget,
    type: string,
    fn: EventListener,
    opts?: AddEventListenerOptions
  ) {
    target.addEventListener(type, fn, opts);
    this.listeners.push({ target, type, fn, opts });
  }

  private attachResize() {
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas);
    }
    this.addListener(window, "resize", () => this.resize());
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(320, rect.width || 1280);
    this.cssH = Math.max(240, rect.height || 720);
    // Rendering a full-screen painterly scene at 3x pixel density is needlessly
    // expensive on phones. These caps keep Chromebooks and mid-range Androids at
    // a stable frame rate without visibly softening the hand-painted art.
    const maxDpr =
      this.settings.quality === "low" ? 1 : this.settings.quality === "balanced" ? 1.3 : 1.65;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    // The composition is authored at 720 world units tall. On wide, short
    // screens the camera frames a few less units so the ground stays on screen
    // and Mira remains legible above the touch controls.
    const aspect = this.cssW / Math.max(1, this.cssH);
    const frameUnits = Math.max(620, Math.min(720, 720 - (aspect - 1.7) * 120));
    this.scale = this.cssH / frameUnits;
    this.viewH = this.cssH / this.scale;
    this.viewW = this.cssW / this.scale;
    this.cameraX = this.clampCamera(this.cameraX);
    this.worldLift = this.viewH < 705 ? 30 : 0;
  }

  private clampCamera(x: number) {
    return clamp(x, 0, Math.max(0, this.world.width - this.viewW));
  }

  private createEnemy(spawn: EnemySpawn): Enemy {
    return {
      id: spawn.id,
      x: spawn.x,
      y: spawn.y,
      spawnX: spawn.x,
      min: spawn.min,
      max: spawn.max,
      w: 30,
      h: spawn.height,
      dir: 1,
      state: "patrol",
      timer: 0,
      anim: this.random() * 2,
      stun: 0,
      seen: false,
    };
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const delta = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.paused) {
      this.update(delta);
    }
    const frameInterval = this.settings.fps === 30 ? 1000 / 30 : 1000 / 60;
    if (now - this.lastRender >= frameInterval - 1) {
      this.lastRender = now;
      this.render();
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.time += dt;
    if (this.levelIntroTimer > 0) this.levelIntroTimer -= dt;
    if (!this.completed) this.elapsed += dt;
    this.hintTimer -= dt;
    if (this.player.deviceTimer > 0) this.player.deviceTimer -= dt;

    if (this.player.dead) {
      this.player.deadTimer += dt;
      this.flash = Math.max(0, this.flash - dt * 1.3);
      this.shake = Math.max(0, this.shake - dt * 18);
      if (this.player.deadTimer > 1.05) this.respawn();
      this.updateParticles(dt);
      this.updatePulse(dt);
      this.updateMotionOffsets();
      this.updateCamera(dt);
      this.updateHud(dt);
      return;
    }

    this.updateMotionOffsets();
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateInteractions(dt);
    this.updateParticles(dt);
    this.updatePulse(dt);
    this.updateCamera(dt);
    this.updateHud(dt);
    this.flash = Math.max(0, this.flash - dt * 2);
    this.shake = Math.max(0, this.shake - dt * 20);
  }

  private updateMotionOffsets() {
    this.prevMotionOffsets = new Map(this.motionOffsets);
    this.world.platforms.forEach((platform) => {
      if (!platform.motion) return;
      const wave = Math.sin(this.time * platform.motion.speed + platform.motion.phase);
      this.motionOffsets.set(platform.id, {
        x: platform.motion.axis === "x" ? wave * platform.motion.amplitude : 0,
        y: platform.motion.axis === "y" ? wave * platform.motion.amplitude : 0,
      });
    });
  }

  private platformRect(platform: Platform): Rect {
    const motion = this.motionOffsets.get(platform.id);
    return {
      x: platform.x + (motion?.x ?? 0),
      y: platform.y + (motion?.y ?? 0),
      w: platform.w,
      h: platform.h,
    };
  }

  private solidRects(): Array<Rect & { id: string; motion?: Platform["motion"] }> {
    const solids: Array<Rect & { id: string; motion?: Platform["motion"] }> = [];
    this.world.platforms.forEach((platform) => {
      if (platform.hidden && !this.revealed.has(platform.id)) return;
      solids.push({ ...this.platformRect(platform), id: platform.id, motion: platform.motion });
    });
    this.world.gates.forEach((gate) => {
      if (this.gateOpen.get(gate.id)) return;
      solids.push({ x: gate.x, y: gate.y, w: gate.w, h: gate.h, id: gate.id });
    });
    return solids;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const wasGrounded = p.onGround;
    // Move with a moving deck before applying gravity or player input. This
    // keeps Mira's feet planted instead of letting the deck sweep underneath
    // (and eventually through) her.
    this.carryOnMovingDecks();
    p.coyote = Math.max(0, p.coyote - dt);
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    p.anim += dt;
    p.deviceTimer = Math.max(0, p.deviceTimer - dt);
    this.stepAudioTimer = Math.max(0, this.stepAudioTimer - dt);

    if (this.queuedJump) {
      p.jumpBuffer = 0.13;
      this.queuedJump = false;
    }

    const water = this.waterAt(this.playerCenter());
    const wasSwimming = p.swimming;
    p.swimming = Boolean(water) && p.y + p.h * 0.7 > (water?.y ?? 9999) + 2;
    const ladder = this.ladderAt();
    const wantsVertical = this.input.up || this.input.down;

    if (!p.crouching && ladder && wantsVertical && !p.swimming) {
      p.climbing = true;
    }
    if (p.climbing && !ladder) p.climbing = false;

    if (p.crouching && (!this.input.down || !p.onGround)) {
      this.tryStand();
    }
    if (!p.crouching && this.input.down && p.onGround && !p.climbing && !p.swimming) {
      p.crouching = true;
      p.y += 18;
      p.h = 34;
    }

    let move = 0;
    if (this.input.left) move -= 1;
    if (this.input.right) move += 1;
    if (move !== 0) p.facing = move;
    const sensitivity = 0.78 + this.settings.sensitivity * 0.3;
    const topSpeed = (p.swimming ? 178 : p.crouching ? 112 : RUN_SPEED) * sensitivity;

    if (p.climbing) {
      p.vx = 0;
      p.vy = 0;
      const target = ladder ? ladder.x + ladder.w / 2 - p.w / 2 : p.x;
      p.x += clamp(target - p.x, -190 * dt, 190 * dt);
      if (this.input.up) p.vy = -168;
      if (this.input.down) p.vy = 172;
      if (p.jumpBuffer > 0) {
        p.climbing = false;
        p.jumpBuffer = 0;
        p.vy = -410;
        p.vx = move * 160;
        audio.jump();
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.y = Math.min(p.y, GROUND_Y - p.h);
    } else {
      const accel = p.onGround ? 1900 : 1320;
      if (move !== 0) {
        p.vx += ((move * topSpeed - p.vx) / (p.onGround ? 0.1 : 0.19)) * dt * (accel / 1900);
        p.vx = clamp(p.vx, -topSpeed * 1.08, topSpeed * 1.08);
      } else {
        const friction = p.onGround ? 2350 : 680;
        if (Math.abs(p.vx) <= friction * dt) p.vx = 0;
        else p.vx -= Math.sign(p.vx) * friction * dt;
      }

      if (p.swimming) {
        p.vy += 300 * dt;
        if (this.input.jump) p.vy -= 1500 * dt;
        if (p.jumpBuffer > 0) {
          p.vy = Math.min(p.vy, -235);
          p.jumpBuffer = 0;
          audio.jump();
        }
        p.vy = clamp(p.vy, -270, 250);
      } else {
        if (p.jumpBuffer > 0 && (p.onGround || p.coyote > 0)) {
          p.vy = JUMP_VELOCITY;
          p.onGround = false;
          p.coyote = 0;
          p.jumpBuffer = 0;
          audio.jump();
        }
        p.vy += GRAVITY * dt;
        if (!this.input.jump && p.vy < -180) p.vy += 1550 * dt;
        p.vy = Math.min(p.vy, 860);
      }

      p.x += p.vx * dt;
      p.x = clamp(p.x, 6, this.world.width - p.w - 6);
      this.resolveHorizontal();

      const prevBottom = p.y + p.h;
      p.y += p.vy * dt;
      p.onGround = false;
      p.ridingId = null;
      this.resolveVertical(prevBottom);
      // A deck that has swept into Mira's side is a solid, not scenery. Push
      // her clear on the leading edge after all normal collision resolution.
      this.resolveDeckOverlaps();

      if (p.onGround) {
        p.coyote = 0.1;
        if (this.input.jump && !wasGrounded) this.queuedJump = false;
      } else if (wasGrounded && p.vy >= 0) {
        p.coyote = Math.max(p.coyote, 0.09);
      }
      // Surfacing while holding jump carries Mira onto the bank. Without this
      // mobile players can paddle against a narrow flooded gap indefinitely.
      if (wasSwimming && !p.swimming && this.input.jump && !p.onGround) {
        p.vy = Math.min(p.vy, JUMP_VELOCITY * 0.88);
      }
    }

    if (p.onGround && Math.abs(p.vx) > 32) {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = p.crouching ? 0.5 : 0.31;
        if (this.stepAudioTimer <= 0) {
          audio.step(false);
          this.stepAudioTimer = 0.26;
        }
      }
    }
    if (p.swimming) {
      if (this.random() > 0.72 && this.canParticles()) this.spawnParticle("bubble");
    }

    if (this.queuedPulse) {
      this.queuedPulse = false;
      this.activatePulse();
    }

    if (this.avoidHazardsAndFall()) return;

    p.anim += Math.abs(p.vx) * dt * 0.018;
  }

  private tryStand() {
    const p = this.player;
    p.crouching = false;
    p.y -= 18;
    p.h = 52;
    const solids = this.solidRects();
    for (const solid of solids) {
      if (overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, solid)) {
        p.crouching = true;
        p.y += 18;
        p.h = 34;
        return;
      }
    }
  }

  private resolveHorizontal() {
    const p = this.player;
    const solids = this.solidRects();
    for (const solid of solids) {
      if (!overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, solid)) continue;
      if (p.vx > 0) p.x = solid.x - p.w;
      else if (p.vx < 0) p.x = solid.x + solid.w;
      else {
        // Even at rest, never leave Mira embedded in a swept moving solid.
        if (solid.motion) {
          const left = solid.x - (p.x + p.w);
          const right = solid.x + solid.w - p.x;
          p.x += Math.abs(left) < Math.abs(right) ? left : right;
        }
      }
      p.vx = 0;
    }
  }

  /** Apply a deck's frame delta to a rider, refusing to carry her into a wall. */
  private carryOnMovingDecks() {
    const p = this.player;
    if (p.dead || !p.onGround || !p.ridingId) return;
    const platform = this.world.platforms.find(
      (item) => item.id === p.ridingId && item.motion
    );
    if (!platform?.motion) {
      p.ridingId = null;
      return;
    }
    if (platform.hidden && !this.revealed.has(platform.id)) return;
    const next = this.motionOffsets.get(platform.id) ?? { x: 0, y: 0 };
    const prev = this.prevMotionOffsets.get(platform.id) ?? next;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    if (Math.abs(dx) < 0.0001 && Math.abs(dy) < 0.0001) return;
    const startX = p.x;
    const startY = p.y;
    const others = this.solidRects().filter((solid) => solid.id !== platform.id);
    const hits = () =>
      others.some((solid) =>
        overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, solid)
      );
    p.x = clamp(p.x + dx, 6, this.world.width - p.w - 6);
    p.y += dy;
    if (hits()) {
      p.y = startY;
      if (hits()) {
        p.x = startX;
        if (Math.abs(dy) > 0) p.y += dy;
        if (hits()) p.y = startY;
      }
    }
  }

  /** Resolve any remaining overlap with a suspended deck. */
  private resolveDeckOverlaps() {
    const p = this.player;
    if (p.dead) return;
    for (const platform of this.world.platforms) {
      if (!platform.motion) continue;
      if (platform.hidden && !this.revealed.has(platform.id)) continue;
      for (let pass = 0; pass < 2; pass += 1) {
        const rect = this.platformRect(platform);
        const box = { x: p.x, y: p.y, w: p.w, h: p.h };
        if (!overlaps(box, rect)) break;
        const feet = p.y + p.h;
        // Shallow overlap from above = a landing, including a rising deck.
        if (feet <= rect.y + 18 && p.vy >= -28) {
          p.y = rect.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.ridingId = platform.id;
          break;
        }
        // Otherwise it swept into her side: eject along the direction of travel.
        const prev = this.prevMotionOffsets.get(platform.id) ?? { x: 0, y: 0 };
        const next = this.motionOffsets.get(platform.id) ?? prev;
        const dx = next.x - prev.x;
        const overlapLeft = p.x + p.w - rect.x;
        const overlapRight = rect.x + rect.w - p.x;
        const pushRight = dx < -0.001 || (Math.abs(dx) <= 0.001 && overlapLeft < overlapRight);
        p.x = pushRight ? rect.x + rect.w + 0.5 : rect.x - p.w - 0.5;
        p.x = clamp(p.x, 6, this.world.width - p.w - 6);
        p.vx = 0;
        p.ridingId = null;
        // If the far side is blocked, settle on the deck surface rather than
        // tunneling into a wall or arch.
        const others = this.solidRects().filter((solid) => solid.id !== platform.id);
        if (
          others.some((solid) => overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, solid))
        ) {
          p.y = rect.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.ridingId = platform.id;
        }
      }
    }
  }

  /** True when an unboarded lift envelope is close enough to explain. */
  private nearMovingDeck(): boolean {
    const p = this.player;
    if (p.dead || p.ridingId) return false;
    const center = p.x + p.w / 2;
    return this.world.platforms.some((platform) => {
      if (!platform.motion) return false;
      const left = platform.x - platform.motion.amplitude;
      const right = platform.x + platform.w + platform.motion.amplitude;
      return center > left - 170 && center < right + 170 && Math.abs(p.y + p.h - GROUND_Y) < 150;
    });
  }

  /** The authored gate currently holding the player, if any. */
  private nearClosedGate(): "" | "plate" | "relay" {
    const p = this.player;
    if (p.dead) return "";
    const center = p.x + p.w / 2;
    for (const gate of this.world.gates) {
      if (this.gateOpen.get(gate.id)) continue;
      if (center < gate.x - 150 || center > gate.x + gate.w + 40) continue;
      if (Math.abs(p.y + p.h - (gate.y + gate.h)) > 170) continue;
      return gate.kind;
    }
    return "";
  }

  private resolveVertical(prevBottom: number) {
    const p = this.player;
    const solids = this.solidRects();
    for (const solid of solids) {
      if (!overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, solid)) continue;
      if (p.vy >= 0 && prevBottom <= solid.y + 10) {
        if (p.vy > 250) {
          audio.land();
          this.shake = Math.min(4, p.vy / 170);
        }
        p.y = solid.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.ridingId = solid.motion ? solid.id : null;
      } else if (p.vy < 0) {
        p.y = solid.y + solid.h;
        p.vy = 0;
      }
    }
  }

  private avoidHazardsAndFall() {
    const p = this.player;
    const hitbox = { x: p.x + 3, y: p.y + 3, w: p.w - 6, h: p.h - 4 };
    for (const hazard of this.world.hazards) {
      if (overlaps(hitbox, hazard)) {
        this.die();
        return true;
      }
    }
    if (p.y > 790) {
      this.die();
      return true;
    }
    return false;
  }

  private playerCenter() {
    return { x: this.player.x + this.player.w / 2, y: this.player.y + this.player.h / 2 };
  }

  private waterAt(point: { x: number; y: number }) {
    return this.world.water.find(
      (zone) =>
        point.x > zone.x &&
        point.x < zone.x + zone.w &&
        point.y > zone.y &&
        point.y < zone.y + zone.h
    );
  }

  private ladderAt() {
    const p = this.player;
    return this.world.ladders.find((ladder) =>
      overlaps(
        { x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4 },
        { x: ladder.x, y: ladder.y, w: ladder.w, h: ladder.h }
      )
    );
  }

  private activatePulse() {
    if (this.completed || this.player.dead) return;
    if (this.pulseCooldown > 0) {
      this.callbacks.onEvent("lockedDevice");
      return;
    }
    const center = this.playerCenter();
    const max = 198 + this.deviceLevel * 22;
    this.pulseCooldown = 2.3 - this.deviceLevel * 0.14;
    this.pulse = { x: center.x, y: center.y, radius: 18, max, life: 0.9, maxLife: 0.9 };
    this.player.deviceTimer = 0.62;
    audio.pulse(this.deviceLevel);

    // Reveal invisible architecture.
    let revealedNow = 0;
    this.world.platforms.forEach((platform) => {
      if (!platform.hidden || this.revealed.has(platform.id)) return;
      const distance = Math.hypot(platform.x + platform.w / 2 - center.x, platform.y - center.y);
      if (distance < max + platform.w / 2 || this.deviceLevel >= 6) {
        this.revealed.add(platform.id);
        revealedNow += 1;
      }
    });
    if (revealedNow > 0) {
      this.callbacks.onEvent("hidden", { count: revealedNow });
      this.shake = 2.5;
    }

    // Shrines answer the device.
    this.world.shrines.forEach((shrine, index) => {
      if (this.shrineActive[index]) return;
      const distance = Math.hypot(shrine.x - center.x, shrine.y - 36 - center.y);
      if (distance < max + 18) {
        this.shrineActive[index] = true;
        audio.shrine();
        this.callbacks.onEvent("shrine", { index });
        this.spawnShrineBurst(shrine.x, shrine.y - 50);
      }
    });

    // Relays are sound-sensitive mechanisms.
    this.world.relays.forEach((relay) => {
      const distance = Math.hypot(relay.x - center.x, relay.y - center.y);
      if (distance < max + 22 && !this.relayActive.has(relay.id)) {
        this.relayActive.add(relay.id);
        const gate = this.world.gates.find((g) => g.id === relay.gateId);
        if (gate) {
          this.gateOpen.set(gate.id, true);
          audio.gate();
          this.callbacks.onEvent("gate");
        }
      }
    });

    this.enemies.forEach((enemy) => {
      const distance = Math.hypot(enemy.x + enemy.w / 2 - center.x, enemy.y - center.y);
      if (distance < max + 38) {
        if (this.deviceLevel >= 5 && enemy.state !== "stunned") {
          enemy.state = "stunned";
          enemy.stun = 4.2;
          enemy.seen = false;
          audio.enemy();
          this.spawnStunBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h * 0.35);
          this.callbacks.onEvent("stunned");
        } else if (enemy.state === "patrol" || enemy.state === "return") {
          enemy.state = "alert";
          enemy.timer = 0.35;
          enemy.dir = center.x > enemy.x ? 1 : -1;
        }
      }
    });

    if (this.deviceLevel >= 6) {
      this.world.motes.forEach((mote, index) => {
        if (!this.moteCollected[index]) this.spawnMoteSpark(mote.x, mote.y);
      });
    }
    this.checkAllShrines();
    this.fireHud(true);
  }

  private checkAllShrines() {
    if (this.completed) return;
    if (!this.shrineActive.every(Boolean)) return;
    // A fully awakened passage is safe to traverse. Physical latches still open
    // early via their plate or relay, but all shrines always guarantee the
    // player cannot be walled off from a missed shrine on the way back.
    this.world.gates.forEach((gate) => {
      if (this.gateOpen.get(gate.id)) return;
      this.gateOpen.set(gate.id, true);
      audio.gate();
      this.callbacks.onEvent("gate");
    });
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const pcenter = this.playerCenter();
    this.enemies.forEach((enemy) => {
      enemy.anim += dt;
      if (enemy.state === "stunned") {
        enemy.stun -= dt;
        if (enemy.stun <= 0) {
          enemy.state = "return";
          enemy.timer = 2;
        }
        return;
      }

      const dx = pcenter.x - (enemy.x + enemy.w / 2);
      const sameFloor = Math.abs(p.y + p.h - enemy.y) < 76;
      const detectDistance = p.crouching ? 132 : 246;
      const canSee = !p.dead && sameFloor && Math.abs(dx) < detectDistance;

      if (enemy.state === "patrol") {
        enemy.x += enemy.dir * 43 * dt;
        if (enemy.x < enemy.min) {
          enemy.x = enemy.min;
          enemy.dir = 1;
        }
        if (enemy.x > enemy.max) {
          enemy.x = enemy.max;
          enemy.dir = -1;
        }
        if (canSee) {
          enemy.state = "alert";
          enemy.timer = 0.4;
          enemy.dir = Math.sign(dx) || enemy.dir;
          audio.enemy();
        }
      } else if (enemy.state === "alert") {
        enemy.timer -= dt;
        if (!enemy.seen) {
          enemy.seen = true;
          audio.enemy();
        }
        if (enemy.timer <= 0) {
          enemy.state = canSee ? "chase" : "return";
          enemy.timer = 4;
        }
      } else if (enemy.state === "chase") {
        enemy.dir = Math.sign(dx) || enemy.dir;
        enemy.x += enemy.dir * (102 + this.chapter.number * 2.3) * dt;
        enemy.x = clamp(enemy.x, enemy.min - 70, enemy.max + 70);
        enemy.timer -= dt;
        if (!canSee) enemy.timer -= dt * 0.9;
        if (enemy.timer <= 0 || p.dead) {
          enemy.state = "return";
          enemy.timer = 2.4;
          enemy.seen = false;
        }
        const enemyBox = { x: enemy.x + 4, y: enemy.y - enemy.h, w: enemy.w - 8, h: enemy.h };
        if (!p.dead && overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, enemyBox)) {
          this.die();
        }
      } else if (enemy.state === "return") {
        enemy.timer -= dt;
        const target = enemy.spawnX;
        if (Math.abs(enemy.x - target) > 4) {
          enemy.x += Math.sign(target - enemy.x) * 48 * dt;
        } else if (enemy.timer <= 0) {
          enemy.state = "patrol";
          enemy.timer = 0;
        }
      }

      if (enemy.state !== "chase") {
        const enemyBox = { x: enemy.x + 4, y: enemy.y - enemy.h, w: enemy.w - 8, h: enemy.h };
        if (!p.dead && overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, enemyBox)) {
          this.die();
        }
      }
    });
  }

  private updateInteractions(dt: number) {
    const p = this.player;
    const center = this.playerCenter();

    // Automatic checkpoint memory.
    this.world.checkpoints.forEach((checkpoint) => {
      if (checkpoint.index <= this.checkpointIndex) return;
      if (Math.abs(center.x - checkpoint.x) < 70 && Math.abs(p.y + p.h - checkpoint.y) < 90) {
        this.checkpointIndex = checkpoint.index;
        audio.checkpoint();
        this.callbacks.onEvent("checkpoint", { index: checkpoint.index });
        this.spawnCheckpointBurst(checkpoint.x, checkpoint.y - 42);
        this.fireHud(true);
      }
    });

    // Pressure plates latch open: they cannot trap a player behind a gate.
    this.world.plates.forEach((plate) => {
      if (this.plateActive.has(plate.id)) return;
      const foot = { x: p.x + 3, y: p.y + p.h - 8, w: p.w - 6, h: 12 };
      if (overlaps(foot, { x: plate.x, y: plate.y, w: plate.w, h: 22 })) {
        this.plateActive.add(plate.id);
        this.gateOpen.set(plate.gateId, true);
        audio.gate();
        this.callbacks.onEvent("gate");
        this.fireHud(true);
      }
    });

    this.world.motes.forEach((mote, index) => {
      if (this.moteCollected[index]) return;
      const available = !mote.hidden || this.revealed.size > 0;
      if (!available) return;
      if (Math.hypot(center.x - mote.x, center.y - mote.y) < 32) {
        this.moteCollected[index] = true;
        this.secrets += 1;
        this.spawnMoteBurst(mote.x, mote.y);
        audio.collect();
        this.callbacks.onEvent("shard");
        this.fireHud(true);
      }
    });

    if (!this.isExitOpen() && this.hintTimer <= 0) {
      const nearExit = Math.abs(center.x - (this.world.exit.x + this.world.exit.w / 2)) < 110;
      if (nearExit) {
        this.hintTimer = 4;
        this.callbacks.onEvent("lockedGate", {
          remaining: this.shrineActive.filter((v) => !v).length,
        });
      }
    }

    const exitBox = { x: this.world.exit.x, y: this.world.exit.y, w: this.world.exit.w, h: this.world.exit.h };
    if (overlaps({ x: p.x, y: p.y, w: p.w, h: p.h }, exitBox)) {
      if (this.isExitOpen()) this.complete();
      else if (this.hintTimer <= 0) {
        this.hintTimer = 3;
        this.callbacks.onEvent("lockedGate", {
          remaining: this.shrineActive.filter((v) => !v).length,
        });
      }
    }

    this.world.gates.forEach((gate) => {
      const target = this.gateOpen.get(gate.id) ? 1 : 0;
      const current = this.gateProgress.get(gate.id) ?? 0;
      this.gateProgress.set(gate.id, current + (target - current) * Math.min(1, dt * 5));
    });
    this.world.relays.forEach(() => undefined);
    this.checkAllShrines();
  }

  private isExitOpen() {
    return this.shrineActive.every(Boolean);
  }

  private complete() {
    if (this.completed) return;
    this.completed = true;
    audio.complete();
    this.clearControls();
    this.spawnCompletionBurst(this.world.exit.x + this.world.exit.w / 2, this.world.exit.y + 70);
    this.callbacks.onComplete({
      secrets: this.secrets,
      time: Math.round(this.elapsed),
      deaths: this.deaths,
    });
    this.fireHud(true);
  }

  private die() {
    if (this.player.dead || this.completed) return;
    this.player.dead = true;
    this.player.deadTimer = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.deaths += 1;
    this.flash = 0.8;
    this.shake = 13;
    audio.death();
    this.callbacks.onEvent("death");
    this.fireHud(true);
  }

  private respawn() {
    const checkpoint =
      this.world.checkpoints.find((c) => c.index === this.checkpointIndex) ??
      this.world.checkpoints[0];
    this.player.h = 52;
    this.player.crouching = false;
    this.player.x = checkpoint?.x ?? this.world.spawn.x;
    this.player.y = (checkpoint?.y ?? GROUND_Y) - this.player.h;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dead = false;
    this.player.deadTimer = 0;
    this.player.climbing = false;
    this.player.onGround = false;
    this.pulseCooldown = 0;
    this.resetEnemies();
    this.spawnCheckpointBurst(this.player.x + 12, this.player.y + 20);
    this.fireHud(true);
  }

  private resetEnemies() {
    this.enemies.forEach((enemy) => {
      enemy.x = enemy.spawnX;
      enemy.state = "patrol";
      enemy.timer = 0;
      enemy.stun = 0;
      enemy.seen = false;
      enemy.dir = 1;
    });
  }

  private updatePulse(dt: number) {
    if (!this.pulse) return;
    this.pulse.life -= dt;
    const t = clamp(1 - this.pulse.life / this.pulse.maxLife, 0, 1);
    this.pulse.radius = 18 + (this.pulse.max - 18) * (1 - Math.pow(1 - t, 2.3));
    if (this.pulse.life <= 0) this.pulse = null;
  }

  private updateCamera(dt: number) {
    const p = this.player;
    const speedLead = clamp(p.vx * 0.16, -60, 60);
    const target = clamp(p.x + p.w / 2 - this.viewW * 0.44 + speedLead, 0, this.world.width - this.viewW);
    const smoothing = this.settings.reducedMotion ? 25 : 5.4;
    this.cameraX += (target - this.cameraX) * Math.min(1, dt * smoothing);
  }

  private updateHud(dt: number) {
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.16;
      this.fireHud(false);
    }
  }

  private currentHint() {
    if (this.completed) return this.isExitOpen() ? "Beyond the gate." : "";
    const nearbyGate = this.nearClosedGate();
    if (nearbyGate === "plate") {
      return "A weight remembers this latch. Step onto the pressure stone.";
    }
    if (nearbyGate === "relay") {
      return "This gate listens for a pulse. Stand close and send one.";
    }
    if (this.isExitOpen()) return "The resonance gate is awake. Walk through.";
    if (this.nearMovingDeck()) {
      return "A suspended deck crosses the chasm. Step aboard when it docks.";
    }
    if (this.pulseCooldown > 0) {
      const remaining = this.shrineActive.filter((v) => !v).length;
      return `${remaining} shrine${remaining === 1 ? "" : "s"} still sleeping.`;
    }
    return this.world.hint;
  }

  private fireHud(force: boolean) {
    if (!force && this.hudTimer > 0.16) return;
    const hud: HudState = {
      deviceLevel: this.deviceLevel,
      deviceCooldown: this.pulseCooldown,
      deviceMaxCooldown: Math.max(0.5, 2.3 - this.deviceLevel * 0.14),
      shrines: this.shrineActive.filter(Boolean).length,
      shrinesRequired: this.shrineActive.length,
      secrets: this.secrets,
      secretTotal: this.moteCollected.length,
      checkpoint: this.checkpointIndex,
      deaths: this.deaths,
      time: this.elapsed,
      gateOpen: this.isExitOpen(),
      pulseActive: Boolean(this.pulse),
      hint: this.currentHint(),
      nearGate: this.nearClosedGate(),
      nearDeck: this.nearMovingDeck(),
    };
    this.callbacks.onHud(hud);
  }

  private canParticles() {
    if (this.settings.quality === "low") return this.particles.length < 22;
    if (this.settings.quality === "balanced") return this.particles.length < 48;
    return this.particles.length < 92;
  }

  private spawnParticle(kind: Particle["kind"], x?: number, y?: number) {
    if (!this.canParticles()) return;
    const cam = this.cameraX;
    const baseX = x ?? cam + this.random() * this.viewW;
    const baseY = y ?? 60 + this.random() * 380;
    const p: Particle = {
      x: baseX,
      y: baseY,
      vx: 0,
      vy: 0,
      life: 4,
      max: 4,
      size: 1,
      kind,
      sway: this.random() * 2,
    };
    switch (kind) {
      case "rain":
        p.vx = 30;
        p.vy = 360 + this.random() * 180;
        p.life = p.max = 1.7;
        p.size = 7 + this.random() * 10;
        p.y = cam + this.random() * 200;
        break;
      case "bubble":
        p.vy = -18 - this.random() * 34;
        p.life = p.max = 1.4;
        p.size = 1.5 + this.random() * 3;
        break;
      case "ember":
        p.vy = -14 - this.random() * 22;
        p.vx = (this.random() - 0.5) * 16;
        p.life = p.max = 3.2;
        p.size = 1.2 + this.random() * 2.4;
        break;
      case "mote":
        p.vy = -5 - this.random() * 12;
        p.life = p.max = 5;
        p.size = 0.8 + this.random() * 2;
        break;
      default:
        p.vy = 4 + this.random() * 10;
        p.life = p.max = 6;
        p.size = 0.7 + this.random() * 1.9;
    }
    this.particles.push(p);
  }

  private updateParticles(dt: number) {
    const ambientChance =
      this.settings.quality === "low" ? 0.12 : this.settings.quality === "balanced" ? 0.34 : 0.66;
    const weather = this.chapter.particles;
    if (this.random() < ambientChance) {
      const kindMap: Record<string, Particle["kind"]> = {
        rain: "rain",
        bubbles: "bubble",
        embers: "ember",
        motes: "mote",
      };
      this.spawnParticle(kindMap[weather] ?? "dust");
    }
    this.particles.forEach((p) => {
      p.life -= dt;
      p.x += (p.vx + Math.sin(this.time + p.sway) * 3) * dt;
      p.y += p.vy * dt;
      if (p.kind === "rain") p.x += 45 * dt;
    });
    this.particles = this.particles.filter(
      (p) => p.life > 0 && p.y < 820 && p.y > -60 && p.x > this.cameraX - 200
    );
    if (this.particles.length > 150) this.particles.splice(0, this.particles.length - 150);
  }

  private burst(x: number, y: number, kind: Particle["kind"], count: number) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const speed = 25 + this.random() * 110;
      if (!this.canParticles()) break;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5 + this.random() * 1.1,
        max: 1.6,
        size: 0.8 + this.random() * 2.6,
        kind,
        sway: this.random() * 2,
      });
    }
  }

  private spawnShrineBurst(x: number, y: number) {
    this.burst(x, y, "mote", 18);
  }

  private spawnCheckpointBurst(x: number, y: number) {
    this.burst(x, y, "mote", 12);
  }

  private spawnMoteBurst(x: number, y: number) {
    this.burst(x, y, "mote", 16);
  }

  private spawnMoteSpark(x: number, y: number) {
    this.burst(x, y, "mote", 4);
  }

  private spawnStunBurst(x: number, y: number) {
    this.burst(x, y, "dust", 14);
  }

  private spawnCompletionBurst(x: number, y: number) {
    this.burst(x, y, "mote", 40);
  }

  // ————————————————————————————————————————————————
  // Rendering
  // ————————————————————————————————————————————————

  private render() {
    const ctx = this.ctx;
    const { palette } = this.world;
    const shakeX = this.settings.reducedMotion ? 0 : (this.random() - 0.5) * this.shake;
    const shakeY = this.settings.reducedMotion ? 0 : (this.random() - 0.5) * this.shake;
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    const sky = ctx.createLinearGradient(0, 0, 0, this.viewH);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(0.6, palette.skyMid);
    sky.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    this.drawBackgroundImage(ctx);
    this.drawBackSilhouettes(ctx);
    this.drawLightShafts(ctx);
    this.drawParticles(ctx, true);

    ctx.save();
    ctx.translate(-this.cameraX + shakeX, shakeY - this.worldLift);
    this.drawWorld(ctx);
    ctx.restore();

    this.drawParticles(ctx, false);
    this.drawVignette(ctx);
    this.drawLevelIntro(ctx);

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(10, 28, 30, ${this.flash * 0.38})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
    if (this.player.swimming) {
      ctx.fillStyle = "rgba(23, 85, 92, 0.17)";
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private drawBackgroundImage(ctx: CanvasRenderingContext2D) {
    const { palette } = this.world;
    if (this.imageLoaded && this.image) {
      const image = this.image;
      const imageScale = Math.max(this.viewW / image.width, this.viewH / image.height) * 1.08;
      const w = image.width * imageScale;
      const h = image.height * imageScale;
      const progress = this.cameraX / Math.max(1, this.world.width - this.viewW);
      const offsetX = -(progress * (w - this.viewW) * 0.48) - (w - this.viewW) / 2;
      const offsetY = this.settings.reducedMotion ? 0 : Math.sin(this.time * 0.05) * 5;
      ctx.globalAlpha = 0.83;
      ctx.drawImage(image, offsetX, offsetY, w, h);
      ctx.globalAlpha = 1;
      const shade = ctx.createLinearGradient(0, 0, 0, this.viewH);
      shade.addColorStop(0, "rgba(2, 12, 14, 0.52)");
      shade.addColorStop(0.46, "rgba(3, 15, 17, 0.18)");
      shade.addColorStop(1, `${palette.skyTop}e8`);
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      const ambient = ctx.createRadialGradient(
        this.viewW * 0.62,
        this.viewH * 0.3,
        5,
        this.viewW * 0.62,
        this.viewH * 0.3,
        this.viewW * 0.7
      );
      ambient.addColorStop(0, `${palette.accent}18`);
      ambient.addColorStop(1, "transparent");
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private drawBackSilhouettes(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    this.bgDeco.forEach((shape, index) => {
      const screenX = (shape.x - this.cameraX * shape.depth) % (this.viewW + 500);
      if (screenX < -260 || screenX > this.viewW + 260) return;
      const baseY = this.viewH - 80 - shape.y * 80;
      ctx.save();
      ctx.globalAlpha = 0.14 + shape.depth * 0.14;
      ctx.fillStyle = palette.silhouette;
      ctx.strokeStyle = palette.silhouette;
      const s = shape.size;
      if (shape.type % 4 === 0) {
        ctx.beginPath();
        ctx.moveTo(screenX - s * 0.16, baseY);
        ctx.lineTo(screenX - s * 0.06, baseY - s * 2.2);
        ctx.lineTo(screenX + s * 0.06, baseY - s * 2.2);
        ctx.lineTo(screenX + s * 0.18, baseY);
        ctx.closePath();
        ctx.fill();
      } else if (shape.type % 4 === 1) {
        ctx.fillRect(screenX, baseY - s * 1.8, s * 0.7, s * 1.8);
        ctx.beginPath();
        ctx.arc(screenX + s * 0.35, baseY - s * 1.8, s * 0.35, Math.PI, 0);
        ctx.fill();
      } else if (shape.type % 4 === 2) {
        ctx.beginPath();
        ctx.arc(screenX, baseY - s, s, Math.PI, 0);
        ctx.lineTo(screenX + s, baseY);
        ctx.lineTo(screenX - s, baseY);
        ctx.fill();
        ctx.globalAlpha *= 0.35;
        ctx.beginPath();
        ctx.arc(screenX, baseY - s, s * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(screenX - s, baseY);
        ctx.lineTo(screenX - s * 0.4, baseY - s * 1.4);
        ctx.lineTo(screenX, baseY - s * 1.7);
        ctx.lineTo(screenX + s * 0.6, baseY - s * 1.2);
        ctx.lineTo(screenX + s, baseY);
        ctx.fill();
      }
      if (index % 7 === 0) {
        ctx.globalAlpha *= 0.4;
        ctx.fillStyle = palette.amber;
        ctx.beginPath();
        ctx.arc(screenX + s * 0.2, baseY - s * 0.8, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Parallax tree / building silhouettes tied to the level's chapter.
    this.world.backProps.forEach((prop, index) => {
      const x = prop.x - this.cameraX * prop.parallax;
      if (x < -180 || x > this.viewW + 180) return;
      this.drawBackProp(ctx, prop, x, GROUND_Y + 54, index);
    });

    const fog = ctx.createLinearGradient(0, this.viewH * 0.3, 0, this.viewH);
    fog.addColorStop(0, "transparent");
    fog.addColorStop(0.72, `${palette.fog}18`);
    fog.addColorStop(1, `${palette.fog}34`);
    ctx.fillStyle = fog;
    ctx.fillRect(0, this.viewH * 0.3, this.viewW, this.viewH * 0.7);
  }

  private drawBackProp(
    ctx: CanvasRenderingContext2D,
    prop: World["backProps"][number],
    x: number,
    baseY: number,
    index: number
  ) {
    const palette = this.world.palette;
    const s = prop.scale;
    ctx.save();
    ctx.globalAlpha = 0.26 + prop.parallax * 0.22;
    ctx.fillStyle = palette.silhouette;
    ctx.strokeStyle = palette.silhouette;
    ctx.lineCap = "round";
    const variant = prop.variant;
    if (prop.type === "tree") {
      ctx.lineWidth = Math.max(2, s * 8);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x - 4 * s, baseY - 70 * s, x + (variant % 2 ? -18 : 16) * s, baseY - 170 * s);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 3);
      for (let b = 0; b < 4; b += 1) {
        const by = baseY - (54 + b * 26) * s;
        const dir = b % 2 === 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(x, by);
        ctx.quadraticCurveTo(
          x + dir * 32 * s,
          by - 18 * s,
          x + dir * (34 + (b % 3) * 24) * s,
          by - 44 * s
        );
        ctx.stroke();
      }
    } else if (prop.type === "ruin" || prop.type === "column") {
      ctx.fillRect(x - 16 * s, baseY - 120 * s, 32 * s, 120 * s);
      ctx.fillRect(x - 25 * s, baseY - 132 * s, 50 * s, 14 * s);
      ctx.globalAlpha *= 0.5;
      ctx.fillRect(x + 13 * s, baseY - 96 * s, 36 * s, 96 * s);
    } else if (prop.type === "pipe") {
      ctx.lineWidth = Math.max(3, 9 * s);
      ctx.beginPath();
      ctx.moveTo(x - 60 * s, baseY - 130 * s);
      ctx.lineTo(x - 60 * s, baseY - 50 * s);
      ctx.quadraticCurveTo(x - 60 * s, baseY - 30 * s, x - 30 * s, baseY - 30 * s);
      ctx.lineTo(x + 40 * s, baseY - 30 * s);
      ctx.stroke();
      ctx.lineWidth = Math.max(2, 4 * s);
      ctx.beginPath();
      ctx.moveTo(x, baseY - 92 * s);
      ctx.lineTo(x, baseY);
      ctx.stroke();
    } else if (prop.type === "tank") {
      ctx.beginPath();
      ctx.roundRect(x - 26 * s, baseY - 130 * s, 52 * s, 130 * s, 24 * s);
      ctx.fill();
      ctx.globalAlpha *= 0.35;
      ctx.fillRect(x - 34 * s, baseY - 80 * s, 68 * s, 8 * s);
    } else if (prop.type === "tower") {
      ctx.beginPath();
      ctx.moveTo(x - 22 * s, baseY);
      ctx.lineTo(x - 12 * s, baseY - 175 * s);
      ctx.lineTo(x + 12 * s, baseY - 175 * s);
      ctx.lineTo(x + 22 * s, baseY);
      ctx.fill();
      if (index % 3 === 0) {
        ctx.globalAlpha *= 0.5;
        ctx.fillStyle = palette.glow;
        ctx.fillRect(x - 2, baseY - 110 * s, 4, 8);
      }
    } else if (prop.type === "stalactite") {
      ctx.beginPath();
      ctx.moveTo(x - 28 * s, 0);
      ctx.lineTo(x + 8 * s, 0);
      ctx.lineTo(x, baseY - 220 * s);
      ctx.fill();
    } else if (prop.type === "ring") {
      ctx.lineWidth = Math.max(2, 6 * s);
      ctx.globalAlpha *= 0.8;
      ctx.beginPath();
      ctx.arc(x, baseY - 150 * s, 65 * s, 0.14, Math.PI * 1.86);
      ctx.stroke();
      ctx.globalAlpha *= 0.4;
      ctx.beginPath();
      ctx.arc(x, baseY - 150 * s, 94 * s, 0.6, Math.PI * 1.35);
      ctx.stroke();
    } else if (prop.type === "cliff") {
      ctx.beginPath();
      ctx.moveTo(x - 80 * s, baseY);
      ctx.lineTo(x - 34 * s, baseY - 150 * s);
      ctx.lineTo(x - 4 * s, baseY - 118 * s);
      ctx.lineTo(x + 38 * s, baseY - 190 * s);
      ctx.lineTo(x + 84 * s, baseY);
      ctx.fill();
    } else {
      ctx.fillRect(x - 30 * s, baseY - 85 * s, 60 * s, 85 * s);
      ctx.beginPath();
      ctx.moveTo(x - 40 * s, baseY - 85 * s);
      ctx.lineTo(x, baseY - 120 * s);
      ctx.lineTo(x + 40 * s, baseY - 85 * s);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawLightShafts(ctx: CanvasRenderingContext2D) {
    if (this.settings.quality === "low") return;
    const palette = this.world.palette;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 3; i += 1) {
      const x = this.viewW * (0.16 + i * 0.34) - (this.cameraX * 0.03) % this.viewW;
      const sway = Math.sin(this.time * 0.07 + i) * 28;
      const grad = ctx.createLinearGradient(x, 0, x + 150 + sway, this.viewH * 0.86);
      grad.addColorStop(0, `${palette.accent}17`);
      grad.addColorStop(0.5, `${palette.accent}09`);
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 60, 0);
      ctx.lineTo(x + 110, 0);
      ctx.lineTo(x + 280 + sway, this.viewH);
      ctx.lineTo(x + 40 + sway, this.viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, behind: boolean) {
    const palette = this.world.palette;
    ctx.save();
    this.particles.forEach((p) => {
      const isBehind = p.kind === "rain" || p.kind === "dust";
      if (isBehind !== behind) return;
      const x = p.x - this.cameraX;
      if (x < -30 || x > this.viewW + 30) return;
      const alpha = Math.min(1, p.life / Math.min(1, p.max)) * (p.kind === "dust" ? 0.32 : 0.68);
      ctx.globalAlpha = Math.max(0, alpha);
      if (p.kind === "rain") {
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x, p.y);
        ctx.lineTo(x - 2, p.y + p.size);
        ctx.stroke();
      } else {
        ctx.fillStyle =
          p.kind === "ember"
            ? palette.amber
            : p.kind === "bubble"
              ? palette.accent
              : p.kind === "mote"
                ? palette.glow
                : palette.fog;
        if (p.kind === "bubble") {
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
    ctx.restore();
  }

  private drawWorld(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    this.drawWater(ctx);
    this.drawCheckpoints(ctx);
    this.drawLiftRails(ctx);
    this.world.platforms.forEach((platform) => this.drawPlatform(ctx, platform));
    this.world.ladders.forEach((ladder) => this.drawLadder(ctx, ladder));
    this.world.hazards.forEach((hazard) => this.drawHazard(ctx, hazard));
    this.world.plates.forEach((plate) => this.drawPlate(ctx, plate));
    this.world.relays.forEach((relay) => this.drawRelay(ctx, relay));
    this.world.shrines.forEach((shrine, index) => this.drawShrine(ctx, shrine, index));
    this.world.motes.forEach((mote, index) => this.drawMote(ctx, mote, index));
    this.world.gates.forEach((gate) => this.drawGate(ctx, gate));
    this.drawExit(ctx);
    this.enemies.forEach((enemy) => this.drawEnemy(ctx, enemy));
    if (!this.player.dead) this.drawMira(ctx);
    this.drawPulse(ctx);
    this.world.foreground.forEach((prop) => this.drawForegroundProp(ctx, prop));
    if (this.player.swimming && !this.player.dead) this.drawSwimBubbles(ctx);
    // A few warm foreground accents make the scale readable in the dark.
    if (this.settings.quality !== "low") {
      ctx.fillStyle = palette.amber;
      this.world.foreground
        .filter((prop) => prop.type === "lamp")
        .forEach((prop) => {
          if (Math.abs(prop.x - (this.player.x + 300)) > 700) return;
          const grad = ctx.createRadialGradient(prop.x, prop.y - 40, 2, prop.x, prop.y - 40, 32);
          grad.addColorStop(0, `${palette.amber}55`);
          grad.addColorStop(1, "transparent");
          ctx.fillStyle = grad;
          ctx.fillRect(prop.x - 34, prop.y - 74, 68, 68);
        });
    }
  }

  /** Visible travel rail makes clear how far a freight deck can move. */
  private drawLiftRails(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    this.world.platforms.forEach((platform) => {
      if (!platform.motion) return;
      if (platform.hidden && !this.revealed.has(platform.id)) return;
      const left = platform.x - platform.motion.amplitude;
      const right = platform.x + platform.w + platform.motion.amplitude;
      if (right < this.cameraX - 100 || left > this.cameraX + this.viewW + 100) return;
      const railY = platform.y - platform.h - 17;
      const deck = this.platformRect(platform);
      ctx.save();
      ctx.strokeStyle = `${palette.fog}55`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.moveTo(left, railY);
      ctx.lineTo(right, railY);
      ctx.stroke();
      ctx.setLineDash([]);
      // End stops and the two hangers connecting the deck to its rail.
      ctx.strokeStyle = `${palette.amber}66`;
      [left + 1, right - 1].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, railY - 6);
        ctx.lineTo(x, railY + 7);
        ctx.stroke();
      });
      ctx.strokeStyle = `${palette.amber}40`;
      ctx.beginPath();
      ctx.moveTo(deck.x + 15, railY);
      ctx.lineTo(deck.x + 15, deck.y);
      ctx.moveTo(deck.x + deck.w - 15, railY);
      ctx.lineTo(deck.x + deck.w - 15, deck.y);
      ctx.stroke();
      ctx.fillStyle = `${palette.amber}aa`;
      ctx.fillRect(left, railY - 1, 3, 2);
      ctx.fillRect(right - 3, railY - 1, 3, 2);
      ctx.restore();
    });
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, platform: Platform) {
    if (platform.hidden && !this.revealed.has(platform.id)) return;
    const palette = this.world.palette;
    const rect = this.platformRect(platform);
    if (rect.x + rect.w < this.cameraX - 80 || rect.x > this.cameraX + this.viewW + 80) return;
    const ground = platform.kind === "ground";
    const y = rect.y;
    const h = ground ? Math.max(rect.h, 240) : rect.h;
    ctx.save();
    if (platform.hidden) {
      const pulse = 0.65 + Math.sin(this.time * 3.1) * 0.18;
      ctx.globalAlpha = 0.82;
      ctx.shadowColor = palette.accent;
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#7ccbc4";
      ctx.beginPath();
      ctx.roundRect(rect.x, y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `${palette.glow}aa`;
      ctx.lineWidth = 1;
      for (let x = rect.x + 12; x < rect.x + rect.w - 6; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.lineTo(x + 6, y + rect.h - 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.34 * pulse;
      ctx.strokeStyle = palette.glow;
      ctx.beginPath();
      ctx.roundRect(rect.x - 5, y - 5, rect.w + 10, rect.h + 10, 12);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (ground) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 220);
      grad.addColorStop(0, palette.groundTop);
      grad.addColorStop(0.16, palette.ground);
      grad.addColorStop(1, palette.skyTop);
      ctx.fillStyle = grad;
      ctx.fillRect(rect.x, y, rect.w, h);
      ctx.fillStyle = `${palette.groundTop}`;
      ctx.fillRect(rect.x, y, rect.w, 7);
      ctx.fillStyle = `${palette.accent}55`;
      ctx.fillRect(rect.x, y, rect.w, 1.5);
      ctx.fillStyle = `${palette.fog}24`;
      for (let x = rect.x + 18; x < rect.x + rect.w - 10; x += 46) {
        const seed = Math.sin(x * 1.73 + this.world.level.seed) * 0.5 + 0.5;
        if (seed > 0.5) ctx.fillRect(x, y + 12 + seed * 22, 22 + seed * 24, 1);
      }
      ctx.strokeStyle = `${palette.fog}20`;
      for (let i = 0; i < Math.floor(rect.w / 150); i += 1) {
        const rx = rect.x + 30 + i * 150;
        ctx.beginPath();
        ctx.moveTo(rx, y + 20);
        ctx.lineTo(rx + 8, y + 52);
        ctx.lineTo(rx + 3, y + 86);
        ctx.stroke();
      }
    } else {
      const grad = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
      grad.addColorStop(0, palette.groundTop);
      grad.addColorStop(1, palette.ground);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(rect.x, y, rect.w, rect.h, 3);
      ctx.fill();
      ctx.fillStyle = `${palette.accent}88`;
      ctx.fillRect(rect.x + 3, y, rect.w - 6, 1.5);
      if (platform.motion) {
        ctx.strokeStyle = `${palette.amber}99`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rect.x + rect.w / 2, y - 4);
        ctx.lineTo(rect.x + rect.w / 2, y - 25);
        ctx.stroke();
      }
      if (platform.kind === "metal") {
        ctx.strokeStyle = `${palette.fog}55`;
        for (let i = 8; i < rect.w - 8; i += 26) {
          ctx.strokeRect(rect.x + i, y + 5, 2, rect.h - 8);
        }
      } else if (platform.kind === "wood") {
        ctx.strokeStyle = `${palette.amber}35`;
        for (let i = 8; i < rect.w - 8; i += 28) {
          ctx.beginPath();
          ctx.moveTo(rect.x + i, y + 3);
          ctx.lineTo(rect.x + i, y + rect.h - 2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawLadder(ctx: CanvasRenderingContext2D, ladder: World["ladders"][number]) {
    const palette = this.world.palette;
    if (ladder.x + ladder.w < this.cameraX - 20 || ladder.x > this.cameraX + this.viewW + 20) return;
    ctx.save();
    ctx.strokeStyle = `${palette.amber}75`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ladder.x, ladder.y);
    ctx.lineTo(ladder.x, ladder.y + ladder.h);
    ctx.moveTo(ladder.x + ladder.w, ladder.y);
    ctx.lineTo(ladder.x + ladder.w, ladder.y + ladder.h);
    ctx.stroke();
    for (let y = ladder.y + 8; y < ladder.y + ladder.h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(ladder.x, y);
      ctx.lineTo(ladder.x + ladder.w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHazard(ctx: CanvasRenderingContext2D, hazard: Hazard) {
    if (hazard.x + hazard.w < this.cameraX || hazard.x > this.cameraX + this.viewW) return;
    const palette = this.world.palette;
    ctx.save();
    if (hazard.kind === "spikes" || hazard.kind === "thorns") {
      ctx.fillStyle = `${palette.fog}dd`;
      const count = Math.max(2, Math.floor(hazard.w / 16));
      for (let i = 0; i < count; i += 1) {
        const x = hazard.x + (i / count) * hazard.w;
        ctx.beginPath();
        ctx.moveTo(x, hazard.y + 52);
        ctx.lineTo(x + hazard.w / count / 2, hazard.y);
        ctx.lineTo(x + hazard.w / count, hazard.y + 52);
        ctx.fill();
      }
      if (hazard.kind === "thorns") {
        ctx.strokeStyle = `${palette.amber}55`;
        ctx.beginPath();
        ctx.moveTo(hazard.x, hazard.y + 28);
        ctx.quadraticCurveTo(hazard.x + hazard.w / 2, hazard.y - 8, hazard.x + hazard.w, hazard.y + 28);
        ctx.stroke();
      }
    } else if (hazard.kind === "steam") {
      const grad = ctx.createLinearGradient(0, hazard.y, 0, hazard.y + hazard.h);
      grad.addColorStop(0, `${palette.amber}99`);
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(hazard.x, hazard.y + hazard.h);
      ctx.quadraticCurveTo(hazard.x + hazard.w * 0.5, hazard.y - 30, hazard.x + hazard.w, hazard.y + hazard.h);
      ctx.fill();
    } else {
      ctx.strokeStyle = `${palette.accent}aa`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = hazard.x; x < hazard.x + hazard.w; x += 14) {
        ctx.moveTo(x, hazard.y + 40);
        ctx.lineTo(x + 7, hazard.y);
        ctx.lineTo(x + 14, hazard.y + 40);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWater(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    this.world.water.forEach((zone) => {
      if (zone.x + zone.w < this.cameraX - 100 || zone.x > this.cameraX + this.viewW + 100) return;
      const grad = ctx.createLinearGradient(0, zone.y, 0, zone.y + zone.h);
      grad.addColorStop(0, `${palette.accent}38`);
      grad.addColorStop(0.16, `${palette.skyBottom}aa`);
      grad.addColorStop(1, `${palette.skyTop}dd`);
      ctx.fillStyle = grad;
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      ctx.strokeStyle = `${palette.accent}99`;
      ctx.lineWidth = 1.2;
      for (let x = zone.x; x < zone.x + zone.w; x += 16) {
        const wave = Math.sin(this.time * 1.5 + x * 0.05) * 2;
        ctx.beginPath();
        ctx.moveTo(x, zone.y + 1 + wave);
        ctx.lineTo(x + 12, zone.y + 1 + wave);
        ctx.stroke();
      }
      if (this.settings.quality !== "low") {
        ctx.fillStyle = `${palette.amber}18`;
        ctx.fillRect(zone.x + zone.w * 0.42, zone.y + 24, 8, zone.h);
      }
    });
  }

  private drawCheckpoints(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    this.world.checkpoints.forEach((checkpoint) => {
      if (checkpoint.x < this.cameraX - 50 || checkpoint.x > this.cameraX + this.viewW + 50) return;
      const active = checkpoint.index <= this.checkpointIndex;
      ctx.save();
      ctx.strokeStyle = active ? `${palette.amber}bb` : `${palette.fog}55`;
      ctx.fillStyle = active ? `${palette.amber}bb` : `${palette.fog}55`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(checkpoint.x - 11, checkpoint.y);
      ctx.lineTo(checkpoint.x - 11, checkpoint.y - 49);
      ctx.lineTo(checkpoint.x + 13, checkpoint.y - 41);
      ctx.lineTo(checkpoint.x - 11, checkpoint.y - 33);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(checkpoint.x - 11, checkpoint.y - 52, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (active) {
        const grad = ctx.createRadialGradient(checkpoint.x - 11, checkpoint.y - 45, 0, checkpoint.x - 11, checkpoint.y - 45, 44);
        grad.addColorStop(0, `${palette.amber}30`);
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.fillRect(checkpoint.x - 56, checkpoint.y - 90, 92, 92);
        ctx.strokeStyle = `${palette.amber}66`;
        ctx.beginPath();
        ctx.arc(checkpoint.x - 11, checkpoint.y - 45, 17 + Math.sin(this.time * 2) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  private drawPlate(ctx: CanvasRenderingContext2D, plate: World["plates"][number]) {
    const palette = this.world.palette;
    const active = this.plateActive.has(plate.id);
    ctx.save();
    ctx.fillStyle = active ? `${palette.amber}cc` : `${palette.fog}66`;
    ctx.strokeStyle = active ? palette.amber : `${palette.fog}88`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(plate.x, plate.y + 7, plate.w, 8, 3);
    ctx.fill();
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(plate.x + plate.w / 2, plate.y + 6);
    ctx.lineTo(plate.x + plate.w / 2, plate.y - 30);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = `${palette.accent}88`;
    ctx.beginPath();
    ctx.arc(plate.x + plate.w / 2, plate.y - 38, active ? 4 : 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRelay(ctx: CanvasRenderingContext2D, relay: World["relays"][number]) {
    const palette = this.world.palette;
    const active = this.relayActive.has(relay.id);
    ctx.save();
    ctx.strokeStyle = active ? palette.accent : `${palette.fog}77`;
    ctx.fillStyle = active ? `${palette.accent}aa` : `${palette.groundTop}dd`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(relay.x, relay.y + 54);
    ctx.lineTo(relay.x, relay.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(relay.x, relay.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(relay.x, relay.y, 18, -0.4, Math.PI + 0.5);
    ctx.stroke();
    if (active) {
      ctx.shadowColor = palette.accent;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(relay.x, relay.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawShrine(ctx: CanvasRenderingContext2D, shrine: World["shrines"][number], index: number) {
    const palette = this.world.palette;
    if (shrine.x < this.cameraX - 80 || shrine.x > this.cameraX + this.viewW + 80) return;
    const active = this.shrineActive[index];
    const pulse = Math.sin(this.time * 2.4 + index) * 3;
    ctx.save();
    ctx.fillStyle = `${palette.ground}`;
    ctx.strokeStyle = active ? `${palette.amber}cc` : `${palette.fog}55`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(shrine.x - 24, shrine.y);
    ctx.lineTo(shrine.x - 16, shrine.y - 71);
    ctx.lineTo(shrine.x + 16, shrine.y - 71);
    ctx.lineTo(shrine.x + 24, shrine.y);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(shrine.x, shrine.y - 71, 24, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = active ? `${palette.amber}88` : `${palette.fog}44`;
    [11, 19, 27].forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 70, r + (active ? pulse : 0), 0.15 + i * 0.2, Math.PI * 1.35);
      ctx.stroke();
    });
    if (active) {
      ctx.shadowColor = palette.amber;
      ctx.shadowBlur = 22;
      ctx.fillStyle = `${palette.amber}dd`;
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 70, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      const glow = ctx.createRadialGradient(shrine.x, shrine.y - 64, 0, shrine.x, shrine.y - 64, 76);
      glow.addColorStop(0, `${palette.amber}36`);
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.fillRect(shrine.x - 80, shrine.y - 142, 160, 150);
      ctx.strokeStyle = `${palette.amber}44`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(shrine.x, shrine.y + 1, 37 + pulse, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `${palette.accent}55`;
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 70, 2.5 + Math.sin(this.time * 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMote(ctx: CanvasRenderingContext2D, mote: World["motes"][number], index: number) {
    if (this.moteCollected[index]) return;
    if (mote.hidden && this.revealed.size === 0) return;
    if (mote.x < this.cameraX - 50 || mote.x > this.cameraX + this.viewW + 50) return;
    const palette = this.world.palette;
    const y = mote.y + Math.sin(this.time * 2 + index) * 4;
    ctx.save();
    ctx.translate(mote.x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = palette.glow;
    ctx.shadowColor = palette.accent;
    ctx.shadowBlur = 18;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(-2, -2, 4, 4);
    ctx.rotate(-Math.PI / 4);
    ctx.strokeStyle = `${palette.accent}44`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + Math.sin(this.time * 2) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawGate(ctx: CanvasRenderingContext2D, gate: World["gates"][number]) {
    const open = this.gateProgress.get(gate.id) ?? 0;
    if (gate.x + gate.w < this.cameraX - 50 || gate.x > this.cameraX + this.viewW + 50) return;
    const palette = this.world.palette;
    const visibleY = gate.y - open * (gate.h + 12);
    ctx.save();
    ctx.globalAlpha = 1 - open * 0.46;
    ctx.fillStyle = `${palette.groundTop}`;
    ctx.strokeStyle = gate.kind === "relay" ? `${palette.accent}aa` : `${palette.amber}99`;
    ctx.lineWidth = 1;
    for (let y = visibleY; y < visibleY + gate.h; y += 20) {
      ctx.fillRect(gate.x + 5, y, gate.w - 10, 8);
      ctx.strokeRect(gate.x, y, gate.w, 8);
    }
    ctx.fillStyle = `${palette.skyTop}dd`;
    ctx.fillRect(gate.x + gate.w / 2 - 2, gate.y - 24, 4, gate.h + 22);
    const gearY = gate.y + 55;
    ctx.strokeStyle = gate.kind === "relay" ? palette.accent : palette.amber;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(gate.x + gate.w / 2, gearY, 11, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + this.time * 0.15;
      ctx.beginPath();
      ctx.moveTo(gate.x + gate.w / 2 + Math.cos(angle) * 9, gearY + Math.sin(angle) * 9);
      ctx.lineTo(gate.x + gate.w / 2 + Math.cos(angle) * 15, gearY + Math.sin(angle) * 15);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawExit(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    const exit = this.world.exit;
    const open = this.isExitOpen();
    if (exit.x < this.cameraX - 200 || exit.x > this.cameraX + this.viewW + 200) return;
    ctx.save();
    ctx.fillStyle = `${palette.skyTop}dd`;
    ctx.strokeStyle = open ? palette.amber : `${palette.fog}77`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(exit.x - 17, exit.y - 15, exit.w + 34, exit.h + 15, [exit.w / 2 + 17, exit.w / 2 + 17, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1;
    [10, 18, 27].forEach((inset, index) => {
      ctx.globalAlpha = open ? 0.6 : 0.2;
      ctx.beginPath();
      ctx.arc(exit.x + exit.w / 2, exit.y + 45, 35 - inset + Math.sin(this.time * 1.8 + index) * 3, Math.PI, 0);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    const inner = ctx.createLinearGradient(0, exit.y, 0, exit.y + exit.h);
    inner.addColorStop(0, open ? `${palette.accent}55` : `${palette.skyTop}dd`);
    inner.addColorStop(0.6, open ? `${palette.amber}30` : `${palette.skyTop}ee`);
    inner.addColorStop(1, `${palette.skyTop}ee`);
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.roundRect(exit.x, exit.y, exit.w, exit.h, [exit.w / 2, exit.w / 2, 0, 0]);
    ctx.fill();
    if (open) {
      ctx.shadowColor = palette.amber;
      ctx.shadowBlur = 32;
      ctx.strokeStyle = `${palette.amber}dd`;
      ctx.beginPath();
      ctx.arc(exit.x + exit.w / 2, exit.y + 48, 12 + Math.sin(this.time * 2) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      for (let i = 0; i < 5; i += 1) {
        const sx = exit.x + exit.w / 2 + Math.sin(this.time * 0.7 + i * 1.1) * 22;
        const sy = exit.y + 60 + ((this.time * 22 + i * 43) % 110);
        ctx.fillStyle = `${palette.amber}66`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = `${palette.fog}bb`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(exit.x - 2, exit.y + 66);
      ctx.lineTo(exit.x + exit.w + 2, exit.y + 66);
      ctx.stroke();
      ctx.fillStyle = `${palette.amber}bb`;
      ctx.beginPath();
      ctx.arc(exit.x + exit.w / 2, exit.y + 66, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
    if (enemy.x < this.cameraX - 90 || enemy.x > this.cameraX + this.viewW + 90) return;
    const palette = this.world.palette;
    const centerX = enemy.x + enemy.w / 2;
    const feetY = enemy.y;
    const sway = enemy.state === "chase" ? Math.sin(this.time * 12) * 3 : Math.sin(this.time * 1.8) * 1.5;
    const h = enemy.h;
    ctx.save();
    ctx.translate(centerX, feetY);
    ctx.scale(enemy.dir, 1);
    if (enemy.state === "chase") ctx.rotate(Math.sin(this.time * 9) * 0.02);
    ctx.fillStyle = "rgba(3, 8, 9, 0.8)";
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(-16, -h * 0.6, -5, -h + 6);
    ctx.quadraticCurveTo(0, -h - 6 + sway, 7, -h + 5);
    ctx.quadraticCurveTo(17, -h * 0.48, 11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(3, 9, 10, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -h + 13);
    ctx.quadraticCurveTo(-24, -h * 0.5, -18 + sway, -4);
    ctx.moveTo(8, -h + 13);
    ctx.quadraticCurveTo(23, -h * 0.6, 17 + sway, -3);
    ctx.stroke();
    if (enemy.state === "stunned") {
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = `${palette.accent}99`;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(0, -h - 8, 9 + i * 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const eyeGlow = enemy.state === "chase" ? palette.amber : palette.accent;
      ctx.shadowColor = eyeGlow;
      ctx.shadowBlur = 12;
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(4, -h + 13, 2.2, 0, Math.PI * 2);
      ctx.arc(-3, -h + 13, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `${eyeGlow}66`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(5, -h + 13, 8, -0.7, 0.7);
      ctx.stroke();
    }
    if (enemy.state === "alert" || enemy.state === "chase") {
      ctx.fillStyle = palette.amber;
      ctx.beginPath();
      ctx.moveTo(0, -h - 26);
      ctx.lineTo(4, -h - 17);
      ctx.lineTo(-4, -h - 17);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(-0.7, -h - 25, 1.4, 5);
    }
    ctx.restore();
    if (enemy.state === "chase" && this.settings.quality !== "low") {
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = palette.amber;
      ctx.beginPath();
      ctx.moveTo(centerX, feetY - 20);
      ctx.lineTo(centerX + enemy.dir * 185, feetY - 85);
      ctx.lineTo(centerX + enemy.dir * 185, feetY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawMira(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const palette = this.world.palette;
    const walking = Math.abs(p.vx) > 20 && p.onGround;
    const stride = walking ? Math.sin(p.anim * 9.5) : Math.sin(this.time * 1.8) * 0.08;
    const bob = walking ? Math.abs(Math.sin(p.anim * 9.5)) * -1.5 : Math.sin(this.time * 1.9) * 0.8;
    const alive = !p.dead;
    ctx.save();
    // Soft shadow on the ground.
    const ground = this.groundBelow();
    if (ground !== null) {
      ctx.fillStyle = "rgba(1, 8, 9, 0.42)";
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, ground + 2, 17, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(p.x + p.w / 2, p.y + p.h + bob);
    ctx.scale(p.facing, 1);
    if (p.dead) ctx.globalAlpha = 0.35;
    if (p.crouching) ctx.scale(1, 0.72);
    if (p.swimming) ctx.rotate(-0.1);

    const coat = "#b96f38";
    const coatLight = "#d49456";
    const hair = "#201714";
    const skin = "#c89a7b";
    const denim = "#24343b";
    const boot = "#3a2b21";
    const backpack = "#743d31";

    // Back arm and backpack.
    ctx.strokeStyle = "#8b5332";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -35);
    ctx.lineTo(-11 - stride * 3, -23);
    ctx.stroke();
    ctx.fillStyle = backpack;
    ctx.beginPath();
    ctx.roundRect(-16, -43, 12, 22, 4);
    ctx.fill();
    ctx.strokeStyle = "#5a2b23";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-15, -34);
    ctx.lineTo(-6, -34);
    ctx.stroke();
    ctx.fillStyle = "#cdb17d";
    ctx.fillRect(-12, -36, 2, 3);

    // Legs.
    const legLift = p.climbing ? 4 + stride * 3 : walking ? stride * 7 : 0;
    ctx.strokeStyle = denim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(-5 - legLift, -9);
    ctx.lineTo(-6 - legLift * 1.2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -22);
    ctx.lineTo(5 + legLift, -9);
    ctx.lineTo(6 + legLift * 1.2, 0);
    ctx.stroke();
    ctx.strokeStyle = boot;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-13 - legLift * 1.2, 0);
    ctx.lineTo(-4 - legLift * 0.9, 0);
    ctx.moveTo(3 + legLift * 1.2, 0);
    ctx.lineTo(12 + legLift * 0.9, 0);
    ctx.stroke();
    ctx.strokeStyle = "#a99175";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-9 - legLift, -7);
    ctx.lineTo(-3 - legLift, -7);
    ctx.moveTo(3 + legLift, -7);
    ctx.lineTo(9 + legLift, -7);
    ctx.stroke();

    // Expedition coat with split tails.
    const flutter = Math.sin(p.anim * 6) * (Math.abs(p.vx) > 50 ? 3 : 1);
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(-9, -46);
    ctx.quadraticCurveTo(-12, -39, -10, -28);
    ctx.lineTo(-10 - flutter + 2, -15);
    ctx.lineTo(-1, -19);
    ctx.lineTo(1, -14);
    ctx.lineTo(11 + flutter, -18);
    ctx.quadraticCurveTo(12, -34, 9, -46);
    ctx.quadraticCurveTo(0, -52, -9, -46);
    ctx.fill();
    ctx.fillStyle = coatLight;
    ctx.beginPath();
    ctx.moveTo(0, -45);
    ctx.quadraticCurveTo(-2, -30, -1, -18);
    ctx.lineTo(3, -19);
    ctx.quadraticCurveTo(4, -32, 5, -45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(245,205,150,0.24)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.quadraticCurveTo(-12, -32, -9, -18);
    ctx.stroke();

    // Front arm and sonic device.
    const deviceRaised = p.deviceTimer > 0 || p.climbing;
    ctx.strokeStyle = coat;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(7, -40);
    if (deviceRaised) {
      ctx.lineTo(19, -38);
      ctx.lineTo(25, -43);
    } else {
      ctx.lineTo(12 + stride * 4, -28);
      ctx.lineTo(11 + stride * 4, -20);
    }
    ctx.stroke();
    ctx.fillStyle = "#d1ae84";
    if (deviceRaised) {
      ctx.beginPath();
      ctx.arc(26, -43, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // device disc
      ctx.save();
      ctx.translate(30, -44);
      ctx.rotate(this.time * 0.5);
      ctx.strokeStyle = `${palette.accent}ee`;
      ctx.shadowColor = palette.accent;
      ctx.shadowBlur = 13;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(11 + stride * 4, -19, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `${palette.accent}bb`;
      ctx.fillRect(9, -31, 4, 3);
    }

    // Neck, scarf, head and hair.
    ctx.fillStyle = skin;
    ctx.fillRect(0, -52, 6, 7);
    ctx.fillStyle = "#d9c4a2";
    ctx.beginPath();
    ctx.roundRect(-7, -48, 14, 5, 2);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(3, -56, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(1, -58, 7.8, Math.PI * 0.92, Math.PI * 2.1);
    ctx.quadraticCurveTo(8, -52, 4, -51);
    ctx.quadraticCurveTo(0, -54, -4, -51);
    ctx.quadraticCurveTo(-9, -51, -7, -57);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -59);
    ctx.quadraticCurveTo(-14, -58, -14, -49);
    ctx.quadraticCurveTo(-10, -52, -6, -51);
    ctx.fill();
    ctx.strokeStyle = "rgba(225,180,135,0.55)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -61);
    ctx.quadraticCurveTo(-6, -58, -8, -52);
    ctx.stroke();
    ctx.fillStyle = "#141517";
    ctx.beginPath();
    ctx.arc(7.3, -56, 0.9, 0, Math.PI * 2);
    ctx.fill();
    // tiny amber lapel pin
    ctx.fillStyle = palette.amber;
    ctx.beginPath();
    ctx.arc(-6, -39, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Rim light and backpack strap.
    ctx.strokeStyle = "rgba(133,217,206,0.34)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(9, -47);
    ctx.quadraticCurveTo(14, -34, 11, -19);
    ctx.stroke();
    ctx.strokeStyle = "#4b2d25";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(5, -46);
    ctx.quadraticCurveTo(-2, -38, 3, -28);
    ctx.stroke();
    ctx.restore();
    if (alive && this.player.swimming) {
      // small wake
      ctx.strokeStyle = `${palette.accent}55`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h + 4, 20, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private groundBelow(): number | null {
    const solids = this.solidRects();
    let closest: number | null = null;
    for (const solid of solids) {
      if (solid.y >= this.player.y + this.player.h - 2 && solid.y < (closest ?? Infinity)) {
        closest = solid.y;
      }
    }
    return closest;
  }

  private drawPulse(ctx: CanvasRenderingContext2D) {
    if (!this.pulse) return;
    const palette = this.world.palette;
    const pulse = this.pulse;
    const alpha = clamp(pulse.life / pulse.maxLife, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.strokeStyle = `${palette.accent}${Math.round(alpha * 150)
      .toString(16)
      .padStart(2, "0")}`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.8;
    ctx.strokeStyle = `${palette.glow}aa`;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, Math.min(pulse.radius, 16 + (1 - alpha) * 70), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2 + this.time * 0.16;
      const distance = pulse.radius * (0.72 + (i % 3) * 0.07);
      const x = pulse.x + Math.cos(angle) * distance;
      const y = pulse.y + Math.sin(angle) * distance;
      ctx.fillStyle = `${palette.glow}${Math.round(alpha * 110)
        .toString(16)
        .padStart(2, "0")}`;
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawForegroundProp(ctx: CanvasRenderingContext2D, prop: World["foreground"][number]) {
    if (prop.x < this.cameraX - 80 || prop.x > this.cameraX + this.viewW + 80) return;
    const palette = this.world.palette;
    const s = prop.scale;
    ctx.save();
    if (prop.type === "grass") {
      ctx.strokeStyle = `${palette.fog}66`;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 4; i += 1) {
        const sway = Math.sin(this.time * 1.2 + prop.x * 0.01 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(prop.x + i * 3, prop.y);
        ctx.quadraticCurveTo(prop.x + i * 3 - 3 + sway, prop.y - 12 * s, prop.x + i * 3 + sway, prop.y - 20 * s);
        ctx.stroke();
      }
    } else if (prop.type === "fern") {
      ctx.strokeStyle = `${palette.fog}55`;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 4; i += 1) {
        const angle = -Math.PI * 0.75 + i * 0.25 + Math.sin(this.time + i) * 0.02;
        ctx.beginPath();
        ctx.moveTo(prop.x, prop.y);
        ctx.quadraticCurveTo(
          prop.x + Math.cos(angle) * 13 * s,
          prop.y - 17 * s,
          prop.x + Math.cos(angle) * 22 * s,
          prop.y - 26 * s
        );
        ctx.stroke();
      }
    } else if (prop.type === "crystal") {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = `${palette.accent}77`;
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x + 4 * s, prop.y - 22 * s);
      ctx.lineTo(prop.x + 9 * s, prop.y);
      ctx.fill();
    } else if (prop.type === "lamp") {
      ctx.strokeStyle = `${palette.fog}66`;
      ctx.fillStyle = `${palette.amber}bb`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x, prop.y - 46 * s);
      ctx.lineTo(prop.x + 8, prop.y - 46 * s);
      ctx.stroke();
      ctx.shadowColor = palette.amber;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(prop.x + 10, prop.y - 43 * s, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.type === "flower") {
      ctx.fillStyle = `${palette.amber}99`;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(prop.x + i * 5 + Math.sin(this.time + i) * 1.2, prop.y - 8 - i * 2, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = `${palette.silhouette}cc`;
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x + 10 * s, prop.y - 12 * s);
      ctx.lineTo(prop.x + 24 * s, prop.y - 5 * s);
      ctx.lineTo(prop.x + 27 * s, prop.y);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSwimBubbles(ctx: CanvasRenderingContext2D) {
    const palette = this.world.palette;
    ctx.save();
    ctx.strokeStyle = `${palette.accent}66`;
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 4; i += 1) {
      const x = this.player.x + 10 + Math.sin(this.time + i) * 14;
      const y = this.player.y + 34 - ((this.time * 15 + i * 12) % 32);
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + i * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawVignette(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createRadialGradient(
      this.viewW / 2,
      this.viewH / 2,
      this.viewH * 0.25,
      this.viewW / 2,
      this.viewH / 2,
      this.viewW * 0.68
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.72, "rgba(0,7,9,0.19)");
    grad.addColorStop(1, "rgba(0,5,7,0.66)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    const bottom = ctx.createLinearGradient(0, this.viewH * 0.72, 0, this.viewH);
    bottom.addColorStop(0, "rgba(0,5,7,0)");
    bottom.addColorStop(1, "rgba(0,5,7,0.38)");
    ctx.fillStyle = bottom;
    ctx.fillRect(0, this.viewH * 0.72, this.viewW, this.viewH * 0.28);
  }

  private drawLevelIntro(ctx: CanvasRenderingContext2D) {
    if (this.levelIntroTimer <= 0 || !this.settings.hints) return;
    const alpha = Math.min(1, this.levelIntroTimer / 0.6) * Math.min(1, (4.2 - this.levelIntroTimer) / 0.4);
    if (alpha <= 0) return;
    const palette = this.world.palette;
    ctx.save();
    ctx.globalAlpha = alpha * 0.86;
    ctx.fillStyle = "rgba(3,12,14,0.66)";
    ctx.fillRect(0, this.viewH * 0.29, this.viewW, 66);
    ctx.strokeStyle = `${palette.accent}44`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(this.viewW * 0.3, this.viewH * 0.29);
    ctx.lineTo(this.viewW * 0.7, this.viewH * 0.29);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = palette.accent;
    ctx.font = "10px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(this.chapter.title.toUpperCase(), this.viewW / 2, this.viewH * 0.29 + 20);
    ctx.fillStyle = "#f0e7d6";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText(this.level.title, this.viewW / 2, this.viewH * 0.29 + 47);
    ctx.fillStyle = `${palette.fog}cc`;
    ctx.font = "10px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(this.level.objective, this.viewW / 2, this.viewH * 0.29 + 62);
    ctx.restore();
  }
}
