import React from 'react';
import { ArrowRight, ShieldCheck, Wind, Clock, Gauge } from 'lucide-react';
import {
  HouseholdProfile,
  NeighborhoodProfile,
  RecommendationItem,
} from '../types/airQuality';
import {
  computeIndoorPm25,
  getAqiCategory,
  getAqiColor,
} from '../data/neighborhoods';
import { AqiTrendChart } from './AqiTrendChart';
import { RenderedObject } from './RenderedObjects';

interface DashboardViewProps {
  neighborhood: NeighborhoodProfile;
  household: HouseholdProfile;
  recommendations: RecommendationItem[];
  onAskAboutRecommendation: (promptQuery: string) => void;
  onViewCalendar: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  neighborhood,
  household,
  recommendations,
  onAskAboutRecommendation,
  onViewCalendar,
}) => {
  const indoorPm = computeIndoorPm25(neighborhood.pm25, household);
  const reductionPct = Math.max(
    0,
    Math.round(((neighborhood.pm25 - indoorPm) / Math.max(1, neighborhood.pm25)) * 100)
  );

  const activeProtections = [
    household.hasHepaPurifier && household.purifierSpeed !== 'off',
    household.hasRangeHood,
    household.windowSeal === 'weatherstripped',
    household.commuteMode === 'metro' || household.commuteMode === 'walk',
  ].filter(Boolean).length;

  const deltaSign = neighborhood.aqiDelta1h >= 0 ? '+' : '';

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="display-title">Dashboard</h1>
          <p className="page-subtitle">
            {neighborhood.name}, {neighborhood.city} · {neighborhood.stationName} ·{' '}
            {neighborhood.inversionNote}
          </p>
        </div>
      </div>

      {/* 4 compact stat cards above main chart */}
      <section className="stats-grid" aria-label="Current air quality metrics">
        <div className="stat-card">
          <div className="stat-label">
            <span>Outdoor AQI</span>
            <Gauge size={18} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="stat-figure">
            {neighborhood.currentAqi}
            <span className="stat-unit">{getAqiCategory(neighborhood.currentAqi)}</span>
          </div>
          <div className="stat-change mono">
            {deltaSign}
            {neighborhood.aqiDelta1h} vs 1 hr ago · PM2.5 {neighborhood.pm25} µg/m³
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Indoor PM2.5</span>
            <Wind size={18} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="stat-figure">
            {indoorPm}
            <span className="stat-unit">µg/m³</span>
          </div>
          <div className="stat-change mono">
            -{reductionPct}% vs outdoor ({neighborhood.pm25} µg/m³)
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Cleanest Window</span>
            <Clock size={18} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="stat-figure" style={{ fontSize: 24 }}>
            {neighborhood.safeWindowLabel}
          </div>
          <div className="stat-change">
            Afternoon boundary lift · Wind {neighborhood.windKmh} km/h
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Active Protections</span>
            <ShieldCheck size={18} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="stat-figure">
            {activeProtections}
            <span className="stat-unit">of 4</span>
          </div>
          <div className="stat-change">
            {household.hasHepaPurifier ? `HEPA ${household.purifierSpeed}` : 'No HEPA'} ·{' '}
            {household.windowSeal} windows
          </div>
        </div>
      </section>

      {/* Primary Moment: Canvas-based 24h AQI chart */}
      <AqiTrendChart
        data={neighborhood.hourlyTrend}
        stationName={neighborhood.stationName}
      />

      {/* Secondary Moments: Today's Recommendations */}
      <section aria-label="Today's recommendations">
        <div className="section-header-row">
          <h2 className="section-heading">Today's Recommendations</h2>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Tailored to {household.householdName}
          </span>
        </div>

        <div className="recommendations-grid">
          {recommendations.map((rec) => (
            <article
              key={rec.id}
              className="rec-card"
              style={{ borderTopColor: rec.accentColor }}
            >
              <div className="rec-card-top">
                <span className="rec-category">{rec.category}</span>
                <span className="impact-badge">{rec.impactBadge}</span>
              </div>

              <h3 className="card-headline">{rec.title}</h3>
              <p className="rec-body">{rec.body}</p>

              <div className="rec-meta">
                <span className="rec-sustainable-note">{rec.sustainableNote}</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onAskAboutRecommendation(rec.promptQuery)}
                >
                  <span>Guidance</span>
                  <ArrowRight size={18} strokeWidth={1.5} />
                </button>
              </div>

              <RenderedObject type={rec.objectType} color={rec.accentColor} />
            </article>
          ))}
        </div>
      </section>

      {/* 7-Day Forecast */}
      <section aria-label="7-day air quality forecast">
        <div className="section-header-row">
          <h2 className="section-heading">7-Day Forecast</h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onViewCalendar}
          >
            <span>View full calendar</span>
          </button>
        </div>

        <div className="forecast-grid">
          {neighborhood.forecast7Day.map((day) => {
            const dayColor = getAqiColor(day.peakAqi);
            return (
              <article key={day.id} className="forecast-card">
                <div className="forecast-card-head">
                  <span className="forecast-day">{day.day}</span>
                  <span className="forecast-date">{day.date}</span>
                </div>

                <div className="forecast-aqi-row">
                  <span className="forecast-aqi-val" style={{ color: dayColor }}>
                    {day.peakAqi}
                  </span>
                  <span className="forecast-badge" style={{ color: 'var(--text-secondary)' }}>
                    {getAqiCategory(day.peakAqi)}
                  </span>
                </div>

                <p className="forecast-detail">
                  {day.condition} · Low <span className="mono">{day.lowAqi}</span> · Wind{' '}
                  <span className="mono">{day.windKmh} km/h</span>
                </p>

                <div className="forecast-window">
                  <span>Best window</span>
                  <span className="mono" style={{ color: 'var(--text-primary)' }}>
                    {day.bestWindow}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
};
