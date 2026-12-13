import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";

export type IconName =
  | "play"
  | "arrowRight"
  | "arrowLeft"
  | "chapters"
  | "settings"
  | "journal"
  | "credits"
  | "pause"
  | "close"
  | "check"
  | "lock"
  | "volume"
  | "muted"
  | "globe"
  | "echo"
  | "chevronUp"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "jump"
  | "crouch"
  | "reset"
  | "phone"
  | "sparkle"
  | "clock"
  | "shard"
  | "home"
  | "menu";

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function Icon({ name, size = 18, strokeWidth = 1.5, className }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className,
  };
  switch (name) {
    case "play":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M7.5 5.4c0-.9 1-1.5 1.8-1l9 6.1a1.2 1.2 0 0 1 0 2l-9 6.1c-.8.5-1.8-.1-1.8-1V5.4Z" />
        </svg>
      );
    case "arrowRight":
      return (
        <svg {...common}>
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
      );
    case "arrowLeft":
      return (
        <svg {...common}>
          <path d="M20 12H5M11 18l-6-6 6-6" />
        </svg>
      );
    case "chapters":
      return (
        <svg {...common}>
          <path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v11a2 2 0 0 0-2-2H4V5.5Z" />
          <path d="M20 5.5h-5.5A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6V5.5Z" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.1" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06-2.87 2.87-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.87.34l-.06.06-2.87-2.87.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06 2.87-2.87.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.1a1.7 1.7 0 0 0 1.1 1.6 1.7 1.7 0 0 0 1.87-.34l.06-.06 2.87 2.87-.06.06A1.7 1.7 0 0 0 19.4 9c.1.37.32.7.6 1 .3.27.67.4 1.1.4h.1v4h-.1a1.7 1.7 0 0 0-1.7 1.6Z" />
        </svg>
      );
    case "journal":
      return (
        <svg {...common}>
          <path d="M5 4.5c0-.8.7-1.5 1.5-1.5H19v18H6.5A1.5 1.5 0 0 1 5 19.5v-15Z" />
          <path d="M8 3v18M11 8h4M11 12h4" />
        </svg>
      );
    case "credits":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 20a6 6 0 0 1 12 0M16 4.8a3.2 3.2 0 0 1 0 6.4M18 14a5 5 0 0 1 3 4.5" />
        </svg>
      );
    case "pause":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <rect x="7" y="5" width="3.5" height="14" rx="1" />
          <rect x="14" y="5" width="3.5" height="14" rx="1" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="m5 12 4.5 4.5L19 7" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="5" y="10" width="14" height="10" rx="2" />
          <path d="M8 10V8a4 4 0 0 1 8 0v2" />
        </svg>
      );
    case "volume":
      return (
        <svg {...common}>
          <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4v-5Z" />
          <path d="M16 8.8a4.5 4.5 0 0 1 0 6.4M18.5 6.2a8 8 0 0 1 0 11.6" />
        </svg>
      );
    case "muted":
      return (
        <svg {...common}>
          <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4v-5Z" />
          <path d="m16 9 5 5M21 9l-5 5" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.3 2.6 3.5 5.6 3.5 9s-1.2 6.4-3.5 9c-2.3-2.6-3.5-5.6-3.5-9S9.7 5.6 12 3Z" />
        </svg>
      );
    case "echo":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.8 4.8a10.2 10.2 0 0 0 0 14.4M19.2 4.8a10.2 10.2 0 0 1 0 14.4" />
        </svg>
      );
    case "chevronUp":
      return (
        <svg {...common}>
          <path d="m6 15 6-6 6 6" />
        </svg>
      );
    case "chevronDown":
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "chevronLeft":
      return (
        <svg {...common}>
          <path d="m15 6-6 6 6 6" />
        </svg>
      );
    case "chevronRight":
      return (
        <svg {...common}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case "jump":
      return (
        <svg {...common}>
          <path d="M12 19V5M7 10l5-5 5 5" />
        </svg>
      );
    case "crouch":
      return (
        <svg {...common}>
          <path d="M12 5v14M7 14l5 5 5-5" />
        </svg>
      );
    case "reset":
      return (
        <svg {...common}>
          <path d="M4 10a8 8 0 1 1 2 8M4 10V4m0 6h6" />
        </svg>
      );
    case "phone":
      return (
        <svg {...common}>
          <rect x="7" y="3" width="10" height="18" rx="2" />
          <path d="M11 18h2" />
        </svg>
      );
    case "sparkle":
      return (
        <svg {...common}>
          <path d="M12 3c.7 5.3 3.7 8.3 9 9-5.3.7-8.3 3.7-9 9-.7-5.3-3.7-8.3-9-9 5.3-.7 8.3-3.7 9-9Z" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.2 2" />
        </svg>
      );
    case "shard":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="m12 2.5 5.4 8.2L12 21.5 6.6 10.7 12 2.5Zm0 4.1L8.9 11l3.1 6.4 3.1-6.4L12 6.6Z" />
        </svg>
      );
    case "home":
      return (
        <svg {...common}>
          <path d="m4 11 8-7 8 7v9h-5v-6H9v6H4v-9Z" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    default:
      return null;
  }
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: IconName;
  trailingIcon?: IconName;
  subtitle?: string;
  variant?: "primary" | "ghost" | "subtle" | "danger";
  full?: boolean;
}

export function MenuButton({
  children,
  icon,
  trailingIcon,
  subtitle,
  variant = "ghost",
  full,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn("menu-button", `menu-button-${variant}`, full && "w-full", className)}
      {...rest}
    >
      {icon ? (
        <span className="menu-button-icon">
          <Icon name={icon} size={17} />
        </span>
      ) : null}
      <span className="menu-button-copy">
        <span className="menu-button-label">{children}</span>
        {subtitle ? <span className="menu-button-sub">{subtitle}</span> : null}
      </span>
      {trailingIcon ? (
        <span className="menu-button-trail">
          <Icon name={trailingIcon} size={16} />
        </span>
      ) : null}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
  size?: number;
  active?: boolean;
}

export function IconButton({ icon, label, size = 18, active, className, ...rest }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn("icon-button", active && "is-active", className)}
      {...rest}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Eyebrow({
  children,
  className,
  light,
}: {
  children: ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <div className={cn("eyebrow", light && "eyebrow-light", className)}>
      <span className="eyebrow-rule" aria-hidden />
      <span>{children}</span>
    </div>
  );
}

export function ShardRow({ count, total = 3 }: { count: number; total?: number }) {
  return (
    <span className="shard-row" aria-label={`${count} of ${total} shards`}>
      {Array.from({ length: total }).map((_, index) => (
        <Icon
          key={index}
          name="shard"
          size={11}
          className={index < count ? "shard is-filled" : "shard"}
        />
      ))}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("progress-track", className)}>
      <span className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="setting-row setting-row-toggle">
      <span className="setting-copy">
        <span className="setting-label">{label}</span>
        {description ? <span className="setting-description">{description}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={cn("toggle", checked && "is-on")}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-thumb" />
      </button>
    </label>
  );
}

export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  display,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  display?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="setting-row setting-row-slider">
      <span className="setting-copy">
        <span className="setting-label">{label}</span>
        <span className="setting-value">{display ?? `${Math.round(pct)}%`}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--range-progress": `${pct}%` } as React.CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <div className="setting-row setting-row-segmented">
      {label ? <span className="setting-label">{label}</span> : null}
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={cn("segmented-option", option.value === value && "is-active")}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Sigil({
  size = 260,
  className,
  pulse = true,
}: {
  size?: number;
  className?: string;
  pulse?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 300 300"
      width={size}
      height={size}
      className={cn("echo-sigil", className)}
      aria-hidden
    >
      <defs>
        <radialGradient id="sigilGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#c6f2e9" stopOpacity="0.52" />
          <stop offset="35%" stopColor="#88cfc4" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#88cfc4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="138" fill="url(#sigilGlow)" />
      <circle cx="150" cy="150" r="124" fill="none" stroke="currentColor" strokeOpacity="0.23" />
      <circle
        cx="150"
        cy="150"
        r="104"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeDasharray="1 9"
        strokeLinecap="round"
      />
      <circle cx="150" cy="150" r="73" fill="none" stroke="currentColor" strokeOpacity="0.28" />
      <circle cx="150" cy="150" r="39" fill="none" stroke="currentColor" strokeOpacity="0.46" />
      <path d="M150 18v34M150 248v34M18 150h34M248 150h34" stroke="currentColor" strokeOpacity="0.4" />
      <g stroke="currentColor" strokeOpacity="0.75" strokeLinecap="round">
        <path d="M66 150h28l10-29 16 62 14-45 10 22 13-10h77" />
      </g>
      <circle cx="150" cy="150" r="5" fill="currentColor" fillOpacity="0.8" />
      {pulse ? (
        <circle cx="150" cy="150" r="124" fill="none" stroke="currentColor" className="sigil-pulse" />
      ) : null}
    </svg>
  );
}

export function MiraFigure({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 400" className={cn("mira-figure", className)} aria-label="Portrait of Mira">
      <defs>
        <linearGradient id="miraCoat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d19355" />
          <stop offset="0.55" stopColor="#b46c36" />
          <stop offset="1" stopColor="#7e472a" />
        </linearGradient>
        <radialGradient id="miraLight" cx="70%" cy="30%" r="80%">
          <stop offset="0" stopColor="#8fd8ce" stopOpacity="0.28" />
          <stop offset="1" stopColor="#081516" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="260" height="400" fill="url(#miraLight)" />
      <circle cx="130" cy="112" r="70" fill="none" stroke="#98c6ba" strokeOpacity="0.12" />
      <path
        d="M92 118c2-32 20-56 41-56 26 0 39 23 38 57-1 31-18 49-39 49-23 0-42-17-40-50Z"
        fill="#c69577"
      />
      <path
        d="M87 106c-6-44 22-66 47-65 34 1 52 24 45 61-8-9-13-12-21-18-8 15-35 23-60 18-2 8-6 11-11 4Z"
        fill="#241916"
      />
      <path d="M112 102c7-4 14-5 21-1M142 101c9-3 15-1 20 3" stroke="#3b2820" strokeWidth="2" fill="none" />
      <path d="M113 110c4-3 9-3 13 0M145 110c4-3 9-3 13 0" stroke="#201715" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="119" cy="114" r="2.1" fill="#1b1412" />
      <circle cx="151" cy="114" r="2.1" fill="#1b1412" />
      <path d="M130 116c-1 8-4 15 2 17" stroke="#9d6e55" strokeWidth="1.4" fill="none" />
      <path d="M118 137c8 5 18 5 26 0" stroke="#8d5c4a" strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M100 84c-13 4-17 26-11 46 4 13 9 19 13 19" stroke="#30201a" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M180 93c11 11 9 39-2 55" stroke="#30201a" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M85 400c6-120 24-174 50-178 28-4 52 62 53 178H85Z" fill="url(#miraCoat)" />
      <path d="M100 400c1-77 10-119 18-142l16 142H100ZM152 252c12 28 20 86 18 148h-35l8-142 9-6Z" fill="#a66032" />
      <path d="M95 237c9 18 16 34 18 53l-13 5-17-48 12-10ZM172 231c9 8 16 18 21 32l-17 8-13-29 9-11Z" fill="#9f6034" />
      <path d="M107 248c10 7 25 9 36 2l-7 31-23-1-6-32Z" fill="#7c3f2c" />
      <path d="M110 244c6 9 25 10 31 0l3 12c-9 8-27 8-36 0l2-12Z" fill="#ecd6b6" />
      <path d="M134 270c7 9 7 23 1 35-5-12-5-25-1-35Z" fill="#b97650" />
      <circle cx="142" cy="300" r="17" fill="#1b2c2e" stroke="#c8a76d" strokeWidth="2" />
      <circle cx="142" cy="300" r="11" fill="none" stroke="#8ed6ca" strokeOpacity="0.7" />
      <circle cx="142" cy="300" r="3.5" fill="#a9e9de" />
      <path d="M117 204c-8 2-13 8-15 16" stroke="#d3ded3" strokeOpacity="0.28" fill="none" />
      <path d="M177 196c11 4 20 12 26 24" stroke="#d3ded3" strokeOpacity="0.2" fill="none" />
      <path d="M94 152c-18 8-28 30-29 55" stroke="#2c1d18" strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M67 195c-10 18-8 44 2 56M61 198c-5 6-6 13-5 20" stroke="#7a422b" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M206 182c6 23-9 31-13 48" stroke="#83462c" strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M60 234c-4 32-2 118 2 166" stroke="#273a3f" strokeWidth="18" strokeLinecap="round" />
      <path d="M195 234c4 37 1 117-3 166" stroke="#273a3f" strokeWidth="18" strokeLinecap="round" />
      <path d="M32 400c1-20 11-31 28-31 18 0 25 12 25 31H32ZM166 400c0-20 7-31 24-31 19 0 27 12 28 31h-52Z" fill="#33251c" />
    </svg>
  );
}

export function formatStat(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
