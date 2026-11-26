import React, { useEffect, useRef, useState } from 'react';
import { HourlyReading } from '../types/airQuality';

interface AqiTrendChartProps {
  data: HourlyReading[];
  stationName: string;
}

const THRESHOLD_AQI = 100;

export const AqiTrendChart: React.FC<AqiTrendChartProps> = ({
  data,
  stationName,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || data.length === 0) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = rect.width;
      const height = 280;
      const dpr = window.devicePixelRatio || 1;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const pad = { top: 20, right: 16, bottom: 32, left: 42 };
      const plotW = Math.max(40, width - pad.left - pad.right);
      const plotH = Math.max(40, height - pad.top - pad.bottom);

      const maxVal = Math.max(
        200,
        ...data.map((d) => Math.max(d.outdoorAqi, d.indoorAqi))
      );
      const yMax = Math.ceil(maxVal / 50) * 50;

      const xForIndex = (i: number) =>
        pad.left + (i / Math.max(1, data.length - 1)) * plotW;
      const yForValue = (v: number) =>
        pad.top + plotH - (Math.min(yMax, Math.max(0, v)) / yMax) * plotH;

      // Horizontal muted grid lines + mono Y labels
      const steps = 4;
      ctx.font = '12px "Geist Mono", ui-monospace, monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';

      for (let s = 0; s <= steps; s++) {
        const val = Math.round((yMax / steps) * s);
        const y = Math.round(yForValue(val)) + 0.5;

        ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = '#85858b';
        ctx.fillText(String(val), pad.left - 8, y);
      }

      // X-axis mono hour labels (every 3 hours)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      data.forEach((d, i) => {
        if (i % 3 === 0 || i === data.length - 1) {
          const x = xForIndex(i);
          ctx.fillStyle = '#85858b';
          ctx.fillText(d.hourLabel.slice(0, 2) + 'h', x, pad.top + plotH + 10);
        }
      });

      // Threshold dashed amber line (AQI 100)
      const thresholdY = Math.round(yForValue(THRESHOLD_AQI)) + 0.5;
      ctx.strokeStyle = '#e8a03d';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pad.left, thresholdY);
      ctx.lineTo(pad.left + plotW, thresholdY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Indoor AQI series (#4cc38a)
      ctx.strokeStyle = '#4cc38a';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      data.forEach((d, i) => {
        const x = xForIndex(i);
        const y = yForValue(d.indoorAqi);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Draw Outdoor AQI series (#ededed)
      ctx.strokeStyle = '#ededed';
      ctx.lineWidth = 2;
      ctx.beginPath();
      data.forEach((d, i) => {
        const x = xForIndex(i);
        const y = yForValue(d.outdoorAqi);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Threshold label drawn on top with card-matching backdrop
      const labelText = '100 Threshold';
      const labelWidth = ctx.measureText(labelText).width;
      const labelX = pad.left + plotW - labelWidth - 8;
      const labelY = thresholdY - 18;
      ctx.fillStyle = 'rgba(25, 25, 27, 0.9)';
      ctx.fillRect(labelX - 4, labelY, labelWidth + 8, 15);
      ctx.fillStyle = '#e8a03d';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(labelText, pad.left + plotW - 4, thresholdY - 4);

      // Hover vertical crosshair and point markers
      if (hoverIdx !== null && data[hoverIdx]) {
        const hx = Math.round(xForIndex(hoverIdx)) + 0.5;
        const point = data[hoverIdx];

        ctx.strokeStyle = 'rgba(237, 237, 237, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(hx, pad.top);
        ctx.lineTo(hx, pad.top + plotH);
        ctx.stroke();

        // Outdoor marker
        ctx.fillStyle = '#ededed';
        ctx.beginPath();
        ctx.arc(hx, yForValue(point.outdoorAqi), 4, 0, Math.PI * 2);
        ctx.fill();

        // Indoor marker
        ctx.fillStyle = '#4cc38a';
        ctx.beginPath();
        ctx.arc(hx, yForValue(point.indoorAqi), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(container);
    return () => observer.disconnect();
  }, [data, hoverIdx]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const container = containerRef.current;
    if (!container || data.length === 0) return;

    const rect = container.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const padLeft = 42;
    const padRight = 16;
    const plotW = Math.max(40, rect.width - padLeft - padRight);

    const ratio = Math.min(1, Math.max(0, (relX - padLeft) / plotW));
    const idx = Math.round(ratio * (data.length - 1));
    setHoverIdx(idx);

    const clampedTooltipX = Math.min(
      Math.max(12, relX + 14),
      Math.max(12, rect.width - 196)
    );
    setTooltipPos({ x: clampedTooltipX, y: 12 });
  };

  const handleMouseLeave = () => {
    setHoverIdx(null);
    setTooltipPos(null);
  };

  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <section className="panel" aria-label="24-hour outdoor versus indoor air quality trend">
      <div className="chart-header">
        <div>
          <h2 className="section-heading">24-Hour Air Quality Trend</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            Outdoor ambient reading vs estimated indoor AQI at {stationName}
          </p>
        </div>

        <div className="chart-legend">
          <span className="legend-item">
            <span className="legend-swatch" style={{ backgroundColor: '#ededed' }} />
            <span>Outdoor AQI</span>
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ backgroundColor: '#4cc38a' }} />
            <span>Indoor AQI</span>
          </span>
          <span className="legend-item">
            <span className="legend-swatch-dashed" />
            <span>Moderate threshold (100)</span>
          </span>
        </div>
      </div>

      <div ref={containerRef} className="chart-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="chart-canvas"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          aria-label="Canvas line chart comparing 24-hour outdoor and indoor AQI"
        />

        {activePoint && tooltipPos && (
          <div
            className="chart-tooltip"
            style={{ left: tooltipPos.x, top: tooltipPos.y }}
          >
            <div className="chart-tooltip-time">
              {activePoint.hourLabel} · Wind {activePoint.windKmh} km/h
            </div>
            <div className="chart-tooltip-row">
              <span style={{ color: '#ededed' }}>Outdoor</span>
              <span>
                {activePoint.outdoorAqi} ({activePoint.outdoorPm25} µg/m³)
              </span>
            </div>
            <div className="chart-tooltip-row">
              <span style={{ color: '#4cc38a' }}>Indoor</span>
              <span>
                {activePoint.indoorAqi} ({activePoint.indoorPm25} µg/m³)
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
