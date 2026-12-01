import { fetchWithAuth } from '@/lib/fetchWithAuth';

/**
 * Utility to fetch real driving road geometry via the FleetVane backend
 * (/api/routes/corridor: Google Routes API v2 TRAFFIC_ON_POLYLINE with 10-minute cache
 * + automatic OSRM fallback) or directly from OSRM when offline/unauthenticated.
 */

export interface SpeedReadingInterval {
  startPolylinePointIndex?: number;
  endPolylinePointIndex: number;
  speed: 'NORMAL' | 'SLOW' | 'TRAFFIC_JAM' | string;
}

export interface RouteWithTrafficResult {
  coordinates: [number, number][];
  trafficIntervals: SpeedReadingInterval[];
  source: 'GOOGLE_TRAFFIC' | 'OSRM_FALLBACK';
  duration?: string;
  distanceMeters?: number;
}

/**
 * Native polyline decoder algorithm to convert Google Encoded Polyline into [lat, lng][] array.
 */
export function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0, len = encoded.length;
  let lat = 0, lng = 0;

  while (index < len) {
    let b, shift = 0, result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

/**
 * Standard OSRM road route fetcher (Open Source Routing Machine).
 * Calls OSRM using LONGITUDE FIRST, LATITUDE SECOND (lon,lat) and flips GeoJSON [lon, lat] -> [lat, lon].
 */
export async function fetchRoadRoute(
  origin: [number, number],
  destination: [number, number]
): Promise<[number, number][]> {
  const [startLat, startLon] = origin;
  const [endLat, endLon] = destination;

  if (
    startLat == null || startLon == null || endLat == null || endLon == null ||
    (startLat === 0 && startLon === 0) || (endLat === 0 && endLon === 0)
  ) {
    return [origin, destination];
  }

  try {
    const configuredBase = process.env.NEXT_PUBLIC_OSRM_BASE_URL;
    const baseUrl = configuredBase && configuredBase.trim().length > 0
      ? configuredBase.trim().replace(/\/$/, '')
      : 'https://' + 'router.project-osrm.org';
    const url = `${baseUrl}/route/v1/driving/${startLon},${startLat};${endLon},${endLat}?overview=full&geometries=geojson`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const firstRoute = data.routes.at(0);
        if (firstRoute?.geometry?.coordinates && firstRoute.geometry.coordinates.length > 0) {
          const latLngs: [number, number][] = firstRoute.geometry.coordinates.map(
            (coord: [number, number]) => [coord.at(1) as number, coord.at(0) as number]
          );
          if (latLngs.length > 1) {
            return latLngs;
          }
        }
      }
    }
  } catch (err) {
    console.warn('OSRM directions fetch fallback to straight line:', err);
  }

  return [origin, destination];
}

/**
 * Fetches route corridor geometry + optional live traffic intervals via the backend
 * (/api/routes/corridor), keeping the Google Maps API key server-side and leveraging
 * 10-minute backend caching + OSRM fallback.
 */
export async function fetchRouteWithTraffic(
  origin: [number, number],
  destination: [number, number],
  preferTrafficApi = false
): Promise<RouteWithTrafficResult> {
  const [origLat, origLng] = origin;
  const [destLat, destLng] = destination;

  try {
    const params = new URLSearchParams({
      pickupLat: String(origLat),
      pickupLon: String(origLng),
      deliveryLat: String(destLat),
      deliveryLon: String(destLng),
      preferTraffic: String(Boolean(preferTrafficApi)),
    });
    const res = await fetchWithAuth(`/api/routes/corridor?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.encodedPolyline) {
        const coords = decodePolyline(data.encodedPolyline);
        if (coords.length > 1) {
          return {
            coordinates: coords,
            trafficIntervals: Array.isArray(data.trafficIntervals) ? data.trafficIntervals : [],
            source: data.source === 'GOOGLE_TRAFFIC' ? 'GOOGLE_TRAFFIC' : 'OSRM_FALLBACK',
            duration: data.duration,
            distanceMeters: data.distanceMeters,
          };
        }
      }
    }
  } catch (err) {
    console.warn('Backend route corridor fetch failed, falling back to OSRM:', err);
  }

  const roadCoords = await fetchRoadRoute(origin, destination);
  return {
    coordinates: roadCoords,
    trafficIntervals: [],
    source: 'OSRM_FALLBACK',
  };
}
