import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Search, X } from 'lucide-react';
import { DaanMap } from '../components/DaanMap';
import { TransportBadge } from '../components/TransportBadge';
import type { GpsState, Place, PlaceCategory } from '../types/daan';

interface ExploreScreenProps {
  places: Place[];
  gps: GpsState;
  onGetDirections: (place: Place) => void;
}

const CATEGORIES: { id: PlaceCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'terminal', label: 'Terminals' },
  { id: 'landmark', label: 'Landmarks' },
  { id: 'beach', label: 'Beaches & Dive' },
  { id: 'public', label: 'Public' },
  { id: 'establishment', label: 'Clinics & Stops' },
];

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  places,
  gps,
  onGetDirections,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PlaceCategory>('all');
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(places[0] ?? null);

  const filtered = useMemo(() => {
    return places.filter((p) => {
      const matchesCat = category === 'all' || p.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.barangay.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [places, category, query]);

  return (
    <div className="flex flex-col min-h-full bg-[#F5F5F5] pb-24">
      {/* Top Interactive Map (Reference 4 inspired) */}
      <div className="relative h-[250px] w-full bg-[#EAECE8] shrink-0">
        <DaanMap
          places={filtered}
          selectedPlace={selectedPlace}
          userLocation={gps.coordinates ?? places[0].coordinates}
          isGpsLive={gps.status === 'active'}
          onSelectPlace={(p) => setSelectedPlace(p)}
          showControls={true}
          controlsPosition="right"
        />

        {/* Floating Search Bar at top */}
        <div className="absolute top-3 left-3 right-3 z-[450]">
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm border border-[#B6FF00] rounded-full px-3.5 py-2 shadow-sm">
            <Search className="w-4 h-4 text-[#101010] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Explore Mabini terminals, beaches..."
              className="flex-1 bg-transparent text-sm font-medium text-[#101010] placeholder:text-[#858585] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="text-[#858585]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="bg-white border-b border-[#EFEFEF] px-4 py-3 flex gap-2 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#101010] text-[#B6FF00]'
                  : 'bg-[#F5F5F5] text-[#333333] hover:bg-[#EAEAEA]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Destination Cards */}
      <div className="px-4 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-extrabold text-[#101010]">
            Mabini, Batangas ({filtered.length})
          </h1>
          <span className="text-[11px] font-medium text-[#858585]">Sample Local Directory</span>
        </div>

        {filtered.map((place) => {
          const isSelected = selectedPlace?.id === place.id;
          return (
            <div
              key={place.id}
              className={`rounded-2xl bg-white p-4 border transition-all ${
                isSelected ? 'border-[#101010] shadow-sm' : 'border-[#EAEAEA]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#B6FF00] text-[#101010]">
                      {place.category}
                    </span>
                    <span className="text-xs font-medium text-[#858585]">
                      Brgy. {place.barangay}
                    </span>
                  </div>
                  <h2 className="text-base font-extrabold text-[#101010] leading-snug">
                    {place.name}
                  </h2>
                </div>
                {place.distanceLabel && (
                  <span className="text-xs font-bold text-[#333333] shrink-0">
                    {place.distanceLabel}
                  </span>
                )}
              </div>

              <p className="text-xs text-[#555555] mt-1.5 leading-relaxed">{place.description}</p>
              <p className="text-[11px] text-[#858585] mt-1">
                <strong className="text-[#333333]">Landmark:</strong> {place.landmarkHint}
              </p>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {place.availableModes.map((m) => (
                  <TransportBadge key={m} mode={m} compact />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t border-[#F0F0F0]">
                <button
                  type="button"
                  onClick={() => setSelectedPlace(place)}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#F5F5F5] py-2.5 text-xs font-bold text-[#101010] active:scale-95"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>View on Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => onGetDirections(place)}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#101010] py-2.5 text-xs font-bold text-[#B6FF00] active:scale-95"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Commute Here</span>
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-white p-8 text-center border border-[#EAEAEA]">
            <p className="text-sm font-bold text-[#101010]">No places match your filter</p>
            <p className="text-xs text-[#858585] mt-1">
              Clear your search or choose another category.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
