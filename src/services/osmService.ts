import type { Coordinates, Place } from '../types/daan';

interface NominatimResult {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: {
    village?: string;
    suburb?: string;
    town?: string;
    city?: string;
    municipality?: string;
    province?: string;
  };
}

/**
 * Search real places in Mabini / Batangas using OpenStreetMap Nominatim API.
 */
export async function searchOsmPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    q: `${trimmed}, Batangas`,
    format: 'jsonv2',
    addressdetails: '1',
    countrycodes: 'ph',
    viewbox: '120.85,13.80,121.08,13.68',
    limit: '6',
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Nominatim API error: ${res.status}`);
  }

  const data: NominatimResult[] = await res.json();

  return data.map((item) => {
    const shortName =
      item.name || item.display_name.split(',')[0]?.trim() || 'Mabini Location';
    const barangay =
      item.address?.village ||
      item.address?.suburb ||
      item.address?.town ||
      item.address?.municipality ||
      'Mabini';
    const municipality =
      item.address?.municipality || item.address?.town || item.address?.city || 'Mabini, Batangas';

    return {
      id: `osm-${item.place_id}`,
      name: item.display_name.split(',').slice(0, 2).join(', '),
      shortName,
      barangay,
      municipality,
      category: 'landmark',
      coordinates: {
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      },
      description: `OpenStreetMap result (${item.type || item.class || 'place'})`,
      landmarkHint: item.display_name.split(',').slice(1, 3).join(', ').trim() || municipality,
      availableModes: ['jeepney', 'tricycle', 'walk'],
      isPopular: false,
      isSampleData: false,
    };
  });
}

interface OsrmRouteResponse {
  code: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: {
      coordinates: [number, number][]; // [lng, lat]
    };
  }>;
}

/**
 * Fetch real road geometry between two coordinates using the public OSRM (OpenStreetMap) Routing API.
 */
export async function fetchOsmRouteGeometry(
  from: Coordinates,
  to: Coordinates,
  profile: 'driving' | 'foot' = 'driving',
  signal?: AbortSignal
): Promise<{ path: [number, number][]; distanceMeters: number; durationSeconds: number } | null> {
  const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const url = `https://router.project-osrm.org/route/v1/${profile}/${coords}?overview=full&geometries=geojson`;

  const res = await fetch(url, { signal });
  if (!res.ok) return null;

  const data: OsrmRouteResponse = await res.json();
  const route = data.routes?.[0];
  if (!route || !route.geometry?.coordinates?.length) return null;

  return {
    path: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    distanceMeters: Math.round(route.distance),
    durationSeconds: Math.round(route.duration),
  };
}
