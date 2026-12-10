'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CAMPUS_CENTER } from '@/lib/constants';

export interface MapMarkerItem {
  id: string;
  title: string;
  locationName: string;
  lat: number;
  lng: number;
  type: 'lost' | 'found';
  category: string;
}

interface CampusMapProps {
  mode: 'picker' | 'browse';
  selectedLat?: number;
  selectedLng?: number;
  onPickLocation?: (lat: number, lng: number) => void;
  markers?: MapMarkerItem[];
  heightClass?: string;
}

export default function CampusMap({
  mode,
  selectedLat,
  selectedLng,
  onPickLocation,
  markers = [],
  heightClass = 'h-72',
}: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center: [number, number] =
      selectedLat && selectedLng ? [selectedLat, selectedLng] : CAMPUS_CENTER;

    const map = L.map(containerRef.current, {
      center,
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    markerLayerRef.current = group;

    if (mode === 'picker' && onPickLocation) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPickLocation(
          Math.round(e.latlng.lat * 100000) / 100000,
          Math.round(e.latlng.lng * 100000) / 100000
        );
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markers / selected pin
  useEffect(() => {
    const map = mapRef.current;
    const group = markerLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mode === 'picker' && selectedLat && selectedLng) {
      const circle = L.circleMarker([selectedLat, selectedLng], {
        radius: 10,
        color: '#E5093D',
        weight: 3,
        fillColor: '#FF315C',
        fillOpacity: 0.65,
      });
      circle.bindPopup('Selected Location').addTo(group);
      map.panTo([selectedLat, selectedLng], { animate: true });
    }

    if (mode === 'browse') {
      for (const m of markers) {
        const isFound = m.type === 'found';
        const pin = L.circleMarker([m.lat, m.lng], {
          radius: 9,
          color: isFound ? '#10b981' : '#E5093D',
          weight: 2.5,
          fillColor: isFound ? '#34d399' : '#FF315C',
          fillOpacity: 0.75,
        });
        pin
          .bindPopup(
            `<div style="min-width:160px">
              <strong style="font-size:13px">${m.title}</strong><br/>
              <span style="font-size:11px;color:#64748b">${m.locationName} • ${m.category}</span><br/>
              <a href="/items/${m.id}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#d97706">Inspect Case &rarr;</a>
            </div>`
          )
          .addTo(group);
      }
    }
  }, [mode, selectedLat, selectedLng, markers]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800`}
    />
  );
}
