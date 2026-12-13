import { translate } from "../i18n";
import type { Settings } from "../types";
import { Eyebrow, Icon, IconButton, MenuButton } from "./ui";

interface CreditsProps {
  settings: Settings;
  onBack: () => void;
  onToggleLanguage: () => void;
}

export function Credits({ settings, onBack, onToggleLanguage }: CreditsProps) {
  const t = (key: string) => translate(settings.language, key);
  return (
    <main className="screen credits-screen">
      <div className="credits-bg" style={{ backgroundImage: "url(/images/ch8.jpg)" }} />
      <div className="credits-scrim" />
      <div className="grain" />
      <header className="page-header credits-header">
        <IconButton icon="arrowLeft" label={t("common.back")} onClick={onBack} />
        <Eyebrow light>{t("credits.title")}</Eyebrow>
        <button className="glass-pill" onClick={onToggleLanguage}>
          <Icon name="globe" size={13} /> {settings.language === "ar" ? "EN" : "ع"}
        </button>
      </header>

      <div className="credits-content">
        <div className="credits-title-block">
          <span className="credits-mark"><Icon name="echo" size={28} /></span>
          <h1>SADEEM</h1>
          <p>{t("brand.subtitle")}</p>
          <span className="credits-made">{t("credits.made")}</span>
        </div>

        <div className="credits-grid">
          <div className="credit-block">
            <span>01</span>
            <h3>{t("credits.story")}</h3>
            <p>Sadeem Studio — Narrative &amp; World Design</p>
            <p>Original story, characters, environments, text, and puzzles.</p>
          </div>
          <div className="credit-block">
            <span>02</span>
            <h3>{t("credits.engine")}</h3>
            <p>Custom 2.5D WebGL-free Canvas engine</p>
            <p>Movement, climbing, swimming, stealth, physics, puzzles, save system.</p>
          </div>
          <div className="credit-block">
            <span>03</span>
            <h3>{t("credits.art")}</h3>
            <p>Original painterly environmental plates</p>
            <p>Eight chapters of charcoal, blue-grey, muted cyan, and amber. No third-party game assets.</p>
          </div>
          <div className="credit-block">
            <span>04</span>
            <h3>{t("credits.audio")}</h3>
            <p>Generative ambient score &amp; synthesized foley</p>
            <p>All tones emerge locally in the browser. Headphones reveal the small details.</p>
          </div>
        </div>

        <div className="credits-mira-line">
          <span className="credit-halo">
            <Icon name="sparkle" size={16} />
          </span>
          <p>{t("credits.thanks")}</p>
        </div>

        <div className="credits-actions">
          <MenuButton variant="primary" icon="home" onClick={onBack}>
            {t("credits.back")}
          </MenuButton>
          <span className="credits-version">SADEEM · Browser Edition 1.0 · All progress stays on this device</span>
        </div>
      </div>
      <footer className="credits-footer">
        <span>© {new Date().getFullYear()} Sadeem Studio</span>
        <span>NO CONNECTION REQUIRED · NO COPIED ASSETS</span>
        <span>AN ORIGINAL WORK</span>
      </footer>
    </main>
  );
}
