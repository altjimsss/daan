import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  ChevronRight,
  HelpCircle,
  Info,
  LocateFixed,
  LogOut,
  Radio,
  Shield,
} from 'lucide-react';
import { DaanLogo } from '@/components/DaanLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { GpsState, LiveShareSession } from '@/types/daan';

interface ProfileScreenProps {
  gps: GpsState;
  shareSession: LiveShareSession;
  savedCount: number;
  onRequestGps: () => void;
  onOpenShare: () => void;
  onOpenSaved: () => void;
  onReplayOnboarding: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  gps,
  shareSession,
  savedCount,
  onRequestGps,
  onOpenShare,
  onOpenSaved,
  onReplayOnboarding,
}) => {
  const [approachingAlerts, setApproachingAlerts] = useState(true);
  const [showGlossary, setShowGlossary] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [signedOutBanner, setSignedOutBanner] = useState(false);

  return (
    <div className="min-h-full bg-[#F5F5F5] pb-24">
      {/* Header */}
      <header className="bg-[#101010] text-white px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#B6FF00] p-0.5 shrink-0 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80"
              alt="Juan Commuter avatar"
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-extrabold truncate">Juan Commuter</h1>
            <p className="text-xs text-[#A3A3A3] truncate">
              Mabini, Batangas · Demo Profile
            </p>
          </div>
          <DaanLogo size={34} />
        </div>
      </header>

      <div className="px-4 py-4 space-y-4">
        {signedOutBanner && (
          <div className="rounded-2xl bg-[#B6FF00] text-[#101010] px-4 py-3 text-xs font-bold">
            Demo session reset. Authentication is not required in prototype mode.
          </div>
        )}

        {/* Saved & Live Sharing (iOS Grouped Inset List) */}
        <section className="rounded-2xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
          <button
            type="button"
            onClick={onOpenSaved}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left active:bg-[#F5F5F5] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Bookmark className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">Saved Routes & Places</p>
                <p className="text-xs text-[#858585]">{savedCount} saved commutes</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
          </button>

          <div className="h-[1px] bg-[#EFEFF0] ml-11" />

          <button
            type="button"
            onClick={onOpenShare}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left active:bg-[#F5F5F5] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Radio className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">Live Location Sharing</p>
                <p className="text-xs text-[#858585]">
                  {shareSession.isActive
                    ? `Active (${shareSession.recipients.length} recipient)`
                    : 'Not currently sharing'}
                </p>
              </div>
            </div>
            <Badge
              variant={shareSession.isActive ? 'default' : 'muted'}
              size="sm"
            >
              {shareSession.isActive ? 'Live' : 'Off'}
            </Badge>
          </button>
        </section>

        {/* Permissions & Notifications */}
        <section className="rounded-2xl bg-white border border-[#EAEAEA] divide-y divide-[#F0F0F0] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">Approaching-Stop Alerts</p>
                <p className="text-xs text-[#858585]">Remind me before my babaan</p>
              </div>
            </div>
            <Switch
              checked={approachingAlerts}
              onCheckedChange={setApproachingAlerts}
              aria-label="Toggle approaching-stop alerts"
            />
          </div>

          <button
            type="button"
            onClick={onRequestGps}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <LocateFixed className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">Browser Location Permission</p>
                <p className="text-xs text-[#858585]">
                  Status: <strong className="text-[#101010]">{gps.status}</strong>
                  {gps.accuracyMeters ? ` (±${gps.accuracyMeters}m)` : ''}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#101010] underline">Refresh</span>
          </button>
        </section>

        {/* Help, Glossary & About */}
        <section className="rounded-2xl bg-white border border-[#EAEAEA] divide-y divide-[#F0F0F0] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowGlossary((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <HelpCircle className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">Commuter Glossary & Help</p>
                <p className="text-xs text-[#858585]">Sakayan, Babaan, Pamasahe, TODA</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#858585]" />
          </button>

          {showGlossary && (
            <div className="px-4 py-3 bg-[#FAFAFA] text-xs text-[#333333] space-y-1.5">
              <p>
                <strong>Sakayan:</strong> Designated boarding point or terminal where jeepneys/tricycles pick up passengers.
              </p>
              <p>
                <strong>Babaan:</strong> Drop-off point or landmark where you alight. Say <em>"Para po!"</em> before your stop.
              </p>
              <p>
                <strong>Pamasahe:</strong> Transportation fare in Philippine pesos (₱).
              </p>
              <p>
                <strong>TODA:</strong> Tricycle Operators and Drivers Association (local tricycle terminal).
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onReplayOnboarding}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <Info className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">Replay Onboarding</p>
                <p className="text-xs text-[#858585]">View the 3-step DAAN intro guide</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#858585]" />
          </button>

          <button
            type="button"
            onClick={() => setShowAbout((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <Info className="w-4 h-4 text-[#101010]" />
              <div>
                <p className="text-sm font-bold text-[#101010]">About DAAN</p>
                <p className="text-xs text-[#858585]">Mabini, Batangas Pilot · v1.0 Prototype</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#858585]" />
          </button>

          {showAbout && (
            <div className="px-4 py-3 bg-[#FAFAFA] text-xs text-[#555555] leading-relaxed space-y-1.5">
              <p>
                <strong className="text-[#101010]">DAAN</strong> ("road" or "pathway" in Filipino)
                helps commuters understand exactly how to reach their destination using local
                public transportation.
              </p>
              <p>
                <Shield className="w-3.5 h-3.5 inline mr-1" />
                Live GPS uses your browser Geolocation API when permitted. Routes, fares, and
                multi-device live sharing are prototype demonstration features.
              </p>
            </div>
          )}
        </section>

        <Button
          type="button"
          variant="outline"
          onClick={() => setSignedOutBanner(true)}
          className="w-full text-xs text-[#333333]"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out (Demo)</span>
        </Button>
      </div>
    </div>
  );
};
