import React, { useState } from 'react';
import { NeighborhoodProfile } from '../types/airQuality';
import { getAqiCategory, getAqiColor } from '../data/neighborhoods';

interface ForecastViewProps {
  neighborhood: NeighborhoodProfile;
  onAskAboutDay: (promptQuery: string) => void;
}

export const ForecastView: React.FC<ForecastViewProps> = ({
  neighborhood,
  onAskAboutDay,
}) => {
  const [selectedDayId, setSelectedDayId] = useState<string>(
    neighborhood.forecast7Day[0]?.id || 'd1'
  );

  const selectedDay =
    neighborhood.forecast7Day.find((d) => d.id === selectedDayId) ||
    neighborhood.forecast7Day[0];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="display-title">Forecast Calendar</h1>
          <p className="page-subtitle">
            7-day inversion risk, wind dispersal, and clean outdoor windows for{' '}
            {neighborhood.name}, {neighborhood.city}
          </p>
        </div>
      </div>

      {/* Table with distinct header, value, selection, and focus states */}
      <div className="table-wrap">
        <table className="data-table" aria-label="7-day air quality forecast table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Date</th>
              <th>Peak AQI</th>
              <th>Low AQI</th>
              <th>Avg PM2.5</th>
              <th>Wind</th>
              <th>Inversion Risk</th>
              <th>Best Window</th>
            </tr>
          </thead>
          <tbody>
            {neighborhood.forecast7Day.map((day) => {
              const isSelected = day.id === selectedDay.id;
              return (
                <tr
                  key={day.id}
                  tabIndex={0}
                  className={isSelected ? 'is-selected' : ''}
                  aria-selected={isSelected}
                  onClick={() => setSelectedDayId(day.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDayId(day.id);
                    }
                  }}
                >
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {day.day}
                  </td>
                  <td className="mono">{day.date}</td>
                  <td
                    className="mono"
                    style={{ fontWeight: 600, color: getAqiColor(day.peakAqi) }}
                  >
                    {day.peakAqi}
                  </td>
                  <td className="mono">{day.lowAqi}</td>
                  <td className="mono">{day.pm25Avg} µg/m³</td>
                  <td className="mono">{day.windKmh} km/h</td>
                  <td>{day.inversionRisk}</td>
                  <td className="mono" style={{ color: 'var(--text-primary)' }}>
                    {day.bestWindow}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedDay && (
        <section className="panel" aria-label="Selected day details">
          <div className="section-header-row" style={{ marginBottom: 16 }}>
            <div>
              <h2 className="section-heading">
                {selectedDay.day}, {selectedDay.date} — {getAqiCategory(selectedDay.peakAqi)}
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                {selectedDay.condition} · Inversion risk {selectedDay.inversionRisk} ·
                Peak AQI {selectedDay.peakAqi}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                onAskAboutDay(
                  `Plan our household routine for ${selectedDay.day} ${selectedDay.date} in ${neighborhood.name} with peak AQI ${selectedDay.peakAqi} and clean window ${selectedDay.bestWindow}.`
                )
              }
            >
              <span>Generate day plan</span>
            </button>
          </div>

          <div className="two-col-grid">
            <div className="chat-structured-item" style={{ padding: 16 }}>
              <div className="chat-structured-label">Recommended Outdoor Window</div>
              <div className="chat-structured-value mono" style={{ fontSize: 16, fontWeight: 600 }}>
                {selectedDay.bestWindow}
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 }}>
                Schedule school outdoor breaks, brief apartment purge ventilation, and
                errands inside this window when mixing height peaks.
              </p>
            </div>

            <div className="chat-structured-item" style={{ padding: 16 }}>
              <div className="chat-structured-label">Sustainable Community Action</div>
              <div className="chat-structured-value" style={{ fontSize: 14, fontWeight: 500 }}>
                {selectedDay.sustainableTip}
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8 }}>
                Wind forecast sits at {selectedDay.windKmh} km/h; avoiding short cold-start
                vehicle trips keeps street-level NO2 down during stagnant hours.
              </p>
            </div>
          </div>
        </section>
      )}
    </>
  );
};
