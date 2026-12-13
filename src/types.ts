export type Lang = "en" | "ar";
export type Quality = "low" | "balanced" | "high";
export type Biome =
  | "forest"
  | "factory"
  | "drowned"
  | "temple"
  | "station"
  | "caves"
  | "heart"
  | "beyond";

export type ParticleKind =
  | "spores"
  | "dust"
  | "rain"
  | "bubbles"
  | "embers"
  | "ash"
  | "motes";

export interface Settings {
  music: number;
  sfx: number;
  ambience: number;
  quality: Quality;
  fps: 30 | 60;
  language: Lang;
  touchSize: number;
  touchOpacity: number;
  leftHanded: boolean;
  sensitivity: number;
  reducedMotion: boolean;
  hints: boolean;
}

export interface LevelProgress {
  completed: boolean;
  secrets: number;
  bestTime: number;
  deaths: number;
}

export interface LevelResult {
  secrets: number;
  time: number;
  deaths: number;
}

export interface SaveData {
  version: number;
  started: boolean;
  chapter: number;
  level: number;
  checkpoint: number;
  completed: Record<string, LevelProgress>;
  unlockedChapters: number;
  totalSecrets: number;
  settings: Settings;
  playTime: number;
  endings: string[];
  decisions: string[];
  lastPlayed: number;
}

export interface ChapterPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  fog: string;
  silhouette: string;
  mid: string;
  ground: string;
  groundTop: string;
  accent: string;
  amber: string;
  glow: string;
}

export interface LevelDef {
  id: string;
  chapter: number;
  number: number;
  title: string;
  subtitle: string;
  objective: string;
  /** Every level is seeded, so its terrain and puzzle arrangement is unique. */
  seed: number;
  width: number;
  mechanic: string;
  shrines: number;
  deviceLevel: number;
  feature:
    | "traverse"
    | "hidden"
    | "gate"
    | "stealth"
    | "finale";
}

export interface Chapter {
  number: number;
  title: string;
  arabicTitle: string;
  subtitle: string;
  arabicSubtitle: string;
  description: string;
  arabicDescription: string;
  biome: Biome;
  art: string;
  palette: ChapterPalette;
  particles: ParticleKind;
  weather: "clear" | "rain" | "fog" | "underwater" | "ash";
  deviceAbility: string;
  levels: LevelDef[];
}

export type Screen =
  | "menu"
  | "archive"
  | "game"
  | "settings"
  | "codex"
  | "credits"
  | "ending";

export interface HudState {
  deviceLevel: number;
  deviceCooldown: number;
  deviceMaxCooldown: number;
  shrines: number;
  shrinesRequired: number;
  secrets: number;
  secretTotal: number;
  checkpoint: number;
  deaths: number;
  time: number;
  gateOpen: boolean;
  pulseActive: boolean;
  hint: string;
  /** Which nearby authored gate is holding Mira, for contextual guidance. */
  nearGate: "" | "plate" | "relay";
  /** True when a suspended crossing is nearby and not yet boarded. */
  nearDeck: boolean;
}
