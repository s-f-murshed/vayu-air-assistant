import { AqiCategory, HouseholdProfile, NeighborhoodProfile, RoutineStep } from '../types/airQuality';

export function getAqiCategory(aqi: number): AqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy';
  if (aqi <= 250) return 'Very Unhealthy';
  return 'Hazardous';
}

export function getAqiColor(aqi: number): string {
  if (aqi <= 50) return '#4cc38a';
  if (aqi <= 100) return '#e8a03d';
  if (aqi <= 150) return '#f08040';
  if (aqi <= 250) return '#e5484d';
  return '#9b3cdd';
}

export function computeIndoorPm25(
  outdoorPm25: number,
  household: HouseholdProfile
): number {
  const infiltrationMap: Record<HouseholdProfile['windowSeal'], number> = {
    drafty: 0.68,
    standard: 0.48,
    weatherstripped: 0.31,
  };

  const purifierReductionMap: Record<HouseholdProfile['purifierSpeed'], number> = {
    off: 1.0,
    low: 0.72,
    medium: 0.54,
    high: 0.38,
  };

  const baseInfiltrated = outdoorPm25 * infiltrationMap[household.windowSeal];
  const purifierFactor = household.hasHepaPurifier
    ? purifierReductionMap[household.purifierSpeed]
    : 1.0;

  const cookingLoad =
    household.stoveType === 'gas'
      ? household.hasRangeHood
        ? 4
        : 12
      : household.hasRangeHood
      ? 1
      : 3;

  return Math.max(4, Math.round(baseInfiltrated * purifierFactor + cookingLoad));
}

export function pm25ToAqi(pm25: number): number {
  if (pm25 <= 12) return Math.round((pm25 / 12) * 50);
  if (pm25 <= 35.4) return Math.round(51 + ((pm25 - 12.1) / 23.3) * 49);
  if (pm25 <= 55.4) return Math.round(101 + ((pm25 - 35.5) / 19.9) * 49);
  if (pm25 <= 150.4) return Math.round(151 + ((pm25 - 55.5) / 94.9) * 99);
  return Math.round(251 + ((pm25 - 150.5) / 100) * 99);
}

function buildHourlySeries(
  baseOutdoor: number,
  household: HouseholdProfile
): NeighborhoodProfile['hourlyTrend'] {
  // Typical winter urban diurnal profile: morning inversion peak (07-09), afternoon dip (13-16), evening buildup (19-23)
  const curveOffsets = [
    14, 18, 22, 20, 12, 18, 28, 36, 31, 16, -8, -24, -34, -38, -32, -22, -6,
    12, 26, 32, 29, 21, 14, 8,
  ];
  const hours = [
    '00:00', '01:00', '02:00', '03:00', '04:00', '05:00',
    '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
    '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
    '18:00', '19:00', '20:00', '21:00', '22:00', '23:00',
  ];

  return hours.map((hourLabel, idx) => {
    const outdoorAqi = Math.max(24, Math.round(baseOutdoor + curveOffsets[idx]));
    const outdoorPm25 = Math.max(8, Math.round(outdoorAqi * 0.41));
    const indoorPm25 = computeIndoorPm25(outdoorPm25, household);
    const indoorAqi = pm25ToAqi(indoorPm25);
    const boundaryLayerM = idx >= 11 && idx <= 15 ? 780 : idx >= 6 && idx <= 9 ? 240 : 320;
    const windKmh = idx >= 12 && idx <= 16 ? 11 : 5;

    return {
      hourLabel,
      outdoorAqi,
      indoorAqi,
      outdoorPm25,
      indoorPm25,
      windKmh,
      boundaryLayerM,
    };
  });
}

function buildBaselineForecast(
  basePeak: number,
  baseWind: number,
  tips: string[]
): NeighborhoodProfile['forecast7Day'] {
  const days = [
    { day: 'Thu', date: 'Nov 26', mult: 1.0, windDelta: 0 },
    { day: 'Fri', date: 'Nov 27', mult: 1.08, windDelta: -1 },
    { day: 'Sat', date: 'Nov 28', mult: 0.92, windDelta: 2 },
    { day: 'Sun', date: 'Nov 29', mult: 0.78, windDelta: 5 },
    { day: 'Mon', date: 'Nov 30', mult: 0.72, windDelta: 6 },
    { day: 'Tue', date: 'Dec 01', mult: 0.88, windDelta: 1 },
    { day: 'Wed', date: 'Dec 02', mult: 0.96, windDelta: 0 },
  ];

  return days.map((d, idx) => {
    const peakAqi = Math.max(38, Math.round(basePeak * d.mult));
    const lowAqi = Math.max(22, Math.round(peakAqi * 0.64));
    const pm25Avg = Math.max(12, Math.round(peakAqi * 0.39));
    const windKmh = Math.max(3, baseWind + d.windDelta);
    const inversionRisk =
      peakAqi >= 200 ? 'Severe' : peakAqi >= 140 ? 'High' : peakAqi >= 90 ? 'Moderate' : 'Low';
    return {
      id: `d${idx + 1}`,
      day: d.day,
      date: d.date,
      peakAqi,
      lowAqi,
      pm25Avg,
      windKmh,
      inversionRisk,
      bestWindow: windKmh >= 10 ? '11:30 - 16:30' : '13:30 - 15:30',
      condition: windKmh <= 5 ? 'Calm winter haze' : peakAqi <= 95 ? 'Partly clear' : 'Cool haze',
      sustainableTip: tips[idx % tips.length],
    };
  });
}

export const DEFAULT_HOUSEHOLD: HouseholdProfile = {
  householdName: 'Block C Apartment',
  members: ['Two adults', 'Child (8 yrs)', 'Grandparent (68 yrs)'],
  hasChildOrInfant: true,
  hasElderly: true,
  hasAsthmaOrRespiratory: false,
  apartmentFloor: 4,
  hasHepaPurifier: true,
  purifierSpeed: 'medium',
  hasRangeHood: true,
  stoveType: 'gas',
  windowSeal: 'weatherstripped',
  commuteMode: 'metro',
  schoolRunTime: '07:45',
  geminiApiKey: '',
};

export function createNeighborhoods(household: HouseholdProfile): NeighborhoodProfile[] {
  return [
    {
      id: 'hauz-khas',
      name: 'Hauz Khas',
      city: 'New Delhi',
      latitude: 28.5494,
      longitude: 77.2001,
      stationName: 'IIT Delhi Continuous Monitor',
      dataSource: 'baseline',
      currentAqi: 142,
      aqiDelta1h: 18,
      pm25: 58,
      pm10: 112,
      no2: 46,
      tempC: 11,
      humidityPct: 74,
      windKmh: 5,
      inversionNote: 'Shallow winter inversion trapping morning traffic and heating plumes below 260 m',
      safeWindowLabel: '13:00 - 15:30',
      hourlyTrend: buildHourlySeries(142, household),
      forecast7Day: [
        {
          id: 'd1',
          day: 'Thu',
          date: 'Nov 26',
          peakAqi: 168,
          lowAqi: 104,
          pm25Avg: 64,
          windKmh: 5,
          inversionRisk: 'High',
          bestWindow: '13:30 - 15:30',
          condition: 'Calm haze',
          sustainableTip: 'Use Metro for school and work trips to cut corridor NO2',
        },
        {
          id: 'd2',
          day: 'Fri',
          date: 'Nov 27',
          peakAqi: 184,
          lowAqi: 118,
          pm25Avg: 74,
          windKmh: 4,
          inversionRisk: 'Severe',
          bestWindow: '14:00 - 15:15',
          condition: 'Dense morning fog',
          sustainableTip: 'Keep windows sealed after 17:00 and pre-cool meals cleanly',
        },
        {
          id: 'd3',
          day: 'Sat',
          date: 'Nov 28',
          peakAqi: 152,
          lowAqi: 96,
          pm25Avg: 55,
          windKmh: 7,
          inversionRisk: 'High',
          bestWindow: '12:30 - 16:00',
          condition: 'Light NW breeze',
          sustainableTip: 'Batch errands into one midday loop when mixing height peaks',
        },
        {
          id: 'd4',
          day: 'Sun',
          date: 'Nov 29',
          peakAqi: 118,
          lowAqi: 74,
          pm25Avg: 42,
          windKmh: 12,
          inversionRisk: 'Moderate',
          bestWindow: '11:30 - 16:30',
          condition: 'Afternoon dispersal',
          sustainableTip: 'Cross-ventilate apartment for 20 min at 13:30 while AQI dips',
        },
        {
          id: 'd5',
          day: 'Mon',
          date: 'Nov 30',
          peakAqi: 94,
          lowAqi: 58,
          pm25Avg: 33,
          windKmh: 15,
          inversionRisk: 'Low',
          bestWindow: '11:00 - 17:00',
          condition: 'Clear sky',
          sustainableTip: 'Air out bedding and reset HEPA pre-filter outdoors',
        },
        {
          id: 'd6',
          day: 'Tue',
          date: 'Dec 01',
          peakAqi: 126,
          lowAqi: 82,
          pm25Avg: 45,
          windKmh: 8,
          inversionRisk: 'Moderate',
          bestWindow: '13:00 - 15:45',
          condition: 'Cool, stable air',
          sustainableTip: 'Switch evening heating to radiant electric rather than combustion',
        },
        {
          id: 'd7',
          day: 'Wed',
          date: 'Dec 02',
          peakAqi: 162,
          lowAqi: 108,
          pm25Avg: 61,
          windKmh: 5,
          inversionRisk: 'High',
          bestWindow: '13:30 - 15:00',
          condition: 'Early winter mist',
          sustainableTip: 'Coordinate carpool or rail pass for morning school run',
        },
      ],
    },
    {
      id: 'indiranagar',
      name: 'Indiranagar',
      city: 'Bengaluru',
      latitude: 12.9784,
      longitude: 77.6408,
      stationName: 'BTM-East Canopy Sensor',
      dataSource: 'baseline',
      currentAqi: 78,
      aqiDelta1h: 6,
      pm25: 25,
      pm10: 54,
      no2: 28,
      tempC: 19,
      humidityPct: 68,
      windKmh: 11,
      inversionNote: 'Mild morning boundary layer with localized arterial road dust',
      safeWindowLabel: '10:30 - 17:30',
      hourlyTrend: buildHourlySeries(78, household),
      forecast7Day: [
        {
          id: 'd1',
          day: 'Thu',
          date: 'Nov 26',
          peakAqi: 86,
          lowAqi: 48,
          pm25Avg: 28,
          windKmh: 11,
          inversionRisk: 'Low',
          bestWindow: '10:30 - 17:30',
          condition: 'Partly clear',
          sustainableTip: 'Safe for cycling on tree-lined side streets off 100ft Road',
        },
        {
          id: 'd2',
          day: 'Fri',
          date: 'Nov 27',
          peakAqi: 92,
          lowAqi: 54,
          pm25Avg: 31,
          windKmh: 9,
          inversionRisk: 'Moderate',
          bestWindow: '11:00 - 17:00',
          condition: 'Morning mist',
          sustainableTip: 'Damp-mop entryways to reduce tracked road dust',
        },
        {
          id: 'd3',
          day: 'Sat',
          date: 'Nov 28',
          peakAqi: 68,
          lowAqi: 42,
          pm25Avg: 21,
          windKmh: 14,
          inversionRisk: 'Low',
          bestWindow: '09:30 - 18:00',
          condition: 'Breezy afternoon',
          sustainableTip: 'Open cross-windows midday instead of running mechanical cooling',
        },
        {
          id: 'd4',
          day: 'Sun',
          date: 'Nov 29',
          peakAqi: 64,
          lowAqi: 38,
          pm25Avg: 19,
          windKmh: 15,
          inversionRisk: 'Low',
          bestWindow: '09:00 - 18:30',
          condition: 'Clear sky',
          sustainableTip: 'Ideal day for outdoor school sports and walking errands',
        },
        {
          id: 'd5',
          day: 'Mon',
          date: 'Nov 30',
          peakAqi: 84,
          lowAqi: 50,
          pm25Avg: 27,
          windKmh: 10,
          inversionRisk: 'Low',
          bestWindow: '10:30 - 17:00',
          condition: 'Morning commute haze',
          sustainableTip: 'Take Purple Line Metro to avoid peak junction emissions',
        },
        {
          id: 'd6',
          day: 'Tue',
          date: 'Dec 01',
          peakAqi: 89,
          lowAqi: 52,
          pm25Avg: 29,
          windKmh: 9,
          inversionRisk: 'Moderate',
          bestWindow: '11:00 - 16:45',
          condition: 'Cool morning',
          sustainableTip: 'Run range hood on low during evening sauteing',
        },
        {
          id: 'd7',
          day: 'Wed',
          date: 'Dec 02',
          peakAqi: 76,
          lowAqi: 46,
          pm25Avg: 24,
          windKmh: 12,
          inversionRisk: 'Low',
          bestWindow: '10:00 - 17:30',
          condition: 'Clear intervals',
          sustainableTip: 'Keep balcony plants misted to trap coarse particulate',
        },
      ],
    },
    {
      id: 'sector-18',
      name: 'Sector 18',
      city: 'Gurugram',
      latitude: 28.4932,
      longitude: 77.0725,
      stationName: 'DLF Phase II Urban Node',
      dataSource: 'baseline',
      currentAqi: 196,
      aqiDelta1h: 24,
      pm25: 94,
      pm10: 178,
      no2: 58,
      tempC: 10,
      humidityPct: 79,
      windKmh: 4,
      inversionNote: 'Strong ground inversion combined with highway and construction dust',
      safeWindowLabel: '14:00 - 15:15',
      hourlyTrend: buildHourlySeries(196, household),
      forecast7Day: [
        {
          id: 'd1',
          day: 'Thu',
          date: 'Nov 26',
          peakAqi: 218,
          lowAqi: 148,
          pm25Avg: 102,
          windKmh: 4,
          inversionRisk: 'Severe',
          bestWindow: '14:00 - 15:15',
          condition: 'Heavy winter smog',
          sustainableTip: 'Replace outdoor play with indoor circulation and N95 for transit',
        },
        {
          id: 'd2',
          day: 'Fri',
          date: 'Nov 27',
          peakAqi: 232,
          lowAqi: 158,
          pm25Avg: 112,
          windKmh: 3,
          inversionRisk: 'Severe',
          bestWindow: '14:15 - 15:00',
          condition: 'Stagnant mist',
          sustainableTip: 'Run HEPA continuously on medium-high and avoid gas frying',
        },
        {
          id: 'd3',
          day: 'Sat',
          date: 'Nov 28',
          peakAqi: 188,
          lowAqi: 128,
          pm25Avg: 86,
          windKmh: 6,
          inversionRisk: 'High',
          bestWindow: '13:30 - 15:30',
          condition: 'Hazy afternoon',
          sustainableTip: 'Combine community grocery runs to eliminate cold-start car trips',
        },
        {
          id: 'd4',
          day: 'Sun',
          date: 'Nov 29',
          peakAqi: 146,
          lowAqi: 98,
          pm25Avg: 59,
          windKmh: 10,
          inversionRisk: 'Moderate',
          bestWindow: '12:30 - 16:00',
          condition: 'Clearing breeze',
          sustainableTip: 'Brief 15-minute purge ventilation at peak afternoon warmth',
        },
        {
          id: 'd5',
          day: 'Mon',
          date: 'Nov 30',
          peakAqi: 122,
          lowAqi: 84,
          pm25Avg: 46,
          windKmh: 12,
          inversionRisk: 'Moderate',
          bestWindow: '12:00 - 16:15',
          condition: 'Partly sunny',
          sustainableTip: 'Vacuum HEPA pre-filter and check window weatherstripping',
        },
        {
          id: 'd6',
          day: 'Tue',
          date: 'Dec 01',
          peakAqi: 164,
          lowAqi: 114,
          pm25Avg: 68,
          windKmh: 6,
          inversionRisk: 'High',
          bestWindow: '13:30 - 15:15',
          condition: 'Morning smog',
          sustainableTip: 'Shift to electric kettle and induction simmer instead of open flame',
        },
        {
          id: 'd7',
          day: 'Wed',
          date: 'Dec 02',
          peakAqi: 192,
          lowAqi: 136,
          pm25Avg: 89,
          windKmh: 5,
          inversionRisk: 'High',
          bestWindow: '14:00 - 15:15',
          condition: 'Dense inversion',
          sustainableTip: 'Use Rapid Metro link and well-fitted respirator on platform',
        },
      ],
    },
    {
      id: 'salt-lake',
      name: 'Salt Lake Sector III',
      city: 'Kolkata',
      latitude: 22.5726,
      longitude: 88.4143,
      stationName: 'Bidhannagar Air Node',
      dataSource: 'baseline',
      currentAqi: 118,
      aqiDelta1h: -9,
      pm25: 44,
      pm10: 88,
      no2: 37,
      tempC: 16,
      humidityPct: 76,
      windKmh: 7,
      inversionNote: 'Humid evening mist retaining fine soot and biomass smoke',
      safeWindowLabel: '12:00 - 16:00',
      hourlyTrend: buildHourlySeries(118, household),
      forecast7Day: [
        {
          id: 'd1',
          day: 'Thu',
          date: 'Nov 26',
          peakAqi: 134,
          lowAqi: 86,
          pm25Avg: 48,
          windKmh: 7,
          inversionRisk: 'Moderate',
          bestWindow: '12:00 - 16:00',
          condition: 'Humid haze',
          sustainableTip: 'Avoid evening leaf-burning zones and keep balcony doors shut after dusk',
        },
        {
          id: 'd2',
          day: 'Fri',
          date: 'Nov 27',
          peakAqi: 142,
          lowAqi: 92,
          pm25Avg: 52,
          windKmh: 6,
          inversionRisk: 'High',
          bestWindow: '12:30 - 15:45',
          condition: 'Calm winter mist',
          sustainableTip: 'Use wet cloth dusting instead of dry brooms indoors',
        },
        {
          id: 'd3',
          day: 'Sat',
          date: 'Nov 28',
          peakAqi: 124,
          lowAqi: 78,
          pm25Avg: 44,
          windKmh: 8,
          inversionRisk: 'Moderate',
          bestWindow: '11:30 - 16:30',
          condition: 'Light easterly',
          sustainableTip: 'Walk through park interior paths rather than arterial avenues',
        },
        {
          id: 'd4',
          day: 'Sun',
          date: 'Nov 29',
          peakAqi: 98,
          lowAqi: 64,
          pm25Avg: 34,
          windKmh: 11,
          inversionRisk: 'Low',
          bestWindow: '11:00 - 17:00',
          condition: 'Clear afternoon',
          sustainableTip: 'Flush indoor air for 25 min between 13:00 and 14:30',
        },
        {
          id: 'd5',
          day: 'Mon',
          date: 'Nov 30',
          peakAqi: 112,
          lowAqi: 74,
          pm25Avg: 40,
          windKmh: 9,
          inversionRisk: 'Moderate',
          bestWindow: '12:00 - 16:00',
          condition: 'Morning mist',
          sustainableTip: 'Prefer electric bus or metro for Salt Lake to Esplanade commute',
        },
        {
          id: 'd6',
          day: 'Tue',
          date: 'Dec 01',
          peakAqi: 128,
          lowAqi: 84,
          pm25Avg: 46,
          windKmh: 7,
          inversionRisk: 'Moderate',
          bestWindow: '12:30 - 15:45',
          condition: 'Stable air',
          sustainableTip: 'Simmer with lids on to cut indoor moisture and ultrafine particles',
        },
        {
          id: 'd7',
          day: 'Wed',
          date: 'Dec 02',
          peakAqi: 136,
          lowAqi: 88,
          pm25Avg: 49,
          windKmh: 6,
          inversionRisk: 'High',
          bestWindow: '12:30 - 15:30',
          condition: 'Evening haze',
          sustainableTip: 'Run purifier 30 min before bedtime in bedrooms',
        },
      ],
    },
    {
      id: 'bandra-west',
      name: 'Bandra West',
      city: 'Mumbai',
      latitude: 19.0596,
      longitude: 72.8295,
      stationName: 'Pali Hill Coastal Node',
      dataSource: 'baseline',
      currentAqi: 108,
      aqiDelta1h: -4,
      pm25: 38,
      pm10: 82,
      no2: 34,
      tempC: 24,
      humidityPct: 71,
      windKmh: 12,
      inversionNote: 'Morning land breeze traps road exhaust before afternoon sea breeze clears haze',
      safeWindowLabel: '12:30 - 17:00',
      hourlyTrend: buildHourlySeries(108, household),
      forecast7Day: buildBaselineForecast(116, 11, [
        'Use Western Line local or cycle along quiet Pali lanes',
        'Open sea-facing windows only after midday breeze begins',
        'Run kitchen exhaust on medium during evening cooking',
      ]),
    },
    {
      id: 'anand-vihar',
      name: 'Anand Vihar',
      city: 'New Delhi',
      latitude: 28.6469,
      longitude: 77.3164,
      stationName: 'ISBT East Corridor Monitor',
      dataSource: 'baseline',
      currentAqi: 242,
      aqiDelta1h: 22,
      pm25: 138,
      pm10: 248,
      no2: 68,
      tempC: 10,
      humidityPct: 81,
      windKmh: 4,
      inversionNote: 'Severe winter inversion near freight and bus corridor trapping PM2.5 below 220 m',
      safeWindowLabel: '14:00 - 15:00',
      hourlyTrend: buildHourlySeries(242, household),
      forecast7Day: buildBaselineForecast(248, 4, [
        'Use Blue or Pink Line Metro and fitted N95 outdoors',
        'Run HEPA on high in sleeping rooms and seal balcony gaps',
        'Switch to electric kettle and covered pressure cooking',
      ]),
    },
    {
      id: 'gulberg-lahore',
      name: 'Gulberg III',
      city: 'Lahore',
      latitude: 31.5102,
      longitude: 74.3441,
      stationName: 'Liberty Urban Air Node',
      dataSource: 'baseline',
      currentAqi: 214,
      aqiDelta1h: 15,
      pm25: 118,
      pm10: 196,
      no2: 56,
      tempC: 12,
      humidityPct: 78,
      windKmh: 4,
      inversionNote: 'Dense winter fog mixing with regional biomass and traffic particulate',
      safeWindowLabel: '13:45 - 15:15',
      hourlyTrend: buildHourlySeries(214, household),
      forecast7Day: buildBaselineForecast(220, 4, [
        'Keep children indoors during morning fog and run bedroom HEPA',
        'Avoid unvented space heating and consolidate afternoon errands',
        'Wet-wipe sills and entry floors instead of dry sweeping',
      ]),
    },
    {
      id: 'chaoyang-beijing',
      name: 'Chaoyang',
      city: 'Beijing',
      latitude: 39.9219,
      longitude: 116.4435,
      stationName: 'East 3rd Ring Station',
      dataSource: 'baseline',
      currentAqi: 88,
      aqiDelta1h: -12,
      pm25: 29,
      pm10: 62,
      no2: 31,
      tempC: 2,
      humidityPct: 48,
      windKmh: 14,
      inversionNote: 'Dry northwest wind dispersing morning heating emissions across the basin',
      safeWindowLabel: '11:00 - 16:30',
      hourlyTrend: buildHourlySeries(88, household),
      forecast7Day: buildBaselineForecast(98, 13, [
        'Subway commute and 15-min midday purge ventilation work well today',
        'Keep indoor humidity balanced near 45% without combustion',
        'Check weatherstripping before next calm cold front arrives',
      ]),
    },
  ];
}

export const ROUTINE_STEPS: RoutineStep[] = [
  {
    id: 'r1',
    timeWindow: '07:15 - 08:45',
    title: 'Morning school run & commute',
    action: 'Use fitted N95/KF94 mask outdoors and take transit or enclosed route away from idling traffic',
    impact: '~65% reduces inhaled PM2.5',
    sustainableAlternative: 'Shared school bus or Metro cuts per-passenger corridor emissions by 72%',
    category: 'Commute',
  },
  {
    id: 'r2',
    timeWindow: '13:00 - 15:15',
    title: 'Midday thermal purge',
    action: 'Crack opposite windows for 15 minutes only when afternoon boundary layer lifts',
    impact: '~48% lowers indoor CO2',
    sustainableAlternative: 'Passive cross-ventilation during the clean window reduces daytime purifier power draw',
    category: 'Ventilation',
  },
  {
    id: 'r3',
    timeWindow: '18:30 - 20:00',
    title: 'Evening cooking & inversion peak',
    action: 'Run exhaust range hood 5 min before lighting stove and 15 min after finishing',
    impact: '~74% cuts kitchen NO2 & PM2.5',
    sustainableAlternative: 'Induction or pressure-cooking cuts indoor combustion spikes and household gas use',
    category: 'Cooking',
  },
  {
    id: 'r4',
    timeWindow: '21:30 - 06:30',
    title: 'Overnight bedroom seal',
    action: 'Keep bedroom door closed, draft-stop window gap, and set HEPA purifier to quiet medium',
    impact: '~78% lower sleep PM2.5',
    sustainableAlternative: 'Radiant electric spot warmth avoids unvented heaters and overnight particulate buildup',
    category: 'Heating',
  },
];
