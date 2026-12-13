import { allLevels, chapters, getChapter, getLevel } from "./data/chapters";
import type { Lang, LevelProgress, LevelResult, Quality, SaveData, Settings } from "./types";

export const DEFAULT_SETTINGS: Settings = {
  music: 0.5,
  sfx: 0.7,
  ambience: 0.55,
  quality: "balanced",
  fps: 60,
  language: "en",
  touchSize: 1,
  touchOpacity: 0.82,
  leftHanded: false,
  sensitivity: 0.72,
  reducedMotion: false,
  hints: true,
};

const SAVE_KEY = "sadeem.save.v1";
const SETTINGS_KEY = "sadeem.settings.v1";

export function createDefaultSave(settings: Settings = DEFAULT_SETTINGS): SaveData {
  return {
    version: 1,
    started: false,
    chapter: 1,
    level: 1,
    checkpoint: 0,
    completed: {},
    unlockedChapters: chapters.length,
    totalSecrets: 0,
    settings,
    playTime: 0,
    endings: [],
    decisions: [],
    lastPlayed: Date.now(),
  };
}

function isQuality(value: unknown): value is Quality {
  return value === "low" || value === "balanced" || value === "high";
}

export function sanitizeSettings(input: unknown): Settings {
  if (!input || typeof input !== "object") return { ...DEFAULT_SETTINGS };
  const raw = input as Partial<Settings>;
  const clamp = (n: unknown, fallback: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
  return {
    music: clamp(raw.music, DEFAULT_SETTINGS.music),
    sfx: clamp(raw.sfx, DEFAULT_SETTINGS.sfx),
    ambience: clamp(raw.ambience, DEFAULT_SETTINGS.ambience),
    quality: isQuality(raw.quality) ? raw.quality : DEFAULT_SETTINGS.quality,
    fps: raw.fps === 30 ? 30 : 60,
    language: raw.language === "ar" ? "ar" : "en",
    touchSize:
      typeof raw.touchSize === "number" ? Math.min(1.35, Math.max(0.65, raw.touchSize)) : 1,
    touchOpacity:
      typeof raw.touchOpacity === "number"
        ? Math.min(1, Math.max(0.25, raw.touchOpacity))
        : DEFAULT_SETTINGS.touchOpacity,
    leftHanded: Boolean(raw.leftHanded),
    sensitivity:
      typeof raw.sensitivity === "number"
        ? Math.min(1.3, Math.max(0.45, raw.sensitivity))
        : DEFAULT_SETTINGS.sensitivity,
    reducedMotion: Boolean(raw.reducedMotion),
    hints: raw.hints !== false,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? sanitizeSettings(JSON.parse(raw)) : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function loadSave(settings: Settings = loadSettings()): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave(settings);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createDefaultSave(settings);
    const completed: Record<string, LevelProgress> = {};
    if (parsed.completed && typeof parsed.completed === "object") {
      for (const [key, value] of Object.entries(parsed.completed)) {
        if (!value || typeof value !== "object") continue;
        const v = value as Partial<LevelProgress>;
        if (allLevels.some((l) => l.id === key)) {
          completed[key] = {
            completed: Boolean(v.completed),
            secrets: Math.min(3, Math.max(0, Number(v.secrets) || 0)),
            bestTime: Math.max(0, Number(v.bestTime) || 0),
            deaths: Math.max(0, Number(v.deaths) || 0),
          };
        }
      }
    }
    const chapter = Math.min(8, Math.max(1, Number(parsed.chapter) || 1));
    const level = Math.min(5, Math.max(1, Number(parsed.level) || 1));
    const computedSecrets = Object.values(completed).reduce((sum, item) => sum + item.secrets, 0);
    return {
      ...base,
      started: Boolean(parsed.started),
      chapter,
      level,
      checkpoint: Math.min(3, Math.max(0, Number(parsed.checkpoint) || 0)),
      completed,
      unlockedChapters: Math.min(8, Math.max(1, Number(parsed.unlockedChapters) || 8)),
      totalSecrets: Math.max(computedSecrets, Number(parsed.totalSecrets) || 0),
      settings: sanitizeSettings(parsed.settings ?? settings),
      playTime: Math.max(0, Number(parsed.playTime) || 0),
      endings: Array.isArray(parsed.endings)
        ? parsed.endings.filter((e): e is string => typeof e === "string")
        : [],
      decisions: Array.isArray(parsed.decisions)
        ? parsed.decisions.filter((e): e is string => typeof e === "string")
        : [],
      lastPlayed: Number(parsed.lastPlayed) || Date.now(),
    };
  } catch {
    return createDefaultSave(settings);
  }
}

export function persistSave(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...save, lastPlayed: Date.now() }));
  } catch {
    // Storage can be disabled. The current session still remains fully playable.
  }
}

export function persistSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore restricted storage.
  }
}

export function recordLevel(
  save: SaveData,
  chapter: number,
  level: number,
  result: LevelResult
): SaveData {
  const key = `${chapter}-${level}`;
  const previous = save.completed[key];
  const secrets = Math.max(previous?.secrets ?? 0, result.secrets);
  const bestTime =
    previous?.bestTime && previous.bestTime > 0
      ? Math.min(previous.bestTime, result.time)
      : result.time;
  const completed: Record<string, LevelProgress> = {
    ...save.completed,
    [key]: {
      completed: true,
      secrets,
      bestTime,
      deaths: Math.max(previous?.deaths ?? 0, result.deaths),
    },
  };
  const totalSecrets = Object.values(completed).reduce((sum, item) => sum + item.secrets, 0);
  const next = getNextPosition(chapter, level);
  const score = (chapterNumber: number, levelNumber: number) => chapterNumber * 10 + levelNumber;
  const farther = score(next.chapter, next.level) >= score(save.chapter, save.level);
  return {
    ...save,
    completed,
    totalSecrets,
    unlockedChapters: Math.min(
      chapters.length,
      Math.max(save.unlockedChapters, next.chapter)
    ),
    // Replaying an earlier passage must never erase a deeper checkpoint.
    chapter: farther ? next.chapter : save.chapter,
    level: farther ? next.level : save.level,
    checkpoint: farther ? 0 : save.checkpoint,
    playTime: save.playTime + result.time,
    lastPlayed: Date.now(),
  };
}

export function getNextPosition(chapter: number, level: number): { chapter: number; level: number } {
  if (level < 5) return { chapter, level: level + 1 };
  if (chapter < chapters.length) return { chapter: chapter + 1, level: 1 };
  return { chapter: chapters.length, level: 5 };
}

export function chapterProgress(save: SaveData, chapterNumber: number): number {
  const chapter = getChapter(chapterNumber);
  return chapter.levels.filter((l) => save.completed[l.id]?.completed).length;
}

export function overallProgress(save: SaveData): number {
  return Math.round((Object.values(save.completed).filter((l) => l.completed).length / 40) * 100);
}

export function collectedInChapter(save: SaveData, chapterNumber: number): number {
  return getChapter(chapterNumber).levels.reduce(
    (sum, l) => sum + (save.completed[l.id]?.secrets ?? 0),
    0
  );
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "00:00";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatPlaytime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function levelFromSave(save: SaveData) {
  return getLevel(save.chapter, save.level);
}

export function secretsRequiredForThird(): number {
  return Math.ceil(allLevels.length * 3 * 0.6);
}

export function languageLabel(lang: Lang): string {
  return lang === "ar" ? "العربية" : "English";
}

export function chapterDisplay(chapter: number, lang: Lang): {
  title: string;
  subtitle: string;
  description: string;
} {
  const data = getChapter(chapter);
  return lang === "ar"
    ? {
        title: data.arabicTitle,
        subtitle: data.arabicSubtitle,
        description: data.arabicDescription,
      }
    : {
        title: data.title,
        subtitle: data.subtitle,
        description: data.description,
      };
}
