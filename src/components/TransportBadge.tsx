import React from 'react';
import { Bus, Footprints, Ship, CarFront, Bike } from 'lucide-react';
import type { TransportMode } from '../types/daan';

interface TransportBadgeProps {
  mode: TransportMode;
  compact?: boolean;
}

const MODE_META: Record<
  TransportMode,
  { label: string; bg: string; text: string; Icon: React.FC<{ className?: string }> }
> = {
  jeepney: {
    label: 'Jeepney',
    bg: 'bg-[#B6FF00] text-[#101010]',
    text: 'Jeepney',
    Icon: Bus,
  },
  tricycle: {
    label: 'Tricycle',
    bg: 'bg-[#101010] text-white',
    text: 'Tricycle',
    Icon: Bike,
  },
  bus: {
    label: 'Bus',
    bg: 'bg-[#333333] text-white',
    text: 'Bus',
    Icon: CarFront,
  },
  walk: {
    label: 'Walk',
    bg: 'bg-[#F5F5F5] text-[#333333] border border-[#E0E0E0]',
    text: 'Walk',
    Icon: Footprints,
  },
  boat: {
    label: 'Boat',
    bg: 'bg-[#E8F5FF] text-[#101010] border border-[#CBE6FF]',
    text: 'Boat',
    Icon: Ship,
  },
};

export const TransportBadge: React.FC<TransportBadgeProps> = ({ mode, compact = false }) => {
  const { label, bg, Icon } = MODE_META[mode];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold tracking-tight ${bg} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{label}</span>
    </span>
  );
};

export function getModeIcon(mode: TransportMode) {
  return MODE_META[mode].Icon;
}
