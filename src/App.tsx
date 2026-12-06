import { useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { DaanLogo } from './components/DaanLogo';
import { LiveShareSheet } from './components/LiveShareSheet';
import { OnboardingScreen } from './components/OnboardingScreen';
import {
  findRoutesForPair,
  SAMPLE_ACTIVITIES,
  SAMPLE_PLACES,
  SAMPLE_QUICK_PLACES,
} from './data/mabiniSampleData';
import { ActivityScreen } from './screens/ActivityScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { HomeScreen } from './screens/HomeScreen';
import { NavigateScreen } from './screens/NavigateScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SearchScreen } from './screens/SearchScreen';
import { buildShareLink, requestBrowserLocation } from './services/locationService';
import { fetchOsmRouteGeometry } from './services/osmService';
import type {
  ActivityEntry,
  CommuteRoute,
  GpsState,
  LiveShareSession,
  NavTab,
  Place,
} from './types/daan';

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('daan_onboarding_done') !== '1';
  });
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const [origin, setOrigin] = useState<Place>(SAMPLE_PLACES[0]); // Mabini Poblacion
  const [destination, setDestination] = useState<Place>(SAMPLE_PLACES[2]); // Anilao Pier
  const [recentPlaceIds, setRecentPlaceIds] = useState<string[]>([
    'anilao-pier',
    'gulugod-baboy-trail',
    'mabini-public-market',
  ]);
  const [activities, setActivities] = useState<ActivityEntry[]>(SAMPLE_ACTIVITIES);

  const baseRoutes = useMemo(
    () => findRoutesForPair(origin, destination),
    [origin, destination]
  );
  const [osrmPath, setOsrmPath] = useState<[number, number][] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setOsrmPath(null);
    fetchOsmRouteGeometry(origin.coordinates, destination.coordinates, 'driving', controller.signal)
      .then((res) => {
        if (res && !controller.signal.aborted) {
          setOsrmPath(res.path);
        }
      })
      .catch(() => {
        // Fallback silently to sample segment coordinates
      });
    return () => controller.abort();
  }, [origin, destination]);

  const routes = useMemo(() => {
    if (!osrmPath || osrmPath.length < 2) return baseRoutes;
    return baseRoutes.map((route) => {
      if (route.segments.length === 1) {
        return {
          ...route,
          segments: [{ ...route.segments[0], path: osrmPath }],
        };
      }
      // Snap main transit leg to real OSRM road geometry
      const mainIdx = route.segments.findIndex((s) => s.mode !== 'walk');
      if (mainIdx === -1) return route;
      return {
        ...route,
        segments: route.segments.map((seg, i) =>
          i === mainIdx ? { ...seg, path: osrmPath } : seg
        ),
      };
    });
  }, [baseRoutes, osrmPath]);

  const [selectedRouteId, setSelectedRouteId] = useState<string>(routes[0].id);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0],
    [routes, selectedRouteId]
  );

  const [gps, setGps] = useState<GpsState>({
    status: 'idle',
    coordinates: null,
    accuracyMeters: null,
    lastUpdated: null,
    errorMessage: null,
  });

  const [shareSession, setShareSession] = useState<LiveShareSession>({
    isActive: false,
    shareId: '',
    shareUrl: '',
    durationMinutes: 30,
    startedAt: null,
    expiresAt: null,
    recipients: [],
    isPrototypeBroadcast: true,
  });

  // Brief branded splash screen on first load
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 950);
    return () => clearTimeout(timer);
  }, []);

  const handleRequestGps = () => {
    requestBrowserLocation(setGps);
  };

  const pushRecentPlace = (placeId: string) => {
    setRecentPlaceIds((prev) => [placeId, ...prev.filter((id) => id !== placeId)].slice(0, 4));
  };

  const handleSelectDestination = (dest: Place) => {
    const nextOrigin =
      dest.id === origin.id
        ? SAMPLE_PLACES.find((p) => p.id !== dest.id) ?? origin
        : origin;
    setOrigin(nextOrigin);
    setDestination(dest);
    const nextRoutes = findRoutesForPair(nextOrigin, dest);
    setSelectedRouteId(nextRoutes[0].id);
    pushRecentPlace(dest.id);
    setIsSearchOpen(false);
    setIsNavigating(false);
    setActiveTab('navigate');
  };

  const handleConfirmRoute = (newOrigin: Place, newDest: Place) => {
    setOrigin(newOrigin);
    setDestination(newDest);
    const nextRoutes = findRoutesForPair(newOrigin, newDest);
    setSelectedRouteId(nextRoutes[0].id);
    pushRecentPlace(newDest.id);
    setIsSearchOpen(false);
    setIsNavigating(false);
    setActiveTab('navigate');
  };

  const handleSaveTrip = (route: CommuteRoute) => {
    const newEntry: ActivityEntry = {
      id: `act-${Date.now()}`,
      routeId: route.id,
      originName: route.originName,
      destinationName: route.destinationName,
      destinationId: route.destinationId,
      dateLabel: 'Just now',
      modes: route.modes,
      totalFarePhp: route.totalFarePhp,
      totalMinutes: route.totalMinutes,
      isSaved: true,
      isSampleData: route.isSampleData,
    };
    setActivities((prev) => [newEntry, ...prev]);
  };

  const handleRepeatTrip = (entry: ActivityEntry) => {
    const targetDest =
      SAMPLE_PLACES.find((p) => p.id === entry.destinationId) ?? SAMPLE_PLACES[2];
    handleSelectDestination(targetDest);
  };

  const handleToggleSave = (id: string) => {
    setActivities((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isSaved: !a.isSaved } : a))
    );
  };

  const handleRemoveEntry = (id: string) => {
    setActivities((prev) => prev.filter((a) => a.id !== id));
  };

  const handleStartShare = (durationMinutes: number, recipients: string[]) => {
    const coords = gps.coordinates ?? origin.coordinates;
    const { shareId, shareUrl } = buildShareLink(coords, durationMinutes);
    const now = Date.now();
    setShareSession({
      isActive: true,
      shareId,
      shareUrl,
      durationMinutes,
      startedAt: now,
      expiresAt: now + durationMinutes * 60 * 1000,
      recipients,
      isPrototypeBroadcast: true,
    });
  };

  const handleStopShare = () => {
    setShareSession((prev) => ({
      ...prev,
      isActive: false,
      startedAt: null,
      expiresAt: null,
    }));
  };

  const handleCompleteOnboarding = () => {
    try {
      localStorage.setItem('daan_onboarding_done', '1');
    } catch {
      // Ignore storage errors
    }
    setShowOnboarding(false);
  };

  if (showSplash) {
    return (
      <div className="min-h-dvh w-full max-w-[460px] mx-auto bg-[#B6FF00] text-[#101010] flex flex-col items-center justify-center p-6">
        <div className="animate-splash-pop flex flex-col items-center">
          <DaanLogo variant="mark" size={88} className="text-[#101010]" />
          <h1 className="text-3xl font-extrabold tracking-tight mt-4">DAAN</h1>
          <p className="text-xs font-bold uppercase tracking-widest mt-1 opacity-80">
            Mabini, Batangas · Step-by-Step Commute
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#E5E5E5] flex justify-center">
      {/* Mobile-First App Shell */}
      <div className="relative w-full max-w-[460px] min-h-dvh bg-[#F5F5F5] shadow-[0_0_40px_rgba(0,0,0,0.08)] overflow-x-hidden flex flex-col">
        {isSearchOpen ? (
          <SearchScreen
            places={SAMPLE_PLACES}
            initialOrigin={origin}
            initialDestination={destination}
            recentPlaceIds={recentPlaceIds}
            gps={gps}
            onBack={() => setIsSearchOpen(false)}
            onConfirmRoute={handleConfirmRoute}
            onRequestGps={handleRequestGps}
          />
        ) : (
          <>
            <main className="flex-1 flex flex-col">
              <div key={activeTab} className="animate-screen-enter flex-1 flex flex-col">
                {activeTab === 'home' && (
                <HomeScreen
                  places={SAMPLE_PLACES}
                  quickPlaces={SAMPLE_QUICK_PLACES}
                  recentPlaceIds={recentPlaceIds}
                  gps={gps}
                  shareSession={shareSession}
                  onOpenSearch={() => setIsSearchOpen(true)}
                  onSelectDestination={handleSelectDestination}
                  onOpenShare={() => setIsShareOpen(true)}
                  onOpenProfile={() => setActiveTab('profile')}
                  onRequestGps={handleRequestGps}
                />
              )}

              {activeTab === 'explore' && (
                <ExploreScreen
                  places={SAMPLE_PLACES}
                  gps={gps}
                  onGetDirections={handleSelectDestination}
                />
              )}

              {activeTab === 'navigate' && (
                <NavigateScreen
                  places={SAMPLE_PLACES}
                  origin={origin}
                  destination={destination}
                  routes={routes}
                  selectedRoute={selectedRoute}
                  isNavigating={isNavigating}
                  gps={gps}
                  onSelectRoute={(r) => setSelectedRouteId(r.id)}
                  onStartNavigation={() => setIsNavigating(true)}
                  onEndNavigation={() => setIsNavigating(false)}
                  onOpenSearch={() => setIsSearchOpen(true)}
                  onOpenShare={() => setIsShareOpen(true)}
                  onSaveTrip={handleSaveTrip}
                />
              )}

              {activeTab === 'activity' && (
                <ActivityScreen
                  activities={activities}
                  onRepeatTrip={handleRepeatTrip}
                  onToggleSave={handleToggleSave}
                  onRemoveEntry={handleRemoveEntry}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileScreen
                  gps={gps}
                  shareSession={shareSession}
                  savedCount={activities.filter((a) => a.isSaved).length}
                  onRequestGps={handleRequestGps}
                  onOpenShare={() => setIsShareOpen(true)}
                  onOpenSaved={() => setActiveTab('activity')}
                  onReplayOnboarding={() => setShowOnboarding(true)}
                />
              )}
              </div>
            </main>

            {!isNavigating && (
              <BottomNav activeTab={activeTab} onChange={setActiveTab} />
            )}
          </>
        )}

        <LiveShareSheet
          isOpen={isShareOpen}
          places={SAMPLE_PLACES}
          gps={gps}
          session={shareSession}
          onClose={() => setIsShareOpen(false)}
          onStartShare={handleStartShare}
          onStopShare={handleStopShare}
        />

        {showOnboarding && (
          <OnboardingScreen
            gps={gps}
            onRequestGps={handleRequestGps}
            onComplete={handleCompleteOnboarding}
          />
        )}
      </div>
    </div>
  );
}

export default App;
