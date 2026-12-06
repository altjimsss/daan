import React, { useState } from 'react';
import { Bookmark, Clock, RotateCcw, Trash2 } from 'lucide-react';
import { TransportBadge } from '@/components/TransportBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { ActivityEntry } from '@/types/daan';

interface ActivityScreenProps {
  activities: ActivityEntry[];
  onRepeatTrip: (entry: ActivityEntry) => void;
  onToggleSave: (id: string) => void;
  onRemoveEntry: (id: string) => void;
}

export const ActivityScreen: React.FC<ActivityScreenProps> = ({
  activities,
  onRepeatTrip,
  onToggleSave,
  onRemoveEntry,
}) => {
  const [filter, setFilter] = useState<'all' | 'saved'>('all');

  const visible =
    filter === 'saved' ? activities.filter((a) => a.isSaved) : activities;

  return (
    <div className="min-h-full bg-[#F5F5F5] pb-24">
      <header className="bg-white/80 backdrop-blur-xl border-b border-black/5 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5 sticky top-0 z-10">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
              Mabini, Batangas
            </p>
            <h1 className="text-[26px] font-extrabold tracking-tight text-[#101010] leading-tight">
              Activity
            </h1>
          </div>
          <div className="inline-flex rounded-xl bg-[#EFEFF0] p-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1 rounded-[9px] text-xs font-bold transition-all duration-200 ${
                filter === 'all'
                  ? 'bg-white text-[#101010] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                  : 'text-[#6E6E73]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('saved')}
              className={`px-3.5 py-1 rounded-[9px] text-xs font-bold transition-all duration-200 ${
                filter === 'saved'
                  ? 'bg-white text-[#101010] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                  : 'text-[#6E6E73]'
              }`}
            >
              Saved
            </button>
          </div>
        </div>
      </header>

      <div className="px-4 py-4 space-y-3">
        {visible.map((entry) => (
          <Card key={entry.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-[#858585]">
                  {entry.dateLabel} · Sample History
                </span>
                <h2 className="text-sm font-extrabold text-[#101010] mt-0.5 truncate">
                  {entry.originName} → {entry.destinationName}
                </h2>
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant={entry.isSaved ? 'default' : 'muted'}
                onClick={() => onToggleSave(entry.id)}
                aria-label={entry.isSaved ? 'Remove from saved' : 'Save route'}
                className="w-8 h-8"
              >
                <Bookmark className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex flex-wrap gap-1.5">
                {entry.modes.map((m) => (
                  <TransportBadge key={m} mode={m} compact />
                ))}
              </div>
              <span className="text-xs font-extrabold text-[#101010]">
                {entry.totalMinutes} min · ₱{entry.totalFarePhp}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#F0F0F0]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onRepeatTrip(entry)}
                className="flex-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Repeat Route</span>
              </Button>
              <Button
                type="button"
                variant="muted"
                size="sm"
                onClick={() => onRemoveEntry(entry.id)}
                aria-label="Remove entry"
                className="w-10 px-0 text-[#858585] hover:text-[#101010]"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}

        {visible.length === 0 && (
          <div className="rounded-2xl bg-white border border-[#EAEAEA] p-10 text-center">
            <Clock className="w-7 h-7 text-[#858585] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#101010]">
              {filter === 'saved' ? 'No saved routes yet' : 'No recent journeys'}
            </p>
            <p className="text-xs text-[#858585] mt-1">
              Plan a commute and tap Save to keep your frequent Mabini routes here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
