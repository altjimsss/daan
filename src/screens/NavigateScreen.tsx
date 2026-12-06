import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Moon,
  Navigation,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { DaanMap } from '@/components/DaanMap';
import { getModeIcon, TransportBadge } from '@/components/TransportBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { CommuteRoute, GpsState, Place } from '@/types/daan';

interface NavigateScreenProps {
  places: Place[];
  origin: Place;
  destination: Place;
  routes: CommuteRoute[];
  selectedRoute: CommuteRoute;
  isNavigating: boolean;
  gps: GpsState;
  onSelectRoute: (route: CommuteRoute) => void;
  onStartNavigation: () => void;
  onEndNavigation: () => void;
  onOpenSearch: () => void;
  onOpenShare: () => void;
  onSaveTrip: (route: CommuteRoute) => void;
}

export const NavigateScreen: React.FC<NavigateScreenProps> = ({
  places,
  origin,
  destination,
  routes,
  selectedRoute,
  isNavigating,
  gps,
  onSelectRoute,
  onStartNavigation,
  onEndNavigation,
  onOpenSearch,
  onOpenShare,
  onSaveTrip,
}) => {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [showFullJourney, setShowFullJourney] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [darkNavMap, setDarkNavMap] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const segments = selectedRoute.segments;
  const currentSegment = segments[Math.min(activeStepIndex, segments.length - 1)];
  const nextSegment = segments[activeStepIndex + 1] ?? null;

  const progressPercent = Math.round(((activeStepIndex + 1) / segments.length) * 100);
  const remainingMinutes = segments
    .slice(activeStepIndex)
    .reduce((sum, s) => sum + s.estimatedMinutes, 0);

  const handleStart = () => {
    setActiveStepIndex(0);
    setConfirmEnd(false);
    setShowFullJourney(false);
    onStartNavigation();
  };

  const handleSave = () => {
    onSaveTrip(selectedRoute);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  // ============================================================================
  // IMMERSIVE ACTIVE NAVIGATION MODE (Inspired by Reference 1 & Reference 2)
  // ============================================================================
  if (isNavigating && currentSegment) {
    const CurrentIcon = getModeIcon(currentSegment.mode);
    const isLastStep = activeStepIndex === segments.length - 1;

    return (
      <div className="fixed inset-0 z-50 bg-[#101010] text-white flex flex-col max-w-[460px] mx-auto animate-screen-enter">
        {/* Top Progress Header (Reference 1 & 2) */}
        <div className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 bg-[#101010]">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <button
              type="button"
              onClick={() => setConfirmEnd(true)}
              className="w-9 h-9 rounded-full bg-[#1F1F1F] text-white flex items-center justify-center active:scale-95"
              aria-label="End navigation"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex-1 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B6FF00]">
                Step {activeStepIndex + 1} of {segments.length} · Sample Guide
              </p>
              <p className="text-sm font-extrabold text-white truncate">
                To {destination.shortName}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDarkNavMap((v) => !v)}
              className="w-9 h-9 rounded-full bg-[#1F1F1F] text-[#B6FF00] flex items-center justify-center active:scale-95"
              aria-label="Toggle map theme"
            >
              {darkNavMap ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Sleek Progress Bar */}
          <div className="flex items-center gap-2.5">
            <div className="flex-1 h-2 rounded-full bg-[#262626] overflow-hidden">
              <div
                className="h-full bg-[#B6FF00] transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs font-extrabold text-[#B6FF00] tabular-nums">
              {progressPercent}%
            </span>
          </div>
        </div>

        {/* High-Contrast Instruction Card (Reference 1 inspired) */}
        <div className="px-4 pb-3">
          <div className="rounded-3xl bg-[#1D1D1D] border border-[#2E2E2E] p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#B6FF00] text-[#101010] px-3 py-1 text-xs font-extrabold">
                <CurrentIcon className="w-3.5 h-3.5" />
                <span>{currentSegment.routeLabel}</span>
              </div>
              <span className="text-xs font-bold text-[#A3A3A3]">
                ~{currentSegment.estimatedMinutes} min
                {currentSegment.estimatedFarePhp > 0 && ` · ₱${currentSegment.estimatedFarePhp}`}
              </span>
            </div>

            <p className="text-lg font-extrabold leading-snug text-white">
              {currentSegment.instruction}
            </p>

            {/* Sakayan -> Babaan */}
            <div className="mt-3 pt-3 border-t border-[#2E2E2E] grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#858585] block text-[10px] uppercase font-bold">
                  Sakayan (Board)
                </span>
                <span className="font-semibold text-white">{currentSegment.boardingPoint}</span>
              </div>
              <div>
                <span className="text-[#858585] block text-[10px] uppercase font-bold">
                  Babaan (Get Off)
                </span>
                <span className="font-semibold text-[#B6FF00]">{currentSegment.dropoffPoint}</span>
              </div>
            </div>

            {/* Approaching-Stop Reminder Banner */}
            <div className="mt-3 rounded-2xl bg-[#B6FF00]/15 border border-[#B6FF00]/40 px-3 py-2 flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#B6FF00] shrink-0" />
              <p className="text-xs font-semibold text-[#E8FFAD]">
                {currentSegment.approachingTip}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Map Area */}
        <div className="relative flex-1 mx-4 rounded-3xl overflow-hidden border border-[#2E2E2E]">
          <DaanMap
            places={places}
            activeRoute={selectedRoute}
            activeSegmentIndex={activeStepIndex}
            userLocation={gps.coordinates ?? origin.coordinates}
            isGpsLive={gps.status === 'active'}
            darkMode={darkNavMap}
            showControls={true}
            controlsPosition="right"
          />

          {/* ETA Floating Pill */}
          <div className="absolute top-3 left-3 z-[450] rounded-full bg-[#101010]/90 backdrop-blur-sm border border-[#333333] px-3 py-1.5 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#B6FF00]" />
            <span className="text-xs font-extrabold text-white">
              {remainingMinutes} min left
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenShare}
            className="absolute top-3 right-3 z-[450] rounded-full bg-[#B6FF00] text-[#101010] px-3 py-1.5 text-xs font-extrabold flex items-center gap-1.5 shadow-md active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
        </div>

        {/* Next Step Preview + Controls */}
        <div className="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#101010] space-y-2.5">
          {nextSegment && (
            <div className="flex items-center justify-between rounded-2xl bg-[#1A1A1A] px-3.5 py-2 text-xs">
              <span className="text-[#858585] font-semibold">
                Next: <strong className="text-white">{nextSegment.routeLabel}</strong>
              </span>
              <span className="text-[#B6FF00] font-bold">{nextSegment.boardingPoint}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeStepIndex === 0}
              onClick={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
              className="px-4 py-3 rounded-2xl bg-[#1F1F1F] text-white text-xs font-bold disabled:opacity-40 active:scale-95"
            >
              Prev
            </button>

            <button
              type="button"
              onClick={() => setShowFullJourney(true)}
              className="px-3.5 py-3 rounded-2xl bg-[#1F1F1F] text-white text-xs font-bold active:scale-95"
            >
              All Steps
            </button>

            {!isLastStep ? (
              <button
                type="button"
                onClick={() => setActiveStepIndex((i) => Math.min(segments.length - 1, i + 1))}
                className="flex-1 py-3 rounded-2xl bg-[#B6FF00] text-[#101010] text-sm font-extrabold flex items-center justify-center gap-1.5 active:scale-95"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onEndNavigation}
                className="flex-1 py-3 rounded-2xl bg-[#B6FF00] text-[#101010] text-sm font-extrabold flex items-center justify-center gap-1.5 active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Arrived · Finish</span>
              </button>
            )}
          </div>
        </div>

        {/* Full Journey Drawer */}
        {showFullJourney && (
          <div className="fixed inset-0 z-[600] bg-black/70 backdrop-blur-[2px] flex items-end justify-center animate-backdrop-enter">
            <div className="w-full max-w-[460px] bg-white text-[#101010] rounded-t-3xl p-5 max-h-[75dvh] overflow-y-auto animate-sheet-enter">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-extrabold">Full Journey Steps</h2>
                <button
                  type="button"
                  onClick={() => setShowFullJourney(false)}
                  className="w-8 h-8 rounded-full bg-[#F5F5F5] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                {segments.map((seg, idx) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      setActiveStepIndex(idx);
                      setShowFullJourney(false);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border ${
                      idx === activeStepIndex
                        ? 'border-[#101010] bg-[#B6FF00]/20'
                        : 'border-[#EAEAEA] bg-[#F9F9F9]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold">
                        {seg.order}. {seg.routeLabel}
                      </span>
                      <span className="text-xs font-bold text-[#858585]">
                        {seg.estimatedMinutes} min
                      </span>
                    </div>
                    <p className="text-xs text-[#333333]">{seg.instruction}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* End Navigation Confirmation Dialog */}
        {confirmEnd && (
          <div className="fixed inset-0 z-[600] bg-black/70 flex items-center justify-center p-5">
            <div className="w-full max-w-[340px] bg-white text-[#101010] rounded-3xl p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <AlertTriangle className="w-5 h-5 text-[#101010]" />
                <h2 className="text-base font-extrabold">End Navigation?</h2>
              </div>
              <p className="text-xs text-[#555555] leading-relaxed">
                You will return to the route overview for {destination.shortName}.
              </p>
              <div className="grid grid-cols-2 gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setConfirmEnd(false)}
                  className="py-2.5 rounded-xl bg-[#F5F5F5] text-xs font-bold text-[#101010]"
                >
                  Keep Going
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmEnd(false);
                    onEndNavigation();
                  }}
                  className="py-2.5 rounded-xl bg-[#101010] text-xs font-bold text-[#B6FF00]"
                >
                  End Trip
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // ROUTE PLANNING & STEP-BY-STEP RESULTS VIEW (Reference 2 inspired)
  // ============================================================================
  return (
    <div className="flex flex-col min-h-full bg-[#F5F5F5] pb-24">
      {/* Top Interactive Route Map */}
      <div className="relative h-[250px] w-full bg-[#EAECE8] shrink-0">
        <DaanMap
          places={places}
          activeRoute={selectedRoute}
          userLocation={gps.coordinates ?? origin.coordinates}
          isGpsLive={gps.status === 'active'}
          showControls={true}
          controlsPosition="right"
        />

        {/* Floating Origin -> Destination Header Pill */}
        <div className="absolute top-3 left-3 right-3 z-[450] flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex-1 flex items-center gap-2.5 bg-white/95 backdrop-blur-sm border border-[#E5E5E5] rounded-2xl px-3.5 py-2.5 shadow-sm text-left active:scale-[0.99]"
          >
            <ArrowLeft className="w-4 h-4 text-[#101010] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#101010] truncate">
                {origin.shortName} → {destination.shortName}
              </p>
              <p className="text-[11px] text-[#858585] truncate">Tap to change origin or destination</p>
            </div>
          </button>
        </div>
      </div>

      {/* Bottom Sheet Content */}
      <div className="relative z-10 -mt-5 rounded-t-[28px] bg-white px-4 pt-2.5 pb-6 shadow-[0_-6px_24px_rgba(16,16,16,0.06)] flex-1">
        <div className="w-9 h-[5px] bg-[#D1D1D6] rounded-full mx-auto mb-3.5" />

        {/* Route Alternatives Selector */}
        {routes.length > 1 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3">
            {routes.map((route) => {
              const active = route.id === selectedRoute.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => onSelectRoute(route)}
                  className={`shrink-0 rounded-2xl px-3.5 py-2 border text-left transition-all ${
                    active
                      ? 'bg-[#101010] text-white border-[#101010]'
                      : 'bg-[#F5F5F5] text-[#101010] border-[#E5E5E5]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        active ? 'bg-[#B6FF00] text-[#101010]' : 'bg-white text-[#333333]'
                      }`}
                    >
                      {route.summaryTag}
                    </span>
                    <span className="text-xs font-extrabold">₱{route.totalFarePhp}</span>
                  </div>
                  <p className="text-xs font-semibold mt-1 opacity-90">
                    {route.totalMinutes} min ·{' '}
                    {route.transfers === 0 ? 'Direct' : `${route.transfers} transfer`}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Route Summary Header */}
        <Card className="bg-muted border-transparent p-3.5 mb-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[#101010]">
                  {selectedRoute.totalMinutes} min
                </span>
                <span className="text-base font-extrabold text-[#333333]">
                  · ₱{selectedRoute.totalFarePhp}
                </span>
              </div>
              <p className="text-xs text-[#858585] mt-0.5">
                {selectedRoute.transfers === 0
                  ? 'No transfers'
                  : `${selectedRoute.transfers} transfer`}{' '}
                · {selectedRoute.walkingMeters}m total walk ·{' '}
                <span className="font-semibold text-[#333333]">Sample Route</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="rounded-xl bg-white border border-[#E5E5E5] px-3 py-2 text-xs font-bold text-[#101010] active:scale-95"
            >
              {savedNotice ? 'Saved!' : 'Save'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {selectedRoute.modes.map((m) => (
              <TransportBadge key={m} mode={m} compact />
            ))}
          </div>
        </Card>

        {/* Visual Commuting Timeline: "Your Journey" */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-[#101010]">Your Journey (Step-by-Step)</h2>
            <span className="text-[11px] font-medium text-[#858585]">
              {selectedRoute.segments.length} steps
            </span>
          </div>

          <div className="space-y-0">
            {selectedRoute.segments.map((seg, idx) => {
              const Icon = getModeIcon(seg.mode);
              const isLast = idx === selectedRoute.segments.length - 1;

              return (
                <div key={seg.id} className="flex gap-3">
                  {/* Timeline Spine */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 ${
                        seg.mode === 'jeepney'
                          ? 'bg-[#B6FF00] border-[#101010] text-[#101010]'
                          : seg.mode === 'walk'
                          ? 'bg-white border-[#858585] text-[#333333]'
                          : 'bg-[#101010] border-[#101010] text-[#B6FF00]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {!isLast && (
                      <div
                        className={`w-0.5 flex-1 my-1 ${
                          seg.mode === 'walk'
                            ? 'border-l-2 border-dotted border-[#858585]'
                            : 'bg-[#101010]'
                        }`}
                      />
                    )}
                  </div>

                  {/* Step Details */}
                  <div className={`flex-1 ${!isLast ? 'pb-4' : 'pb-1'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#101010]">
                        {seg.order}. {seg.routeLabel}
                      </span>
                      <span className="text-xs font-bold text-[#333333] shrink-0">
                        {seg.estimatedMinutes} min
                        {seg.estimatedFarePhp > 0 ? ` · ₱${seg.estimatedFarePhp}` : ' · Free'}
                      </span>
                    </div>

                    <p className="text-xs text-[#555555] mt-1 leading-relaxed">{seg.instruction}</p>

                    <div className="mt-2 rounded-xl bg-[#F5F5F5] px-3 py-2 text-[11px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#858585]">Sakayan:</span>
                        <span className="font-bold text-[#101010] text-right">
                          {seg.boardingPoint}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#858585]">Babaan:</span>
                        <span className="font-bold text-[#101010] text-right">
                          {seg.dropoffPoint}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onOpenShare}
            className="w-12 px-0 bg-muted shrink-0"
            aria-label="Share live location"
          >
            <Share2 className="w-5 h-5" />
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={handleStart}
            className="flex-1 font-extrabold"
          >
            <Navigation className="w-4 h-4 stroke-[2.5]" />
            <span>Start Step-by-Step Guide</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
