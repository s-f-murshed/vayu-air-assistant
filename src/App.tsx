import React, { useMemo, useState } from 'react';
import {
  ChatMessage,
  HouseholdProfile,
  NavTab,
  NeighborhoodProfile,
} from './types/airQuality';
import {
  DEFAULT_HOUSEHOLD,
  computeIndoorPm25,
  createNeighborhoods,
  getAqiCategory,
  pm25ToAqi,
} from './data/neighborhoods';
import {
  buildRecommendations,
  generateGuidanceReply,
} from './utils/guidanceEngine';
import {
  GeocodingResult,
  fetchLiveNeighborhoodData,
} from './utils/airQualityApi';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { AssistantView } from './components/AssistantView';
import { RoutinesView } from './components/RoutinesView';
import { ForecastView } from './components/ForecastView';
import { ProfileView } from './components/ProfileView';

const STORAGE_KEY = 'vayu_household_profile_v1';
const CUSTOM_LOCATIONS_KEY = 'vayu_custom_locations_v1';

function loadCustomLocations(): NeighborhoodProfile[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LOCATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NeighborhoodProfile[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadHousehold(): HouseholdProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HOUSEHOLD;
    return { ...DEFAULT_HOUSEHOLD, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HOUSEHOLD;
  }
}

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [household, setHousehold] = useState<HouseholdProfile>(loadHousehold);
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('hauz-khas');
  const [customLocations, setCustomLocations] = useState<NeighborhoodProfile[]>(loadCustomLocations);
  const [liveOverrides, setLiveOverrides] = useState<Record<string, NeighborhoodProfile>>({});
  const [refreshOffset, setRefreshOffset] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('21:30');
  const [isThinking, setIsThinking] = useState<boolean>(false);

  const neighborhoods = useMemo<NeighborhoodProfile[]>(() => {
    const base = [...createNeighborhoods(household), ...customLocations];
    return base.map((n) => {
      const live = liveOverrides[n.id];
      if (live) {
        return {
          ...live,
          hourlyTrend: live.hourlyTrend.map((pt) => {
            const indoorPm25 = computeIndoorPm25(pt.outdoorPm25, household);
            return {
              ...pt,
              indoorPm25,
              indoorAqi: pm25ToAqi(indoorPm25),
            };
          }),
        };
      }
      if (refreshOffset === 0) return n;
      const nextAqi = Math.max(24, n.currentAqi + refreshOffset);
      const nextPm = Math.max(8, Math.round(nextAqi * 0.41));
      return {
        ...n,
        currentAqi: nextAqi,
        pm25: nextPm,
      };
    });
  }, [household, customLocations, liveOverrides, refreshOffset]);

  const activeNeighborhood =
    neighborhoods.find((n) => n.id === selectedNeighborhoodId) || neighborhoods[0];

  const recommendations = useMemo(
    () => buildRecommendations(activeNeighborhood, household),
    [activeNeighborhood, household]
  );

  const [userMessages, setUserMessages] = useState<ChatMessage[]>([]);

  const initialAssistantMessage = useMemo<ChatMessage>(() => {
    const indoorPm = computeIndoorPm25(activeNeighborhood.pm25, household);
    const reductionPct = Math.max(
      0,
      Math.round(
        ((activeNeighborhood.pm25 - indoorPm) / Math.max(1, activeNeighborhood.pm25)) * 100
      )
    );
    return {
      id: 'm-init',
      role: 'assistant',
      timestamp: lastUpdated,
      source: 'local',
      text: `${activeNeighborhood.name} is currently at AQI ${activeNeighborhood.currentAqi} (${getAqiCategory(activeNeighborhood.currentAqi)}), with PM2.5 at ${activeNeighborhood.pm25} µg/m³. With ${household.windowSeal} windows and ${household.hasHepaPurifier ? `HEPA on ${household.purifierSpeed}` : 'no HEPA purifier'}, indoor PM2.5 is estimated at ${indoorPm} µg/m³.\n\nAsk about school runs, evening cooking, ventilation windows, or low-emission heating alternatives.`,
      structured: {
        action: `Keep windows sealed tonight and defer outdoor exercise to ${activeNeighborhood.safeWindowLabel}`,
        mechanism: activeNeighborhood.inversionNote,
        exposureReduction: `~${reductionPct}% indoor-vs-outdoor PM2.5 reduction`,
        sustainableAlternative:
          'Shared transit and covered simmering reduce both personal exposure and neighborhood emissions',
      },
    };
  }, [activeNeighborhood, household, lastUpdated]);

  const messages = useMemo(
    () => [initialAssistantMessage, ...userMessages],
    [initialAssistantMessage, userMessages]
  );

  const handleUpdateHousehold = (patch: Partial<HouseholdProfile>) => {
    setHousehold((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    const live = await fetchLiveNeighborhoodData(activeNeighborhood, household);
    if (live) {
      setLiveOverrides((prev) => ({ ...prev, [live.id]: live }));
    } else {
      const deltas = [-3, 2, -1, 4, 0];
      setRefreshOffset((prev) => {
        const idx = deltas.indexOf(prev);
        return deltas[(idx + 1) % deltas.length];
      });
    }
    setLastUpdated(formatNowTime());
    window.setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleAddLocation = async (loc: GeocodingResult) => {
    const template = createNeighborhoods(household)[0];
    const id = `custom-${loc.id}`;
    const newLoc: NeighborhoodProfile = {
      ...template,
      id,
      name: loc.name,
      city: loc.admin1 || loc.country || 'Custom',
      latitude: loc.latitude,
      longitude: loc.longitude,
      stationName: `${loc.name} Monitoring Node`,
      dataSource: 'baseline',
    };

    setCustomLocations((prev) => {
      const exists = prev.some((p) => p.id === id);
      const next = exists ? prev : [...prev, newLoc];
      try {
        localStorage.setItem(CUSTOM_LOCATIONS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    setSelectedNeighborhoodId(id);
    setActiveTab('dashboard');

    setIsRefreshing(true);
    const live = await fetchLiveNeighborhoodData(newLoc, household);
    if (live) {
      setLiveOverrides((prev) => ({ ...prev, [id]: live }));
      setLastUpdated(formatNowTime());
    }
    window.setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatNowTime(),
    };
    setUserMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    const reply = await generateGuidanceReply(text, activeNeighborhood, household);
    const assistantMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      timestamp: formatNowTime(),
      ...reply,
    };

    setUserMessages((prev) => [...prev, assistantMsg]);
    setIsThinking(false);
  };

  const handleAskInAssistant = (promptQuery: string) => {
    setActiveTab('assistant');
    void handleSendMessage(promptQuery);
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        neighborhood={activeNeighborhood}
        household={household}
      />

      <div className="main-column">
        <main className="main-inner">
          <TopBar
            neighborhoods={neighborhoods}
            selectedNeighborhoodId={selectedNeighborhoodId}
            onSelectNeighborhood={setSelectedNeighborhoodId}
            onAddLocation={handleAddLocation}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
            lastUpdated={lastUpdated}
            onOpenMenu={() => setDrawerOpen(true)}
            onOpenAssistant={() => setActiveTab('assistant')}
          />

          {activeTab === 'dashboard' && (
            <DashboardView
              neighborhood={activeNeighborhood}
              household={household}
              recommendations={recommendations}
              onAskAboutRecommendation={handleAskInAssistant}
              onViewCalendar={() => setActiveTab('forecast')}
            />
          )}

          {activeTab === 'assistant' && (
            <AssistantView
              neighborhood={activeNeighborhood}
              household={household}
              messages={messages}
              isThinking={isThinking}
              onSendMessage={handleSendMessage}
              onOpenProfile={() => setActiveTab('profile')}
            />
          )}

          {activeTab === 'routines' && (
            <RoutinesView
              neighborhood={activeNeighborhood}
              household={household}
              onUpdateHousehold={handleUpdateHousehold}
            />
          )}

          {activeTab === 'forecast' && (
            <ForecastView
              neighborhood={activeNeighborhood}
              onAskAboutDay={handleAskInAssistant}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              household={household}
              neighborhoods={neighborhoods}
              selectedNeighborhoodId={selectedNeighborhoodId}
              onSelectNeighborhood={setSelectedNeighborhoodId}
              onAddLocation={handleAddLocation}
              onUpdateHousehold={handleUpdateHousehold}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
