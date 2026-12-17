import { SAMPLE_CITIES, type SampleCity } from '../lib/samples';
import { haversineKm } from '../lib/format';
import type { LocationInfo } from '../types';
import { MapPinIcon } from './Icons';

interface CityChipsProps {
  current: LocationInfo;
  onSelect: (location: LocationInfo) => void;
  variant?: 'row' | 'grid';
}

function cityIsActive(city: SampleCity, current: LocationInfo): boolean {
  if (city.name.toLowerCase() === current.name.toLowerCase()) return true;
  return haversineKm(city.latitude, city.longitude, current.latitude, current.longitude) < 25;
}

export function sampleCityToLocation(city: SampleCity): LocationInfo {
  return {
    name: city.name,
    latitude: city.latitude,
    longitude: city.longitude,
    country: city.country,
    admin1: city.admin1,
    timezone: city.timezone,
  };
}

export function CityChips({ current, onSelect, variant = 'row' }: CityChipsProps) {
  if (variant === 'grid') {
    return (
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {SAMPLE_CITIES.map((city) => {
          const active = cityIsActive(city, current);
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => onSelect(sampleCityToLocation(city))}
              aria-pressed={active}
              className={`group rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-sky-400/50 bg-sky-400/12'
                  : 'border-[color:var(--border)] bg-[color:var(--surface-soft)] hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-hover)]'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-[color:var(--text)]">{city.name}</span>
                <MapPinIcon size={14} className={active ? 'text-sky-300' : 'text-soft group-hover:text-sky-300'} />
              </span>
              <span className="mt-0.5 block text-[11px] text-soft">{city.country}</span>
              <span className="mt-1.5 block text-xs leading-snug text-muted">{city.tag}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Popular cities">
      <span className="mr-1 text-xs font-semibold uppercase tracking-[0.12em] text-soft">Popular</span>
      {SAMPLE_CITIES.map((city) => {
        const active = cityIsActive(city, current);
        return (
          <button
            key={city.id}
            type="button"
            onClick={() => onSelect(sampleCityToLocation(city))}
            aria-pressed={active}
            className="chip"
          >
            <MapPinIcon size={12} />
            {city.name}
          </button>
        );
      })}
    </div>
  );
}
