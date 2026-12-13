import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "./audio";
import { ChapterArchive } from "./components/ChapterArchive";
import { Codex } from "./components/Codex";
import { Credits } from "./components/Credits";
import { EndingScreen } from "./components/EndingScreen";
import { GameShell } from "./components/GameShell";
import { MainMenu } from "./components/MainMenu";
import { SettingsPanel } from "./components/SettingsPanel";
import { chapters, getChapter, getLevel } from "./data/chapters";
import {
  createDefaultSave,
  getNextPosition,
  loadSave,
  loadSettings,
  persistSave,
  persistSettings,
  recordLevel,
} from "./store";
import type { LevelResult, SaveData, Screen, Settings } from "./types";

interface ActiveRun {
  chapter: number;
  level: number;
  checkpoint: number;
  token: number;
}

export default function App() {
  const bootSettings = useRef<Settings>(loadSettings()).current;
  const [settings, setSettings] = useState<Settings>(bootSettings);
  const [save, setSave] = useState<SaveData>(() => loadSave(bootSettings));
  const [screen, setScreen] = useState<Screen>("menu");
  const [active, setActive] = useState<ActiveRun>({
    chapter: save.chapter,
    level: save.level,
    checkpoint: save.checkpoint,
    token: 0,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const settingsReturn = useRef<Screen>("menu");
  const firstInteraction = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dir = settings.language === "ar" ? "rtl" : "ltr";
    root.dataset.lang = settings.language;
  }, [settings.language]);

  useEffect(() => {
    persistSave(save);
  }, [save]);

  useEffect(() => {
    persistSettings(settings);
    document.documentElement.dataset.quality = settings.quality;
  }, [settings]);

  useEffect(() => {
    audio.setVolumes({
      music: soundOn ? settings.music : 0,
      sfx: soundOn ? settings.sfx : 0,
      ambience: soundOn ? settings.ambience : 0,
    });
  }, [settings.music, settings.sfx, settings.ambience, soundOn]);

  useEffect(() => {
    const begin = () => {
      if (firstInteraction.current) return;
      firstInteraction.current = true;
      if (audio.ensure()) {
        audio.setVolumes({
          music: soundOn ? settings.music : 0,
          sfx: soundOn ? settings.sfx : 0,
          ambience: soundOn ? settings.ambience : 0,
        });
        if (screen !== "game") audio.setChapter(1);
      }
    };
    window.addEventListener("pointerdown", begin, { once: true });
    window.addEventListener("keydown", begin, { once: true });
    return () => {
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (screen !== "game") audio.setPaused(false);
  }, [screen]);

  const changeSettings = useCallback((next: Settings) => {
    setSettings(next);
    setSave((prev) => ({ ...prev, settings: next }));
    persistSettings(next);
    audio.setVolumes({
      music: soundOn ? next.music : 0,
      sfx: soundOn ? next.sfx : 0,
      ambience: soundOn ? next.ambience : 0,
    });
  }, [soundOn]);

  const startLevel = useCallback(
    (chapter: number, level: number, checkpoint = 0) => {
      const ch = Math.max(1, Math.min(chapters.length, chapter));
      const lv = Math.max(1, Math.min(5, level));
      const cp = Math.max(0, Math.min(2, checkpoint));
      setSave((prev) => {
        const next = {
          ...prev,
          started: true,
          chapter: ch,
          level: lv,
          checkpoint: cp,
          settings,
          lastPlayed: Date.now(),
        };
        persistSave(next);
        return next;
      });
      setActive({ chapter: ch, level: lv, checkpoint: cp, token: Date.now() });
      setScreen("game");
      setSettingsOpen(false);
      audio.ensure();
      audio.setPaused(false);
      audio.setChapter(ch);
    },
    [settings]
  );

  const newJourney = useCallback(() => {
    const fresh = createDefaultSave(settings);
    fresh.started = true;
    fresh.chapter = 1;
    fresh.level = 1;
    fresh.checkpoint = 0;
    fresh.unlockedChapters = chapters.length;
    setSave(fresh);
    persistSave(fresh);
    setActive({ chapter: 1, level: 1, checkpoint: 0, token: Date.now() });
    setScreen("game");
    setSettingsOpen(false);
    audio.ensure();
    audio.setPaused(false);
    audio.setChapter(1);
  }, [settings]);

  const continueJourney = useCallback(() => {
    if (!save.started) {
      newJourney();
      return;
    }
    startLevel(save.chapter, save.level, save.checkpoint);
  }, [newJourney, save.chapter, save.level, save.checkpoint, save.started, startLevel]);

  const nextLevel = useCallback(() => {
    const next = getNextPosition(active.chapter, active.level);
    startLevel(next.chapter, next.level, 0);
  }, [active.chapter, active.level, startLevel]);

  const finishLevel = useCallback(
    (result: LevelResult) => {
      setSave((prev) => {
        const next = recordLevel(prev, active.chapter, active.level, result);
        persistSave(next);
        return next;
      });
    },
    [active.chapter, active.level]
  );

  const checkpointReached = useCallback(
    (index: number) => {
      setSave((prev) => {
        const next = {
          ...prev,
          chapter: active.chapter,
          level: active.level,
          checkpoint: index,
          started: true,
          lastPlayed: Date.now(),
        };
        persistSave(next);
        return next;
      });
    },
    [active.chapter, active.level]
  );

  const openSettings = useCallback(
    (from?: Screen) => {
      settingsReturn.current = from ?? screen;
      setSettingsOpen(true);
      audio.ui();
    },
    [screen]
  );

  const chooseEnding = useCallback((ending: "restore" | "release" | "listen") => {
    setSave((prev) => {
      const endings = prev.endings.includes(ending) ? prev.endings : [...prev.endings, ending];
      const decisions = prev.decisions.includes(ending) ? prev.decisions : [...prev.decisions, ending];
      const next = { ...prev, endings, decisions, lastPlayed: Date.now() };
      persistSave(next);
      return next;
    });
  }, []);

  const toggleLanguage = useCallback(() => {
    changeSettings({ ...settings, language: settings.language === "ar" ? "en" : "ar" });
  }, [changeSettings, settings]);

  const toggleSound = () => {
    audio.ensure();
    setSoundOn((current) => !current);
  };

  const activeChapter = getChapter(active.chapter);
  const activeLevel = getLevel(active.chapter, active.level);
  const language = settings.language;

  return (
    <div className="app-root" data-screen={screen}>
      {screen === "menu" ? (
        <MainMenu
          save={save}
          settings={settings}
          soundOn={soundOn}
          onContinue={continueJourney}
          onNewJourney={newJourney}
          onArchive={() => {
            audio.ui();
            setScreen("archive");
          }}
          onSettings={() => openSettings("menu")}
          onCodex={() => {
            audio.ui();
            setScreen("codex");
          }}
          onCredits={() => {
            audio.ui();
            setScreen("credits");
          }}
          onToggleLanguage={toggleLanguage}
          onToggleSound={toggleSound}
        />
      ) : null}

      {screen === "archive" ? (
        <ChapterArchive
          save={save}
          settings={settings}
          onStart={(chapter, level) => startLevel(chapter, level, 0)}
          onBack={() => {
            audio.ui();
            setScreen("menu");
          }}
          onSettings={() => openSettings("archive")}
          onToggleLanguage={toggleLanguage}
        />
      ) : null}

      {screen === "game" ? (
        <GameShell
          key={active.token}
          chapter={activeChapter}
          level={activeLevel}
          settings={settings}
          initialCheckpoint={active.checkpoint}
          externalPaused={settingsOpen}
          onCheckpoint={checkpointReached}
          onComplete={finishLevel}
          onNext={nextLevel}
          onReplay={() => startLevel(active.chapter, active.level, 0)}
          onExit={() => {
            audio.ui();
            setScreen("menu");
          }}
          onArchive={() => {
            audio.ui();
            setScreen("archive");
          }}
          onOpenSettings={() => openSettings("game")}
          onEndings={() => {
            audio.ensure();
            setScreen("ending");
          }}
        />
      ) : null}

      {screen === "codex" ? (
        <Codex
          save={save}
          settings={settings}
          onBack={() => {
            audio.ui();
            setScreen("menu");
          }}
          onStart={(chapter, level) => startLevel(chapter, level, 0)}
          onEndings={() => {
            audio.ensure();
            setScreen("ending");
          }}
        />
      ) : null}

      {screen === "credits" ? (
        <Credits
          settings={settings}
          onBack={() => {
            audio.ui();
            setScreen("menu");
          }}
          onToggleLanguage={toggleLanguage}
        />
      ) : null}

      {screen === "ending" ? (
        <EndingScreen
          save={save}
          settings={settings}
          finaleReady={Boolean(save.completed["8-5"]?.completed)}
          onChoose={chooseEnding}
          onBack={() => {
            audio.ui();
            setScreen("menu");
          }}
          onCredits={() => {
            audio.ui();
            setScreen("credits");
          }}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsPanel
          settings={settings}
          onChange={changeSettings}
          onClose={() => {
            audio.ui();
            setSettingsOpen(false);
          }}
          overGame={settingsReturn.current === "game"}
        />
      ) : null}

      {language === "ar" ? <span className="rtl-guard" aria-hidden /> : null}
    </div>
  );
}
