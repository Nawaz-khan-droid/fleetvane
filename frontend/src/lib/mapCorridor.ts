import type { SpeedReadingInterval } from '@/lib/directions';

const CASING_COLOR = '#1E293B';
const CLEAR_BLUE = '#4285F4';
const SLOW_AMBER = '#F59E0B';
const JAM_RED = '#EF4444';

function getTrafficColor(speed?: string): string {
  if (speed === 'TRAFFIC_JAM') return JAM_RED;
  if (speed === 'SLOW') return SLOW_AMBER;
  return CLEAR_BLUE;
}

function getTrafficZIndex(speed?: string): number {
  if (speed === 'TRAFFIC_JAM') return 5;
  if (speed === 'SLOW') return 4;
  return 2;
}

function computeBearingDeg(a: [number, number], b: [number, number]): number {
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function renderGoogleCorridor(
  map: google.maps.Map,
  coords: [number, number][],
  intervals: SpeedReadingInterval[] = [],
  baseColor: string = CLEAR_BLUE
): google.maps.Polyline[] {
  if (!window.google?.maps || coords.length < 2) return [];
  const path = coords.map(([lat, lng]) => ({ lat, lng }));
  const polylines: google.maps.Polyline[] = [];

  // Layer 1: Dark navigation road casing (#1E293B, weight 10)
  const casing = new window.google.maps.Polyline({
    path,
    geodesic: true,
    strokeColor: CASING_COLOR,
    strokeOpacity: 0.95,
    strokeWeight: 10,
    zIndex: 1,
  });
  casing.setMap(map);
  polylines.push(casing);

  const arrowIcon: google.maps.IconSequence = {
    icon: {
      path: window.google.maps.SymbolPath.FORWARD_OPEN_ARROW,
      scale: 2.2,
      strokeColor: '#FFFFFF',
      strokeOpacity: 0.92,
      strokeWeight: 1.8,
    },
    offset: '35px',
    repeat: '90px',
  };

  // Layer 2: Traffic-colored intervals or solid navigation corridor
  if (intervals.length > 0) {
    intervals.forEach((inv) => {
      const startIdx = inv.startPolylinePointIndex ?? 0;
      const endIdx = inv.endPolylinePointIndex;
      if (startIdx >= endIdx || startIdx >= coords.length) return;
      const slice = coords.slice(startIdx, Math.min(endIdx + 1, coords.length));
      if (slice.length < 2) return;

      const seg = new window.google.maps.Polyline({
        path: slice.map(([lat, lng]) => ({ lat, lng })),
        geodesic: true,
        strokeColor: getTrafficColor(inv.speed),
        strokeOpacity: 1,
        strokeWeight: 6,
        zIndex: getTrafficZIndex(inv.speed),
      });
      seg.setMap(map);
      polylines.push(seg);
    });

    // Transparent directional chevron overlay so arrows stay crisp across segments
    const chevronOverlay = new window.google.maps.Polyline({
      path,
      geodesic: true,
      strokeOpacity: 0,
      strokeWeight: 6,
      icons: [arrowIcon],
      zIndex: 6,
    });
    chevronOverlay.setMap(map);
    polylines.push(chevronOverlay);
  } else {
    const core = new window.google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: baseColor,
      strokeOpacity: 1,
      strokeWeight: 6,
      icons: [arrowIcon],
      zIndex: 2,
    });
    core.setMap(map);
    polylines.push(core);
  }

  return polylines;
}

export function renderLeafletCorridor(
  L: typeof import('leaflet'),
  map: any,
  coords: [number, number][],
  intervals: SpeedReadingInterval[] = [],
  baseColor: string = CLEAR_BLUE
) {
  const layers: any[] = [];
  if (coords.length < 2) {
    return L.featureGroup(layers).addTo(map);
  }

  // Layer 1: Dark navigation road casing (#1E293B, weight 10)
  layers.push(
    L.polyline(coords, {
      color: CASING_COLOR,
      weight: 10,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    })
  );

  // Layer 2: Traffic intervals or solid navigation blue (#4285F4)
  if (intervals.length > 0) {
    intervals.forEach((inv) => {
      const startIdx = inv.startPolylinePointIndex ?? 0;
      const endIdx = inv.endPolylinePointIndex;
      if (startIdx >= endIdx || startIdx >= coords.length) return;
      const slice = coords.slice(startIdx, Math.min(endIdx + 1, coords.length));
      if (slice.length < 2) return;

      layers.push(
        L.polyline(slice, {
          color: getTrafficColor(inv.speed),
          weight: 6,
          opacity: 1,
          lineCap: 'round',
          lineJoin: 'round',
        })
      );
    });
  } else {
    layers.push(
      L.polyline(coords, {
        color: baseColor,
        weight: 6,
        opacity: 1,
        lineCap: 'round',
        lineJoin: 'round',
      })
    );
  }

  // Layer 3: Subtle white directional chevrons sampled along the path
  const maxChevrons = 10;
  const step = Math.max(2, Math.floor(coords.length / (maxChevrons + 1)));
  for (let i = step; i < coords.length - 1; i += step) {
    const bearing = computeBearingDeg(coords[i - 1], coords[i + 1]);
    const chevronIcon = L.divIcon({
      className: 'fleet-corridor-chevron',
      html: `<div style="transform:rotate(${Math.round(bearing)}deg);display:flex;align-items:center;justify-content:center;pointer-events:none;">
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 7L5 3L8 7" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    });
    layers.push(L.marker(coords[i], { icon: chevronIcon, interactive: false, keyboard: false }));
  }

  return L.featureGroup(layers).addTo(map);
}
