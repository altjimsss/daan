import React from 'react';
import {
  Bookmark,
  Briefcase,
  ChevronRight,
  Home,
  Info,
  MapPin,
  Navigation,
  Radio,
  Search,
  Share2,
} from 'lucide-react';
import { DaanLogo } from '@/components/DaanLogo';
import { DaanMap } from '@/components/DaanMap';
import { TransportBadge } from '@/components/TransportBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { GpsState, LiveShareSession, Place, QuickPlace } from '@/types/daan';

interface HomeScreenProps {
  places: Place[];
  quickPlaces: QuickPlace[];
  recentPlaceIds: string[];
  gps: GpsState;
  shareSession: LiveShareSession;
  onOpenSearch: () => void;
  onSelectDestination: (place: Place) => void;
  onOpenShare: () => void;
  onOpenProfile: () => void;
  onRequestGps: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  places,
  quickPlaces,
  recentPlaceIds,
  gps,
  shareSession,
  onOpenSearch,
  onSelectDestination,
  onOpenShare,
  onOpenProfile,
  onRequestGps,
}) => {
  const recentPlaces = recentPlaceIds
    .map((id) => places.find((p) => p.id === id))
    .filter((p): p is Place => Boolean(p));

  const popularPlaces = places.filter((p) => p.isPopular).slice(0, 4);

  return (
    <div className="flex flex-col min-h-full bg-[#F5F5F5] pb-24">
      {/* Top Interactive Map Hero (inspired by Reference 3) */}
      <div className="relative h-[270px] w-full bg-[#EAECE8] shrink-0">
        <DaanMap
          places={places}
          userLocation={gps.coordinates ?? places[0].coordinates}
          isGpsLive={gps.status === 'active'}
          onSelectPlace={onSelectDestination}
          showControls={true}
          controlsPosition="right"
        />

        {/* Floating Top Header Overlay */}
        <div className="absolute top-0 left-0 right-0 z-[450] flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 bg-white/95 backdrop-blur-sm border border-[#E5E5E5] rounded-full pl-1.5 pr-3 py-1 shadow-sm">
            <DaanLogo size={28} />
            <div className="flex flex-col leading-none">
              <span className="text-xs font-extrabold tracking-tight text-[#101010]">DAAN</span>
              <span className="text-[10px] font-medium text-[#858585]">Mabini, Batangas</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={shareSession.isActive ? 'default' : 'secondary'}
              onClick={onOpenShare}
              className={`rounded-full shadow-sm ${
                shareSession.isActive ? 'border border-[#101010]' : 'text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{shareSession.isActive ? 'Sharing Live' : 'Share'}</span>
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              onClick={onOpenProfile}
              aria-label="Open Profile"
              className="shadow-sm overflow-hidden p-0 border-2 border-white"
            >
              <img
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80"
                alt="Juan Commuter avatar"
                className="w-full h-full object-cover"
              />
            </Button>
          </div>
        </div>
      </div>

      {/* Main White Sheet Container */}
      <div className="relative z-10 -mt-5 rounded-t-[28px] bg-white px-4 pt-2.5 pb-6 shadow-[0_-6px_24px_rgba(16,16,16,0.06)] flex-1">
        {/* iOS Grabber Handle */}
        <div className="w-9 h-[5px] bg-[#D1D1D6] rounded-full mx-auto mb-3.5" />

        {/* Personalized Greeting + GPS Status */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
              Magandang araw, Commuter
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-[#101010] mt-0.5">
              Saan tayo pupunta?
            </h1>
          </div>
          <button
            type="button"
            onClick={onRequestGps}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] px-2.5 py-1 text-[11px] font-semibold text-[#333333] active:scale-95"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                gps.status === 'active' ? 'bg-[#65A30D]' : 'bg-[#858585]'
              }`}
            />
            <span>{gps.status === 'active' ? 'GPS Active' : 'Demo Loc'}</span>
          </button>
        </div>

        {/* Prominent Destination Search Bar */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full flex items-center gap-3 bg-[#F5F5F5] hover:bg-[#EFEFEF] border border-[#E8E8E8] rounded-2xl px-4 py-3.5 text-left transition-colors active:scale-[0.99]"
        >
          <div className="w-8 h-8 rounded-full bg-[#B6FF00] flex items-center justify-center shrink-0">
            <Search className="w-4 h-4 text-[#101010] stroke-[2.4]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-[#101010] truncate">Where do you want to go?</p>
            <p className="text-xs text-[#858585] truncate">
              From: {gps.status === 'active' ? 'Current GPS Location' : 'Mabini Public Plaza (Demo)'}
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#101010] text-[#B6FF00]">
            Route
          </span>
        </button>

        {/* Quick Destinations */}
        <div className="grid grid-cols-3 gap-2.5 mt-4">
          {quickPlaces.map((qp) => {
            const target = places.find((p) => p.id === qp.placeId);
            const Icon =
              qp.label === 'Home' ? Home : qp.label === 'Work' ? Briefcase : Bookmark;
            return (
              <button
                key={qp.id}
                type="button"
                onClick={() => target && onSelectDestination(target)}
                className="flex flex-col items-start p-3 rounded-2xl bg-[#F5F5F5] border border-transparent hover:border-[#101010]/15 text-left transition-all active:scale-95"
              >
                <div className="w-7 h-7 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center mb-2">
                  <Icon className="w-3.5 h-3.5 text-[#101010]" />
                </div>
                <span className="text-xs font-bold text-[#101010]">{qp.label}</span>
                <span className="text-[11px] text-[#858585] truncate w-full">{qp.placeName}</span>
              </button>
            );
          })}
        </div>

        {/* Recent Searches (Reference 3 clean list style) */}
        {recentPlaces.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-sm font-extrabold text-[#101010]">Recent & Nearby</h2>
              <span className="text-[11px] font-medium text-[#858585]">Mabini, Batangas</span>
            </div>
            <div className="divide-y divide-[#F0F0F0] border border-[#EFEFEF] rounded-2xl overflow-hidden bg-white">
              {recentPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onSelectDestination(place)}
                  className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-[#FAFAFA] active:bg-[#F5F5F5] transition-colors"
                >
                  <div className="w-9 h-9 rounded-full bg-[#B6FF00] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-[#101010] stroke-[2.2]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#101010] truncate">{place.shortName}</p>
                    <p className="text-xs text-[#858585] truncate">
                      Brgy. {place.barangay} · {place.landmarkHint}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {place.distanceLabel && (
                      <span className="text-xs font-semibold text-[#858585]">
                        {place.distanceLabel}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-[#858585]" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Popular Destinations in Mabini */}
        <section className="mt-6">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-extrabold text-[#101010]">Popular in Mabini</h2>
          <Badge variant="muted" size="sm">
            Sample Data
          </Badge>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {popularPlaces.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onSelectDestination(place)}
                className="shrink-0 w-[210px] rounded-2xl bg-[#F5F5F5] border border-[#EAEAEA] p-3.5 text-left active:scale-95 transition-transform"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#333333] border border-[#E5E5E5]">
                    {place.category}
                  </span>
                  <Navigation className="w-3.5 h-3.5 text-[#101010]" />
                </div>
                <p className="text-sm font-bold text-[#101010] truncate">{place.shortName}</p>
                <p className="text-xs text-[#858585] line-clamp-2 mt-0.5 mb-2.5">
                  {place.description}
                </p>
                <div className="flex flex-wrap gap-1">
                  {place.availableModes.slice(0, 2).map((mode) => (
                    <TransportBadge key={mode} mode={mode} compact />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Local Commuting Guide & Live Share Banner */}
        <section className="mt-6 grid grid-cols-1 gap-3">
          <Card className="bg-[#101010] border-[#101010] text-white p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#B6FF00] uppercase tracking-wider">
                Kasama sa Byahe
              </p>
              <p className="text-sm font-bold mt-0.5">Share your live location</p>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                Let family or friends track your meet-up point.
              </p>
            </div>
            <Button
              type="button"
              size="icon"
              onClick={onOpenShare}
              aria-label="Open live location sharing"
            >
              <Share2 className="w-4 h-4 stroke-[2.3]" />
            </Button>
          </Card>

          <Card className="bg-[#F5F5F5] p-3.5 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#333333] shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-[#555555]">
              <strong className="text-[#101010]">Prototype Notice:</strong> Mabini routes,
              sakayan/babaan points, and ₱ fares shown are{' '}
              <span className="underline">sample demonstration data</span>. Always confirm exact
              pamasahe with the jeepney driver or TODA tricycle operator.
            </p>
          </Card>
        </section>
      </div>
    </div>
  );
};
