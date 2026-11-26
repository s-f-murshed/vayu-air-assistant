import React from 'react';
import { Menu, RefreshCw, MapPin } from 'lucide-react';
import { NeighborhoodProfile } from '../types/airQuality';
import { getAqiCategory, getAqiColor } from '../data/neighborhoods';

interface TopBarProps {
  neighborhoods: NeighborhoodProfile[];
  selectedNeighborhoodId: string;
  onSelectNeighborhood: (id: string) => void;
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
          <label htmlFor="neighborhood-select" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
            Select neighborhood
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
