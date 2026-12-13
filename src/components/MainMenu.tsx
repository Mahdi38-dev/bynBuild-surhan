import { useState } from "react";
import { chapters, getChapter, getLevel } from "../data/chapters";
import { translate } from "../i18n";
import { chapterDisplay, formatPlaytime, overallProgress } from "../store";
import type { SaveData, Settings } from "../types";
import {
  Eyebrow,
  Icon,
  IconButton,
  MenuButton,
  ProgressBar,
  Sigil,
  ShardRow,
} from "./ui";

interface MainMenuProps {
  save: SaveData;
  settings: Settings;
  soundOn: boolean;
  onContinue: () => void;
  onNewJourney: () => void;
  onArchive: () => void;
  onSettings: () => void;
  onCodex: () => void;
  onCredits: () => void;
  onToggleLanguage: () => void;
  onToggleSound: () => void;
}

export function MainMenu({
  save,
  settings,
  soundOn,
  onContinue,
  onNewJourney,
  onArchive,
  onSettings,
  onCodex,
  onCredits,
  onToggleLanguage,
  onToggleSound,
}: MainMenuProps) {
  const t = (key: string) => translate(settings.language, key);
  const [confirmNew, setConfirmNew] = useState(false);
  const chapter = getChapter(save.chapter);
  const level = getLevel(save.chapter, save.level);
  const display = chapterDisplay(save.chapter, settings.language);
  const progress = overallProgress(save);
  const shardTotal = chapters.length * 5 * 3;

  return (
    <main className="screen menu-screen">
      <div className="menu-key-art" style={{ backgroundImage: "url(/images/key-art.jpg)" }} />
      <div className="menu-scrim" />
      <div className="menu-atmosphere" />
      <div className="grain" />

      <header className="masthead">
        <div className="brand-mini">
          <span className="brand-glyph">
            <Icon name="echo" size={19} />
          </span>
          <span className="brand-mini-copy">
            <strong>SADEEM</strong>
            <span>{t("brand.subtitle")}</span>
          </span>
        </div>
        <div className="masthead-tools">
          <button className="glass-pill" onClick={onToggleLanguage} aria-label="Change language">
            <Icon name="globe" size={14} />
            <span>{settings.language === "ar" ? "English" : "العربية"}</span>
          </button>
          <button
            className="glass-pill glass-pill-icon"
            onClick={onToggleSound}
            aria-label={soundOn ? t("menu.muted") : t("menu.audio")}
            title={soundOn ? t("menu.muted") : t("menu.audio")}
          >
            <Icon name={soundOn ? "volume" : "muted"} size={15} />
            <span className="sound-bars" aria-hidden>
              <i className={soundOn ? "on" : ""} />
              <i className={soundOn ? "on" : ""} />
              <i className={soundOn ? "on" : ""} />
              <i className={soundOn ? "on" : ""} />
            </span>
          </button>
          <IconButton icon="settings" label={t("menu.settings")} onClick={onSettings} />
        </div>
      </header>

      <section className="menu-hero">
        <div className="menu-copy">
          <Eyebrow light className="menu-eyebrow">
            {t("brand.eyebrow")}
          </Eyebrow>
          <h1 className="hero-title" aria-label="SADEEM">
            {settings.language === "ar" ? "سَديم" : "SADEEM"}
          </h1>
          <p className="hero-subtitle">
            <span className="hero-subtitle-rule" />
            {t("brand.subtitle")}
            <span className="hero-subtitle-rule" />
          </p>
          <p className="hero-tagline">{t("menu.tagline")}</p>

          <div className="menu-actions">
            <MenuButton
              variant="primary"
              icon="play"
              trailingIcon="arrowRight"
              onClick={onContinue}
              subtitle={
                save.started
                  ? `${t("menu.currentChapter")} ${String(save.chapter).padStart(2, "0")} · ${
                      settings.language === "ar" ? chapter.arabicTitle : chapter.title
                    } · ${t("menu.level")} ${save.level}`
                  : t("menu.startFresh")
              }
            >
              {save.started ? t("menu.continue") : t("menu.begin")}
            </MenuButton>
            <div className="menu-secondary">
              {save.started ? (
                <MenuButton icon="sparkle" onClick={() => setConfirmNew(true)}>
                  {t("menu.new")}
                </MenuButton>
              ) : null}
              <MenuButton icon="chapters" onClick={onArchive}>
                {t("menu.archive")}
              </MenuButton>
            </div>
          </div>

          <nav className="menu-quicklinks" aria-label="Game pages">
            <button onClick={onCodex}>
              <Icon name="journal" size={14} />
              {t("menu.codex")}
            </button>
            <span className="quicklink-divider" />
            <button onClick={onSettings}>
              <Icon name="settings" size={14} />
              {t("menu.settings")}
            </button>
            <span className="quicklink-divider" />
            <button onClick={onCredits}>
              <Icon name="credits" size={14} />
              {t("menu.credits")}
            </button>
          </nav>
        </div>

        <div className="menu-sigil-wrap" aria-hidden>
          <div className="sigil-meta sigil-meta-top">
            <span>SIGNAL FOUND</span>
            <strong>21.7 Hz</strong>
          </div>
          <Sigil size={330} />
          <div className="sigil-meta sigil-meta-bottom">
            <span>DEPTH</span>
            <strong>− 412 m</strong>
          </div>
        </div>

        <aside className="current-card">
          <div className="current-card-art" style={{ backgroundImage: `url(${chapter.art})` }}>
            <span className="chapter-index">{String(save.chapter).padStart(2, "0")}</span>
            <span className="current-card-art-fade" />
          </div>
          <div className="current-card-body">
            <div className="current-card-heading">
              <span>{t("menu.progress")}</span>
              <span className="current-card-percent">{progress}%</span>
            </div>
            <ProgressBar value={progress} />
            <h2>{display.title}</h2>
            <p>{display.subtitle}</p>
            <div className="current-card-meta">
              <div>
                <span>{t("menu.level")}</span>
                <strong>
                  {String(level.number).padStart(2, "0")} / 05
                </strong>
              </div>
              <div>
                <span>{t("menu.secrets")}</span>
                <strong className="inline-shards">
                  <ShardRow count={Math.min(3, save.completed[level.id]?.secrets ?? 0)} />
                  {save.totalSecrets}
                  <em>/ {shardTotal}</em>
                </strong>
              </div>
              <div>
                <span>{t("menu.playtime")}</span>
                <strong>{formatPlaytime(save.playTime)}</strong>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <footer className="menu-footer">
        <span className="footer-note">
          <span className="status-dot" />
          {t("menu.saved")}
        </span>
        <span className="footer-copy">{t("menu.est")}</span>
        <span className="footer-edition">
          <Icon name="echo" size={12} /> {t("menu.allChapters")}
        </span>
      </footer>

      {confirmNew ? (
        <div className="modal-layer confirm-layer" role="dialog" aria-modal="true">
          <div className="confirm-card">
            <span className="chapter-index">ARCHIVE / NEW</span>
            <h2>{t("menu.new")}</h2>
            <p>{t("menu.createSave")}</p>
            <div className="confirm-actions">
              <MenuButton variant="primary" onClick={() => { setConfirmNew(false); onNewJourney(); }}>
                {t("menu.begin")}
              </MenuButton>
              <MenuButton onClick={() => setConfirmNew(false)}>{t("common.back")}</MenuButton>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
