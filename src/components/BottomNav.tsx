import React from 'react';
import { Clock, Compass, Home, Navigation, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NavTab } from '@/types/daan';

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
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-50 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label="Primary Navigation"
        className="pointer-events-auto mx-auto flex items-center justify-between rounded-full bg-white/75 backdrop-blur-xl border border-white/80 ring-1 ring-black/5 shadow-[0_10px_30px_rgba(16,16,16,0.12)] p-1.5"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          const isCenter = id === 'navigate';

          if (isCenter) {
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center justify-center w-12 h-12 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 shrink-0 shadow-sm',
                  isActive
                    ? 'bg-[#101010] text-[#B6FF00] ring-2 ring-[#B6FF00] scale-105 shadow-[0_6px_18px_rgba(16,16,16,0.22)]'
                    : 'bg-[#B6FF00] text-[#101010] hover:bg-[#B6FF00]/90 hover:scale-105'
                )}
              >
                <Icon className="w-5 h-5 stroke-[2.2] transition-transform duration-300" />
              </button>
            );
          }

          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex items-center justify-center w-12 h-12 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-90 shrink-0',
                isActive
                  ? 'bg-white text-[#101010] scale-100 shadow-[0_4px_14px_rgba(16,16,16,0.1)]'
                  : 'text-[#333333]/75 hover:text-[#101010] hover:bg-white/40'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5 transition-transform duration-300',
                  isActive ? 'stroke-[2.4] scale-105' : 'stroke-[1.9] scale-100'
                )}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
};
