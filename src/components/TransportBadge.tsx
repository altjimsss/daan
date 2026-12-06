import React from 'react';
import { Bike, Bus, CarFront, Footprints, Ship } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { TransportMode } from '@/types/daan';

interface TransportBadgeProps {
  mode: TransportMode;
  compact?: boolean;
}

const MODE_META: Record<
  TransportMode,
  {
    label: string;
    variant: 'default' | 'secondary' | 'dark' | 'outline';
    extraClass?: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  jeepney: {
    label: 'Jeepney',
    variant: 'default',
    Icon: Bus,
  },
  tricycle: {
    label: 'Tricycle',
    variant: 'secondary',
    extraClass: 'text-white',
    Icon: Bike,
  },
  bus: {
    label: 'Bus',
    variant: 'dark',
    Icon: CarFront,
  },
  walk: {
    label: 'Walk',
    variant: 'outline',
    extraClass: 'bg-muted text-[#333333]',
    Icon: Footprints,
  },
  boat: {
    label: 'Boat',
    variant: 'outline',
    extraClass: 'bg-[#E8F5FF] text-[#101010] border-[#CBE6FF]',
    Icon: Ship,
  },
};

export const TransportBadge: React.FC<TransportBadgeProps> = ({ mode, compact = false }) => {
  const { label, variant, extraClass, Icon } = MODE_META[mode];

  return (
    <Badge
      variant={variant}
      size={compact ? 'sm' : 'default'}
      className={extraClass}
    >
      <Icon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{label}</span>
    </Badge>
  );
};

export function getModeIcon(mode: TransportMode) {
  return MODE_META[mode].Icon;
}
