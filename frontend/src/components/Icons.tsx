import type { SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number;
}

function base({ size = 18, className, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false as const,
    className,
    ...rest,
  };
}

export const SearchIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.2-3.2" />
  </svg>
);

export const MapPinIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

export const NavigationIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3.5 11.2 20.5 4l-7.2 17-2.3-7.5-7.5-2.3Z" />
  </svg>
);

export const RefreshIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 11a8 8 0 0 0-14.6-4.4L4 8" />
    <path d="M4 4v4h4" />
    <path d="M4 13a8 8 0 0 0 14.6 4.4L20 16" />
    <path d="M20 20v-4h-4" />
  </svg>
);

export const ThermometerIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z" />
    <path d="M12 9v7" />
  </svg>
);

export const WindIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 8h10.5a2.5 2.5 0 1 0-2.4-3.2" />
    <path d="M3 12h15a2.5 2.5 0 1 1-2.4 3.2" />
    <path d="M3 16h7.5a2.5 2.5 0 1 1-2.4 3.2" />
  </svg>
);

export const DropletIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 3.5c3.2 4 6 7.2 6 10.6a6 6 0 0 1-12 0c0-3.4 2.8-6.6 6-10.6Z" />
    <path d="M9.5 14.2a2.6 2.6 0 0 0 2.5 2.3" />
  </svg>
);

export const UmbrellaIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 12a9 9 0 0 1 18 0Z" />
    <path d="M12 12v6.5a2 2 0 0 0 4 0" />
    <path d="M12 3v1.2" />
  </svg>
);

export const SnowflakeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8" />
    <path d="m9.2 3.6 2.8 2 2.8-2M9.2 20.4l2.8-2 2.8 2M4.2 10.6l.6-3.4 3.3-1M19.8 13.4l-.6 3.4-3.3 1M4.2 13.4l.6 3.4 3.3 1M19.8 10.6l-.6-3.4-3.3-1" />
  </svg>
);

export const EyeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const GaugeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.2 17a9 9 0 1 1 15.6 0" />
    <path d="m12 14 4-4.5" />
    <circle cx="12" cy="14.5" r="1.4" />
  </svg>
);

export const CompassIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
  </svg>
);

export const ShieldIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 3 4.5 6v5.4c0 4.4 3 8.2 7.5 9.6 4.5-1.4 7.5-5.2 7.5-9.6V6L12 3Z" />
    <path d="m8.8 12.2 2.2 2.2 4.3-4.6" />
  </svg>
);

export const CheckIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.4 4.4L19 7.3" />
  </svg>
);

export const XIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const MicIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
    <path d="M12 18v3M8.5 21h7" />
  </svg>
);

export const MicOffIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 9v2a3 3 0 0 0 5.1 2.1M15 10.5V6a3 3 0 0 0-5.7-1.3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 10.3 5.3M18.5 11.5a6.5 6.5 0 0 1-.8 3.1" />
    <path d="M12 18v3M8.5 21h7M4 4l16 16" />
  </svg>
);

export const SendIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20.5 3.5 10 14" />
    <path d="M20.5 3.5 14 20.5l-4-6.5-6.5-4 17-6.5Z" />
  </svg>
);

export const VolumeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4v-5Z" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
  </svg>
);

export const ChevronDownIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const InfoIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.6v.2" />
  </svg>
);

export const SparklesIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 3.5 13.8 9l5.5 1.8-5.5 1.8L12 18l-1.8-5.4L4.7 10.8 10.2 9 12 3.5Z" />
    <path d="M19 16.5v3M17.5 18h3M5 4v2.4M3.8 5.2h2.4" />
  </svg>
);

export const GlobeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z" />
  </svg>
);

export const AlertIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 4 2.8 19.2h18.4L12 4Z" />
    <path d="M12 10v4.2M12 17v.2" />
  </svg>
);

export const HeartIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20Z" />
  </svg>
);

export const ActivityIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 12h4l2.2-6 4.2 12 2.2-6H21" />
  </svg>
);

export const ClockIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5.2l3.3 2" />
  </svg>
);

export const BookOpenIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 5.5c2.6-.8 5.3-.6 8 1 2.7-1.6 5.4-1.8 8-1V19c-2.6-.8-5.3-.6-8 1-2.7-1.6-5.4-1.8-8-1V5.5Z" />
    <path d="M12 6.5V20" />
  </svg>
);

export const LayersIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3.5 12.5 8.5 4.8 8.5-4.8M3.5 16.6 12 21.4l8.5-4.8" />
  </svg>
);

export const CopyIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2.2" />
    <path d="M15.5 8.5V6.2A2.2 2.2 0 0 0 13.3 4H6.2A2.2 2.2 0 0 0 4 6.2v7.1a2.2 2.2 0 0 0 2.2 2.2h2.3" />
  </svg>
);

export const StopIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
  </svg>
);

export const TrashIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2h9.4L17.5 7" />
    <path d="M10 11v4.5M14 11v4.5" />
  </svg>
);

export const LanguageIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 6h9M8.5 4v2c0 3.6-2 6.6-4.5 8M5.5 9.5c1.2 2 3 3.6 5.2 4.6" />
    <path d="m12.5 20 3.8-9.5L20 20M13.8 17h5" />
  </svg>
);

export const ArrowRightIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 12h15M13.5 6l6 6-6 6" />
  </svg>
);

export const SunIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
  </svg>
);

export const MoonIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2Z" />
  </svg>
);

export const SunriseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 18h18M6.5 14.5a5.5 5.5 0 0 1 11 0M12 4v4M5.2 8.2l1.6 1.6M18.8 8.2l-1.6 1.6M2.5 21h19" />
  </svg>
);

export const SunsetIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 18h18M6.5 15a5.5 5.5 0 0 1 11 0M12 3.5v4M5.2 8.2l1.6 1.6M18.8 8.2l-1.6 1.6M2.5 21h19" />
  </svg>
);

export const ExternalLinkIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M13.5 5H19v5.5M19 5l-8 8" />
    <path d="M18 14.5v3.2A1.8 1.8 0 0 1 16.2 19.5H6.3a1.8 1.8 0 0 1-1.8-1.8V7.8A1.8 1.8 0 0 1 6.3 6h3.2" />
  </svg>
);

export const CalendarIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    <path d="M8 13.5h2M14 13.5h2M8 17h2M14 17h2" />
  </svg>
);

export const ListIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 6.5h11M9 12h11M9 17.5h11" />
    <path d="m3.5 6.5 1.2 1.2L7 5.3M3.5 12l1.2 1.2L7 10.8M3.5 17.5l1.2 1.2L7 16.3" />
  </svg>
);

export const ShieldCheckIcon = ShieldIcon;

/** WinterSafe brand mark: a snowflake nested inside an icy shield. */
export function BrandMark({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="ws-brand-a" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7dd3fc" />
          <stop offset="0.55" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#818cf8" />
        </linearGradient>
        <linearGradient id="ws-brand-b" x1="14" y1="12" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f0f9ff" />
          <stop offset="1" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5 8 9.2v12.1c0 10.2 6.6 19 16 22.3 9.4-3.3 16-12.1 16-22.3V9.2L24 3.5Z"
        fill="url(#ws-brand-a)"
        fillOpacity="0.2"
        stroke="url(#ws-brand-a)"
        strokeWidth="2.2"
      />
      <g stroke="url(#ws-brand-b)" strokeWidth="2.1" strokeLinecap="round">
        <path d="M24 13v20M15.4 18l17.2 10M32.6 18 15.4 28" />
        <path d="m20.5 14.5 3.5 1.9 3.5-1.9M20.5 31.5l3.5-1.9 3.5 1.9M15.6 22.5l.9-3.2 3-1M32.4 23.5l-.9 3.2-3 1" />
      </g>
      <circle cx="24" cy="23" r="2.4" fill="#f0f9ff" />
    </svg>
  );
}
