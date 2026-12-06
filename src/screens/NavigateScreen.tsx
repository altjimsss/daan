import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Footprints,
  ListOrdered,
  MapPin,
  Moon,
  Navigation,
  Pause,
  Play,
  Repeat,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { DaanMap } from '@/components/DaanMap';
import { getModeIcon, TransportBadge } from '@/components/TransportBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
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
  const [previewStepIndex, setPreviewStepIndex] = useState(0);
  const [segmentProgress, setSegmentProgress] = useState(0);
  const [bounceStop, setBounceStop] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [showFullJourney, setShowFullJourney] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [darkNavMap, setDarkNavMap] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const segments = selectedRoute.segments;
  const currentSegment = segments[Math.min(activeStepIndex, segments.length - 1)];
  const nextSegment = segments[activeStepIndex + 1] ?? null;

  // Prototype simulation: move line along current segment -> bounce stop icon -> auto-next
  useEffect(() => {
    if (!isNavigating || !isAutoPlaying) return;
    setSegmentProgress(0);
    setBounceStop(false);

    let progress = 0;
    let bounceTimeout: ReturnType<typeof setTimeout> | null = null;

    const interval = setInterval(() => {
      progress += 0.025;
      if (progress >= 1) {
        setSegmentProgress(1);
        setBounceStop(true);
        clearInterval(interval);

        bounceTimeout = setTimeout(() => {
          setBounceStop(false);
          if (activeStepIndex < segments.length - 1) {
            setActiveStepIndex((prev) => Math.min(segments.length - 1, prev + 1));
          } else {
            setIsAutoPlaying(false);
          }
        }, 700);
      } else {
        setSegmentProgress(progress);
      }
    }, 85);

    return () => {
      clearInterval(interval);
      if (bounceTimeout) clearTimeout(bounceTimeout);
    };
  }, [isNavigating, isAutoPlaying, activeStepIndex, segments.length]);

  const progressPercent = Math.round(((activeStepIndex + 1) / segments.length) * 100);
  const remainingMinutes = segments
    .slice(activeStepIndex)
    .reduce((sum, s) => sum + s.estimatedMinutes, 0);

  const handleStart = () => {
    setActiveStepIndex(0);
    setSegmentProgress(0);
    setBounceStop(false);
    setIsAutoPlaying(true);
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
  // IMMERSIVE ACTIVE STEP-BY-STEP GUIDE (Map-First + Dark iOS Sheet)
  // ============================================================================
  if (isNavigating && currentSegment) {
    const CurrentIcon = getModeIcon(currentSegment.mode);
    const isLastStep = activeStepIndex === segments.length - 1;

    return (
      <div className="fixed inset-0 z-50 bg-[#101010] text-white flex flex-col max-w-[460px] mx-auto animate-screen-enter">
        {/* Top Map Half with Floating iOS Controls */}
        <div className="relative flex-1 min-h-[38%] bg-[#1A1A1A]">
          <DaanMap
            places={places}
            activeRoute={selectedRoute}
            activeSegmentIndex={activeStepIndex}
            segmentProgress={segmentProgress}
            bounceStop={bounceStop}
            userLocation={gps.coordinates ?? origin.coordinates}
            isGpsLive={gps.status === 'active'}
            darkMode={darkNavMap}
            showControls={true}
            controlsPosition="right"
          />

          {/* Floating Frosted Header Bar */}
          <div className="absolute top-0 left-0 right-0 z-[450] px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 pointer-events-none">
            <button
              type="button"
              onClick={() => setConfirmEnd(true)}
              className="pointer-events-auto w-10 h-10 rounded-full bg-[#101010]/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center shadow-lg active:scale-90 transition-transform"
              aria-label="End navigation"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pointer-events-auto flex-1 max-w-[230px] rounded-full bg-[#101010]/85 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-center shadow-lg">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#B6FF00]">
                Step {activeStepIndex + 1} of {segments.length} · {progressPercent}%
              </p>
              <p className="text-xs font-bold text-white truncate">To {destination.shortName}</p>
            </div>

            <button
              type="button"
              onClick={() => setDarkNavMap((v) => !v)}
              className="pointer-events-auto w-10 h-10 rounded-full bg-[#101010]/85 backdrop-blur-md border border-white/15 text-[#B6FF00] flex items-center justify-center shadow-lg active:scale-90 transition-transform"
              aria-label="Toggle map theme"
            >
              {darkNavMap ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Bottom-left ETA, Simulation Play/Pause & Share Floating Pills */}
          <div className="absolute bottom-4 left-3.5 z-[450] flex items-center gap-2">
            <div className="rounded-full bg-[#101010]/90 backdrop-blur-md border border-white/15 px-3 py-1.5 flex items-center gap-1.5 shadow-md">
              <Clock className="w-3.5 h-3.5 text-[#B6FF00]" />
              <span className="text-xs font-extrabold text-white">{remainingMinutes} min left</span>
            </div>
            <button
              type="button"
              onClick={() => setIsAutoPlaying((p) => !p)}
              className="rounded-full bg-[#101010]/90 backdrop-blur-md border border-white/15 text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
              aria-label={isAutoPlaying ? 'Pause route simulation' : 'Play route simulation'}
            >
              {isAutoPlaying ? (
                <Pause className="w-3.5 h-3.5 text-[#B6FF00]" />
              ) : (
                <Play className="w-3.5 h-3.5 text-[#B6FF00]" />
              )}
              <span>{isAutoPlaying ? 'Demo Live' : 'Paused'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenShare}
              className="rounded-full bg-[#B6FF00] text-[#101010] px-3 py-1.5 text-xs font-extrabold flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Bottom Dark iOS Instruction Sheet */}
        <div className="relative z-10 -mt-3 rounded-t-[28px] bg-[#141414] border-t border-white/10 px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.45)] space-y-3">
          {/* Grabber */}
          <div className="w-9 h-[5px] bg-[#3A3A3C] rounded-full mx-auto" />

          {/* Segmented Step Progress Bar */}
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}>
            {segments.map((seg, idx) => (
              <button
                key={seg.id}
                type="button"
                aria-label={`Jump to step ${idx + 1}`}
                onClick={() => setActiveStepIndex(idx)}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  idx <= activeStepIndex ? 'bg-[#B6FF00]' : 'bg-[#2C2C2E]'
                )}
              />
            ))}
          </div>

          {/* Active Step Hero Card */}
          <div key={currentSegment.id} className="space-y-3 animate-screen-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B6FF00] text-[#101010] px-3 py-1 text-xs font-extrabold">
                <CurrentIcon className="w-3.5 h-3.5" />
                <span>{currentSegment.routeLabel}</span>
              </span>
              <span className="text-xs font-bold text-[#A1A1AA]">
                ~{currentSegment.estimatedMinutes} min
                {currentSegment.estimatedFarePhp > 0
                  ? ` · ₱${currentSegment.estimatedFarePhp}`
                  : ' · Free'}
              </span>
            </div>

            <p className="text-[19px] font-extrabold leading-snug text-white tracking-tight">
              {currentSegment.instruction}
            </p>

            {/* Sakayan -> Babaan Connector */}
            <div className="rounded-2xl bg-[#1E1E20] border border-white/5 p-3.5 space-y-2">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-white bg-[#1E1E20] shrink-0" />
                <span className="text-[#8E8E93] w-16 shrink-0 font-semibold">Sakayan</span>
                <span className="font-bold text-white truncate">{currentSegment.boardingPoint}</span>
              </div>
              <div className="ml-[4px] h-2.5 border-l-2 border-dotted border-[#48484A]" />
              <div className="flex items-center gap-2.5 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B6FF00] shrink-0" />
                <span className="text-[#8E8E93] w-16 shrink-0 font-semibold">Babaan</span>
                <span className="font-bold text-[#B6FF00] truncate">
                  {currentSegment.dropoffPoint}
                </span>
              </div>
            </div>

            {/* Approaching-Stop Reminder */}
            <div className="rounded-2xl bg-[#B6FF00]/12 border border-[#B6FF00]/30 px-3.5 py-2.5 flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#B6FF00] shrink-0" />
              <p className="text-xs font-semibold text-[#E8FFAD] leading-snug">
                {currentSegment.approachingTip}
              </p>
            </div>
          </div>

          {/* Next Step Preview */}
          {nextSegment && (
            <div className="flex items-center justify-between rounded-xl bg-[#1C1C1E] px-3 py-2 text-[11px]">
              <span className="text-[#8E8E93] font-semibold truncate">
                Up next: <strong className="text-white">{nextSegment.routeLabel}</strong>
              </span>
              <span className="text-[#B6FF00] font-bold shrink-0 ml-2">
                {nextSegment.estimatedMinutes} min
              </span>
            </div>
          )}

          {/* Action Controls */}
          <div className="flex items-center gap-2 pt-0.5">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={activeStepIndex === 0}
              onClick={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
              className="bg-[#242426] text-white border border-white/10 px-4"
            >
              Prev
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setShowFullJourney(true)}
              className="bg-[#242426] text-white border border-white/10 px-3.5"
              aria-label="View all steps"
            >
              <ListOrdered className="w-4 h-4" />
            </Button>

            {!isLastStep ? (
              <Button
                type="button"
                size="lg"
                onClick={() => setActiveStepIndex((i) => Math.min(segments.length - 1, i + 1))}
                className="flex-1 font-extrabold"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                onClick={onEndNavigation}
                className="flex-1 font-extrabold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Arrived · Finish</span>
              </Button>
            )}
          </div>
        </div>

        {/* Full Journey Drawer */}
        {showFullJourney && (
          <div className="fixed inset-0 z-[600] bg-black/70 backdrop-blur-[2px] flex items-end justify-center animate-backdrop-enter">
            <div className="w-full max-w-[460px] bg-white text-[#101010] rounded-t-[28px] p-5 max-h-[75dvh] overflow-y-auto animate-sheet-enter">
              <div className="w-9 h-[5px] bg-[#D1D1D6] rounded-full mx-auto mb-3" />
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
              <div className="space-y-2.5">
                {segments.map((seg, idx) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      setActiveStepIndex(idx);
                      setShowFullJourney(false);
                    }}
                    className={cn(
                      'w-full text-left p-3.5 rounded-2xl border transition-all active:scale-[0.98]',
                      idx === activeStepIndex
                        ? 'border-[#101010] bg-[#B6FF00]/25'
                        : 'border-[#EAEAEA] bg-[#F9F9F9]'
                    )}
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
          <div className="fixed inset-0 z-[600] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-5 animate-backdrop-enter">
            <div className="w-full max-w-[340px] bg-white text-[#101010] rounded-3xl p-5 animate-screen-enter">
              <div className="flex items-center gap-2.5 mb-2">
                <AlertTriangle className="w-5 h-5 text-[#101010]" />
                <h2 className="text-base font-extrabold">End Navigation?</h2>
              </div>
              <p className="text-xs text-[#555555] leading-relaxed">
                You will return to the route overview for {destination.shortName}.
              </p>
              <div className="grid grid-cols-2 gap-2.5 mt-5">
                <Button type="button" variant="muted" size="sm" onClick={() => setConfirmEnd(false)}>
                  Keep Going
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setConfirmEnd(false);
                    onEndNavigation();
                  }}
                >
                  End Trip
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // ROUTE PLANNING & STEP-BY-STEP RESULTS VIEW
  // ============================================================================
  return (
    <div className="flex flex-col min-h-full bg-[#F5F5F5] pb-28">
      {/* Top Interactive Route Map */}
      <div className="relative h-[255px] w-full bg-[#EAECE8] shrink-0">
        <DaanMap
          places={places}
          activeRoute={selectedRoute}
          activeSegmentIndex={previewStepIndex}
          userLocation={gps.coordinates ?? origin.coordinates}
          isGpsLive={gps.status === 'active'}
          showControls={true}
          controlsPosition="right"
        />

        {/* Floating Origin -> Destination Header Pill */}
        <div className="absolute top-0 left-0 right-0 z-[450] px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center gap-3 bg-white/90 backdrop-blur-xl border border-white/80 ring-1 ring-black/5 rounded-2xl px-3.5 py-2.5 shadow-[0_6px_20px_rgba(16,16,16,0.1)] text-left active:scale-[0.98] transition-all"
          >
            <div className="w-8 h-8 rounded-full bg-[#F5F5F5] flex items-center justify-center shrink-0">
              <ArrowLeft className="w-4 h-4 text-[#101010]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#101010] truncate">
                {origin.shortName} → {destination.shortName}
              </p>
              <p className="text-[11px] text-[#858585] truncate">
                Tap to edit sakayan or destination
              </p>
            </div>
            <Badge size="xs" variant="muted">
              Edit
            </Badge>
          </button>
        </div>

        {/* Floating Quick Summary Pill on Map */}
        <div className="absolute bottom-7 left-3.5 z-[450] rounded-full bg-[#101010]/90 backdrop-blur-md text-white px-3.5 py-1.5 flex items-center gap-2 shadow-md">
          <span className="w-2 h-2 rounded-full bg-[#B6FF00]" />
          <span className="text-xs font-extrabold">
            {selectedRoute.totalMinutes} min · ₱{selectedRoute.totalFarePhp}
          </span>
        </div>
      </div>

      {/* Bottom Sheet Content */}
      <div className="relative z-10 -mt-5 rounded-t-[28px] bg-white px-4 pt-2.5 pb-6 shadow-[0_-6px_24px_rgba(16,16,16,0.06)] flex-1">
        <div className="w-9 h-[5px] bg-[#D1D1D6] rounded-full mx-auto mb-4" />

        {/* Route Alternatives Segmented Cards */}
        {routes.length > 1 && (
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {routes.map((route) => {
              const active = route.id === selectedRoute.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => {
                    onSelectRoute(route);
                    setPreviewStepIndex(0);
                  }}
                  className={cn(
                    'rounded-2xl p-3 border text-left transition-all duration-200 active:scale-[0.97]',
                    active
                      ? 'bg-[#101010] text-white border-[#101010] shadow-sm'
                      : 'bg-[#F5F5F5] text-[#101010] border-transparent hover:border-[#E0E0E0]'
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={cn(
                        'text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full',
                        active ? 'bg-[#B6FF00] text-[#101010]' : 'bg-white text-[#333333]'
                      )}
                    >
                      {route.summaryTag}
                    </span>
                    <span className="text-sm font-extrabold">₱{route.totalFarePhp}</span>
                  </div>
                  <p className="text-xs font-bold mt-2">
                    {route.totalMinutes} min ·{' '}
                    <span className={active ? 'text-[#A3A3A3]' : 'text-[#858585]'}>
                      {route.transfers === 0 ? 'Direct' : `${route.transfers} transfer`}
                    </span>
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Route Overview Card + Mode Chain */}
        <Card className="bg-[#F5F5F5] border-transparent p-4 mb-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[26px] font-extrabold tracking-tight text-[#101010] leading-none">
                  {selectedRoute.totalMinutes} min
                </span>
                <span className="text-base font-extrabold text-[#333333]">
                  · ₱{selectedRoute.totalFarePhp}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-[#6E6E73] font-medium">
                <span className="inline-flex items-center gap-1">
                  <Repeat className="w-3.5 h-3.5" />
                  {selectedRoute.transfers === 0
                    ? 'Direct ride'
                    : `${selectedRoute.transfers} transfer`}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Footprints className="w-3.5 h-3.5" />
                  {selectedRoute.walkingMeters}m walk
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSave}
              className="rounded-full shrink-0"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{savedNotice ? 'Saved!' : 'Save'}</span>
            </Button>
          </div>

          {/* Visual Mode Sequence Strip */}
          <div className="flex items-center flex-wrap gap-1.5 mt-3.5 pt-3 border-t border-black/5">
            {selectedRoute.segments.map((seg, idx) => (
              <React.Fragment key={seg.id}>
                <TransportBadge mode={seg.mode} compact />
                {idx < selectedRoute.segments.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#858585]" />
                )}
              </React.Fragment>
            ))}
          </div>
        </Card>

        {/* Primary CTA Row (Accessible Above Timeline) */}
        <div className="flex items-center gap-2.5 mb-6">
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
            className="flex-1 font-extrabold shadow-[0_6px_18px_rgba(182,255,0,0.35)]"
          >
            <Navigation className="w-4 h-4 stroke-[2.5]" />
            <span>Start Step-by-Step Guide</span>
          </Button>
        </div>

        {/* Interactive Step-by-Step Timeline: "Your Journey" */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#101010]">Your Journey</h2>
              <p className="text-[11px] text-[#858585]">
                Tap any step to highlight it on the map · Sample Data
              </p>
            </div>
            <Badge variant="muted" size="sm">
              {selectedRoute.segments.length} steps
            </Badge>
          </div>

          <div className="space-y-0">
            {selectedRoute.segments.map((seg, idx) => {
              const Icon = getModeIcon(seg.mode);
              const isSelected = previewStepIndex === idx;
              const isLast = idx === selectedRoute.segments.length - 1;
              const isTransfer = idx > 0 && seg.mode !== 'walk';

              return (
                <div key={seg.id} className="flex gap-3">
                  {/* Vertical Trail Spine on the Left */}
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setPreviewStepIndex(idx)}
                      aria-label={`Highlight step ${seg.order}`}
                      className={cn(
                        'w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2 transition-transform active:scale-95',
                        seg.mode === 'jeepney'
                          ? 'bg-[#B6FF00] border-[#101010] text-[#101010]'
                          : seg.mode === 'walk'
                          ? 'bg-white border-[#858585] text-[#333333]'
                          : 'bg-[#101010] border-[#101010] text-[#B6FF00]',
                        isSelected && 'ring-4 ring-[#B6FF00]/45'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                    {!isLast && (
                      <div
                        className={cn(
                          'w-0.5 flex-1 my-1.5',
                          seg.mode === 'walk'
                            ? 'border-l-2 border-dotted border-[#858585]'
                            : 'bg-[#101010]'
                        )}
                      />
                    )}
                  </div>

                  {/* Step Content */}
                  <button
                    type="button"
                    onClick={() => setPreviewStepIndex(idx)}
                    className={cn(
                      'flex-1 text-left rounded-2xl transition-all duration-200',
                      !isLast ? 'pb-5' : 'pb-1'
                    )}
                  >
                    {isTransfer && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mb-1.5 rounded-full bg-[#101010]/5 text-[10px] font-bold text-[#333333]">
                        <Repeat className="w-3 h-3 text-[#101010]" />
                        <span>Transfer at {seg.boardingPoint}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#101010]">
                        {seg.order}. {seg.routeLabel}
                      </span>
                      <span className="text-xs font-bold text-[#333333] shrink-0">
                        {seg.estimatedMinutes} min
                        {seg.estimatedFarePhp > 0 ? ` · ₱${seg.estimatedFarePhp}` : ' · Free'}
                      </span>
                    </div>

                    <p className="text-xs text-[#555555] mt-1 leading-relaxed">
                      {seg.instruction}
                    </p>

                    <div
                      className={cn(
                        'mt-2 rounded-2xl px-3.5 py-2.5 text-[11px] space-y-1 transition-colors',
                        isSelected
                          ? 'bg-[#B6FF00]/20 border border-[#101010]/15'
                          : 'bg-[#F5F5F5]'
                      )}
                    >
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

                    {isSelected && seg.landmarks.length > 0 && (
                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        <MapPin className="w-3 h-3 text-[#858585] shrink-0" />
                        {seg.landmarks.map((lm) => (
                          <span
                            key={lm}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[#555555]"
                          >
                            {lm}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
