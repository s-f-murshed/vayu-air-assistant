import React, { useEffect, useRef, useState } from 'react';
import { Menu, RefreshCw, MapPin, Search } from 'lucide-react';
import { NeighborhoodProfile } from '../types/airQuality';
import { getAqiCategory, getAqiColor } from '../data/neighborhoods';
import { GeocodingResult, searchLocations } from '../utils/airQualityApi';

interface TopBarProps {
  neighborhoods: NeighborhoodProfile[];
  selectedNeighborhoodId: string;
  onSelectNeighborhood: (id: string) => void;
  onAddLocation: (loc: GeocodingResult) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  lastUpdated: string;
  onOpenMenu: () => void;
  onOpenAssistant: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhood,
  onAddLocation,
  onRefresh,
  isRefreshing,
  lastUpdated,
  onOpenMenu,
  onOpenAssistant,
}) => {
  const active =
    neighborhoods.find((n) => n.id === selectedNeighborhoodId) || neighborhoods[0];
  const aqiColor = getAqiColor(active.currentAqi);
  const category = getAqiCategory(active.currentAqi);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [searchOpen]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setIsSearching(true);
    setSearchMessage('');
    const found = await searchLocations(query);
    setResults(found);
    if (found.length === 0) {
      setSearchMessage('No matching city found');
    }
    setIsSearching(false);
  };

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} strokeWidth={1.5} />
        </button>

        {/* Signature live AQI dot — breathes with current reading, color-coded to category */}
        <div
          className="aqi-status-pill"
          title={`Live AQI ${active.currentAqi} (${category}) at ${active.stationName}`}
        >
          <span
            className="aqi-live-dot"
            style={{ backgroundColor: aqiColor }}
            aria-hidden="true"
          />
          <span className="mono" style={{ fontWeight: 600 }}>
            AQI {active.currentAqi}
          </span>
          <span style={{ color: 'var(--text-secondary)' }}>{category}</span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <MapPin
            size={18}
            strokeWidth={1.5}
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <label
            htmlFor="neighborhood-select"
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clip: 'rect(0,0,0,0)',
            }}
          >
            Select location
          </label>
          <select
            id="neighborhood-select"
            className="control-select"
            value={selectedNeighborhoodId}
            onChange={(e) => onSelectNeighborhood(e.target.value)}
          >
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}, {n.city}
              </option>
            ))}
          </select>

          <div className="location-search-wrap" ref={searchWrapRef}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen}
            >
              <Search size={18} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} />
              <span>Search city</span>
            </button>

            {searchOpen && (
              <div className="location-popover" role="dialog" aria-label="Search any city">
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="text-input"
                    style={{ height: 36 }}
                    placeholder="City or neighborhood"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSearching || query.trim().length < 2}
                  >
                    <span>{isSearching ? 'Finding' : 'Find'}</span>
                  </button>
                </form>

                {searchMessage && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                    {searchMessage}
                  </p>
                )}

                {results.length > 0 && (
                  <div className="prompt-chip-list" style={{ marginTop: 8 }}>
                    {results.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        className="prompt-chip"
                        onClick={() => {
                          onAddLocation(res);
                          setSearchOpen(false);
                          setQuery('');
                          setResults([]);
                        }}
                      >
                        {res.name}
                        {res.admin1 ? `, ${res.admin1}` : ''}
                        {res.country ? ` · ${res.country}` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="top-bar-right">
        <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Updated {lastUpdated}
        </span>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onRefresh}
        >
          <RefreshCw
            size={18}
            strokeWidth={1.5}
            className={isRefreshing ? 'refresh-icon-spin' : ''}
            style={{ color: 'var(--text-secondary)' }}
          />
          <span>Refresh</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onOpenAssistant}
        >
          <span>Ask Assistant</span>
        </button>
      </div>
    </header>
  );
};
