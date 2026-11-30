import React, { useState } from 'react';
import { GymProfile, TabId } from '../types';
import { formatHeaderDate, getMonogram } from '../utils/storage';

interface HeaderProps {
  profile: GymProfile;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  attentionBadgeCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  activeTab,
  onSelectTab,
}) => {
  const [logoError, setLogoError] = useState(false);
  const monogram = getMonogram(profile.name);
  const todayLabel = formatHeaderDate();

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: (
        <svg className="w-4 h-4 mb-1 stroke-current" fill="none" strokeWidth="2.4" viewBox="0 0 24 24">
          <rect height="7" rx="1.5" width="7" x="3" y="3" />
          <rect height="7" rx="1.5" width="7" x="14" y="3" />
          <rect height="7" rx="1.5" width="7" x="14" y="14" />
          <rect height="7" rx="1.5" width="7" x="3" y="14" />
        </svg>
      ),
    },
    {
      id: 'members',
      label: 'Members',
      icon: (
        <svg className="w-4 h-4 mb-1 stroke-current" fill="none" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      id: 'staff',
      label: 'Staff',
      icon: (
        <svg className="w-4 h-4 mb-1 stroke-current" fill="none" strokeWidth="2" viewBox="0 0 24 24">
          <rect height="14" rx="2" ry="2" width="20" x="2" y="7" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    {
      id: 'feedback',
      label: 'Feedback',
      icon: (
        <svg className="w-4 h-4 mb-1 stroke-current" fill="none" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between pt-1 pb-1 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full border border-[#d8a24f]/70 flex items-center justify-center font-bold font-condensed tracking-wider text-[#d8a24f] text-lg bg-[#111822] overflow-hidden shrink-0">
            {profile.logoDataUrl && !logoError ? (
              <img
                src={profile.logoDataUrl}
                alt={`${profile.name} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{monogram}</span>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold uppercase font-condensed tracking-wider text-white leading-tight truncate">
              {profile.name.trim() || 'My Gym'}
            </h1>
            <p className="text-xs text-slate-400 font-medium truncate">Gym owner dashboard</p>
          </div>
        </div>

        <div className="px-3 py-1 rounded-md bg-[#161f2b] border border-slate-700/60 text-[#d8a24f] text-xs font-semibold tracking-wide shadow-sm whitespace-nowrap shrink-0 tabular-nums">
          {todayLabel}
        </div>
      </header>

      <nav
        aria-label="Dashboard sections"
        className="grid grid-cols-4 bg-[#141b24] p-1.5 rounded-xl gap-1 text-center border border-slate-800/80"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center py-2 px-1 rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8a24f] ${
                isActive
                  ? 'bg-[#d8a24f] text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              {tab.icon}
              <span className="text-[11px] leading-none tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
