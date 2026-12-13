import { useState } from "react";
import { translate } from "../i18n";
import { DEFAULT_SETTINGS } from "../store";
import type { Settings } from "../types";
import { cn } from "../utils/cn";
import {
  Eyebrow,
  Icon,
  IconButton,
  MenuButton,
  Segmented,
  Slider,
  Toggle,
  type IconName,
} from "./ui";

interface SettingsPanelProps {
  settings: Settings;
  onChange: (next: Settings) => void;
  onClose: () => void;
  overGame?: boolean;
}

type Tab = "audio" | "controls" | "display" | "language";

export function SettingsPanel({ settings, onChange, onClose, overGame }: SettingsPanelProps) {
  const t = (key: string) => translate(settings.language, key);
  const [tab, setTab] = useState<Tab>("audio");
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    onChange({ ...settings, [key]: value });

  const tabs: Array<{ id: Tab; label: string; icon: IconName }> = [
    { id: "audio", label: t("settings.audio"), icon: "volume" },
    { id: "controls", label: t("settings.controls"), icon: "phone" },
    { id: "display", label: t("settings.display"), icon: "settings" },
    { id: "language", label: t("settings.language"), icon: "globe" },
  ];

  return (
    <div className={cn("modal-layer settings-layer", overGame && "over-game")} role="dialog" aria-modal="true">
      <div className="settings-backdrop-image" />
      <div className="settings-backdrop-scrim" />
      <div className="settings-window">
        <header className="settings-header">
          <div>
            <Eyebrow>SADEEM · OPTIONS</Eyebrow>
            <h2>{t("settings.title")}</h2>
          </div>
          <div className="settings-header-right">
            <span className="autosave-mark">
              <span className="status-dot" /> {t("pause.saved")}
            </span>
            <IconButton icon="close" label={t("settings.close")} onClick={onClose} />
          </div>
        </header>

        <div className="settings-body">
          <nav className="settings-tabs" aria-label={t("settings.title")}>
            {tabs.map((item) => (
              <button
                key={item.id}
                className={cn("settings-tab", tab === item.id && "is-active")}
                onClick={() => setTab(item.id)}
              >
                <Icon name={item.icon} size={16} />
                <span>{item.label}</span>
              </button>
            ))}
            <div className="settings-tabs-note">
              <Icon name="echo" size={17} />
              <p>{t("settings.note")}</p>
            </div>
          </nav>

          <section className="settings-content">
            {tab === "audio" ? (
              <div className="settings-section">
                <div className="settings-section-head">
                  <span className="settings-section-num">01</span>
                  <div>
                    <h3>{t("settings.audio")}</h3>
                    <p>Dynamic score, environmental synthesis, and device feedback.</p>
                  </div>
                </div>
                <div className="settings-fields">
                  <Slider
                    label={t("settings.music")}
                    value={settings.music}
                    onChange={(v) => update("music", v)}
                  />
                  <Slider
                    label={t("settings.sfx")}
                    value={settings.sfx}
                    onChange={(v) => update("sfx", v)}
                  />
                  <Slider
                    label={t("settings.ambience")}
                    value={settings.ambience}
                    onChange={(v) => update("ambience", v)}
                  />
                </div>
                <div className="audio-visualizer" aria-hidden>
                  {Array.from({ length: 28 }).map((_, index) => (
                    <i
                      key={index}
                      style={{
                        height: `${12 + Math.abs(Math.sin(index * 0.73)) * (20 + settings.ambience * 34)}px`,
                        opacity: 0.25 + settings.music * 0.6,
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "controls" ? (
              <div className="settings-section">
                <div className="settings-section-head">
                  <span className="settings-section-num">02</span>
                  <div>
                    <h3>{t("settings.controls")}</h3>
                    <p>Touch controls adapt to your hands. Keyboard is always supported.</p>
                  </div>
                </div>
                <div className="settings-fields">
                  <Slider
                    label={t("settings.touchSize")}
                    value={settings.touchSize}
                    min={0.65}
                    max={1.35}
                    step={0.01}
                    onChange={(v) => update("touchSize", v)}
                  />
                  <Slider
                    label={t("settings.touchOpacity")}
                    value={settings.touchOpacity}
                    min={0.25}
                    max={1}
                    onChange={(v) => update("touchOpacity", v)}
                  />
                  <Slider
                    label={t("settings.sensitivity")}
                    value={settings.sensitivity}
                    min={0.45}
                    max={1.3}
                    onChange={(v) => update("sensitivity", v)}
                  />
                  <Toggle
                    checked={settings.leftHanded}
                    onChange={(v) => update("leftHanded", v)}
                    label={t("settings.leftHanded")}
                    description="Movement on the right, actions on the left."
                  />
                </div>
                <div className="keyboard-note">
                  <span>KEYBOARD</span>
                  <div>
                    <kbd>A</kbd>
                    <kbd>D</kbd>
                    <em>Move</em>
                  </div>
                  <div>
                    <kbd>Space</kbd>
                    <em>Jump / swim</em>
                  </div>
                  <div>
                    <kbd>E</kbd>
                    <em>Echo pulse</em>
                  </div>
                  <div>
                    <kbd>S</kbd>
                    <em>Crouch / descend</em>
                  </div>
                  <div>
                    <kbd>Esc</kbd>
                    <em>Pause</em>
                  </div>
                </div>
              </div>
            ) : null}

            {tab === "display" ? (
              <div className="settings-section">
                <div className="settings-section-head">
                  <span className="settings-section-num">03</span>
                  <div>
                    <h3>{t("settings.display")}</h3>
                    <p>Balance atmosphere and performance for this device.</p>
                  </div>
                </div>
                <div className="settings-fields">
                  <Segmented
                    label={t("settings.quality")}
                    value={settings.quality}
                    onChange={(v) => update("quality", v)}
                    options={[
                      { value: "low", label: t("settings.quality.low") },
                      { value: "balanced", label: t("settings.quality.balanced") },
                      { value: "high", label: t("settings.quality.high") },
                    ]}
                  />
                  <Segmented
                    label={t("settings.fps")}
                    value={settings.fps}
                    onChange={(v) => update("fps", v)}
                    options={[
                      { value: 30, label: "30 FPS" },
                      { value: 60, label: "60 FPS" },
                    ]}
                  />
                  <Toggle
                    checked={settings.reducedMotion}
                    onChange={(v) => update("reducedMotion", v)}
                    label={t("settings.reducedMotion")}
                    description="Softens camera follow, shake, and weather drift."
                  />
                  <Toggle
                    checked={settings.hints}
                    onChange={(v) => update("hints", v)}
                    label={t("settings.hints")}
                    description="Cinematic passage title and in-world guidance."
                  />
                </div>
                <div className="display-preview">
                  <div className="display-preview-frame">
                    <div style={{ backgroundImage: "url(/images/ch6.jpg)" }} />
                    <span>QUALITY · {settings.quality.toUpperCase()}</span>
                  </div>
                  <div>
                    <strong>{settings.fps} FPS</strong>
                    <span>Target frame rate</span>
                    <strong>LOCAL</strong>
                    <span>No connection required</span>
                  </div>
                </div>
              </div>
            ) : null}

            {tab === "language" ? (
              <div className="settings-section">
                <div className="settings-section-head">
                  <span className="settings-section-num">04</span>
                  <div>
                    <h3>{t("settings.language")}</h3>
                    <p>The interface and journal adapt instantly. The world remains language-free.</p>
                  </div>
                </div>
                <div className="language-grid">
                  <button
                    className={cn("language-card", settings.language === "en" && "is-active")}
                    onClick={() => update("language", "en")}
                  >
                    <span className="language-code">EN</span>
                    <strong>English</strong>
                    <em>Listen to the world.</em>
                    {settings.language === "en" ? <Icon name="check" size={16} /> : null}
                  </button>
                  <button
                    className={cn("language-card", settings.language === "ar" && "is-active")}
                    onClick={() => update("language", "ar")}
                  >
                    <span className="language-code">ع</span>
                    <strong>العربية</strong>
                    <em className="arabic-line" dir="rtl">أنصت إلى العالم.</em>
                    {settings.language === "ar" ? <Icon name="check" size={16} /> : null}
                  </button>
                </div>
                <div className="language-preview" dir={settings.language === "ar" ? "rtl" : "ltr"}>
                  <span>{t("brand.eyebrow")}</span>
                  <h4>{t("brand.subtitle")}</h4>
                  <p>{t("menu.tagline")}</p>
                </div>
              </div>
            ) : null}
          </section>
        </div>

        <footer className="settings-footer">
          <button
            className="text-button"
            onClick={() => onChange({ ...DEFAULT_SETTINGS, language: settings.language })}
          >
            <Icon name="reset" size={13} /> {t("settings.reset")}
          </button>
          <div className="settings-footer-actions">
            <span>Sadeem v1.0 · Local save</span>
            <MenuButton variant="primary" icon="check" onClick={onClose}>
              {t("settings.close")}
            </MenuButton>
          </div>
        </footer>
      </div>
    </div>
  );
}
