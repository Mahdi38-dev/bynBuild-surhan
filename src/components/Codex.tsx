import { useState } from "react";
import { chapters } from "../data/chapters";
import {
  abilityDescriptions,
  abilityNames,
  translate,
} from "../i18n";
import {
  chapterDisplay,
  chapterProgress,
  collectedInChapter,
  secretsRequiredForThird,
  overallProgress,
} from "../store";
import type { SaveData, Settings } from "../types";
import { cn } from "../utils/cn";
import {
  Eyebrow,
  Icon,
  IconButton,
  MenuButton,
  MiraFigure,
  ProgressBar,
  ShardRow,
} from "./ui";

interface CodexProps {
  save: SaveData;
  settings: Settings;
  onBack: () => void;
  onStart: (chapter: number, level: number) => void;
  onEndings: () => void;
}

type CodexTab = "mira" | "device" | "memories" | "endings";

export function Codex({ save, settings, onBack, onStart, onEndings }: CodexProps) {
  const t = (key: string) => translate(settings.language, key);
  const lang = settings.language;
  const [tab, setTab] = useState<CodexTab>("mira");
  const completedLevels = Object.values(save.completed).filter((l) => l.completed).length;
  const abilityLevel = Math.max(1, Math.min(6, 1 + Math.floor(completedLevels / 6)));
  const thirdAvailable = save.totalSecrets >= secretsRequiredForThird();

  const tabs: Array<{ id: CodexTab; label: string; icon: "credits" | "echo" | "journal" | "sparkle" }> = [
    { id: "mira", label: t("codex.mira"), icon: "credits" },
    { id: "device", label: t("codex.device"), icon: "echo" },
    { id: "memories", label: t("codex.archive"), icon: "journal" },
    { id: "endings", label: t("codex.endings"), icon: "sparkle" },
  ];

  return (
    <main className="screen codex-screen">
      <div className="codex-ambient" style={{ backgroundImage: "url(/images/ch6.jpg)" }} />
      <div className="codex-scrim" />
      <div className="grain" />
      <header className="page-header">
        <div className="page-header-left">
          <IconButton icon="arrowLeft" label={t("common.back")} onClick={onBack} />
          <div className="page-brand">
            <span className="brand-glyph small"><Icon name="echo" size={15} /></span>
            <span>SADEEM</span>
          </div>
        </div>
        <div className="page-header-title">
          <Eyebrow>{t("codex.eyebrow")}</Eyebrow>
        </div>
        <div className="page-header-right">
          <span className="header-progress">
            <Icon name="shard" size={12} /> {save.totalSecrets} / 120
          </span>
          <span className="glass-pill">
            <Icon name="echo" size={13} /> {overallProgress(save)}%
          </span>
        </div>
      </header>

      <div className="codex-layout">
        <aside className="codex-nav">
          <div className="codex-title">
            <h1>{t("codex.title")}</h1>
            <p>{t("codex.miraText").slice(0, 90)}…</p>
          </div>
          <div className="codex-tabs">
            {tabs.map((item) => (
              <button
                key={item.id}
                className={cn("codex-tab", tab === item.id && "is-active")}
                onClick={() => setTab(item.id)}
              >
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
                <Icon name="arrowRight" size={13} className="codex-tab-arrow" />
              </button>
            ))}
          </div>
          <div className="codex-nav-foot">
            <div className="mini-progress">
              <span>{t("codex.abilities")}</span>
              <strong>{abilityLevel} / 6</strong>
            </div>
            <ProgressBar value={(abilityLevel / 6) * 100} />
            <span className="codex-save-mark"><span className="status-dot" /> {t("pause.saved")}</span>
          </div>
        </aside>

        <section className="codex-content">
          {tab === "mira" ? (
            <div className="mira-page">
              <div className="mira-figure-panel">
                <div className="mira-portrait-halo" />
                <MiraFigure />
                <span className="figure-caption">SUBJECT 01 · THE LISTENER</span>
                <div className="mira-figure-rings" aria-hidden>
                  <i /><i /><i />
                </div>
              </div>
              <div className="mira-copy">
                <Eyebrow>EXPEDITION RECORD / 01</Eyebrow>
                <h2>{t("codex.mira")}</h2>
                <p className="mira-lead">{t("codex.miraText")}</p>
                <div className="mira-quote">
                  <span>“</span>
                  <p>{t("prologue.text")}</p>
                </div>
                <div className="mira-facts">
                  <div>
                    <span>AGE</span>
                    <strong>14 winters</strong>
                  </div>
                  <div>
                    <span>LAST KNOWN DIRECTION</span>
                    <strong>Downward</strong>
                  </div>
                  <div>
                    <span>INSTRUMENT</span>
                    <strong>Echo device, unknown origin</strong>
                  </div>
                  <div>
                    <span>CARRIED</span>
                    <strong>Compass · Field map · One photograph</strong>
                  </div>
                </div>
                <div className="mira-ability-row">
                  {abilityNames[lang].slice(0, abilityLevel).map((name, index) => (
                    <span className="ability-chip" key={name}>
                      <em>{String(index + 1).padStart(2, "0")}</em>
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {tab === "device" ? (
            <div className="device-page">
              <div className="codex-page-head">
                <div>
                  <Eyebrow>INSTRUMENT / 01</Eyebrow>
                  <h2>{t("codex.device")}</h2>
                </div>
                <div className="device-level-badge">
                  <span>HARMONIC</span>
                  <strong>{String(abilityLevel).padStart(2, "0")}</strong>
                  <span>/ 06</span>
                </div>
              </div>
              <p className="codex-lead">{t("codex.deviceText")}</p>
              <div className="harmonic-list">
                {abilityNames[lang].map((name, index) => {
                  const unlocked = index < abilityLevel;
                  return (
                    <div className={cn("harmonic-card", unlocked ? "is-unlocked" : "is-locked")} key={name}>
                      <div className="harmonic-ring">
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <i />
                        <i />
                      </div>
                      <div className="harmonic-copy">
                        <span className="panel-label">
                          {unlocked ? t("codex.unlocked") : t("codex.locked")}
                        </span>
                        <h3>{name}</h3>
                        <p>{unlocked ? abilityDescriptions[lang][index] : "Its frequency is still hidden beneath the silence."}</p>
                      </div>
                      <Icon name={unlocked ? "check" : "lock"} size={15} />
                    </div>
                  );
                })}
              </div>
              <div className="device-note">
                <Icon name="echo" size={18} />
                <p>
                  The device cannot create sound. Each pulse borrows an echo already held by the world. It cools between
                  breaths; the darker the place, the more carefully it must be spent.
                </p>
              </div>
            </div>
          ) : null}

          {tab === "memories" ? (
            <div className="memories-page">
              <div className="codex-page-head">
                <div>
                  <Eyebrow>ENVIRONMENTAL STORY / {String(save.totalSecrets).padStart(3, "0")}</Eyebrow>
                  <h2>{t("codex.memories")}</h2>
                </div>
                <span className="header-progress">
                  <Icon name="shard" size={12} /> {save.totalSecrets} / 120
                </span>
              </div>
              <p className="codex-lead">{t("codex.memoriesText")}</p>
              <div className="memory-grid">
                {chapters.map((chapter) => {
                  const display = chapterDisplay(chapter.number, lang);
                  const done = chapterProgress(save, chapter.number);
                  const shards = collectedInChapter(save, chapter.number);
                  const unlocked = done > 0 || chapter.number === 1;
                  return (
                    <article className={cn("memory-card", !unlocked && "is-locked")} key={chapter.number}>
                      <div className="memory-art" style={{ backgroundImage: `url(${chapter.art})` }}>
                        <span className="memory-num">{String(chapter.number).padStart(2, "0")}</span>
                        <div className="memory-art-shade" />
                      </div>
                      <div className="memory-copy">
                        <span className="panel-label">
                          {unlocked ? t("codex.unlocked") : t("codex.locked")}
                        </span>
                        <h3>{unlocked ? display.title : "Unheard place"}</h3>
                        <p>{unlocked ? display.description : t("codex.noMemories")}</p>
                        <div className="memory-meta">
                          <ShardRow count={shards % 3} />
                          <span>{shards} / 15</span>
                          {done < 5 && unlocked ? (
                            <button
                              onClick={() => {
                                const next = chapter.levels.find((l) => !save.completed[l.id]?.completed) ?? chapter.levels[0];
                                onStart(chapter.number, next.number);
                              }}
                            >
                              {t("archive.select")} <Icon name="arrowRight" size={12} />
                            </button>
                          ) : (
                            <span className="memory-complete"><Icon name="check" size={11} /> {t("archive.completed")}</span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : null}

          {tab === "endings" ? (
            <div className="endings-page">
              <div className="codex-page-head">
                <div>
                  <Eyebrow>THE FINAL CADENCE</Eyebrow>
                  <h2>{t("codex.endings")}</h2>
                </div>
                <span className="header-progress">
                  {save.endings.length} / 3 {t("archive.completed")}
                </span>
              </div>
              <p className="codex-lead">{t("codex.endingsText")}</p>
              <div className="ending-preview-grid">
                {[
                  { id: "restore", title: t("ending.restore"), art: "/images/ch7.jpg", locked: false, text: t("ending.restore.text") },
                  { id: "release", title: t("ending.release"), art: "/images/ch8.jpg", locked: false, text: t("ending.release.text") },
                  { id: "listen", title: t("ending.listen"), art: "/images/ch4.jpg", locked: !thirdAvailable, text: t("ending.listen.text") },
                ].map((ending) => {
                  const unlocked = save.endings.includes(ending.id);
                  return (
                    <article className={cn("ending-preview-card", ending.locked && "is-locked")} key={ending.id}>
                      <div className="ending-preview-art" style={{ backgroundImage: `url(${ending.art})` }} />
                      <div className="ending-preview-copy">
                        <span className="panel-label">
                          {ending.locked ? t("codex.locked") : unlocked ? t("codex.unlocked") : "AVAILABLE AT THE END"}
                        </span>
                        <h3>{ending.title}</h3>
                        <p>{ending.locked ? t("ending.requires") : ending.text}</p>
                        {ending.locked ? <Icon name="lock" size={17} /> : <Icon name="sparkle" size={17} />}
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="endings-actions">
                <p>{t("ending.after")}</p>
                <MenuButton variant="primary" icon="arrowRight" onClick={onEndings}>
                  {t("ending.choose")}
                </MenuButton>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
