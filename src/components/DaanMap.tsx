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
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>(darkMode ? 'dark' : 'osm');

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
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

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

    places.forEach((place) => {
      const isSelected = selectedPlace?.id === place.id;
      const isTerminal = place.category === 'terminal';

      const markerHtml = `
        <div style="
          display:flex;
          align-items:center;
          justify-content:center;
          width:${isSelected ? '34px' : '26px'};
          height:${isSelected ? '34px' : '26px'};
          border-radius:9999px;
          background:${isSelected ? '#101010' : isTerminal ? '#B6FF00' : '#FFFFFF'};
          border:2.5px solid ${isSelected ? '#B6FF00' : '#101010'};
          box-shadow:0 2px 8px rgba(16,16,16,0.18);
          transition:transform 0.15s ease;
        ">
          <div style="
            width:${isSelected ? '10px' : '7px'};
            height:${isSelected ? '10px' : '7px'};
            border-radius:9999px;
            background:${isSelected ? '#B6FF00' : '#101010'};
          "></div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'daan-custom-marker',
        html: markerHtml,
        iconSize: isSelected ? [34, 34] : [26, 26],
        iconAnchor: isSelected ? [17, 17] : [13, 13],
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
  }, [places, selectedPlace, onSelectPlace]);

  // Render active route polylines and transfer stops
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (!activeRoute) return;

    const allCoords: [number, number][] = [];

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

      // Transfer / boarding node
      if (seg.path.length > 0) {
        const startPt = seg.path[0];
        const stopIcon = L.divIcon({
          className: 'daan-custom-marker',
          html: `<div style="width:14px;height:14px;border-radius:9999px;background:#FFFFFF;border:3px solid #101010;"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker(startPt, { icon: stopIcon })
          .bindTooltip(`${seg.order}. ${seg.boardingPoint}`, { direction: 'top' })
          .addTo(layer);
      }
    });

    // Destination pin
    const lastSeg = activeRoute.segments[activeRoute.segments.length - 1];
    if (lastSeg && lastSeg.path.length > 0) {
      const endPt = lastSeg.path[lastSeg.path.length - 1];
      const destIcon = L.divIcon({
        className: 'daan-custom-marker',
        html: `<div style="width:22px;height:22px;border-radius:9999px;background:#B6FF00;border:3px solid #101010;box-shadow:0 3px 10px rgba(0,0,0,0.25);"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker(endPt, { icon: destIcon })
        .bindTooltip(activeRoute.destinationName, { direction: 'top' })
        .addTo(layer);
    }

    if (allCoords.length > 1) {
      map.fitBounds(L.latLngBounds(allCoords), { padding: [44, 44], maxZoom: 16 });
    }
  }, [activeRoute, activeSegmentIndex]);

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
      <div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
        ${
          isGpsLive
            ? '<div class="daan-gps-pulse" style="position:absolute;inset:0;border-radius:9999px;background:#B6FF00;"></div>'
            : ''
        }
        <div style="width:14px;height:14px;border-radius:9999px;background:${
          isGpsLive ? '#101010' : '#333333'
        };border:3px solid #B6FF00;box-shadow:0 2px 6px rgba(0,0,0,0.3);position:relative;"></div>
      </div>
    `;

    const icon = L.divIcon({
      className: 'daan-custom-marker',
      html,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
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
