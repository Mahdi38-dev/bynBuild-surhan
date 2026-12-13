import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { audio } from "../audio";
import { abilityNames, translate } from "../i18n";
import { formatTime } from "../store";
import type { Chapter, HudState, LevelDef, LevelResult, Settings } from "../types";
import { cn } from "../utils/cn";
import { GameCanvas, type EngineBridge } from "../game/GameCanvas";
import type { GameControl, GameEventName } from "../game/engine";
import {
  Eyebrow,
  Icon,
  IconButton,
  MenuButton,
  ProgressBar,
  ShardRow,
} from "./ui";

interface GameShellProps {
  chapter: Chapter;
  level: LevelDef;
  settings: Settings;
  initialCheckpoint: number;
  externalPaused: boolean;
  onCheckpoint: (index: number) => void;
  onComplete: (result: LevelResult) => void;
  onNext: () => void;
  onReplay: () => void;
  onExit: () => void;
  onArchive: () => void;
  onOpenSettings: () => void;
  onEndings: () => void;
}

const EMPTY_HUD: HudState = {
  deviceLevel: 1,
  deviceCooldown: 0,
  deviceMaxCooldown: 2.2,
  shrines: 0,
  shrinesRequired: 2,
  secrets: 0,
  secretTotal: 3,
  checkpoint: 0,
  deaths: 0,
  time: 0,
  gateOpen: false,
  pulseActive: false,
  hint: "",
  nearGate: "",
  nearDeck: false,
};

function HoldButton({
  control,
  onControl,
  className,
  label,
  children,
  ring,
}: {
  control: GameControl;
  onControl: (control: GameControl, pressed: boolean) => void;
  className?: string;
  label: string;
  children: ReactNode;
  ring?: number;
}) {
  const [pressed, setPressed] = useState(false);
  const down = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Older mobile browsers may not support pointer capture.
    }
    setPressed(true);
    onControl(control, true);
  };
  const up = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setPressed(false);
    onControl(control, false);
  };
  return (
    <button
      type="button"
      aria-label={label}
      className={cn("touch-button", className, pressed && "is-pressed")}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={() => {
        setPressed(false);
        onControl(control, false);
      }}
      onContextMenu={(event) => event.preventDefault()}
      style={
        ring !== undefined
          ? ({ "--cooldown": `${Math.max(0, Math.min(1, ring)) * 100}%` } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </button>
  );
}

export function GameShell({
  chapter,
  level,
  settings,
  initialCheckpoint,
  externalPaused,
  onCheckpoint,
  onComplete,
  onNext,
  onReplay,
  onExit,
  onArchive,
  onOpenSettings,
  onEndings,
}: GameShellProps) {
  const t = useCallback((key: string) => translate(settings.language, key), [settings.language]);
  const lang = settings.language;
  const bridgeRef = useRef<EngineBridge | null>(null);
  const [hud, setHud] = useState<HudState>({ ...EMPTY_HUD, deviceLevel: level.deviceLevel, shrinesRequired: level.shrines });
  const [paused, setPaused] = useState(false);
  const [complete, setComplete] = useState<LevelResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [death, setDeath] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isTouch, setIsTouch] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [portraitDismissed, setPortraitDismissed] = useState(false);
  const toastTimer = useRef<number | null>(null);
  const deathTimer = useRef<number | null>(null);
  const isFinal = chapter.number === 8 && level.number === 5;
  const rotateBlocked = isTouch && portrait && !portraitDismissed && !loading;
  const overlayPaused = paused || Boolean(complete) || externalPaused || rotateBlocked;
  const deviceAbility = abilityNames[lang][Math.max(0, Math.min(5, level.deviceLevel - 1))];

  const flashToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2700);
  }, []);

  const handleEvent = useCallback(
    (event: GameEventName, data?: Record<string, number>) => {
      switch (event) {
        case "checkpoint":
          onCheckpoint(Math.max(0, Math.min(2, data?.index ?? 0)));
          flashToast(t("game.checkpoint"));
          break;
        case "death":
          setDeath(true);
          if (deathTimer.current) window.clearTimeout(deathTimer.current);
          deathTimer.current = window.setTimeout(() => setDeath(false), 1900);
          break;
        case "shrine":
          flashToast(t("game.shrineAwake"));
          break;
        case "shard":
          flashToast(t("game.shardFound"));
          break;
        case "hidden":
          flashToast(t("game.hiddenRevealed"));
          break;
        case "gate":
          flashToast(t("game.gateOpen"));
          break;
        case "stunned":
          flashToast(t("game.enemyStunned"));
          break;
        case "lockedGate":
          flashToast(t("game.gateLocked"));
          break;
        case "lockedDevice":
          flashToast(t("game.deviceLocked"));
          break;
        default:
          break;
      }
    },
    [flashToast, onCheckpoint, t]
  );

  const handleComplete = useCallback(
    (result: LevelResult) => {
      setComplete(result);
      setPaused(true);
      setDeath(false);
      onComplete(result);
    },
    [onComplete]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 950);
    audio.setChapter(chapter.number);
    return () => window.clearTimeout(timer);
    // A GameShell is mounted per passage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const update = () => {
      setIsTouch(media.matches || navigator.maxTouchPoints > 0);
      setPortrait(window.innerHeight > window.innerWidth * 1.06);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    media.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      media.removeEventListener?.("change", update);
    };
  }, []);

  useEffect(() => {
    audio.setPaused(overlayPaused);
    return () => audio.setPaused(false);
  }, [overlayPaused]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Escape") {
        if (complete || externalPaused) return;
        event.preventDefault();
        audio.ui();
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [complete, externalPaused]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && !complete) setPaused(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [complete]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (deathTimer.current) window.clearTimeout(deathTimer.current);
    },
    []
  );

  const setControl = useCallback((control: GameControl, pressed: boolean) => {
    bridgeRef.current?.setControl(control, pressed);
  }, []);

  const resume = () => {
    audio.ensure();
    audio.ui();
    setPaused(false);
  };

  const checkpointResume = () => {
    audio.ui();
    bridgeRef.current?.restart();
    setPaused(false);
    flashToast(t("game.respawn"));
  };

  const objective =
    hud.shrines >= hud.shrinesRequired
      ? t("game.exit")
      : lang === "ar"
        ? `${hud.shrinesRequired - hud.shrines} ${t("game.shrines")} · ${level.mechanic}`
        : level.objective;
  const hint = hud.nearGate
    ? t(hud.nearGate === "plate" ? "game.gatePlateHint" : "game.gateRelayHint")
    : hud.nearDeck
      ? t("game.deckHint")
      : lang === "ar"
        ? hud.gateOpen
          ? t("game.gateExitHint")
          : `${hud.shrinesRequired - hud.shrines} ${t("game.shrines")} · ${t("game.gateLocked")}`
        : hud.hint;

  const cooldownRatio = hud.deviceCooldown > 0 ? 1 - hud.deviceCooldown / hud.deviceMaxCooldown : 1;

  return (
    <main
      className={cn("screen game-screen", settings.leftHanded && "left-handed")}
      style={
        {
          "--touch-scale": settings.touchSize,
          "--touch-opacity": settings.touchOpacity,
        } as React.CSSProperties
      }
    >
      <GameCanvas
        chapter={chapter}
        level={level}
        settings={settings}
        initialCheckpoint={initialCheckpoint}
        paused={overlayPaused}
        bridgeRef={bridgeRef}
        onHud={setHud}
        onEvent={handleEvent}
        onComplete={handleComplete}
      />
      <div className="game-vignette" aria-hidden />
      <div className="game-grain grain" aria-hidden />

      {loading ? (
        <div className="game-loading">
          <div className="game-loading-inner">
            <span className="brand-glyph">
              <Icon name="echo" size={22} />
            </span>
            <span className="loading-kicker">PASSAGE {String(chapter.number).padStart(2, "0")}.{String(level.number).padStart(2, "0")}</span>
            <h2>{lang === "ar" ? chapter.arabicTitle : chapter.title}</h2>
            <div className="loading-line"><i /></div>
            <p>{level.title}</p>
          </div>
        </div>
      ) : null}

      <div className={cn("game-hud", loading && "is-hidden")}>
        <header className="hud-top">
          <div className="hud-location">
            <span className="hud-chapter">
              CHAPTER {String(chapter.number).padStart(2, "0")} · {String(level.number).padStart(2, "0")}
            </span>
            <strong>{lang === "ar" ? chapter.arabicTitle : chapter.title}</strong>
            <em>{level.title}</em>
          </div>

          <div className="hud-objective">
            <span className="hud-objective-kicker">
              <Icon name="echo" size={11} /> {t("game.objective")}
            </span>
            <p>{objective}</p>
            <div className="shrine-meter" aria-label={`${hud.shrines} of ${hud.shrinesRequired} shrines`}>
              {Array.from({ length: hud.shrinesRequired }).map((_, index) => (
                <i key={index} className={index < hud.shrines ? "is-lit" : ""} />
              ))}
              <span>
                {hud.shrines}/{hud.shrinesRequired} {t("game.shrines")}
              </span>
            </div>
          </div>

          <div className="hud-tools">
            <div className="hud-counters">
              <span className="hud-shards">
                <Icon name="shard" size={12} />
                {hud.secrets}/{hud.secretTotal}
              </span>
              <span className="hud-clock">
                <Icon name="clock" size={12} />
                {formatTime(hud.time)}
              </span>
            </div>
            <IconButton
              icon="pause"
              label={t("game.pause")}
              size={17}
              className="hud-pause"
              onClick={() => {
                audio.ui();
                setPaused(true);
              }}
            />
          </div>
        </header>

        <div className="hud-hint">
          <span className="hint-wave" aria-hidden>
            <i /><i /><i />
          </span>
          <p>{hint}</p>
        </div>

        <div className="hud-device">
          <span className="hud-device-level">0{Math.min(6, level.deviceLevel)}</span>
          <div>
            <span>{t("codex.ability")}</span>
            <strong>{deviceAbility}</strong>
          </div>
          <span className="device-rings" aria-hidden><i /><i /><i /></span>
        </div>

        <div className="desktop-controls" aria-label={t("game.controls")}>
          <span><kbd>A</kbd><kbd>D</kbd>{t("game.controlsMove")}</span>
          <span><kbd>SPACE</kbd>{t("game.controlsJump")}</span>
          <span><kbd>E</kbd>{t("game.controlsEcho")}</span>
          <span><kbd>S</kbd>{t("game.controlsCrouch")}</span>
        </div>

        {toast ? (
          <div className="game-toast" role="status">
            <span className="toast-sigil"><Icon name="echo" size={15} /></span>
            <span>{toast}</span>
          </div>
        ) : null}

        {death ? (
          <div className="death-overlay">
            <div className="death-line" />
            <Eyebrow light>{t("game.respawn")}</Eyebrow>
            <h2>{t("game.death")}</h2>
            <div className="death-line" />
          </div>
        ) : null}
      </div>

      {isTouch ? (
        <div className="touch-layer" aria-label={t("game.controls")}>
          <div className="touch-cluster touch-move">
            <HoldButton control="left" onControl={setControl} label={t("game.controlsMove")}>
              <Icon name="chevronLeft" size={26} strokeWidth={1.7} />
            </HoldButton>
            <HoldButton control="down" onControl={setControl} label={t("game.crouch")} className="touch-small">
              <Icon name="crouch" size={18} strokeWidth={1.7} />
            </HoldButton>
            <HoldButton control="right" onControl={setControl} label={t("game.controlsMove")}>
              <Icon name="chevronRight" size={26} strokeWidth={1.7} />
            </HoldButton>
          </div>
          <div className="touch-cluster touch-action">
            <HoldButton
              control="pulse"
              onControl={setControl}
              label={t("game.pulse")}
              className="touch-echo"
              ring={cooldownRatio}
            >
              <span className="echo-button-inner">
                <Icon name="echo" size={25} strokeWidth={1.4} />
                <em>{hud.deviceCooldown > 0.05 ? Math.ceil(hud.deviceCooldown) : t("game.echo")}</em>
              </span>
            </HoldButton>
            <HoldButton control="jump" onControl={setControl} label={t("game.jump")} className="touch-jump">
              <Icon name="chevronUp" size={30} strokeWidth={1.6} />
              <em>{t("game.jump")}</em>
            </HoldButton>
          </div>
        </div>
      ) : null}

      {paused && !complete && !loading ? (
        <div className="game-overlay pause-overlay" role="dialog" aria-modal="true">
          <div className="pause-backdrop" style={{ backgroundImage: `url(${chapter.art})` }} />
          <div className="pause-scrim" />
          <div className="pause-layout">
            <div className="pause-main">
              <Eyebrow light>PAUSED · LOCAL MEMORY</Eyebrow>
              <h2>{t("pause.title")}</h2>
              <p className="pause-lede">{t("pause.sub")}</p>
              <div className="pause-stats">
                <div>
                  <span>{t("game.shrines")}</span>
                  <strong>{hud.shrines} / {hud.shrinesRequired}</strong>
                </div>
                <div>
                  <span>{t("pause.shards")}</span>
                  <strong>{hud.secrets} / {hud.secretTotal}</strong>
                </div>
                <div>
                  <span>{t("pause.deaths")}</span>
                  <strong>{hud.deaths}</strong>
                </div>
              </div>
              <div className="pause-buttons">
                <MenuButton variant="primary" icon="play" onClick={resume}>
                  {t("pause.resume")}
                </MenuButton>
                <MenuButton icon="reset" onClick={checkpointResume}>
                  {t("pause.restart")}
                </MenuButton>
                <MenuButton icon="settings" onClick={onOpenSettings}>
                  {t("pause.settings")}
                </MenuButton>
                <MenuButton icon="chapters" onClick={onArchive}>
                  {t("pause.archive")}
                </MenuButton>
                <MenuButton icon="home" onClick={onExit}>
                  {t("pause.quit")}
                </MenuButton>
              </div>
              <span className="pause-saved">
                <span className="status-dot" /> {t("pause.saved")}
              </span>
            </div>

            <aside className="pause-aside">
              <div className="pause-aside-art" style={{ backgroundImage: `url(${chapter.art})` }}>
                <span className="panel-label">CHAPTER {String(chapter.number).padStart(2, "0")}</span>
                <h3>{lang === "ar" ? chapter.arabicTitle : chapter.title}</h3>
                <p>{level.title}</p>
              </div>
              <div className="pause-aside-body">
                <span className="panel-label">{t("game.objective")}</span>
                <p>{objective}</p>
                <div className="pause-progress">
                  <span>{t("archive.progress")}</span>
                  <strong>{Math.round(((hud.shrines + hud.secrets / hud.secretTotal) / (hud.shrinesRequired + 1)) * 100)}%</strong>
                </div>
                <ProgressBar value={((hud.shrines + hud.secrets / hud.secretTotal) / (hud.shrinesRequired + 1)) * 100} />
                <div className="pause-ability">
                  <span className="ability-orb"><Icon name="echo" size={17} /></span>
                  <div>
                    <span>{t("codex.ability")} {level.deviceLevel}</span>
                    <strong>{deviceAbility}</strong>
                  </div>
                </div>
                <p className="pause-hint">
                  <Icon name="sparkle" size={12} /> {hud.hint}
                </p>
              </div>
            </aside>
          </div>
        </div>
      ) : null}

      {complete && !loading ? (
        <div className="game-overlay complete-overlay" role="dialog" aria-modal="true">
          <div className="complete-backdrop" style={{ backgroundImage: `url(${chapter.art})` }} />
          <div className="complete-scrim" />
          <div className="complete-card">
            <span className="complete-sigil"><Icon name="echo" size={26} /></span>
            <Eyebrow light>{t("complete.eyebrow")}</Eyebrow>
            <h2>{t("complete.title")}</h2>
            <p className="complete-chapter">
              {lang === "ar" ? chapter.arabicTitle : chapter.title} · {level.title}
            </p>
            <div className="complete-shards">
              <ShardRow count={complete.secrets} />
              <span>{complete.secrets} / {hud.secretTotal} {t("game.shards")}</span>
            </div>
            <div className="complete-stats">
              <div><span>{t("complete.time")}</span><strong>{formatTime(complete.time)}</strong></div>
              <div><span>{t("complete.shards")}</span><strong>{complete.secrets}/{hud.secretTotal}</strong></div>
              <div><span>{t("complete.falls")}</span><strong>{complete.deaths}</strong></div>
            </div>
            <p className="complete-saved">
              <Icon name="check" size={12} /> {t("complete.saved")}
            </p>
            {isFinal ? (
              <div className="complete-final">
                <p>{t("complete.final")}</p>
                <MenuButton variant="primary" icon="sparkle" trailingIcon="arrowRight" onClick={onEndings}>
                  {t("ending.choose")}
                </MenuButton>
              </div>
            ) : (
              <div className="complete-actions">
                <MenuButton variant="primary" icon="arrowRight" onClick={onNext}>
                  {t("complete.next")}
                </MenuButton>
                <MenuButton icon="reset" onClick={onReplay}>
                  {t("complete.retry")}
                </MenuButton>
              </div>
            )}
            <button className="complete-archive" onClick={onArchive}>
              <Icon name="chapters" size={13} /> {t("complete.archive")}
            </button>
          </div>
        </div>
      ) : null}

      {isTouch && portrait && !portraitDismissed && !loading ? (
        <div className="rotate-notice" role="dialog" aria-modal="true">
          <div className="rotate-phone"><Icon name="phone" size={40} strokeWidth={1.1} /></div>
          <Eyebrow light>{lang === "ar" ? "أدر الجهاز" : "TURN TOWARD THE HORIZON"}</Eyebrow>
          <h2>{lang === "ar" ? "الوضع الأفقي أفضل" : "Sadeem is wider than it is tall."}</h2>
          <p>
            {lang === "ar"
              ? "أدر هاتفك أفقيًا لرؤية العالم كما صُمم. يمكنك المتابعة رأسيًا إن أردت."
              : "Rotate your phone to see the world as it was composed. You can continue upright if you prefer."}
          </p>
          <MenuButton variant="primary" onClick={() => setPortraitDismissed(true)}>
            {lang === "ar" ? "المتابعة" : "Continue anyway"}
          </MenuButton>
        </div>
      ) : null}
    </main>
  );
}


