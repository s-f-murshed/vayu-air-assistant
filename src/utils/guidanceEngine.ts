import {
  ChatMessage,
  HouseholdProfile,
  NeighborhoodProfile,
  RecommendationItem,
} from '../types/airQuality';
import { computeIndoorPm25, getAqiCategory, getAqiColor } from '../data/neighborhoods';

export function buildRecommendations(
  neighborhood: NeighborhoodProfile,
  household: HouseholdProfile
): RecommendationItem[] {
  const accentColor = getAqiColor(neighborhood.currentAqi);
  const indoorPm = computeIndoorPm25(neighborhood.pm25, household);

  const maskNote =
    neighborhood.currentAqi > 150
      ? `At AQI ${neighborhood.currentAqi}, a fitted N95 or KF94 respirator is recommended for the ${household.schoolRunTime} school run.`
      : `During the ${household.schoolRunTime} morning inversion peak in ${neighborhood.name}, wear a fitted N95 mask along arterial streets.`;

  const purifierNote = household.hasHepaPurifier
    ? `Keep your HEPA unit on ${household.purifierSpeed === 'off' ? 'medium' : household.purifierSpeed} in the main living room to hold indoor PM2.5 near ${indoorPm} µg/m³.`
    : `Run a DIY MERV-13 box-fan filter in the main room to drop indoor PM2.5 from ${Math.round(neighborhood.pm25 * 0.52)} µg/m³ to ~${Math.round(neighborhood.pm25 * 0.24)} µg/m³.`;

  const hoodNote =
    household.stoveType === 'gas'
      ? `Vent the range hood 5 minutes before lighting the gas burner and keep lids on pots during evening cooking.`
      : `Run the range hood on low while searing or boiling to clear cooking aerosols without pulling cold smog indoors.`;

  return [
    {
      id: 'rec-mask',
      title: 'Morning Transit Respirator',
      category: 'Commute & School Run',
      impactBadge: '~65% reduces exposure',
      body: maskNote,
      sustainableNote: `Metro or walking side-streets saves ~1.4 kg CO2 vs idling car`,
      objectType: 'mask',
      accentColor,
      promptQuery: `How should our household plan the ${household.schoolRunTime} school run in ${neighborhood.name} at AQI ${neighborhood.currentAqi}?`,
    },
    {
      id: 'rec-purifier',
      title: 'Sealed-Room HEPA Loop',
      category: 'Indoor Air Quality',
      impactBadge: '~78% cuts indoor PM2.5',
      body: purifierNote,
      sustainableNote: `Seal window gaps first to cut purifier energy draw by 35%`,
      objectType: 'purifier',
      accentColor: '#4cc38a',
      promptQuery: `What is the best purifier and window ventilation schedule for ${neighborhood.name} today?`,
    },
    {
      id: 'rec-hood',
      title: 'Pre-Vented Evening Kitchen',
      category: 'Source Control',
      impactBadge: '~74% lowers NO2 spike',
      body: hoodNote,
      sustainableNote: `Pressure cooking and electric kettles reduce winter indoor combustion`,
      objectType: 'hood',
      accentColor: '#e8a03d',
      promptQuery: `How do we cook dinner safely without spiking indoor PM2.5 and NO2 tonight?`,
    },
  ];
}

function buildLocalStructuredReply(
  query: string,
  neighborhood: NeighborhoodProfile,
  household: HouseholdProfile
): Omit<ChatMessage, 'id' | 'role' | 'timestamp'> {
  const q = query.toLowerCase();
  const category = getAqiCategory(neighborhood.currentAqi);
  const indoorPm = computeIndoorPm25(neighborhood.pm25, household);
  const sensitiveGroup =
    household.hasChildOrInfant || household.hasElderly || household.hasAsthmaOrRespiratory;

  if (q.includes('school') || q.includes('commute') || q.includes('morning') || q.includes('mask')) {
    return {
      source: 'local',
      text: `In ${neighborhood.name}, morning inversion keeps ${neighborhood.stationName} readings elevated around AQI ${neighborhood.currentAqi} (${category}, PM2.5 ${neighborhood.pm25} µg/m³) until roughly 11:00.\n\nFor the ${household.schoolRunTime} departure${sensitiveGroup ? ' with sensitive household members' : ''}, use a well-sealed N95/KF94 mask outdoors, avoid waiting beside idling drop-off lanes, and shift outdoor play to the ${neighborhood.safeWindowLabel} window when afternoon wind reaches ${Math.max(10, neighborhood.windKmh + 5)} km/h.`,
      structured: {
        action: `Depart at ${household.schoolRunTime} with fitted N95 masks and choose enclosed transit or tree-buffered side streets`,
        mechanism: `Shallow morning boundary layer (<260 m) concentrates tailpipe PM2.5 and NO2 at street level`,
        exposureReduction: '~65% inhaled fine particulate reduction',
        sustainableAlternative: 'Shared school bus or Metro avoids cold-start urban emissions',
      },
    };
  }

  if (q.includes('cook') || q.includes('kitchen') || q.includes('stove') || q.includes('dinner') || q.includes('hood')) {
    return {
      source: 'local',
      text: `Evening cooking coincides with the post-sunset inversion rebuild in ${neighborhood.name}. Because outdoor air sits near ${neighborhood.pm25} µg/m³, cracking a kitchen window pulls smog inside while gas combustion adds NO2.\n\nStart the range hood 5 minutes before cooking, use back burners beneath the capture zone, and keep lids on simmering pots. Keep indoor HEPA running in the adjacent living area to keep household levels near ${indoorPm} µg/m³.`,
      structured: {
        action: `Run exhaust hood before and 15 min after cooking; favor pressure cooker or electric kettle`,
        mechanism: `${household.stoveType === 'gas' ? 'Gas flame NO2 and aerosolized cooking oils' : 'Thermal cooking aerosols'} accumulate rapidly in sealed winter flats`,
        exposureReduction: '~74% lower peak kitchen NO2 and PM2.5',
        sustainableAlternative: 'Induction or pressure cooking lowers gas use and heat loss',
      },
    };
  }

  if (q.includes('window') || q.includes('ventilat') || q.includes('purifier') || q.includes('hepa') || q.includes('sleep')) {
    return {
      source: 'local',
      text: `With ${household.windowSeal} windows and ${household.hasHepaPurifier ? `HEPA on ${household.purifierSpeed}` : 'no mechanical purifier'}, your estimated indoor PM2.5 in ${neighborhood.name} is ${indoorPm} µg/m³ compared to ${neighborhood.pm25} µg/m³ outside.\n\nKeep windows latched now and open two opposite windows for 15 minutes during ${neighborhood.safeWindowLabel} only, when thermal mixing dilutes outdoor haze. Seal bedroom doors before 21:00.`,
      structured: {
        action: `Hold windows sealed now; purge-ventilate 15 min during ${neighborhood.safeWindowLabel}`,
        mechanism: 'Cross-ventilation during peak boundary-layer depth refreshes indoor CO2 with minimal particulate penalty',
        exposureReduction: '~78% reduction vs unsealed ambient air',
        sustainableAlternative: 'Felt weatherstripping on window sashes saves heating energy and filter life',
      },
    };
  }

  if (q.includes('diy') || q.includes('box') || q.includes('filter') || q.includes('budget') || q.includes('corsi')) {
    return {
      source: 'local',
      text: `If commercial purifiers are unavailable or out of budget in ${neighborhood.name}, a 4-sided MERV-13 box-fan cube (Corsi-Rosenthal design) delivers ~350-450 m3/h of clean air delivery rate at a fraction of the cost.\n\nPlace it at least 40 cm from walls in the main living room, run it on medium during the evening inversion when outdoor PM2.5 sits near ${neighborhood.pm25} µg/m³, and tape the cardboard shroud cleanly so air pulls only through the pleats.`,
      structured: {
        action: 'Assemble a taped MERV-13 box-fan filter cube and run continuously in the primary occupied room',
        mechanism: 'High surface-area pleated media captures 0.3-2.5 µm winter smog particles at low fan speed',
        exposureReduction: '~65-75% indoor PM2.5 drop within 45 minutes',
        sustainableAlternative: 'Replaceable MERV-13 panels and standard AC/BLDC box fans avoid proprietary plastic cartridges',
      },
    };
  }

  if (q.includes('exercise') || q.includes('run') || q.includes('walk') || q.includes('play') || q.includes('sport') || q.includes('outdoor')) {
    return {
      source: 'local',
      text: `Vigorous outdoor exercise increases minute ventilation 4 to 8 times, pulling fine particulates deeper into airways. In ${neighborhood.name} today (AQI ${neighborhood.currentAqi}, ${category}), avoid early-morning and post-sunset runs.\n\nShift outdoor walks or children's play strictly to ${neighborhood.safeWindowLabel}, keep intensity moderate, and favor park interiors at least 150 m away from major road junctions.`,
      structured: {
        action: `Move outdoor activity inside ${neighborhood.safeWindowLabel} or switch to indoor mobility work when AQI exceeds 150`,
        mechanism: 'Lower breathing rate indoors reduces total inhaled PM2.5 dose even before filtration',
        exposureReduction: '~70% lower cumulative respiratory dose vs peak-hour jogging',
        sustainableAlternative: 'Walk interior neighborhood greenways instead of driving to a distant gym',
      },
    };
  }

  if (q.includes('heat') || q.includes('warm') || q.includes('sustainable') || q.includes('community')) {
    return {
      source: 'local',
      text: `Winter smog episodes in ${neighborhood.city} worsen when local space heating, waste burning, and cold-start traffic overlap with ${neighborhood.windKmh} km/h winds.\n\nIndoors, use radiant electric heating in occupied rooms rather than unvented combustion or dry space blowers that resuspend settled dust. For community impact, report local leaf or trash burning and bundle neighborhood errands into the ${neighborhood.safeWindowLabel} window.`,
      structured: {
        action: 'Use targeted radiant warmth, damp-mop floors, and consolidate neighborhood trips',
        mechanism: 'Wet cleaning prevents settled PM10 and soot from re-entering breathing height',
        exposureReduction: '~42% lower indoor resuspended dust',
        sustainableAlternative: 'Weatherstripping + zoned heating cuts winter electricity draw by 20-30%',
      },
    };
  }

  return {
    source: 'local',
    text: `${neighborhood.name} (${neighborhood.city}) is currently at AQI ${neighborhood.currentAqi} (${category}), with PM2.5 at ${neighborhood.pm25} µg/m³ and ${neighborhood.windKmh} km/h wind. ${neighborhood.inversionNote}.\n\nFor ${household.householdName}, your indoor PM2.5 is estimated at ${indoorPm} µg/m³. Prioritize sealed indoor filtration now, schedule essential outdoor movement inside ${neighborhood.safeWindowLabel}, and use ${household.commuteMode === 'car' ? 'transit or carpooling' : household.commuteMode} for cleaner corridors.`,
    structured: {
      action: `Keep indoor HEPA active and defer strenuous outdoor activity to ${neighborhood.safeWindowLabel}`,
      mechanism: `Afternoon solar warming raises mixing depth and temporarily disperses surface PM2.5`,
      exposureReduction: `~${Math.max(35, Math.round((1 - indoorPm / Math.max(1, neighborhood.pm25)) * 100))}% indoor-vs-outdoor PM2.5 reduction`,
      sustainableAlternative: 'Combine errands and favor rail/bus corridors to reduce street-level NO2',
    },
  };
}

export async function generateGuidanceReply(
  query: string,
  neighborhood: NeighborhoodProfile,
  household: HouseholdProfile
): Promise<Omit<ChatMessage, 'id' | 'role' | 'timestamp'>> {
  const envKey = (import.meta as unknown as { env?: Record<string, string | undefined> })
    .env?.VITE_GEMINI_API_KEY;
  const apiKey = (household.geminiApiKey || envKey || '').trim();
  if (!apiKey) {
    return buildLocalStructuredReply(query, neighborhood, household);
  }

  const indoorPm = computeIndoorPm25(neighborhood.pm25, household);
  const systemInstruction = [
    'You are Vayu Air Assistant, a calm, exact, warm urban air quality assistant for families navigating winter smog.',
    'Do not use exclamation marks, emojis, or hype.',
    `Location: ${neighborhood.name}, ${neighborhood.city} (${neighborhood.stationName}).`,
    `Current readings: AQI ${neighborhood.currentAqi} (${getAqiCategory(neighborhood.currentAqi)}), PM2.5 ${neighborhood.pm25} µg/m³, PM10 ${neighborhood.pm10} µg/m³, NO2 ${neighborhood.no2} ppb, wind ${neighborhood.windKmh} km/h, temp ${neighborhood.tempC} C.`,
    `Inversion note: ${neighborhood.inversionNote}. Best outdoor window: ${neighborhood.safeWindowLabel}.`,
    `Household: ${household.householdName}, members: ${household.members.join(', ')}, floor ${household.apartmentFloor}, HEPA: ${household.hasHepaPurifier ? household.purifierSpeed : 'none'}, stove: ${household.stoveType}, hood: ${household.hasRangeHood ? 'yes' : 'no'}, window seal: ${household.windowSeal}, estimated indoor PM2.5: ${indoorPm} µg/m³.`,
    'Respond in JSON with keys: text, action, mechanism, exposureReduction, sustainableAlternative.',
  ].join('\n');

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\nUser question: ${query}` }],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3,
          },
        }),
      }
    );

    if (!response.ok) {
      return buildLocalStructuredReply(query, neighborhood, household);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return buildLocalStructuredReply(query, neighborhood, household);
    }

    const parsed = JSON.parse(rawText) as {
      text?: string;
      action?: string;
      mechanism?: string;
      exposureReduction?: string;
      sustainableAlternative?: string;
    };

    if (!parsed.text) {
      return buildLocalStructuredReply(query, neighborhood, household);
    }

    return {
      source: 'gemini',
      text: parsed.text.replace(/!/g, '.'),
      structured: {
        action: parsed.action || 'Follow sealed indoor air protocol during inversion hours',
        mechanism: parsed.mechanism || neighborhood.inversionNote,
        exposureReduction: parsed.exposureReduction || '~60% estimated exposure drop',
        sustainableAlternative:
          parsed.sustainableAlternative || 'Prefer electric transit and clean indoor heat',
      },
    };
  } catch {
    return buildLocalStructuredReply(query, neighborhood, household);
  }
}
