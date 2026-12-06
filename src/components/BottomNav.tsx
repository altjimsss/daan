import React from 'react';
import { Compass, Clock, Home, Navigation, User } from 'lucide-react';
import type { NavTab } from '../types/daan';

interface BottomNavProps {
  activeTab: NavTab;
  onChange: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'explore', label: 'Explore', Icon: Compass },
  { id: 'navigate', label: 'Navigate', Icon: Navigation },
  { id: 'activity', label: 'Activity', Icon: Clock },
  { id: 'profile', label: 'Profile', Icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange }) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-50 bg-[#101010] text-white border-t border-[#242424] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors active:scale-95"
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className={`flex items-center justify-center w-10 h-7 rounded-full transition-colors ${
                  isActive ? 'bg-[#B6FF00] text-[#101010]' : 'text-[#858585]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] stroke-[2.2]" />
              </div>
              <span
                className={`text-[11px] font-semibold tracking-tight ${
                  isActive ? 'text-[#B6FF00]' : 'text-[#858585]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
