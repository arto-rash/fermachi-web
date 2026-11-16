import React from "react";
import Link from "next/link";
import { CountUp } from "./CountUp";
import { mdiTractor, mdiWeatherWindy } from "@mdi/js";
import * as ion from "./ionicons.g";
import { paintFarmer } from "./placeholder-art";

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`card ${className}`}>{children}</div>;
}

/**
 * The app's icon set: the Ionicons the Flutter app uses (outline in lists and
 * navigation, filled for emphasis), plus Material's gavel for auctions and two
 * Material Design glyphs Ionicons lacks (tractor, wind), exactly as on mobile.
 */
// Material Icons "gavel" (24 viewBox), the auction mark everywhere in the app.
export const GAVEL_PATH =
  "M1 21h12v2H1V21zM5.24 8.07l2.83-2.83 14.14 14.14-2.83 2.83L5.24 8.07zM12.32 1l5.66 5.66-2.83 2.83-5.66-5.66L12.32 1zM3.83 9.48l5.66 5.66-2.83 2.83L1 12.31l2.83-2.83z";
const MD_PATHS = {
  gavel: GAVEL_PATH,
  tractor: mdiTractor,
  wind: mdiWeatherWindy,
} as const;

// name → [outline, filled]
const ION = {
  home: [ion.ionHomeOutline, ion.ionHome],
  leaf: [ion.ionLeafOutline, ion.ionLeaf],
  seedling: [ion.ionLeafOutline, ion.ionLeaf],
  basket: [ion.ionBasketOutline, ion.ionBasket],
  cart: [ion.ionCartOutline, ion.ionCart],
  megaphone: [ion.ionMegaphoneOutline, ion.ionMegaphone],
  tag: [ion.ionPricetagOutline, ion.ionPricetag],
  tags: [ion.ionPricetagsOutline, ion.ionPricetags],
  map: [ion.ionMapOutline, ion.ionMap],
  wrench: [ion.ionConstructOutline, ion.ionConstruct],
  chat: [ion.ionChatbubblesOutline, ion.ionChatbubbles],
  coins: [ion.ionCashOutline, ion.ionCash],
  pin: [ion.ionLocationOutline, ion.ionLocation],
  shield: [ion.ionShieldCheckmarkOutline, ion.ionShieldCheckmark],
  users: [ion.ionPeopleOutline, ion.ionPeople],
  person: [ion.ionPersonOutline, ion.ionPerson],
  profile: [ion.ionPersonCircleOutline, ion.ionPersonCircleOutline],
  card: [ion.ionCardOutline, ion.ionCard],
  eye: [ion.ionEyeOutline, ion.ionEye],
  doc: [ion.ionDocumentTextOutline, ion.ionDocumentText],
  receipt: [ion.ionReceiptOutline, ion.ionReceipt],
  image: [ion.ionImageOutline, ion.ionImage],
  gear: [ion.ionSettingsOutline, ion.ionSettings],
  alert: [ion.ionAlertCircleOutline, ion.ionAlertCircle],
  chart: [ion.ionStatsChartOutline, ion.ionStatsChart],
  plus: [ion.ionAdd, ion.ionAdd],
  addCircle: [ion.ionAddCircleOutline, ion.ionAddCircleOutline],
  help: [ion.ionHelpCircleOutline, ion.ionHelpCircleOutline],
  funnel: [ion.ionFunnelOutline, ion.ionFunnelOutline],
  options: [ion.ionOptionsOutline, ion.ionOptionsOutline],
  cube: [ion.ionCubeOutline, ion.ionCube],
  hourglass: [ion.ionHourglassOutline, ion.ionHourglassOutline],
  checkDone: [ion.ionCheckmarkDoneOutline, ion.ionCheckmarkDone],
  sync: [ion.ionSyncOutline, ion.ionSyncOutline],
  reader: [ion.ionReaderOutline, ion.ionReaderOutline],
  check: [ion.ionCheckmarkOutline, ion.ionCheckmark],
  checkCircle: [ion.ionCheckmarkCircleOutline, ion.ionCheckmarkCircle],
  closeCircle: [ion.ionCloseCircleOutline, ion.ionCloseCircle],
  flag: [ion.ionFlagOutline, ion.ionFlagOutline],
  info: [ion.ionInformationCircleOutline, ion.ionInformationCircleOutline],
  lock: [ion.ionLockClosedOutline, ion.ionLockClosed],
  call: [ion.ionCallOutline, ion.ionCall],
  cash: [ion.ionCashOutline, ion.ionCash],
  swap: [ion.ionSwapHorizontal, ion.ionSwapHorizontal],
  trend: [ion.ionTrendingUpOutline, ion.ionTrendingUpOutline],
  share: [ion.ionShareOutline, ion.ionShareOutline],
  create: [ion.ionCreateOutline, ion.ionCreateOutline],
  trash: [ion.ionTrashOutline, ion.ionTrashOutline],
  water: [ion.ionWaterOutline, ion.ionWater],
  bug: [ion.ionBugOutline, ion.ionBug],
  play: [ion.ionPlayCircleOutline, ion.ionPlayCircle],
  minus: [ion.ionRemove, ion.ionRemove],
  bulb: [ion.ionBulbOutline, ion.ionBulbOutline],
  camera: [ion.ionCameraOutline, ion.ionCamera],
  send: [ion.ionPaperPlane, ion.ionPaperPlane],
  albums: [ion.ionAlbums, ion.ionAlbums],
  radioOn: [ion.ionRadioButtonOn, ion.ionRadioButtonOn],
  radioOff: [ion.ionRadioButtonOff, ion.ionRadioButtonOff],
  chevronCircle: [ion.ionChevronForwardCircle, ion.ionChevronForwardCircle],
  expand: [ion.ionExpandOutline, ion.ionExpandOutline],
  walk: [ion.ionWalkOutline, ion.ionWalkOutline],
  car: [ion.ionCarOutline, ion.ionCar],
  alarm: [ion.ionAlarmOutline, ion.ionAlarmOutline],
  resize: [ion.ionResizeOutline, ion.ionResize],
  phone: [ion.ionPhonePortraitOutline, ion.ionPhonePortraitOutline],
  business: [ion.ionBusinessOutline, ion.ionBusinessOutline],
  dot: [ion.ionEllipseOutline, ion.ionEllipseOutline],
  search: [ion.ionSearchOutline, ion.ionSearch],
  bell: [ion.ionNotificationsOutline, ion.ionNotifications],
  sparkles: [ion.ionSparklesOutline, ion.ionSparkles],
  mic: [ion.ionMicOutline, ion.ionMic],
  news: [ion.ionNewspaperOutline, ion.ionNewspaper],
  ribbon: [ion.ionRibbonOutline, ion.ionRibbon],
  store: [ion.ionStorefrontOutline, ion.ionStorefront],
  calendar: [ion.ionCalendarOutline, ion.ionCalendar],
  time: [ion.ionTimeOutline, ion.ionTime],
  star: [ion.ionStarOutline, ion.ionStar],
  whatsapp: [ion.ionLogoWhatsapp, ion.ionLogoWhatsapp],
  back: [ion.ionArrowBack, ion.ionArrowBack],
  close: [ion.ionCloseOutline, ion.ionClose],
  menu: [ion.ionMenuOutline, ion.ionMenuOutline],
  login: [ion.ionLogInOutline, ion.ionLogInOutline],
  logout: [ion.ionLogOutOutline, ion.ionLogOutOutline],
  register: [ion.ionPersonAddOutline, ion.ionPersonAddOutline],
  grid: [ion.ionGridOutline, ion.ionGrid],
  list: [ion.ionListOutline, ion.ionListOutline],
  sun: [ion.ionSunnyOutline, ion.ionSunny],
  partlySunny: [ion.ionPartlySunnyOutline, ion.ionPartlySunny],
  cloud: [ion.ionCloudyOutline, ion.ionCloudyOutline],
  rain: [ion.ionRainyOutline, ion.ionRainyOutline],
  storm: [ion.ionThunderstormOutline, ion.ionThunderstorm],
  snow: [ion.ionSnowOutline, ion.ionSnowOutline],
  moon: [ion.ionMoonOutline, ion.ionMoonOutline],
  navigate: [ion.ionNavigateOutline, ion.ionNavigate],
  chevronDown: [ion.ionChevronDown, ion.ionChevronDown],
  chevronForward: [ion.ionChevronForward, ion.ionChevronForward],
  contrast: [ion.ionContrastOutline, ion.ionContrastOutline],
} as const;

export type IconName = keyof typeof ION | keyof typeof MD_PATHS;

export function Icon({
  name,
  size = 22,
  filled = false,
  className = "",
}: {
  name: IconName;
  size?: number;
  /** The filled Ionicon (the + sheet, selected tabs) instead of the outline. */
  filled?: boolean;
  /** Ignored; kept so older call sites compile. */
  strokeWidth?: number;
  className?: string;
}) {
  const cls = `inline-block shrink-0 ${className}`;
  if (name in MD_PATHS) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={cls}>
        <path d={MD_PATHS[name as keyof typeof MD_PATHS]} />
      </svg>
    );
  }
  const [outline, solid] = ION[name as keyof typeof ION];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="currentColor"
      aria-hidden
      className={cls}
      dangerouslySetInnerHTML={{ __html: filled ? solid : outline }}
    />
  );
}

/** Chevron for back/forward affordances. Inherits color via currentColor. */
export function Chevron({
  dir = "right",
  size = 16,
  className = "",
}: {
  dir?: "left" | "right" | "up" | "down";
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
    >
      <path
        d={
          {
            left: "m15 18-6-6 6-6",
            right: "m9 18 6-6-6-6",
            up: "m6 15 6-6 6 6",
            down: "m6 9 6 6 6-6",
          }[dir]
        }
      />
    </svg>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-5 border-b border-[var(--border)]">
      <div>
        <h3 className="font-semibold text-base leading-tight">{title}</h3>
        {subtitle && (
          <p className="text-xs text-[var(--muted)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

type BadgeTone = "green" | "amber" | "red" | "blue" | "gray";

export function Badge({
  tone = "gray",
  children,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export { StatusBadge } from "./StatusBadge";

export function Avatar({
  name,
  size = 32,
  src,
}: {
  name: string;
  /** Ignored; the drawn figure picks its own colours. Kept so older call sites compile. */
  color?: string;
  size?: number;
  /** Profile photo URL; falls back to a drawn figure when absent. */
  src?: string | null;
}) {
  if (src) {
    return (
      // Plain <img> on purpose – avoids next/image remote-host config.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  // Initials fall apart on company names ('"Toxumçuluq və tingçilik" MMC'
  // read '"V'), so a photoless person gets a drawn farmer instead, in one of a
  // few colour schemes picked by name so a list of them isn't all alike. The
  // same drawing is in the app (mobile/lib/widgets/placeholder_art.dart).
  return (
    <div
      className="shrink-0 overflow-hidden rounded-full"
      style={{ width: size, height: size }}
      role="img"
      aria-label={name}
    >
      <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: paintFarmer(name) }} />
    </div>
  );
}

export function Stat({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  delta?: { value: string; positive?: boolean };
  hint?: string;
}) {
  return (
    // h-full + flex so a row of stats is the same height whether or not each
    // one has a hint under it. Without this the two cards carrying a hint stood
    // taller than their neighbours and the row looked broken.
    <Card className="p-5 card-hover h-full flex flex-col">
      <div className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="stat-num text-[30px] leading-none font-bold">
          {typeof value === "number" ? <CountUp value={value} /> : value}
        </div>
        {delta && (
          <span
            className={`text-xs font-medium ${
              delta.positive ? "text-[var(--primary)]" : "text-[var(--danger)]"
            }`}
          >
            {delta.positive ? "▲" : "▼"} {delta.value}
          </span>
        )}
      </div>
      {/* Reserve the hint line even when empty, so the numbers sit on one
          baseline across the row. */}
      <div className="text-xs text-[var(--muted)] mt-1 min-h-4">{hint ?? ""}</div>
    </Card>
  );
}

export function Field({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-xs text-[var(--muted)] uppercase tracking-wide">
        {label}
      </div>
      <div className="text-sm font-medium mt-0.5">{value}</div>
    </div>
  );
}

/**
 * The app's EmptyState: the icon in a 64px soft-green disc, a bold title, a
 * short muted line and optionally the one thing to do next.
 */
export function Empty({
  title,
  hint,
  icon = "leaf",
  action,
}: {
  /** Optional: on pages whose header already says the list is empty, the card
   *  shouldn't repeat it, so it carries the hint and the action alone. */
  title?: string;
  hint?: string;
  icon?: IconName;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
        <Icon name={icon} size={28} />
      </span>
      {title && <div className="text-base font-bold">{title}</div>}
      {hint && <div className="mt-1 max-w-[280px] text-sm text-[var(--muted)]">{hint}</div>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** The app's filter pill (chips.dart): outlined, solid green when active. */
export function pillClass(active: boolean, small = false) {
  return `shrink-0 inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors ${
    small ? "h-7 px-3 text-xs" : "h-9 px-4 text-sm"
  } ${
    active
      ? "bg-[var(--primary)] border-[var(--primary)] text-[var(--primary-foreground)]"
      : "bg-[var(--card)] border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--border-soft)]"
  }`;
}

/**
 * The app's SegmentedPills: a soft track with the chosen option lifted onto a
 * card-coloured pill. Options are links (server pages) or buttons (client).
 */
export function SegmentedPills<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: { value: T; label: string; icon?: IconName; href?: string }[];
  value: T;
  onChange?: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={`flex rounded-full bg-[var(--border-soft)] p-1 ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        const cls = `flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-1 py-[9px] text-sm font-bold transition-colors ${
          on ? "bg-[var(--card)] text-[var(--primary)] shadow-[var(--shadow-card)]" : "text-[var(--muted)]"
        }`;
        const inner = (
          <>
            {o.icon && <Icon name={o.icon} size={15} />}
            <span className="truncate">{o.label}</span>
          </>
        );
        return o.href ? (
          <a key={o.value} href={o.href} role="tab" aria-selected={on} className={cls}>
            {inner}
          </a>
        ) : (
          <button key={o.value} type="button" role="tab" aria-selected={on} onClick={() => onChange?.(o.value)} className={cls}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A round 44px icon button. The icon colour always comes from the tone (an
 * olive button gets a light icon), never from the parent. `label` is required:
 * it is the button's accessible name.
 */
export function IconButton({
  icon,
  label,
  tone = "outline",
  href,
  onClick,
  size = 20,
  filled = false,
  className = "",
  children,
  type = "button",
  disabled,
}: {
  icon: IconName;
  label: string;
  tone?: "outline" | "plain" | "primary" | "accent" | "glass";
  href?: string;
  onClick?: () => void;
  size?: number;
  filled?: boolean;
  className?: string;
  /** Extra overlay (a count badge, an unread dot). */
  children?: React.ReactNode;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const cls = `icon-btn icon-btn-${tone} relative ${className}`;
  const inner = (
    <>
      <Icon name={icon} size={size} filled={filled} />
      {children}
    </>
  );
  return href ? (
    <Link href={href} aria-label={label} title={label} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type={type} aria-label={label} title={label} onClick={onClick} disabled={disabled} className={cls}>
      {inner}
    </button>
  );
}

/** A small status label: ok (leaf), warn (rust), accent (wheat), neutral, glass (on photos). */
export function Tag({
  tone = "neutral",
  icon,
  children,
  className = "",
}: {
  tone?: "ok" | "warn" | "accent" | "neutral" | "glass";
  icon?: IconName;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`tag tag-${tone} ${className}`}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

/** The app's SectionHeader: a card's title row, with an optional action. */
export function SectionHeader({ title, action }: { title: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <h3 className="min-w-0 flex-1 text-[15px] font-bold">{title}</h3>
      {action}
    </div>
  );
}

/** The app's InfoRow: muted icon and label on the left, the value on the right. */
export function InfoRow({ icon, label, value }: { icon: IconName; label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 py-[7px] text-[13px]">
      <Icon name={icon} size={16} className="text-[var(--muted)]" />
      <span className="shrink-0 text-[var(--muted)]">{label}</span>
      <span className="min-w-0 flex-1 text-right font-semibold">{value}</span>
    </div>
  );
}

/** The app's Stars: five stars, the average, and the count in muted text. */
export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center">
      <span className="inline-flex items-center gap-1 text-[var(--star)]">
        {[1, 2, 3, 4, 5].map((i) => (
          <Icon key={i} name="star" filled={i <= full} size={size} />
        ))}
      </span>
      {value > 0 && <span className="ml-1.5 text-[13px] font-semibold">{value.toFixed(1)}</span>}
      {count != null && count > 0 && <span className="ml-1 text-[13px] text-[var(--muted)]">({count})</span>}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "primary",
}: {
  value: number;
  tone?: "primary" | "accent" | "danger";
}) {
  const colors = {
    primary: "var(--primary)",
    accent: "var(--accent)",
    danger: "var(--danger)",
  };
  return (
    <div
      className="h-1.5 w-full rounded-full overflow-hidden"
      style={{ background: "var(--border)" }}
    >
      <div
        className="h-full rounded-full"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          background: colors[tone],
          transition: "width 200ms ease",
        }}
      />
    </div>
  );
}
