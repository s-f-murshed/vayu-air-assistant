import {
  ForecastDay,
  HouseholdProfile,
  HourlyReading,
  NeighborhoodProfile,
} from '../types/airQuality';
import { computeIndoorPm25, pm25ToAqi } from '../data/neighborhoods';

export interface GeocodingResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface OpenMeteoAirResponse {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    nitrogen_dioxide?: number;
  };
  hourly?: {
    time?: string[];
    us_aqi?: number[];
    pm2_5?: number[];
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    wind_speed_10m_max?: number[];
  };
}

export async function searchLocations(query: string): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=5&language=en&format=json`;

  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: GeocodingResult[] };
    return data.results ?? [];
  } catch {
    return [];
  }
}

function classifyInversion(
  peakAqi: number,
  windKmh: number
): ForecastDay['inversionRisk'] {
  if (peakAqi >= 200 || (peakAqi >= 165 && windKmh <= 5)) return 'Severe';
  if (peakAqi >= 140 || windKmh <= 6) return 'High';
  if (peakAqi >= 90) return 'Moderate';
  return 'Low';
}

function deriveSafeWindow(hourlyAqis: number[], hourlyTimes: string[]): string {
  if (hourlyAqis.length === 0 || hourlyTimes.length === 0) return '13:00 - 15:30';
  let minIdx = 0;
  let minVal = Infinity;
  for (let i = 0; i < Math.min(24, hourlyAqis.length); i++) {
    const hour = Number(hourlyTimes[i]?.slice(11, 13) ?? i);
    // Prefer daytime hours between 10 and 17
    const penalty = hour >= 10 && hour <= 17 ? 0 : 40;
    const score = (hourlyAqis[i] ?? 100) + penalty;
    if (score < minVal) {
      minVal = score;
      minIdx = i;
    }
  }
  const startHour = Number(hourlyTimes[minIdx]?.slice(11, 13) ?? 13);
  const endHour = Math.min(18, startHour + 2);
  const fmt = (h: number) => `${String(h).padStart(2, '0')}:00`;
  return `${fmt(startHour)} - ${fmt(endHour)}`;
}

export async function fetchLiveNeighborhoodData(
  base: NeighborhoodProfile,
  household: HouseholdProfile
): Promise<NeighborhoodProfile | null> {
  try {
    const airUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality` +
      `?latitude=${base.latitude}&longitude=${base.longitude}` +
      `&current=us_aqi,pm2_5,pm10,nitrogen_dioxide` +
      `&hourly=us_aqi,pm2_5&forecast_days=7&timezone=auto`;

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${base.latitude}&longitude=${base.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m` +
      `&daily=wind_speed_10m_max&forecast_days=7&timezone=auto`;

    const [airRes, weatherRes] = await Promise.all([
      fetch(airUrl),
      fetch(weatherUrl),
    ]);

    if (!airRes.ok) return null;

    const air = (await airRes.json()) as OpenMeteoAirResponse;
    const weather = weatherRes.ok
      ? ((await weatherRes.json()) as OpenMeteoWeatherResponse)
      : {};

    const currentAqi = Math.round(air.current?.us_aqi ?? base.currentAqi);
    const pm25 = Math.round(air.current?.pm2_5 ?? base.pm25);
    const pm10 = Math.round(air.current?.pm10 ?? base.pm10);
    const no2 = Math.round(air.current?.nitrogen_dioxide ?? base.no2);

    const tempC = Math.round(weather.current?.temperature_2m ?? base.tempC);
    const humidityPct = Math.round(
      weather.current?.relative_humidity_2m ?? base.humidityPct
    );
    const windKmh = Math.round(weather.current?.wind_speed_10m ?? base.windKmh);

    const hourlyTimes = air.hourly?.time ?? [];
    const hourlyAqis = air.hourly?.us_aqi ?? [];
    const hourlyPms = air.hourly?.pm2_5 ?? [];

    const hourlyTrend: HourlyReading[] =
      hourlyTimes.length >= 24
        ? hourlyTimes.slice(0, 24).map((t, idx) => {
            const outdoorAqi = Math.max(10, Math.round(hourlyAqis[idx] ?? currentAqi));
            const outdoorPm25 = Math.max(4, Math.round(hourlyPms[idx] ?? pm25));
            const indoorPm25 = computeIndoorPm25(outdoorPm25, household);
            const indoorAqi = pm25ToAqi(indoorPm25);
            return {
              hourLabel: t.slice(11, 16),
              outdoorAqi,
              indoorAqi,
              outdoorPm25,
              indoorPm25,
              windKmh,
              boundaryLayerM: idx >= 11 && idx <= 15 ? 740 : 280,
            };
          })
        : base.hourlyTrend;

    const prevHourAqi = hourlyTrend[Math.max(0, new Date().getHours() - 1)]?.outdoorAqi ?? currentAqi;
    const aqiDelta1h = currentAqi - prevHourAqi;

    const forecast7Day: ForecastDay[] = Array.from({ length: 7 }, (_, dIdx) => {
      const sliceStart = dIdx * 24;
      const dayAqis = hourlyAqis.slice(sliceStart, sliceStart + 24);
      const dayPms = hourlyPms.slice(sliceStart, sliceStart + 24);
      const dayTimes = hourlyTimes.slice(sliceStart, sliceStart + 24);

      if (dayAqis.length === 0) {
        return base.forecast7Day[dIdx] ?? base.forecast7Day[0];
      }

      const peakAqi = Math.max(...dayAqis.map((v) => Math.round(v)));
      const lowAqi = Math.min(...dayAqis.map((v) => Math.round(v)));
      const pm25Avg = Math.round(
        dayPms.reduce((acc, v) => acc + v, 0) / Math.max(1, dayPms.length)
      );
      const dayWind = Math.round(
        weather.daily?.wind_speed_10m_max?.[dIdx] ?? windKmh
      );
      const dateObj = new Date(dayTimes[0] ?? Date.now() + dIdx * 86400000);
      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
      const dateStr = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
      });
      const inversionRisk = classifyInversion(peakAqi, dayWind);
      const bestWindow = deriveSafeWindow(dayAqis, dayTimes);

      return {
        id: `d${dIdx + 1}`,
        day: dayName,
        date: dateStr,
        peakAqi,
        lowAqi,
        pm25Avg,
        windKmh: dayWind,
        inversionRisk,
        bestWindow,
        condition:
          dayWind <= 5
            ? 'Calm winter boundary'
            : peakAqi <= 80
            ? 'Clear dispersal'
            : 'Moderate haze',
        sustainableTip:
          peakAqi > 130
            ? 'Use transit corridors and keep windows sealed outside the midday window'
            : 'Cross-ventilate briefly during the afternoon mixing window',
      };
    });

    const safeWindowLabel = deriveSafeWindow(hourlyAqis.slice(0, 24), hourlyTimes.slice(0, 24));
    const inversionNote =
      windKmh <= 6
        ? `Calm ${windKmh} km/h winds slowing dispersion; keep evening indoor filtration active`
        : `Moderate ${windKmh} km/h breeze aiding afternoon mixing (${tempC} C, ${humidityPct}% RH)`;

    return {
      ...base,
      dataSource: 'live',
      stationName: `${base.name} Open-Meteo Live Feed`,
      currentAqi,
      aqiDelta1h,
      pm25,
      pm10,
      no2,
      tempC,
      humidityPct,
      windKmh,
      inversionNote,
      safeWindowLabel,
      hourlyTrend,
      forecast7Day,
    };
  } catch {
    return null;
  }
}
