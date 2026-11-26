export type AqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export type NavTab =
  | 'dashboard'
  | 'assistant'
  | 'routines'
  | 'forecast'
  | 'profile';

export interface HourlyReading {
  hourLabel: string;
  outdoorAqi: number;
  indoorAqi: number;
  outdoorPm25: number;
  indoorPm25: number;
  windKmh: number;
  boundaryLayerM: number;
}

export interface ForecastDay {
  id: string;
  day: string;
  date: string;
  peakAqi: number;
  lowAqi: number;
  pm25Avg: number;
  windKmh: number;
  inversionRisk: 'Low' | 'Moderate' | 'High' | 'Severe';
  bestWindow: string;
  condition: string;
  sustainableTip: string;
}

export interface RecommendationItem {
  id: string;
  title: string;
  category: string;
  impactBadge: string;
  body: string;
  sustainableNote: string;
  objectType: 'mask' | 'purifier' | 'hood';
  accentColor: string;
  promptQuery: string;
}

export interface NeighborhoodProfile {
  id: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  stationName: string;
  dataSource: 'live' | 'baseline';
  currentAqi: number;
  aqiDelta1h: number;
  pm25: number;
  pm10: number;
  no2: number;
  tempC: number;
  humidityPct: number;
  windKmh: number;
  inversionNote: string;
  safeWindowLabel: string;
  hourlyTrend: HourlyReading[];
  forecast7Day: ForecastDay[];
}

export interface HouseholdProfile {
  householdName: string;
  members: string[];
  hasChildOrInfant: boolean;
  hasElderly: boolean;
  hasAsthmaOrRespiratory: boolean;
  apartmentFloor: number;
  hasHepaPurifier: boolean;
  purifierSpeed: 'off' | 'low' | 'medium' | 'high';
  hasRangeHood: boolean;
  stoveType: 'induction' | 'gas';
  windowSeal: 'drafty' | 'standard' | 'weatherstripped';
  commuteMode: 'metro' | 'walk' | 'car' | 'bicycle';
  schoolRunTime: string;
  geminiApiKey: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  structured?: {
    action: string;
    mechanism: string;
    exposureReduction: string;
    sustainableAlternative: string;
  };
  source?: 'local' | 'gemini';
}

export interface RoutineStep {
  id: string;
  timeWindow: string;
  title: string;
  action: string;
  impact: string;
  sustainableAlternative: string;
  category: 'Commute' | 'Ventilation' | 'Cooking' | 'Heating';
}
