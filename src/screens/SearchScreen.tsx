import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpDown, Clock, Globe, Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { searchOsmPlaces } from '../services/osmService';
import type { GpsState, Place } from '../types/daan';

interface SearchScreenProps {
  places: Place[];
  initialOrigin: Place;
  initialDestination: Place | null;
  recentPlaceIds: string[];
  gps: GpsState;
  onBack: () => void;
  onConfirmRoute: (origin: Place, destination: Place) => void;
  onRequestGps: () => void;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  places,
  initialOrigin,
  initialDestination,
  recentPlaceIds,
  gps,
  onBack,
  onConfirmRoute,
  onRequestGps,
}) => {
  const [origin, setOrigin] = useState<Place>(initialOrigin);
  const [destinationQuery, setDestinationQuery] = useState<string>(
    initialDestination ? initialDestination.shortName : ''
  );
  const [activeField, setActiveField] = useState<'origin' | 'destination'>('destination');
  const [originQuery, setOriginQuery] = useState<string>(initialOrigin.shortName);
  const [osmResults, setOsmResults] = useState<Place[]>([]);
  const [osmLoading, setOsmLoading] = useState(false);

  const query = activeField === 'destination' ? destinationQuery : originQuery;

  // Live OpenStreetMap Nominatim place search (debounced)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setOsmResults([]);
      setOsmLoading(false);
      return;
    }

    const controller = new AbortController();
    setOsmLoading(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchOsmPlaces(q, controller.signal);
        setOsmResults(results);
      } catch {
        if (!controller.signal.aborted) {
          setOsmResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setOsmLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const filteredPlaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return places;
    return places.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.barangay.toLowerCase().includes(q) ||
        p.landmarkHint.toLowerCase().includes(q)
    );
  }, [places, query]);

  const terminals = filteredPlaces.filter((p) => p.category === 'terminal');
  const otherPlaces = filteredPlaces.filter((p) => p.category !== 'terminal');

  const recentPlaces = recentPlaceIds
    .map((id) => places.find((p) => p.id === id))
    .filter((p): p is Place => Boolean(p));

  const handleSelectPlace = (place: Place) => {
    if (activeField === 'origin') {
      setOrigin(place);
      setOriginQuery(place.shortName);
      setActiveField('destination');
      return;
    }

    if (place.id === origin.id) {
      // Pick a different origin automatically if user chose the same place
      const fallback = places.find((p) => p.id !== place.id) ?? origin;
      onConfirmRoute(fallback, place);
      return;
    }

    onConfirmRoute(origin, place);
  };

  const handleSwap = () => {
    if (!initialDestination && !destinationQuery) return;
    const matchedDest = places.find(
      (p) => p.shortName.toLowerCase() === destinationQuery.trim().toLowerCase()
    );
    if (matchedDest) {
      setOrigin(matchedDest);
      setOriginQuery(matchedDest.shortName);
      setDestinationQuery(origin.shortName);
    }
  };

  return (
    <div className="min-h-dvh bg-white flex flex-col">
      {/* Top Header + Origin/Destination Card */}
      <div className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-4 border-b border-[#EFEFEF] bg-white sticky top-0 z-20">
        <div className="flex items-center gap-3 mb-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-9 h-9 rounded-full bg-[#F5F5F5] flex items-center justify-center text-[#101010] active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-base font-extrabold text-[#101010]">Plan Your Commute</h1>
        </div>

        {/* Origin & Destination Input Stack (Reference 2 style) */}
        <div className="flex items-center gap-2.5">
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="w-3 h-3 rounded-full border-[3px] border-[#101010] bg-white" />
            <span className="w-0.5 h-6 border-l-2 border-dotted border-[#B0B0B0]" />
            <span className="w-3 h-3 rounded-full bg-[#B6FF00] border-2 border-[#101010]" />
          </div>

          <div className="flex-1 flex flex-col gap-2">
            <div className="relative">
              <input
                type="text"
                value={originQuery}
                onFocus={() => setActiveField('origin')}
                onChange={(e) => {
                  setActiveField('origin');
                  setOriginQuery(e.target.value);
                }}
                placeholder="Starting point (Sakayan)"
                className={`w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold outline-none transition-colors ${
                  activeField === 'origin'
                    ? 'bg-white border-2 border-[#101010]'
                    : 'bg-[#F5F5F5] border border-[#E5E5E5]'
                }`}
              />
              {originQuery && activeField === 'origin' && (
                <button
                  type="button"
                  onClick={() => setOriginQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858585]"
                  aria-label="Clear starting point"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="relative">
              <input
                type="text"
                autoFocus
                value={destinationQuery}
                onFocus={() => setActiveField('destination')}
                onChange={(e) => {
                  setActiveField('destination');
                  setDestinationQuery(e.target.value);
                }}
                placeholder="Where do you want to go?"
                className={`w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold outline-none transition-colors ${
                  activeField === 'destination'
                    ? 'bg-white border-2 border-[#101010]'
                    : 'bg-[#F5F5F5] border border-[#E5E5E5]'
                }`}
              />
              {destinationQuery && (
                <button
                  type="button"
                  onClick={() => setDestinationQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858585]"
                  aria-label="Clear destination"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap starting point and destination"
            className="w-9 h-9 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center text-[#101010] active:scale-95"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>

        {/* Current Location Shortcut */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onRequestGps();
              setOrigin(places[0]);
              setOriginQuery(
                gps.status === 'active' ? 'Current GPS (Mabini)' : places[0].shortName
              );
              setActiveField('destination');
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#B6FF00]/30 border border-[#B6FF00] px-3 py-1.5 text-xs font-bold text-[#101010] active:scale-95"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Use current location</span>
          </button>
          <span className="text-[11px] text-[#858585]">
            {gps.status === 'active' ? 'GPS Ready' : 'Demo: Mabini Poblacion'}
          </span>
        </div>
      </div>

      {/* Suggestions List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {!query && recentPlaces.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#858585] mb-2">
              Recent Searches
            </p>
            <div className="space-y-1.5">
              {recentPlaces.map((place) => (
                <button
                  key={`rec-${place.id}`}
                  type="button"
                  onClick={() => handleSelectPlace(place)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F5F5F5] text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-[#F5F5F5] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-[#858585]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#101010] truncate">{place.name}</p>
                    <p className="text-xs text-[#858585] truncate">{place.landmarkHint}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {terminals.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#858585] mb-2">
              Terminals & Sakayan
            </p>
            <div className="space-y-1.5">
              {terminals.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => handleSelectPlace(place)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F5F5F5] text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-[#B6FF00] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-[#101010]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#101010] truncate">{place.name}</p>
                    <p className="text-xs text-[#858585] truncate">
                      Brgy. {place.barangay} · {place.landmarkHint}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {otherPlaces.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#858585] mb-2">
              Landmarks & Destinations
            </p>
            <div className="space-y-1.5">
              {otherPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => handleSelectPlace(place)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F5F5F5] text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center shrink-0">
                    <Search className="w-4 h-4 text-[#333333]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#101010] truncate">{place.name}</p>
                    <p className="text-xs text-[#858585] truncate">
                      Brgy. {place.barangay} · {place.landmarkHint}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {query.trim().length >= 2 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#858585] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#101010]" />
                <span>OpenStreetMap Results</span>
              </p>
              {osmLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#858585]" />}
            </div>

            {osmResults.length > 0 ? (
              <div className="space-y-1.5">
                {osmResults.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => handleSelectPlace(place)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F5F5F5] text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#101010] text-[#B6FF00] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#101010] truncate">{place.name}</p>
                      <p className="text-xs text-[#858585] truncate">{place.landmarkHint}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              !osmLoading && (
                <p className="text-xs text-[#858585] py-1">
                  No additional OpenStreetMap matches for "{query}".
                </p>
              )
            )}
          </div>
        )}

        {filteredPlaces.length === 0 && osmResults.length === 0 && !osmLoading && (
          <div className="py-12 text-center">
            <p className="text-sm font-bold text-[#101010]">No matching places in Mabini</p>
            <p className="text-xs text-[#858585] mt-1">
              Try searching for Anilao, Palengke, Gulugod Baboy, or Bagalangit.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
