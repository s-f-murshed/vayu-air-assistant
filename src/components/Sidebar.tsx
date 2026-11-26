import React from 'react';
import {
  LayoutDashboard,
  MessageSquare,
  Wind,
  Calendar,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { HouseholdProfile, NavTab, NeighborhoodProfile } from '../types/airQuality';
import { computeIndoorPm25 } from '../data/neighborhoods';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOpen: boolean;
  onClose: () => void;
  neighborhood: NeighborhoodProfile;
  household: HouseholdProfile;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  neighborhood,
  household,
}) => {
  const indoorPm = computeIndoorPm25(neighborhood.pm25, household);

  const monitorItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={18} strokeWidth={1.5} />,
    },
    {
      id: 'assistant',
      label: 'Guidance Assistant',
      icon: <MessageSquare size={18} strokeWidth={1.5} />,
    },
    {
      id: 'routines',
      label: 'Indoor & Routines',
      icon: <Wind size={18} strokeWidth={1.5} />,
    },
    {
      id: 'forecast',
      label: 'Forecast Calendar',
      icon: <Calendar size={18} strokeWidth={1.5} />,
    },
  ];

  const householdItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'profile',
      label: 'Household & Location',
      icon: <SlidersHorizontal size={18} strokeWidth={1.5} />,
    },
  ];

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <>
      <div
        className={`drawer-overlay ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark" aria-hidden="true">
            <Wind size={18} strokeWidth={1.5} />
          </div>
          <div>
            <div className="sidebar-brand-name">Vayu Air Assistant</div>
            <div className="sidebar-brand-sub">Winter Smog Guidance</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="sidebar-section-label">Air Monitor</div>
        <nav className="sidebar-nav">
          {monitorItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-row ${activeTab === item.id ? 'is-active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              <span className="nav-icon-box" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-section-label">Household</div>
        <nav className="sidebar-nav">
          {householdItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-row ${activeTab === item.id ? 'is-active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              <span className="nav-icon-box" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-context-card">
            <div className="sidebar-context-title">Active Home Baseline</div>
            <div className="sidebar-context-value">{household.householdName}</div>
            <div className="sidebar-context-meta mono">
              Indoor ~{indoorPm} µg/m³ · {household.windowSeal}
            </div>
          </div>
          <div className="sidebar-context-card">
            <div className="sidebar-context-title">Cleanest Window Today</div>
            <div className="sidebar-context-value mono">{neighborhood.safeWindowLabel}</div>
            <div className="sidebar-context-meta">
              {neighborhood.name}, {neighborhood.city}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
