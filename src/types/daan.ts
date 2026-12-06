export type NavTab = 'home' | 'explore' | 'navigate' | 'activity' | 'profile';

export type TransportMode = 'walk' | 'jeepney' | 'tricycle' | 'bus' | 'boat';

export type PlaceCategory =
  | 'all'
  | 'terminal'
  | 'landmark'
  | 'beach'
  | 'establishment'
  | 'public';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Place {
  id: string;
  name: string;
  shortName: string;
  barangay: string;
  municipality: string;
  category: Exclude<PlaceCategory, 'all'>;
  coordinates: Coordinates;
  description: string;
  landmarkHint: string;
  availableModes: TransportMode[];
  distanceLabel?: string;
  isPopular?: boolean;
  isSampleData: boolean;
}

export interface RouteSegment {
  id: string;
  order: number;
  mode: TransportMode;
  routeLabel: string;
  instruction: string;
  boardingPoint: string; // Sakayan
  dropoffPoint: string; // Babaan
  estimatedFarePhp: number; // Pamasahe
  estimatedMinutes: number;
  distanceMeters: number;
  landmarks: string[];
  path: [number, number][]; // [lat, lng] polyline coordinates
  approachingTip: string;
}

export interface CommuteRoute {
  id: string;
  originId: string;
  destinationId: string;
  originName: string;
  destinationName: string;
  summaryTag: 'Recommended' | 'Fewer Transfers' | 'Budget Friendly';
  totalMinutes: number;
  totalFarePhp: number;
  transfers: number;
  walkingMeters: number;
  modes: TransportMode[];
  importantLandmarks: string[];
  segments: RouteSegment[];
  isSampleData: boolean;
}

export interface ActivityEntry {
  id: string;
  routeId: string;
  originName: string;
  destinationName: string;
  destinationId: string;
  dateLabel: string;
  modes: TransportMode[];
  totalFarePhp: number;
  totalMinutes: number;
  isSaved: boolean;
  isSampleData: boolean;
}

export interface QuickPlace {
  id: string;
  label: 'Home' | 'Work' | 'Saved';
  placeId: string;
  placeName: string;
  subtitle: string;
}

export interface GpsState {
  status: 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';
  coordinates: Coordinates | null;
  accuracyMeters: number | null;
  lastUpdated: number | null;
  errorMessage: string | null;
}

export interface LiveShareSession {
  isActive: boolean;
  shareId: string;
  shareUrl: string;
  durationMinutes: number;
  startedAt: number | null;
  expiresAt: number | null;
  recipients: string[];
  isPrototypeBroadcast: boolean;
}
