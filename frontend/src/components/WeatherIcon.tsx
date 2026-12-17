import type { ReactNode } from 'react';
import { describeWeatherCode, type WeatherCategory } from '../lib/weather';

interface WeatherIconProps {
  code?: number | null;
  isNight?: boolean;
  size?: number;
  className?: string;
  title?: string;
}

/** Hand-drawn animated SVG weather glyphs for every WMO category. */
export function WeatherIcon({ code, isNight = false, size = 48, className = '', title }: WeatherIconProps) {
  const { category } = describeWeatherCode(code);
  const uid = `wi-${category}-${code ?? 'x'}-${isNight ? 'n' : 'd'}`;
  const sun = isNight ? '#c7d2fe' : '#fbbf24';
  const sunCore = isNight ? '#e0e7ff' : '#fde68a';
  const cloudA = '#e0f2fe';
  const cloudB = '#93c5fd';
  const rain = '#38bdf8';
  const snow = '#e0f2fe';
  const bolt = '#fbbf24';

  const Cloud = ({ x = 0, y = 0, scale = 1, opacity = 1, fill = uid } : { x?: number; y?: number; scale?: number; opacity?: number; fill?: string }) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
      <path
        d="M17 40h22a8 8 0 0 0 1.7-15.8A12.5 12.5 0 0 0 16.9 20 10 10 0 0 0 17 40Z"
        fill={`url(#${fill})`}
        stroke="rgba(15, 40, 80, 0.22)"
        strokeWidth="1.2"
      />
    </g>
  );

  const Moon = () => (
    <path d="M38 12a14 14 0 0 1-18.6 18.6A15 15 0 1 1 38 12Z" fill="#c7d2fe" stroke="rgba(30, 41, 90, 0.25)" strokeWidth="1.2" />
  );

  const Sun = () => (
    <g className="wi-sun">
      <g stroke={sun} strokeWidth="3" strokeLinecap="round">
        <path d="M25 4v5M25 39v5M7 24h5M38 24h5M12.3 11.3l3.5 3.5M34.2 33.2l3.5 3.5M37.7 11.3l-3.5 3.5M15.8 33.2l-3.5 3.5" />
      </g>
      <circle cx="25" cy="24" r="10" fill={sun} />
      <circle cx="25" cy="24" r="7" fill={sunCore} opacity="0.85" />
    </g>
  );

  let body: ReactNode = null;
  switch (category) {
    case 'clear':
      body = isNight ? <Moon /> : <Sun />;
      break;
    case 'partly':
      body = (
        <>
          {isNight ? <g transform="translate(-3 0) scale(0.8)"><Moon /></g> : <g transform="translate(-4 -3) scale(0.8)"><Sun /></g>}
          <Cloud x={4} y={10} scale={0.82} />
        </>
      );
      break;
    case 'cloudy':
      body = (
        <>
          <Cloud x={-5} y={2} scale={0.72} opacity={0.65} />
          <Cloud x={3} y={8} scale={0.9} />
        </>
      );
      break;
    case 'fog':
      body = (
        <>
          <Cloud x={2} y={2} scale={0.86} opacity={0.9} />
          <g stroke="#bae6fd" strokeWidth="2.6" strokeLinecap="round" className="wi-fog">
            <path d="M12 36h24M9 42h30M15 47h20" />
          </g>
        </>
      );
      break;
    case 'drizzle':
      body = (
        <>
          <Cloud x={2} y={0} scale={0.9} />
          <g fill={rain} className="wi-rain">
            <circle cx="17" cy="41" r="2" />
            <circle cx="26" cy="43" r="2" />
            <circle cx="35" cy="41" r="2" />
            <circle cx="21" cy="47" r="1.7" />
            <circle cx="31" cy="47" r="1.7" />
          </g>
        </>
      );
      break;
    case 'rain':
    case 'showers':
    case 'freezing':
      body = (
        <>
          <Cloud x={2} y={-1} scale={0.9} />
          <g stroke={rain} strokeWidth="3" strokeLinecap="round" className="wi-rain">
            <path d="m16 39-3 8M26 39l-3 8M36 39l-3 8M21 44l-2 6M31 44l-2 6" />
          </g>
        </>
      );
      break;
    case 'snow':
      body = (
        <>
          <Cloud x={2} y={-1} scale={0.9} />
          <g fill={snow} className="wi-snow">
            <circle cx="15" cy="42" r="2.4" />
            <circle cx="25" cy="45" r="2.6" />
            <circle cx="35" cy="42" r="2.4" />
            <circle cx="20" cy="49" r="2" />
            <circle cx="31" cy="49" r="2" />
          </g>
        </>
      );
      break;
    case 'thunder':
    case 'hail':
      body = (
        <>
          <Cloud x={2} y={-2} scale={0.9} />
          <path d="m27 32-7 11h6l-2 8 8-12h-6l3-7Z" fill={bolt} stroke="rgba(120, 53, 15, 0.35)" strokeWidth="1" className="wi-bolt" />
          {category === 'hail' ? (
            <g fill="#e0f2fe" className="wi-snow">
              <circle cx="16" cy="44" r="2" />
              <circle cx="36" cy="45" r="2" />
            </g>
          ) : (
            <g stroke={rain} strokeWidth="2.6" strokeLinecap="round" className="wi-rain">
              <path d="m14 40-2 6M38 40l-2 6" />
            </g>
          )}
        </>
      );
      break;
    default:
      body = <Cloud x={2} y={4} />;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 50 54"
      fill="none"
      className={`weather-icon ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title ?? undefined}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={uid} x1="10" y1="12" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor={cloudA} />
          <stop offset="1" stopColor={cloudB} />
        </linearGradient>
      </defs>
      {body}
    </svg>
  );
}

export function categoryForCode(code: number | null | undefined): WeatherCategory {
  return describeWeatherCode(code).category;
}
