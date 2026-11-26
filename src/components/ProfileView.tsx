import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { HouseholdProfile, NeighborhoodProfile } from '../types/airQuality';
import { GeocodingResult, searchLocations } from '../utils/airQualityApi';

interface ProfileViewProps {
  household: HouseholdProfile;
  neighborhoods: NeighborhoodProfile[];
  selectedNeighborhoodId: string;
  onSelectNeighborhood: (id: string) => void;
  onAddLocation: (loc: GeocodingResult) => void;
  onUpdateHousehold: (patch: Partial<HouseholdProfile>) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  household,
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhood,
  onAddLocation,
  onUpdateHousehold,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearchCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cityQuery.trim().length < 2) return;
    setIsSearching(true);
    const results = await searchLocations(cityQuery);
    setSearchResults(results);
    setIsSearching(false);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="display-title">Household & Location</h1>
          <p className="page-subtitle">
            Personalize recommendations to your apartment setup, family sensitivities, and
            live city monitoring station
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="section-heading">Apartment & Family Context</h2>

          <div className="field-group">
            <label htmlFor="profile-name" className="field-label">
              <span>Household label</span>
            </label>
            <input
              id="profile-name"
              type="text"
              className="text-input"
              value={household.householdName}
              onChange={(e) => onUpdateHousehold({ householdName: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label htmlFor="profile-neighborhood" className="field-label">
              <span>Active monitoring location</span>
            </label>
            <select
              id="profile-neighborhood"
              className="control-select"
              value={selectedNeighborhoodId}
              onChange={(e) => onSelectNeighborhood(e.target.value)}
            >
              {neighborhoods.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}, {n.city} ({n.dataSource === 'live' ? 'Live' : 'Baseline'})
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={handleSearchCity}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              padding: 12,
              borderRadius: 8,
              backgroundColor: 'var(--bg-page)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <label htmlFor="city-search" className="field-label">
              <span>Search any city or neighborhood (Open-Meteo live AQI)</span>
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="city-search"
                type="text"
                className="text-input"
                placeholder="e.g. Lahore, London, Jakarta, Mumbai"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-secondary"
                disabled={isSearching || cityQuery.trim().length < 2}
              >
                <Search size={18} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} />
                <span>{isSearching ? 'Searching' : 'Search'}</span>
              </button>
            </div>

            {searchResults.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                {searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    className="prompt-chip"
                    onClick={() => {
                      onAddLocation(res);
                      setSearchResults([]);
                      setCityQuery('');
                    }}
                  >
                    {res.name}
                    {res.admin1 ? `, ${res.admin1}` : ''}
                    {res.country ? ` · ${res.country}` : ''}
                  </button>
                ))}
              </div>
            )}
          </form>

          <div className="two-col-grid">
            <div className="field-group">
              <label htmlFor="profile-school-time" className="field-label">
                <span>Morning school run</span>
              </label>
              <input
                id="profile-school-time"
                type="time"
                className="text-input mono"
                value={household.schoolRunTime}
                onChange={(e) => onUpdateHousehold({ schoolRunTime: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label htmlFor="profile-commute" className="field-label">
                <span>Primary commute mode</span>
              </label>
              <select
                id="profile-commute"
                className="control-select"
                value={household.commuteMode}
                onChange={(e) =>
                  onUpdateHousehold({
                    commuteMode: e.target.value as HouseholdProfile['commuteMode'],
                  })
                }
              >
                <option value="metro">Metro / Rail</option>
                <option value="walk">Walking</option>
                <option value="bicycle">Bicycle</option>
                <option value="car">Car / Carpool</option>
              </select>
            </div>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>Children or infants at home</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Tightens school run mask and outdoor play thresholds
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={household.hasChildOrInfant}
              className={`toggle-switch ${household.hasChildOrInfant ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateHousehold({ hasChildOrInfant: !household.hasChildOrInfant })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>Elderly family members</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Prioritizes steady indoor filtration and low-effort errands
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={household.hasElderly}
              className={`toggle-switch ${household.hasElderly ? 'is-on' : ''}`}
              onClick={() => onUpdateHousehold({ hasElderly: !household.hasElderly })}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>Asthma or respiratory sensitivity</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Lowers alert trigger for evening cooking and NO2 peaks
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={household.hasAsthmaOrRespiratory}
              className={`toggle-switch ${household.hasAsthmaOrRespiratory ? 'is-on' : ''}`}
              onClick={() =>
                onUpdateHousehold({
                  hasAsthmaOrRespiratory: !household.hasAsthmaOrRespiratory,
                })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </section>

        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="section-heading">Home Equipment & Gemini Key</h2>

          <div className="field-group">
            <label htmlFor="profile-stove" className="field-label">
              <span>Cooking appliance</span>
            </label>
            <select
              id="profile-stove"
              className="control-select"
              value={household.stoveType}
              onChange={(e) =>
                onUpdateHousehold({
                  stoveType: e.target.value as HouseholdProfile['stoveType'],
                })
              }
            >
              <option value="gas">Gas burner</option>
              <option value="induction">Induction / Electric</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="profile-seal" className="field-label">
              <span>Window sealing</span>
            </label>
            <select
              id="profile-seal"
              className="control-select"
              value={household.windowSeal}
              onChange={(e) =>
                onUpdateHousehold({
                  windowSeal: e.target.value as HouseholdProfile['windowSeal'],
                })
              }
            >
              <option value="drafty">Drafty frames</option>
              <option value="standard">Standard casement</option>
              <option value="weatherstripped">Weatherstripped seal</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="profile-purifier" className="field-label">
              <span>HEPA purifier mode</span>
            </label>
            <select
              id="profile-purifier"
              className="control-select"
              value={household.hasHepaPurifier ? household.purifierSpeed : 'off'}
              onChange={(e) => {
                const speed = e.target.value as HouseholdProfile['purifierSpeed'];
                onUpdateHousehold({
                  hasHepaPurifier: speed !== 'off',
                  purifierSpeed: speed,
                });
              }}
            >
              <option value="off">No HEPA purifier</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div
            style={{
              marginTop: 8,
              paddingTop: 16,
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <label htmlFor="gemini-key" className="field-label">
              <span>Optional Gemini API key (browser local only)</span>
            </label>
            <input
              id="gemini-key"
              type="password"
              className="text-input mono"
              placeholder="AIza..."
              value={household.geminiApiKey}
              onChange={(e) => onUpdateHousehold({ geminiApiKey: e.target.value })}
            />
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              When left blank (and no VITE_GEMINI_API_KEY env var is set), Guidance Assistant
              uses the built-in station and indoor physics engine with structured impact estimates.
            </p>
          </div>
        </section>
      </div>
    </>
  );
};
