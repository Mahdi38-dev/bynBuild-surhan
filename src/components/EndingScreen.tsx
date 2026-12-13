import { useEffect, useState } from "react";
import { audio } from "../audio";
import { translate } from "../i18n";
import { formatTime, secretsRequiredForThird } from "../store";
import type { SaveData, Settings } from "../types";
import { cn } from "../utils/cn";
import { Eyebrow, Icon, IconButton, MenuButton, MiraFigure, ProgressBar } from "./ui";

interface EndingScreenProps {
  save: SaveData;
  settings: Settings;
  finaleReady: boolean;
  onChoose: (ending: "restore" | "release" | "listen") => void;
  onBack: () => void;
  onCredits: () => void;
}

const ENDINGS = [
  {
    id: "restore" as const,
    key: "ending.restore",
    art: "/images/ch7.jpg",
    numeral: "I",
  },
  {
    id: "release" as const,
    key: "ending.release",
    art: "/images/ch8.jpg",
    numeral: "II",
  },
  {
    id: "listen" as const,
    key: "ending.listen",
    art: "/images/ch4.jpg",
    numeral: "III",
  },
];

export function EndingScreen({ save, settings, finaleReady, onChoose, onBack, onCredits }: EndingScreenProps) {
  const t = (key: string) => translate(settings.language, key);
  const available = save.totalSecrets >= secretsRequiredForThird();
  const [selected, setSelected] = useState<null | (typeof ENDINGS)[number]>(null);
  const [lockedAttempt, setLockedAttempt] = useState(false);

  useEffect(() => {
    if (selected) audio.ending();
  }, [selected]);

  const ending = selected;
  const background = ending?.art ?? "/images/ch8.jpg";

  return (
    <main className={cn("screen ending-screen", ending && "has-ending")}>
      <div className="ending-bg" style={{ backgroundImage: `url(${background})` }} />
      <div className="ending-scrim" />
      <div className="ending-light" />
      <div className="grain" />

      <header className="page-header ending-header">
        <div className="page-header-left">
          <IconButton icon="arrowLeft" label={t("ending.menu")} onClick={onBack} />
          <div className="page-brand">
            <span className="brand-glyph small"><Icon name="echo" size={15} /></span>
            <span>SADEEM</span>
          </div>
        </div>
        <Eyebrow light>{t("ending.eyebrow")}</Eyebrow>
        <span className="ending-secret-count">
          <Icon name="shard" size={12} /> {save.totalSecrets} / 120
        </span>
      </header>

      {!ending ? (
        <div className="ending-choice-layout">
          <div className="ending-choice-copy">
            <Eyebrow light>THE FINAL CADENCE</Eyebrow>
            <h1>{t("ending.title")}</h1>
            <p>{t("ending.choose")}</p>
            <div className="ending-progress">
              <div>
                <span>{t("menu.secrets")}</span>
                <strong>{save.totalSecrets} / 120</strong>
              </div>
              <ProgressBar value={(save.totalSecrets / 120) * 100} />
              <small>{t("codex.secretUnlock")}</small>
            </div>
          </div>

          <div className="ending-cards">
            {ENDINGS.map((item) => {
              const secretLocked = item.id === "listen" && !available;
              const locked = secretLocked || !finaleReady;
              return (
                <button
                  className={cn("ending-card", locked && "is-locked", lockedAttempt && locked && "shake")}
                  key={item.id}
                  onClick={() => {
                    if (locked) {
                      setLockedAttempt(true);
                      window.setTimeout(() => setLockedAttempt(false), 800);
                      return;
                    }
                    onChoose(item.id);
                    setSelected(item);
                  }}
                >
                  <span className="ending-card-art" style={{ backgroundImage: `url(${item.art})` }} />
                  <span className="ending-card-shade" />
                  <span className="ending-card-content">
                    <em>{item.numeral}</em>
                    <span className="panel-label">
                      {locked ? (
                        <><Icon name="lock" size={11} /> {t("common.locked")}</>
                      ) : (
                        <><Icon name="sparkle" size={11} /> {t("ending.saved")}</>
                      )}
                    </span>
                    <strong>{t(item.key)}</strong>
                    <span className="ending-card-cta">
                      {!finaleReady
                        ? t("ending.finaleLocked")
                        : secretLocked
                          ? t("ending.requires")
                          : t("ending.choose")}
                      {!locked ? <Icon name="arrowRight" size={14} /> : null}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="ending-choice-footer">
            <span>{t("ending.after")}</span>
            <button className="text-button" onClick={onCredits}>
              {t("ending.credits")} <Icon name="arrowRight" size={12} />
            </button>
          </div>
        </div>
      ) : (
        <div className="ending-reveal">
          <div className="ending-reveal-copy">
            <span className="ending-numeral">{ending.numeral}</span>
            <Eyebrow light>{t("ending.eyebrow")}</Eyebrow>
            <h1>{t(ending.key)}</h1>
            <div className="ending-rule" />
            <p className="ending-narrative">{t(`${ending.key}.text`)}</p>
            <p className="ending-epilogue">
              {ending.id === "restore"
                ? "The silence was not an ending. It was a room the world built to survive its own grief."
                : ending.id === "release"
                  ? "For the first time in fourteen years, Mira hears her own footsteps arrive before her."
                  : "The city did not need to be fixed. It needed someone willing to listen without an answer."}
            </p>
            <div className="ending-mira">
              <div className="ending-mira-art"><MiraFigure /></div>
              <div>
                <span className="panel-label">MIRA · AFTER THE SIGNAL</span>
                <p>
                  {ending.id === "restore"
                    ? "She stays until the last shrine goes dark, then leaves a single note of her own in the stone."
                    : ending.id === "release"
                      ? "She takes the descending path back toward daylight, laughing at the racket of her boots."
                      : "She sits at the shore until the tide brings a sound she does not recognise, and answers it."}
                </p>
              </div>
            </div>
            <div className="ending-saved-row">
              <span className="status-dot" /> {t("ending.saved")} · {formatTime(save.playTime)} {t("menu.playtime")}
            </div>
            <div className="ending-actions">
              <MenuButton variant="primary" icon="credits" onClick={onCredits}>
                {t("ending.credits")}
              </MenuButton>
              <MenuButton icon="reset" onClick={() => setSelected(null)}>
                {t("ending.choose")}
              </MenuButton>
              <MenuButton icon="home" onClick={onBack}>
                {t("ending.menu")}
              </MenuButton>
            </div>
          </div>
          <div className="ending-side">
            <span className="ending-side-label">THE THREE SILENCES</span>
            {ENDINGS.map((item) => {
              const chosen = save.endings.includes(item.id) || ending.id === item.id;
              return (
                <button
                  key={item.id}
                  className={cn("ending-side-item", chosen && "is-chosen")}
                  onClick={() => {
                    if (item.id === "listen" && !available) return;
                    setSelected(item);
                  }}
                >
                  <em>{item.numeral}</em>
                  <span>{t(item.key)}</span>
                  {chosen ? <Icon name="check" size={13} /> : <Icon name="arrowRight" size={13} />}
                </button>
              );
            })}
            <div className="ending-art-caption">
              <span>{t("menu.currentChapter")} 08</span>
              <strong>{t("brand.subtitle")}</strong>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
