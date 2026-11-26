import React, { useState } from 'react';
import { HouseholdProfile, NeighborhoodProfile } from '../types/airQuality';
import {
  ROUTINE_STEPS,
  computeIndoorPm25,
  pm25ToAqi,
  getAqiCategory,
} from '../data/neighborhoods';

interface RoutinesViewProps {
  neighborhood: NeighborhoodProfile;
  household: HouseholdProfile;
  onUpdateHousehold: (patch: Partial<HouseholdProfile>) => void;
}

export const RoutinesView: React.FC<RoutinesViewProps> = ({
  neighborhood,
  household,
  onUpdateHousehold,
}) => {
  const [simOutdoorPm25, setSimOutdoorPm25] = useState<number>(neighborhood.pm25);

  const simulatedIndoorPm25 = computeIndoorPm25(simOutdoorPm25, household);
  const simulatedIndoorAqi = pm25ToAqi(simulatedIndoorPm25);
  const reductionPct = Math.max(
    0,
    Math.round(((simOutdoorPm25 - simulatedIndoorPm25) / Math.max(1, simOutdoorPm25)) * 100)
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="display-title">Indoor & Routines</h1>
          <p className="page-subtitle">
            Low-emission daily schedule and indoor particle balance simulator for{' '}
            {neighborhood.name}
          </p>
        </div>
      </div>

      {/* Indoor Air Mass-Balance Simulator */}
      <section className="panel" aria-label="Indoor air quality simulator">
        <div className="section-header-row" style={{ marginBottom: 20 }}>
          <div>
            <h2 className="section-heading">Indoor Air Simulator</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              Adjust apartment controls to estimate indoor PM2.5 infiltration and reduction
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSimOutdoorPm25(neighborhood.pm25)}
          >
            <span>Sync station ({neighborhood.pm25} µg/m³)</span>
          </button>
        </div>

        <div className="two-col-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field-group">
              <label htmlFor="sim-outdoor-pm" className="field-label">
                <span>Outdoor PM2.5 concentration</span>
                <span className="mono">{simOutdoorPm25} µg/m³</span>
              </label>
              <input
                id="sim-outdoor-pm"
                type="range"
                min={15}
                max={220}
                value={simOutdoorPm25}
                onChange={(e) => setSimOutdoorPm25(Number(e.target.value))}
                className="range-slider"
              />
            </div>

            <div className="field-group">
              <label htmlFor="sim-seal" className="field-label">
                <span>Window weatherstripping</span>
              </label>
              <select
                id="sim-seal"
                className="control-select"
                value={household.windowSeal}
                onChange={(e) =>
                  onUpdateHousehold({
                    windowSeal: e.target.value as HouseholdProfile['windowSeal'],
                  })
                }
              >
                <option value="drafty">Drafty frames (0.68 infiltration)</option>
                <option value="standard">Standard casement (0.48 infiltration)</option>
                <option value="weatherstripped">Weatherstripped seal (0.31 infiltration)</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="sim-purifier" className="field-label">
                <span>HEPA purifier speed</span>
              </label>
              <select
                id="sim-purifier"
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
                <option value="off">Off / No purifier</option>
                <option value="low">Low (quiet sleep)</option>
                <option value="medium">Medium (continuous daytime)</option>
                <option value="high">High (smog surge)</option>
              </select>
            </div>

            <div className="toggle-row">
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Kitchen range hood active</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Captures stove NO2 and cooking aerosols before mixing
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={household.hasRangeHood}
                className={`toggle-switch ${household.hasRangeHood ? 'is-on' : ''}`}
                onClick={() => onUpdateHousehold({ hasRangeHood: !household.hasRangeHood })}
              >
                <span className="toggle-knob" />
              </button>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-page)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 10,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Estimated Indoor PM2.5
              </div>
              <div className="stat-figure" style={{ marginTop: 8 }}>
                {simulatedIndoorPm25}
                <span className="stat-unit">µg/m³</span>
              </div>
              <div className="stat-change mono" style={{ marginTop: 6 }}>
                Indoor AQI {simulatedIndoorAqi} ({getAqiCategory(simulatedIndoorAqi)}) · -
                {reductionPct}% vs outdoor
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-hairline)',
                paddingTop: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 13,
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                1. Felt or silicone weatherstripping on sliding tracks cuts passive smog
                infiltration more reliably than running purifiers at max speed.
              </div>
              <div>
                2. Switching from {household.stoveType === 'gas' ? 'open gas flame to induction or electric kettle' : 'high-heat frying to covered simmering'} drops indoor peak spikes by up to 8 µg/m³.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Low-Emission Daily Schedule */}
      <section aria-label="Low-emission daily schedule">
        <div className="section-header-row">
          <h2 className="section-heading">Low-Emission Daily Schedule</h2>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Synced to winter inversion timing
          </span>
        </div>

        <div className="two-col-grid">
          {ROUTINE_STEPS.map((step) => (
            <article key={step.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {step.timeWindow} · {step.category}
                </span>
                <span className="impact-badge">{step.impact}</span>
              </div>
              <h3 className="card-headline">{step.title}</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{step.action}</p>
              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-hairline)',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                }}
              >
                Sustainable option: {step.sustainableAlternative}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
};
