import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Layers, Minus, Plus } from 'lucide-react';
import type { CommuteRoute, Coordinates, Place } from '../types/daan';
import { MABINI_CENTER } from '../data/mabiniSampleData';

export type MapStyle = 'osm' | 'light' | 'dark';

const TILE_LAYERS: Record<MapStyle, { url: string; attribution: string; label: string }> = {
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    label: 'OpenStreetMap',
  },
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    label: 'Minimal Light',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    label: 'Dark',
  },
};

interface DaanMapProps {
  places: Place[];
  selectedPlace?: Place | null;
  activeRoute?: CommuteRoute | null;
  activeSegmentIndex?: number;
  segmentProgress?: number | null; // 0..1 prototype simulation along active segment
  bounceStop?: boolean;
  userLocation?: Coordinates | null;
  isGpsLive?: boolean;
  onSelectPlace?: (place: Place) => void;
  showControls?: boolean;
  controlsPosition?: 'right' | 'top-right';
  darkMode?: boolean;
  className?: string;
}

export const DaanMap: React.FC<DaanMapProps> = ({
  places,
  selectedPlace,
  activeRoute,
  activeSegmentIndex = 0,
  segmentProgress = null,
  bounceStop = false,
  userLocation,
  isGpsLive = false,
  onSelectPlace,
  showControls = true,
  controlsPosition = 'right',
  darkMode = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const progressLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>(darkMode ? 'dark' : 'osm');
  const [cameraFollow, setCameraFollow] = useState(true);
  const lastPanAtRef = useRef<number>(0);

  const activeStyle: MapStyle = darkMode ? 'dark' : mapStyle;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: MABINI_CENTER,
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    const config = TILE_LAYERS[activeStyle];
    tileLayerRef.current = L.tileLayer(config.url, {
      attribution: config.attribution,
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    progressLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on('dragstart', () => {
      setCameraFollow(false);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update tile layer when activeStyle changes
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return;
    tileLayerRef.current.setUrl(TILE_LAYERS[activeStyle].url);
  }, [activeStyle]);

  // Render Place markers (lime green pins inspired by reference 3 & 4)
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (activeRoute) return;

    places.forEach((place) => {
      const isSelected = selectedPlace?.id === place.id;
      const isTerminal = place.category === 'terminal';

      // Crisp inline SVG icon per category
      const iconSvg = isTerminal
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`
        : place.category === 'beach'
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>`
        : place.category === 'landmark'
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`
        : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;

      const bgColor = isSelected ? '#101010' : isTerminal ? '#B6FF00' : '#FFFFFF';
      const fgColor = isSelected ? '#B6FF00' : '#101010';
      const ringColor = isSelected ? '#B6FF00' : '#FFFFFF';
      const size = isSelected ? 38 : 32;

      const markerHtml = `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translateY(-4px);">
          <div style="
            display:flex;
            align-items:center;
            justify-content:center;
            width:${size}px;
            height:${size}px;
            border-radius:9999px 9999px 9999px 4px;
            transform:rotate(-45deg);
            background:${bgColor};
            color:${fgColor};
            border:2.5px solid ${ringColor};
            box-shadow:0 6px 16px rgba(16,16,16,0.22), 0 0 0 1px rgba(16,16,16,0.08);
          ">
            <div style="transform:rotate(45deg);display:flex;align-items:center;justify-content:center;">
              ${iconSvg}
            </div>
          </div>
          ${
            isSelected
              ? `<div style="margin-top:4px;padding:2px 8px;border-radius:9999px;background:#101010;color:#FFFFFF;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.2);">${place.shortName}</div>`
              : ''
          }
        </div>
      `;

      const icon = L.divIcon({
        className: 'daan-custom-marker',
        html: markerHtml,
        iconSize: [size, isSelected ? size + 24 : size + 6],
        iconAnchor: [size / 2, size],
      });

      const marker = L.marker([place.coordinates.lat, place.coordinates.lng], { icon });
      marker.bindTooltip(place.shortName, {
        direction: 'top',
        offset: [0, -14],
        opacity: 0.95,
      });

      if (onSelectPlace) {
        marker.on('click', () => onSelectPlace(place));
      }

      marker.addTo(layer);
    });
  }, [places, selectedPlace, activeRoute, onSelectPlace]);

  // Render active route polylines and transfer stops
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (!activeRoute) return;

    const allCoords: [number, number][] = [];

    const isSimulating = segmentProgress !== null;
    const hasReachedCurrentEnd = isSimulating && segmentProgress >= 0.96;

    activeRoute.segments.forEach((seg, idx) => {
      const isWalk = seg.mode === 'walk';
      const isCurrent = idx === activeSegmentIndex;

      // Subtle lime halo for current segment
      if (isCurrent) {
        L.polyline(seg.path, {
          color: '#B6FF00',
          weight: 10,
          opacity: 0.65,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(layer);
      }

      L.polyline(seg.path, {
        color: isWalk ? '#858585' : '#101010',
        weight: isWalk ? 4 : 5,
        opacity: isCurrent ? 1 : 0.72,
        dashArray: isWalk ? '6, 8' : undefined,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(layer);

      seg.path.forEach((pt) => allCoords.push(pt));

      // Mode-specific boarding / transfer pin (Walk, Jeepney, Tricycle, Bus, Boat)
      // During simulation, only reveal once reached!
      const isReachedStop =
        !isSimulating ||
        idx <= activeSegmentIndex ||
        (idx === activeSegmentIndex + 1 && hasReachedCurrentEnd);

      if (seg.path.length > 0 && isReachedStop) {
        const startPt = seg.path[0];
        const isCurrentTargetStop = idx === activeSegmentIndex + 1 && bounceStop;

        const modeIconSvg =
          seg.mode === 'walk'
            ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/></svg>`
            : seg.mode === 'jeepney' || seg.mode === 'bus'
            ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`
            : seg.mode === 'tricycle'
            ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>`
            : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/></svg>`;

        const pinBg =
          seg.mode === 'jeepney'
            ? '#B6FF00'
            : seg.mode === 'walk'
            ? '#FFFFFF'
            : '#101010';
        const pinFg =
          seg.mode === 'jeepney' || seg.mode === 'walk' ? '#101010' : '#B6FF00';
        const pinRing = seg.mode === 'walk' ? '#FFFFFF' : '#FFFFFF';
        const pinSize = isCurrentTargetStop ? 36 : 32;

        const stopIcon = L.divIcon({
          className: 'daan-custom-marker',
          html: `
            <div class="${isCurrentTargetStop ? 'daan-pin-bounce' : ''}" style="display:flex;align-items:center;justify-content:center;width:${pinSize}px;height:${pinSize}px;">
              <div style="
                display:flex;
                align-items:center;
                justify-content:center;
                width:${pinSize}px;
                height:${pinSize}px;
                border-radius:9999px 9999px 9999px 4px;
                transform:rotate(-45deg);
                background:${pinBg};
                color:${pinFg};
                border:2.5px solid ${pinRing};
                box-shadow:0 6px 16px rgba(16,16,16,0.22), 0 0 0 1px rgba(16,16,16,0.08);
              ">
                <div style="transform:rotate(45deg);display:flex;align-items:center;justify-content:center;">
                  ${modeIconSvg}
                </div>
              </div>
            </div>
          `,
          iconSize: [pinSize, pinSize],
          iconAnchor: [pinSize / 2, pinSize],
        });
        L.marker(startPt, { icon: stopIcon })
          .bindTooltip(`${seg.order}. ${seg.mode.toUpperCase()} · ${seg.boardingPoint}`, {
            direction: 'top',
          })
          .addTo(layer);
      }
    });

    // Destination pin: during simulation, only show once the user reaches the final point!
    const lastSeg = activeRoute.segments[activeRoute.segments.length - 1];
    const isFinalLegReached =
      !isSimulating ||
      (activeSegmentIndex === activeRoute.segments.length - 1 && hasReachedCurrentEnd);

    if (lastSeg && lastSeg.path.length > 0 && isFinalLegReached) {
      const endPt = lastSeg.path[lastSeg.path.length - 1];
      const isFinalBounce =
        activeSegmentIndex === activeRoute.segments.length - 1 && bounceStop;
      const destIcon = L.divIcon({
        className: 'daan-custom-marker',
        html: `
          <div class="${isFinalBounce ? 'daan-pin-bounce' : ''}" style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;">
            <div style="
              display:flex;
              align-items:center;
              justify-content:center;
              width:34px;
              height:34px;
              border-radius:9999px 9999px 9999px 4px;
              transform:rotate(-45deg);
              background:#B6FF00;
              color:#101010;
              border:2.5px solid #101010;
              box-shadow:0 6px 16px rgba(16,16,16,0.28);
            ">
              <div style="transform:rotate(45deg);width:10px;height:10px;border-radius:9999px;background:#101010;"></div>
            </div>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
      });
      L.marker(endPt, { icon: destIcon })
        .bindTooltip(activeRoute.destinationName, { direction: 'top' })
        .addTo(layer);
    }

    // Camera framing: fit full route only in preview mode (when not actively simulating)
    if (allCoords.length > 1 && !isSimulating) {
      map.fitBounds(L.latLngBounds(allCoords), { padding: [44, 44], maxZoom: 16 });
    }
  }, [activeRoute, activeSegmentIndex, segmentProgress, bounceStop]);

  // Re-enable camera follow when starting a new route or step
  useEffect(() => {
    if (segmentProgress !== null) {
      setCameraFollow(true);
    }
  }, [activeRoute?.id, activeSegmentIndex]);

  // Render moving animated line + traveler dot along active segment (prototype simulation)
  useEffect(() => {
    const layer = progressLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (!activeRoute || segmentProgress === null || segmentProgress <= 0) return;
    const seg = activeRoute.segments[activeSegmentIndex];
    if (!seg || seg.path.length < 2) return;

    const pts = seg.path;
    const totalSubSegs = pts.length - 1;
    const scaled = Math.min(1, Math.max(0, segmentProgress)) * totalSubSegs;
    const wholeIdx = Math.min(totalSubSegs - 1, Math.floor(scaled));
    const frac = scaled - wholeIdx;

    const drawnCoords: [number, number][] = pts.slice(0, wholeIdx + 1);
    const p1 = pts[wholeIdx];
    const p2 = pts[wholeIdx + 1];
    const headPt: [number, number] = [
      p1[0] + (p2[0] - p1[0]) * frac,
      p1[1] + (p2[1] - p1[1]) * frac,
    ];
    drawnCoords.push(headPt);

    // Glowing lime animated line
    L.polyline(drawnCoords, {
      color: '#B6FF00',
      weight: 7,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    // Moving traveler indicator with user avatar
    const travelerIcon = L.divIcon({
      className: 'daan-custom-marker',
      html: `
        <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
          <div class="daan-gps-pulse" style="position:absolute;inset:0;border-radius:9999px;background:#B6FF00;"></div>
          <img
            src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80"
            alt="You"
            style="width:30px;height:30px;border-radius:9999px;object-fit:cover;border:2.5px solid #B6FF00;box-shadow:0 4px 12px rgba(0,0,0,0.35);position:relative;background:#101010;"
          />
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });
    L.marker(headPt, { icon: travelerIcon }).addTo(layer);

    // Smooth camera follow tracking the moving traveler
    if (cameraFollow) {
      const now = Date.now();
      if (now - lastPanAtRef.current > 140) {
        lastPanAtRef.current = now;
        const targetZoom = Math.max(map.getZoom(), 16);
        map.setView(headPt, targetZoom, {
          animate: true,
          duration: 0.25,
          noMoveStart: true,
        });
      }
    }
  }, [activeRoute, activeSegmentIndex, segmentProgress, cameraFollow]);

  // Center on selected place if no active route
  useEffect(() => {
    if (!mapRef.current || activeRoute || !selectedPlace) return;
    mapRef.current.setView([selectedPlace.coordinates.lat, selectedPlace.coordinates.lng], 15, {
      animate: true,
    });
  }, [selectedPlace, activeRoute]);

  // Render user location marker
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!userLocation) return;

    const html = `
      <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
        ${
          isGpsLive
            ? '<div class="daan-gps-pulse" style="position:absolute;inset:0;border-radius:9999px;background:#B6FF00;"></div>'
            : ''
        }
        <img
          src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80"
          alt="Your location"
          style="width:28px;height:28px;border-radius:9999px;object-fit:cover;border:2.5px solid #B6FF00;box-shadow:0 3px 10px rgba(0,0,0,0.32);position:relative;background:#101010;"
        />
      </div>
    `;

    const icon = L.divIcon({
      className: 'daan-custom-marker',
      html,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });

    L.marker([userLocation.lat, userLocation.lng], { icon })
      .bindTooltip(isGpsLive ? 'Your live GPS location' : 'Demo starting point (Mabini)', {
        direction: 'top',
      })
      .addTo(layer);
  }, [userLocation, isGpsLive]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleRecenter = () => {
    if (!mapRef.current) return;
    setCameraFollow(true);
    if (userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 15, { animate: true });
    } else {
      mapRef.current.setView(MABINI_CENTER, 14, { animate: true });
    }
  };

  const cycleMapStyle = () => {
    setMapStyle((prev) => (prev === 'osm' ? 'light' : prev === 'light' ? 'dark' : 'osm'));
  };

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <div ref={containerRef} className="w-full h-full" />

      {showControls && (
        <div
          className={`absolute z-[400] flex flex-col gap-2 ${
            controlsPosition === 'top-right' ? 'top-20 right-3' : 'bottom-6 right-3'
          }`}
        >
          {!darkMode && (
            <button
              type="button"
              onClick={cycleMapStyle}
              title={`Map layer: ${TILE_LAYERS[activeStyle].label}`}
              aria-label={`Switch map layer (current: ${TILE_LAYERS[activeStyle].label})`}
              className="w-10 h-10 rounded-full bg-white text-[#101010] border border-[#E5E5E5] shadow-sm flex items-center justify-center active:scale-95 transition-transform"
            >
              <Layers className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="w-10 h-10 rounded-full bg-white text-[#101010] border border-[#E5E5E5] shadow-sm flex items-center justify-center active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="w-10 h-10 rounded-full bg-white text-[#101010] border border-[#E5E5E5] shadow-sm flex items-center justify-center active:scale-95 transition-transform"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter map"
            className="w-10 h-10 rounded-full bg-[#101010] text-[#B6FF00] shadow-md flex items-center justify-center active:scale-95 transition-transform"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
