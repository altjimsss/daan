import type { Coordinates, GpsState } from '../types/daan';

export function requestBrowserLocation(
  onUpdate: (state: GpsState) => void
): () => void {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    onUpdate({
      status: 'unavailable',
      coordinates: null,
      accuracyMeters: null,
      lastUpdated: null,
      errorMessage: 'Geolocation is not supported by this browser.',
    });
    return () => {};
  }

  onUpdate({
    status: 'requesting',
    coordinates: null,
    accuracyMeters: null,
    lastUpdated: null,
    errorMessage: null,
  });

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      onUpdate({
        status: 'active',
        coordinates: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        },
        accuracyMeters: Math.round(position.coords.accuracy),
        lastUpdated: position.timestamp,
        errorMessage: null,
      });
    },
    (err) => {
      onUpdate({
        status: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable',
        coordinates: null,
        accuracyMeters: null,
        lastUpdated: null,
        errorMessage:
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Using Mabini Poblacion as demo starting point.'
            : 'Unable to acquire GPS signal. Using Mabini Poblacion as demo starting point.',
      });
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 15000,
    }
  );

  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}

export function buildShareLink(coords: Coordinates, durationMinutes: number): {
  shareId: string;
  shareUrl: string;
} {
  const shareId = `DAAN-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://daan.app';
  const params = new URLSearchParams({
    share: shareId,
    lat: coords.lat.toFixed(5),
    lng: coords.lng.toFixed(5),
    dur: String(durationMinutes),
  });
  return {
    shareId,
    shareUrl: `${origin}/?${params.toString()}`,
  };
}
