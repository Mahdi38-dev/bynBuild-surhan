import { useState } from "react";
import { abilityNamesList, chapters, getChapter } from "../data/chapters";
import { translate } from "../i18n";
import {
  chapterDisplay,
  chapterProgress,
  collectedInChapter,
  formatTime,
  overallProgress,
} from "../store";
import type { SaveData, Settings } from "../types";
import { cn } from "../utils/cn";
import {
  Eyebrow,
  Icon,
  IconButton,
  MenuButton,
  ProgressBar,
  ShardRow,
} from "./ui";

interface ChapterArchiveProps {
  save: SaveData;
  settings: Settings;
  onStart: (chapter: number, level: number) => void;
  onBack: () => void;
  onSettings: () => void;
  onToggleLanguage: () => void;
}

const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export function ChapterArchive({
  save,
  settings,
  onStart,
  onBack,
  onSettings,
  onToggleLanguage,
}: ChapterArchiveProps) {
  const t = (key: string) => translate(settings.language, key);
  const [selected, setSelected] = useState(save.chapter);
  const [levelHover, setLevelHover] = useState<number | null>(null);
  const chapter = getChapter(selected);
  const display = chapterDisplay(selected, settings.language);
  const progress = overallProgress(save);
  const chapterDone = chapterProgress(save, selected);
  const ability = abilityNamesList[Math.min(chapter.levels[0].deviceLevel - 1, 5)];
  const shards = collectedInChapter(save, selected);

  return (
    <main className="screen archive-screen">
      <div
        className="archive-ambient"
        style={{ backgroundImage: `url(${chapter.art})` }}
        key={chapter.art}
      />
      <div className="archive-scrim" />
      <div className="grain" />

      <header className="page-header">
        <div className="page-header-left">
          <IconButton icon="arrowLeft" label={t("archive.back")} onClick={onBack} />
          <div className="page-brand">
            <span className="brand-glyph small">
              <Icon name="echo" size={15} />
            </span>
            <span>SADEEM</span>
          </div>
        </div>
        <div className="page-header-title">
          <Eyebrow>{t("archive.eyebrow")}</Eyebrow>
        </div>
        <div className="page-header-right">
          <span className="header-progress">
            {t("archive.progress")} <strong>{progress}%</strong>
          </span>
          <button className="glass-pill" onClick={onToggleLanguage}>
            <Icon name="globe" size={13} />
            {settings.language === "ar" ? "EN" : "ع"}
          </button>
          <IconButton icon="settings" label={t("menu.settings")} onClick={onSettings} />
        </div>
      </header>

      <div className="archive-content">
        <section className="archive-left">
          <div className="page-title-block">
            <h1>{t("archive.title")}</h1>
            <p>{t("archive.description")}</p>
          </div>

          <div className="chapter-grid" role="listbox" aria-label={t("archive.title")}>
            {chapters.map((item) => {
              const itemDisplay = chapterDisplay(item.number, settings.language);
              const done = chapterProgress(save, item.number);
              const active = selected === item.number;
              return (
                <button
                  key={item.number}
                  role="option"
                  aria-selected={active}
                  className={cn("chapter-tile", active && "is-active")}
                  onClick={() => setSelected(item.number)}
                >
                  <span className="chapter-tile-art" style={{ backgroundImage: `url(${item.art})` }} />
                  <span className="chapter-tile-shade" />
                  <span className="chapter-tile-top">
                    <span className="chapter-tile-num">{roman[item.number - 1]}</span>
                    {done === 5 ? (
                      <span className="chapter-done">
                        <Icon name="check" size={10} /> 5
                      </span>
                    ) : (
                      <span className="chapter-done quiet">{done}/5</span>
                    )}
                  </span>
                  <span className="chapter-tile-copy">
                    <strong>{itemDisplay.title}</strong>
                    <span>{itemDisplay.subtitle}</span>
                    <ProgressBar value={(done / 5) * 100} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="archive-progress-panel">
            <div className="archive-progress-head">
              <span>{t("archive.progress")}</span>
              <strong>{progress}%</strong>
            </div>
            <ProgressBar value={progress} />
            <div className="archive-progress-meta">
              <span>
                <Icon name="chapters" size={13} /> {Object.values(save.completed).filter((l) => l.completed).length} / 40
              </span>
              <span>
                <Icon name="shard" size={13} /> {save.totalSecrets} / 120
              </span>
            </div>
            <div className="echo-thread" aria-hidden>
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
            <small>{t("archive.open")}</small>
          </div>
        </section>

        <section className="archive-right">
          <div className="chapter-preview-art" key={chapter.art}>
            <div className="chapter-preview-image" style={{ backgroundImage: `url(${chapter.art})` }} />
            <div className="chapter-preview-shade" />
            <div className="chapter-preview-number">
              <span>{t("menu.currentChapter")}</span>
              <strong>{String(selected).padStart(2, "0")}</strong>
            </div>
            <div className="chapter-preview-copy">
              <span className="preview-kicker">
                {roman[selected - 1]} · {chapter.levels[0].mechanic}
              </span>
              <h2>{display.title}</h2>
              <p className="preview-subtitle">{display.subtitle}</p>
              <p className="preview-description">{display.description}</p>
            </div>
            <div className="chapter-preview-bottom">
              <span>
                <Icon name="echo" size={13} /> {t("archive.device")} {chapter.levels[0].deviceLevel} · {ability}
              </span>
              <span>
                <Icon name="shard" size={13} /> {shards} / 15 {t("archive.collected")}
              </span>
            </div>
          </div>

          <div className="level-panel">
            <div className="level-panel-head">
              <div>
                <span className="panel-label">{t("archive.levels")}</span>
                <strong>
                  {chapterDone} / 5 · {chapter.levels[levelHover ?? 0]?.mechanic}
                </strong>
              </div>
              <span className="panel-ability">
                <Icon name="sparkle" size={12} /> {t("archive.open")}
              </span>
            </div>
            <div className="level-list">
              {chapter.levels.map((level) => {
                const record = save.completed[level.id];
                const isHover = levelHover === level.number;
                return (
                  <button
                    key={level.id}
                    className={cn("level-row", isHover && "is-hover", record?.completed && "is-done")}
                    onClick={() => onStart(selected, level.number)}
                    onMouseEnter={() => setLevelHover(level.number - 1)}
                    onMouseLeave={() => setLevelHover(null)}
                    onFocus={() => setLevelHover(level.number - 1)}
                  >
                    <span className="level-number">
                      {record?.completed ? <Icon name="check" size={13} /> : String(level.number).padStart(2, "0")}
                    </span>
                    <span className="level-copy">
                      <strong>{level.title}</strong>
                      <span>{level.objective}</span>
                    </span>
                    <span className="level-meta">
                      {record?.bestTime ? (
                        <span>
                          <Icon name="clock" size={11} /> {formatTime(record.bestTime)}
                        </span>
                      ) : null}
                      <ShardRow count={record?.secrets ?? 0} />
                      <Icon name="arrowRight" size={15} />
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="level-panel-footer">
              <p>{t("archive.archiveNote")}: {display.description.slice(0, 120)}</p>
              <MenuButton variant="primary" icon="play" onClick={() => onStart(selected, save.chapter === selected ? save.level : 1)}>
                {save.chapter === selected ? t("menu.continue") : t("archive.select")}
              </MenuButton>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
