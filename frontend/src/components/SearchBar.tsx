import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { geocodeCity, locationFromGeocode, reverseGeocode } from '../lib/api';
import type { GeocodingResult, LocationInfo } from '../types';
import { NavigationIcon, SearchIcon, XIcon } from './Icons';

interface SearchBarProps {
  onSelect: (location: LocationInfo) => void;
  onLocatingChange?: (locating: boolean) => void;
  compact?: boolean;
  autoFocus?: boolean;
  initialQuery?: string;
  /** Optional current location so the dropdown can show a "current" marker. */
  currentLocation?: LocationInfo;
}

function geolocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === 1) return 'Location access was denied. Search for a city instead.';
  if (error.code === 2) return "Your location couldn't be determined right now. Search for a city instead.";
  if (error.code === 3) return 'Location lookup timed out. Search for a city instead.';
  return 'Location is unavailable in this browser. Search for a city instead.';
}

function describeResult(result: GeocodingResult): { title: string; subtitle: string } {
  const parts = [result.admin1, result.country].filter((part): part is string => Boolean(part && part.trim()));
  return { title: result.name, subtitle: parts.join(' · ') || 'Coordinates available' };
}

/**
 * Accessible city search combobox backed by Open-Meteo geocoding.
 * Suggestions are fetched with debounce + cancellation; nothing is bundled or faked.
 */
export function SearchBar({ onSelect, onLocatingChange, compact = false, autoFocus = false, initialQuery = '', currentLocation }: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [message, setMessage] = useState<string | null>(null);
  const [resultsFor, setResultsFor] = useState('');
  const [locating, setLocating] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const skipNextLookupRef = useRef(false);
  const listboxId = useId();
  const inputId = useId();

  // Fetch suggestions as the user types.
  useEffect(() => {
    const trimmed = query.trim();
    if (skipNextLookupRef.current) {
      skipNextLookupRef.current = false;
      return undefined;
    }
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setMessage(null);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await geocodeCity(trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setSuggestions(results);
        setResultsFor(trimmed);
        setActiveIndex(results.length > 0 ? 0 : -1);
        setOpen(true);
        setMessage(results.length === 0 ? `No places found for “${trimmed}”. Try another spelling.` : null);
        setLoading(false);
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoading(false);
        setSuggestions([]);
        setResultsFor('');
        setOpen(true);
        setMessage(error instanceof Error ? error.message : 'City search is unavailable right now.');
      }
    }, 320);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Close the dropdown on outside interaction.
  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    return () => document.removeEventListener('pointerdown', handlePointer);
  }, [open]);

  const choose = useCallback(
    (location: LocationInfo) => {
      skipNextLookupRef.current = true;
      setQuery(location.name);
      setSuggestions([]);
      setResultsFor('');
      setOpen(false);
      setActiveIndex(-1);
      setMessage(null);
      onSelect(location);
    },
    [onSelect],
  );

  const chooseResult = (result: GeocodingResult) => choose(locationFromGeocode(result));

  const runSearch = useCallback(async () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setMessage('Type at least two characters of a city name.');
      inputRef.current?.focus();
      return;
    }
    if (suggestions.length > 0 && resultsFor === trimmed) {
      chooseResult(activeIndex >= 0 ? suggestions[activeIndex] : suggestions[0]);
      return;
    }
    setSearching(true);
    setMessage(null);
    try {
      const results = await geocodeCity(trimmed);
      if (results.length === 0) {
        setMessage(`No places found for “${trimmed}”. Try another spelling.`);
        setSuggestions([]);
        setResultsFor('');
        setOpen(true);
        return;
      }
      if (results.length === 1) {
        chooseResult(results[0]);
      } else {
        setSuggestions(results);
        setResultsFor(trimmed);
        setActiveIndex(0);
        setOpen(true);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'City search is unavailable right now.');
      setOpen(true);
    } finally {
      setSearching(false);
    }
  }, [activeIndex, chooseResult, query, resultsFor, suggestions]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runSearch();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (suggestions.length === 0 && !open && query.trim().length >= 2) setOpen(true);
      setActiveIndex((index) => (suggestions.length === 0 ? -1 : (index + 1) % suggestions.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (suggestions.length === 0 ? -1 : (index - 1 + suggestions.length) % suggestions.length));
    } else if (event.key === 'Enter') {
      if (open && suggestions.length > 0 && resultsFor === query.trim() && activeIndex >= 0) {
        event.preventDefault();
        chooseResult(suggestions[activeIndex]);
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleUseMyLocation = () => {
    setMessage(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setMessage('Location is unavailable in this browser. Search for a city instead.');
      return;
    }
    setLocating(true);
    onLocatingChange?.(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const location = await reverseGeocode(position.coords.latitude, position.coords.longitude);
          choose(location);
        } catch {
          choose({
            name: 'Your location',
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        } finally {
          setLocating(false);
          onLocatingChange?.(false);
        }
      },
      (error) => {
        setMessage(geolocationErrorMessage(error));
        setLocating(false);
        onLocatingChange?.(false);
        setOpen(true);
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 },
    );
  };

  const busy = loading || searching || locating;
  const activeOptionId = activeIndex >= 0 && suggestions[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined;
  const showDropdown = open && (suggestions.length > 0 || message !== null || loading || locating);

  return (
    <div ref={rootRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" className={`input-shell flex items-center gap-2 ${compact ? 'py-1.5 pl-3.5 pr-1.5' : 'py-2 pl-4 pr-2'}`}>
        <SearchIcon size={compact ? 17 : 20} className="shrink-0 text-soft" />
        <label htmlFor={inputId} className="sr-only">
          Search for a city
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          aria-label="Search for a city"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setMessage(null);
            if (event.target.value.trim().length >= 2) setOpen(true);
          }}
          onFocus={() => {
            if (suggestions.length > 0 || message) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={currentLocation ? `Search a city — now showing ${currentLocation.name}` : 'Search any city — e.g. London, Bengaluru, Reykjavik'}
          className={`min-w-0 flex-1 bg-transparent text-[15px] text-[color:var(--text)] outline-none placeholder:text-[color:var(--text-soft)] ${compact ? 'py-1.5' : 'py-2'}`}
        />
        {query.trim().length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              setResultsFor('');
              setMessage(null);
              setOpen(false);
              inputRef.current?.focus();
            }}
            className="rounded-full p-1.5 text-soft transition hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--text)]"
            aria-label="Clear search"
          >
            <XIcon size={15} />
          </button>
        )}
        <button
          type="submit"
          className={`btn btn-primary ${compact ? '!rounded-xl !px-3 !py-2' : '!rounded-xl !px-4 !py-2.5'}`}
          disabled={busy}
          aria-label="Search city"
        >
          {busy ? (
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
          ) : (
            <SearchIcon size={17} />
          )}
          <span className={compact ? 'hidden sm:inline' : ''}>{locating ? 'Locating…' : searching || loading ? 'Searching…' : 'Search'}</span>
        </button>
      </form>

      {showDropdown && (
        <div className="glass-strong absolute left-0 right-0 top-[calc(100%+0.5rem)] z-40 overflow-hidden rounded-2xl p-1.5">
          {loading && suggestions.length === 0 && (
            <div className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted" role="status">
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              Looking up places…
            </div>
          )}
          {suggestions.length > 0 && (
            <ul id={listboxId} role="listbox" aria-label="City suggestions" className="max-h-72 overflow-y-auto">
              {suggestions.map((result, index) => {
                const { title, subtitle } = describeResult(result);
                const active = index === activeIndex;
                return (
                  <li key={`${result.id ?? result.name}-${index}`} role="presentation">
                    <button
                      type="button"
                      id={`${listboxId}-opt-${index}`}
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => chooseResult(result)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active ? 'bg-[color:var(--surface-hover)]' : 'hover:bg-[color:var(--surface-soft)]'
                      }`}
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-400/15 text-sky-300">
                        <SearchIcon size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[color:var(--text)]">{title}</span>
                        <span className="block truncate text-xs text-muted">{subtitle}</span>
                      </span>
                      {typeof result.population === 'number' && result.population > 0 && (
                        <span className="hidden shrink-0 font-mono text-[10px] text-soft sm:block">
                          {result.population >= 1_000_000 ? `${(result.population / 1_000_000).toFixed(1)}M` : `${Math.round(result.population / 1000)}k`} people
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {!loading && suggestions.length === 0 && message && (
            <p className="px-3 py-2.5 text-sm text-muted" role="status">
              {message}
            </p>
          )}
          {(suggestions.length > 0 || message) && (
            <div className="mt-1 border-t border-[color:var(--border)] px-1 pt-1">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-muted transition hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--text)]"
              >
                <NavigationIcon size={15} className="text-sky-300" />
                {locating ? 'Finding your location…' : 'Use my current location'}
              </button>
            </div>
          )}
        </div>
      )}

      {!compact && !showDropdown && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-soft">
          <span className="hidden sm:inline">Try:</span>
          <button type="button" onClick={handleUseMyLocation} disabled={locating} className="inline-flex items-center gap-1 font-semibold text-sky-300 transition hover:text-sky-200 disabled:opacity-60">
            <NavigationIcon size={12} />
            {locating ? 'Locating…' : 'Use my location'}
          </button>
          {(message || (open && suggestions.length === 0 && !loading && query.trim().length >= 2)) && (
            <span role="status" className="text-rose-300">
              {message}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
