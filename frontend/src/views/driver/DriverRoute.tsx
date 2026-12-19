'use client';
import { Camera, PenTool, CheckCircle, X, ChevronDown, ChevronUp } from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Navigation,
  Play,
  Square,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';
import { useAuth } from '@/context/AuthContext';
import { fetchWithAuth } from '@/lib/fetchWithAuth';
import { normalizePageResponse, ApiContractError } from '@/lib/utils';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

import { loadGoogleMaps, isGoogleMapsKeyConfigured, getLeafletTileUrl, getLeafletAttribution } from '@/lib/maps';
import { fetchRouteWithTraffic } from '@/lib/directions';
import { renderGoogleCorridor, renderLeafletCorridor } from '@/lib/mapCorridor';
import { useRouter } from '@/context/RouterContext';
import t from '@/locales/en.json';
import type { Shipment, Vehicle, DriverWithProfile } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';


// --- PROOF OF DELIVERY MODAL ---
const PodModal = ({ shipment, onClose, onSubmit }: { shipment: any, onClose: () => void, onSubmit: (pod: any) => Promise<void> | void }) => {
  const [step, setStep] = useState(1);
  const [photo, setPhoto] = useState<string | null>(null);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const sigCanvas = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const useDemoPhoto = () => {
    setPhoto("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=");
  };

  const handleNext = () => setStep(2);

  const handleReview = () => {
    // Capture the signature canvas data BEFORE Step 2 unmounts <SignatureCanvas>
    let captured: string | null = signatureData;
    try {
      if (sigCanvas.current && !sigCanvas.current.isEmpty?.()) {
        captured = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
      }
    } catch {
      try {
        captured = sigCanvas.current?.toDataURL?.('image/png') ?? signatureData;
      } catch {
        captured = signatureData;
      }
    }
    setSignatureData(captured);
    setStep(3);
  };

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({ photoBase64: photo, signatureBase64: signatureData });
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }}
      className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md max-h-[90dvh] overflow-y-auto shadow-2xl my-auto">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <h2 className="text-xl font-bold font-fraunces text-slate-900 dark:text-white">Proof of Delivery</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6">
          {/* Progress bar */}
          <div className="flex gap-2 mb-8">
            <div className={`h-2 flex-1 rounded-full ${step >= 1 ? 'bg-blue-600' : 'bg-slate-100 dark:bg-slate-800'}`} />
            <div className={`h-2 flex-1 rounded-full ${step >= 2 ? 'bg-blue-600' : 'bg-slate-100 dark:bg-slate-800'}`} />
            <div className={`h-2 flex-1 rounded-full ${step >= 3 ? 'bg-blue-600' : 'bg-slate-100 dark:bg-slate-800'}`} />
          </div>

          {step === 1 && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                <Camera className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Package Photo</h3>
                <p className="text-sm text-slate-500 mt-1">Capture or attach a photo of the delivered package</p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoFile}
                className="hidden"
              />

              {photo ? (
                <div className="space-y-2">
                  <div className="relative w-full h-44 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border-2 border-green-500 flex items-center justify-center">
                    <CheckCircle className="w-12 h-12 text-green-500" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    Retake Photo
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-40 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex flex-col items-center justify-center gap-3 transition-colors"
                  >
                    <Camera className="w-8 h-8 text-slate-400" />
                    <span className="font-medium text-slate-600 dark:text-slate-400">Tap to Capture / Upload Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={useDemoPhoto}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Use quick sample photo (no camera)
                  </button>
                </div>
              )}

              <button disabled={!photo} onClick={handleNext} className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                Continue to Signature
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 text-center">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                <PenTool className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recipient Signature</h3>
                <p className="text-sm text-slate-500 mt-1">Please have the recipient sign below</p>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <SignatureCanvas ref={sigCanvas} canvasProps={{ className: 'w-full h-44 cursor-crosshair' }} />
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => { sigCanvas.current?.clear(); setSignatureData(null); }} className="text-sm font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                  Clear Signature
                </button>
              </div>
              
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(1)} className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-medium">
                  Back
                </button>
                <button type="button" onClick={handleReview} className="flex-1 py-3.5 bg-blue-600 text-white rounded-xl font-medium">
                  Review
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 text-center">
              <div className="w-16 h-16 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Confirm Delivery</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {signatureData ? 'Package photo & recipient signature captured' : 'Package photo captured'}
                </p>
              </div>

              <div className="flex gap-3">
                <button type="button" disabled={submitting} onClick={() => setStep(2)} className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-medium disabled:opacity-50">
                  Back
                </button>
                <button type="button" disabled={submitting} onClick={handleConfirm} className="flex-[2] py-3.5 bg-green-600 text-white rounded-xl font-medium shadow-[0_8px_16px_-6px_rgba(22,163,74,0.4)] disabled:opacity-60">
                  {submitting ? 'Completing...' : 'Complete Delivery'}
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// --- QR SCANNER MODAL ---
const QrScannerModal = ({ shipment, onClose, onSuccess }: { shipment: any, onClose: () => void, onSuccess: (qrToken: string) => void }) => {
  const [inputValue, setInputValue] = useState(shipment.qrToken || ''); // Auto-fill for demo

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md max-h-[90dvh] overflow-y-auto shadow-2xl p-6 my-auto">
        <h2 className="text-xl font-bold font-fraunces text-slate-900 dark:text-white mb-4">Scan QR Code</h2>
        <p className="text-sm text-slate-500 mb-6">
          For this demo, the client's QR code token is pre-filled below. Click Confirm to verify pickup.
        </p>
        <input 
          type="text" 
          value={inputValue} 
          onChange={(e) => setInputValue(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white mb-6"
        />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-medium">
            Cancel
          </button>
          <button onClick={() => onSuccess(inputValue)} className="flex-1 py-3.5 bg-blue-600 text-white rounded-xl font-medium">
            Confirm Pickup
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// ------------------------------------

export default function DriverRoute() {
  const { state: authState } = useAuth();
  const { navigate } = useRouter();

  const [driverProfile, setDriverProfile] = useState<DriverWithProfile | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [mapProvider, setMapProvider] = useState<'leaflet' | 'google'>('leaflet');
  const [mapReady, setMapReady] = useState(false);
  const [isPodModalOpen, setIsPodModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const { resolvedTheme } = useTheme();
  const tileLayerRef = useRef<any>(null);
  const mapRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const googleMarkersRef = useRef<any[]>([]);
  const setMapContainerRef = useCallback((el: HTMLDivElement | null) => {
    setMapReady(Boolean(el));
  }, []);

  const handlePodSubmit = async (podData: any) => {
    if (!shipment) return;
    try {
      const res = await fetchWithAuth(`/api/shipments/${shipment.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DELIVERED', pod: podData })
      });
      if (!res.ok) throw new Error('Failed to update status');
      toast.success('Delivery completed successfully!');
      setIsPodModalOpen(false);
      setShipment(prev => prev ? { ...prev, status: 'DELIVERED' } : null);
    } catch (err) {
      toast.error('Failed to submit Proof of Delivery');
    }
  };

  const handleQrSubmit = async (qrToken: string) => {
    if (!shipment) return;
    try {
      const res = await fetchWithAuth(`/api/shipments/${shipment.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'AT_PICKUP', pod: { qrToken } })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Invalid QR Token');
      }
      
      // Also automatically transition to IN_TRANSIT for smoother demo
      const transitRes = await fetchWithAuth(`/api/shipments/${shipment.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'IN_TRANSIT' })
      });
      if (!transitRes.ok) throw new Error('Failed to transition to In Transit');

      toast.success('Pickup verified! Status updated to In Transit.');
      setIsQrModalOpen(false);
      setShipment(prev => prev ? { ...prev, status: 'IN_TRANSIT' } : null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to verify QR Code');
    }
  };

  const handleCompleteDeliveryClick = () => {
    if (shipment?.destinationLat == null || shipment?.destinationLng == null) {
      setIsPodModalOpen(true);
      return;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const distanceKm = haversineKm(
            position.coords.latitude,
            position.coords.longitude,
            shipment.destinationLat as number,
            shipment.destinationLng as number
          );
          
          if (distanceKm > 0.1) {
            toast.error(`Geofence Block: You are ${Math.round(distanceKm * 1000)}m away. Must be within 100m to complete delivery.`);
          } else {
            setIsPodModalOpen(true);
          }
        },
        (error) => {
          toast.warning("Could not get your location. Bypassing geofence for demo purposes.");
          setIsPodModalOpen(true);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
      setIsPodModalOpen(true);
    }
  };

  // ── Fetch driver data (using Driver-accessible /me & /shipments endpoints) ──
  useEffect(() => {
    if (!authState.token) return;
    (async () => {
      try {
        const headers = { Authorization: `Bearer ${authState.token}` };
        const myUserId = authState.user?.userId || (authState.user as any)?.id;

        const [vehicleRes, shipmentsRes] = await Promise.all([
          fetchWithAuth('/api/vehicles/me', { headers }),
          fetchWithAuth('/api/shipments?status=ACTIVE&sort=id,desc&size=20', { headers }),
        ]);

        if (!shipmentsRes.ok) {
          throw new Error('HTTP Error during fetch');
        }

        if (vehicleRes.ok && vehicleRes.status !== 204) {
          const myAssignedVehicle = await vehicleRes.json();
          setVehicle(myAssignedVehicle);
        }

        const rawShipments = await shipmentsRes.json();
        const sPage = normalizePageResponse<Shipment>(rawShipments);
        const shipmentsData = sPage.items;

        const activeStatuses = ['ASSIGNED', 'EN_ROUTE_TO_PICKUP', 'AT_PICKUP', 'PICKED_UP', 'DISPATCHED', 'IN_TRANSIT', 'ARRIVED'];
        const myShipment =
          shipmentsData.find((s) => String(s.driverId) === String(myUserId) && activeStatuses.includes(s.status)) ||
          shipmentsData.find((s) => String(s.driverId) === String(myUserId));

        if (myShipment) {
          setShipment(myShipment);
          if (myShipment.vehicle) {
            setVehicle((prev) => prev || myShipment.vehicle || null);
          }
        }
      } catch (err: any) {
        if (err instanceof ApiContractError) {
          toast.error('Unable to load route data. Unexpected response format.');
        } else {
          toast.error(t.common.error);
        }
      } finally {
        setLoading(false);
      }
    })();

    // Poll assigned vehicle location every 10s so driver map marker tracks real Traccar GPS pings smoothly
    const pollInterval = setInterval(async () => {
      try {
        const vRes = await fetchWithAuth('/api/vehicles/me', {
          headers: { Authorization: `Bearer ${authState.token}` },
        });
        if (vRes.ok && vRes.status !== 204) {
          const updatedVehicle: Vehicle = await vRes.json();
          setVehicle(updatedVehicle);
          if (
            driverMarkerRef.current &&
            updatedVehicle.lat != null &&
            updatedVehicle.lng != null &&
            !(updatedVehicle.lat === 0 && updatedVehicle.lng === 0)
          ) {
            if (typeof driverMarkerRef.current.setLatLng === 'function') {
              driverMarkerRef.current.setLatLng([updatedVehicle.lat, updatedVehicle.lng]);
            } else if (typeof driverMarkerRef.current.setPosition === 'function') {
              driverMarkerRef.current.setPosition({ lat: updatedVehicle.lat, lng: updatedVehicle.lng });
            }
          }
        }
      } catch {
        // ignore transient poll failure
      }
    }, 10000);

    return () => clearInterval(pollInterval);
  }, [authState.token, authState.user?.userId]);

  // Forward real driver GPS fixes to the tracking API while an assigned trip is active.
  useEffect(() => {
    if (!authState.token || !vehicle?.id || shipment?.status !== 'IN_TRANSIT') return;
    if (!navigator.geolocation) {
      toast.error('This device does not provide GPS location.');
      return;
    }

    let lastSentAt = 0;
    let hasShownError = false;
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const now = Date.now();
        if (now - lastSentAt < 5000) return;
        lastSentAt = now;
        const response = await fetchWithAuth(`/api/tracking/vehicles/${vehicle.id}/location`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            heading: position.coords.heading,
            speed: position.coords.speed,
          }),
        });
        if (!response.ok && !hasShownError) {
          hasShownError = true;
          toast.error('GPS update was rejected by the tracking service.');
        }
      },
      (error) => {
        if (hasShownError) return;
        hasShownError = true;
        toast.error(`GPS tracking unavailable: ${error.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [authState.token, shipment?.status, vehicle?.id]);

  // ── Load Leaflet CSS once ─────────────────────────────
  useEffect(() => {
    const linkId = 'leaflet-css-driver';
    if (document.getElementById(linkId)) return;
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
  }, []);

  // ── Initialize map when data + DOM are ready ─────────
  const currentProviderRef = useRef<'leaflet' | 'google' | null>(null);

  useEffect(() => {
    if (loading || !shipment?.id || !mapReady) return;
    if (currentProviderRef.current === mapProvider) return;

    const rawPickupLat = shipment.pickupLatitude ?? shipment.originLat;
    const rawPickupLng = shipment.pickupLongitude ?? shipment.originLng;
    const rawDestLat = shipment.deliveryLatitude ?? shipment.destinationLat;
    const rawDestLng = shipment.deliveryLongitude ?? shipment.destinationLng;

    const hasRouteCoords =
      rawPickupLat != null &&
      rawPickupLng != null &&
      rawDestLat != null &&
      rawDestLng != null;
    if (!hasRouteCoords) return;

    const originCoords: [number, number] = [
      rawPickupLat as number,
      rawPickupLng as number,
    ];
    const destCoords: [number, number] = [
      rawDestLat as number,
      rawDestLng as number,
    ];

    let mapInstance: any;
    let isCancelled = false;

    const container = document.getElementById('driver-route-map');
    if (container) {
      container.innerHTML = '';
      delete (container as any)._leaflet_id;
    }

    if (mapProvider === 'leaflet') {
      (async () => {
        const L = (await import('leaflet')).default;
        if (isCancelled) return;
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl:
            'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
          iconUrl:
            'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
          shadowUrl:
            'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
        });

        const center: [number, number] = [
          (originCoords[0] + destCoords[0]) / 2,
          (originCoords[1] + destCoords[1]) / 2,
        ];

        mapInstance = L.map('driver-route-map', {
          minZoom: 3,
          maxBounds: [[-90, -180], [90, 180]],
          maxBoundsViscosity: 1.0,
        }).setView(center, 6);
        const tileLayer = L.tileLayer(getLeafletTileUrl(resolvedTheme), {
          attribution: getLeafletAttribution(),
          maxZoom: 19,
          noWrap: true,
        }).addTo(mapInstance);
        tileLayerRef.current = tileLayer;
        mapRef.current = mapInstance;

        L.marker(originCoords)
          .addTo(mapInstance)
          .bindPopup(`<b>${t.driver.origin}</b><br/>${shipment.originAddress}`);

        L.marker(destCoords)
          .addTo(mapInstance)
          .bindPopup(`<b>${t.driver.destination}</b><br/>${shipment.destinationAddress}`);

        const corridor = await fetchRouteWithTraffic(originCoords, destCoords, false);
        const roadPoints = corridor.coordinates;
        if (isCancelled) return;

        if (routePolylineRef.current && mapInstance.hasLayer?.(routePolylineRef.current)) {
          mapInstance.removeLayer(routePolylineRef.current);
        }
        const polyline = renderLeafletCorridor(L, mapInstance, roadPoints, corridor.trafficIntervals);
        routePolylineRef.current = polyline;

        if (vehicle?.lat != null && vehicle?.lng != null && !(vehicle.lat === 0 && vehicle.lng === 0)) {
          const vehicleIcon = L.divIcon({
            className: 'driver-live-marker',
            html: '<div style="width:28px;height:28px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;">🚚</div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          });
          driverMarkerRef.current = L.marker([vehicle.lat, vehicle.lng], { icon: vehicleIcon }).addTo(mapInstance);
        }

        mapInstance.fitBounds(polyline.getBounds(), { padding: [50, 50] });
        currentProviderRef.current = 'leaflet';
      })();
    } else {
      if (!isGoogleMapsKeyConfigured()) {
        toast.error('Google Maps API key is not configured.');
        return;
      }

      (async () => {
        try {
          await loadGoogleMaps();
          if (isCancelled) return;

          const mapEl = document.getElementById('driver-route-map');
          if (!mapEl) return;

          const originLatLng = { lat: originCoords[0], lng: originCoords[1] };
          const destLatLng = { lat: destCoords[0], lng: destCoords[1] };

          mapInstance = new window.google.maps.Map(mapEl, {
            center: {
              lat: (originCoords[0] + destCoords[0]) / 2,
              lng: (originCoords[1] + destCoords[1]) / 2,
            },
            zoom: 12,
            minZoom: 3,
            restriction: {
              latLngBounds: { north: 85, south: -85, west: -180, east: 180 },
              strictBounds: true,
            },
            disableDefaultUI: true,
            zoomControl: true,
          });
          mapRef.current = mapInstance;

          const pickupMarker = new window.google.maps.Marker({
            map: mapInstance,
            position: originLatLng,
            title: `${t.driver.origin}: ${shipment.originAddress}`,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
                  <circle cx="14" cy="14" r="12" fill="#10b981" stroke="#ffffff" stroke-width="2.5"/>
                  <text x="14" y="18" font-size="12" font-weight="bold" text-anchor="middle" fill="#ffffff">A</text>
                </svg>
              `),
              scaledSize: new window.google.maps.Size(28, 28),
              anchor: new window.google.maps.Point(14, 14),
            },
          });

          const destMarker = new window.google.maps.Marker({
            map: mapInstance,
            position: destLatLng,
            title: `${t.driver.destination}: ${shipment.destinationAddress}`,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
                  <circle cx="14" cy="14" r="12" fill="#ef4444" stroke="#ffffff" stroke-width="2.5"/>
                  <text x="14" y="18" font-size="12" font-weight="bold" text-anchor="middle" fill="#ffffff">B</text>
                </svg>
              `),
              scaledSize: new window.google.maps.Size(28, 28),
              anchor: new window.google.maps.Point(14, 14),
            },
          });

          googleMarkersRef.current = [pickupMarker, destMarker];

          if (vehicle?.lat != null && vehicle?.lng != null && !(vehicle.lat === 0 && vehicle.lng === 0)) {
            const vMarker = new window.google.maps.Marker({
              map: mapInstance,
              position: { lat: vehicle.lat, lng: vehicle.lng },
              title: vehicle.plateNumber || 'Assigned Vehicle',
              zIndex: 100,
              icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                  <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="#2563eb" stroke="#ffffff" stroke-width="3"/>
                    <text x="18" y="23" font-size="15" text-anchor="middle" fill="#ffffff">🚚</text>
                  </svg>
                `),
                scaledSize: new window.google.maps.Size(36, 36),
                anchor: new window.google.maps.Point(18, 18),
              },
            });
            driverMarkerRef.current = vMarker;
            googleMarkersRef.current.push(vMarker);
          }

          const corridor = await fetchRouteWithTraffic(originCoords, destCoords, false);
          const roadPoints = corridor.coordinates;
          if (isCancelled) return;

          if (Array.isArray(routePolylineRef.current)) {
            routePolylineRef.current.forEach((p: any) => p?.setMap?.(null));
          }
          routePolylineRef.current = renderGoogleCorridor(
            mapInstance,
            roadPoints,
            corridor.trafficIntervals
          );

          const bounds = new window.google.maps.LatLngBounds();
          roadPoints.forEach(([lat, lng]) => bounds.extend({ lat, lng }));
          bounds.extend(originLatLng);
          bounds.extend(destLatLng);
          if (vehicle?.lat != null && vehicle?.lng != null && !(vehicle.lat === 0 && vehicle.lng === 0)) {
            bounds.extend({ lat: vehicle.lat, lng: vehicle.lng });
          }

          window.requestAnimationFrame(() => {
            if (isCancelled) return;
            window.google.maps.event.trigger(mapInstance, 'resize');
            mapInstance.fitBounds(bounds, { top: 64, right: 32, bottom: 32, left: 32 });
          });

          currentProviderRef.current = 'google';
        } catch (err: any) {
          if (!isCancelled) {
            console.error('Google Maps failed to load:', err?.message);
            toast.error(`Map unavailable: ${err?.message || 'Google Maps failed to initialize'}`);
          }
        }
      })();
    }

    return () => {
      isCancelled = true;
      if (currentProviderRef.current === 'leaflet') {
        routePolylineRef.current?.remove?.();
        routePolylineRef.current = null;
        driverMarkerRef.current?.remove?.();
        driverMarkerRef.current = null;
        tileLayerRef.current?.remove();
        tileLayerRef.current = null;
        mapInstance?.remove();
      } else {
        if (Array.isArray(routePolylineRef.current)) {
          routePolylineRef.current.forEach((p: any) => p?.setMap?.(null));
          routePolylineRef.current = null;
        }
        googleMarkersRef.current.forEach((m: any) => m?.setMap?.(null));
        googleMarkersRef.current = [];
        driverMarkerRef.current = null;
      }
      mapRef.current = null;
      currentProviderRef.current = null;
    };
  }, [loading, shipment?.id, mapReady, mapProvider]);

  // Dynamic Leaflet tile layer swap on theme change
  useEffect(() => {
    if (mapProvider !== 'leaflet' || !mapRef.current) return;
    let isCancelled = false;
    (async () => {
      try {
        const L = (await import('leaflet')).default;
        if (isCancelled || !mapRef.current) return;
        if (tileLayerRef.current && mapRef.current.hasLayer?.(tileLayerRef.current)) {
          mapRef.current.removeLayer(tileLayerRef.current);
        }
        const newLayer = L.tileLayer(getLeafletTileUrl(resolvedTheme), {
          attribution: getLeafletAttribution(),
          maxZoom: 19,
          noWrap: true,
        }).addTo(mapRef.current);
        tileLayerRef.current = newLayer;
      } catch (err) {
        console.error('Failed to update DriverRoute Leaflet tile theme:', err);
      }
    })();
    return () => {
      isCancelled = true;
    };
  }, [resolvedTheme, mapProvider]);

  // ── Trip toggle handler (demo accounts only) ────────────
  const isDemoAccount = authState.user?.isDemo === true;

  const handleTripToggle = async () => {
    if (!isDemoAccount) return;
    const newState = !isSimulating;
    try {
      const res = await fetchWithAuth('/api/simulation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authState.token}`,
        },
        body: JSON.stringify({ action: newState ? 'start' : 'stop' }),
      });
      if (!res.ok) throw new Error();
      setIsSimulating(newState);
      toast.success(newState ? 'Trip started successfully' : 'Trip ended');
    } catch {
      toast.error(t.common.error);
    }
  };

  // ── Active stop for Google Maps turn-by-turn handoff ─────
  const isActiveTrip =
    !!shipment &&
    !['DELIVERED', 'CANCELLED'].includes(shipment.status);
  const pickupLat = shipment?.pickupLatitude ?? shipment?.originLat ?? null;
  const pickupLng = shipment?.pickupLongitude ?? shipment?.originLng ?? null;
  const destLat = shipment?.deliveryLatitude ?? shipment?.destinationLat ?? null;
  const destLng = shipment?.deliveryLongitude ?? shipment?.destinationLng ?? null;
  const isHeadingToPickup =
    !!shipment && ['ASSIGNED', 'EN_ROUTE_TO_PICKUP', 'AT_PICKUP'].includes(shipment.status);
  const activeStopCoords = isHeadingToPickup
    ? pickupLat != null && pickupLng != null
      ? { lat: pickupLat, lng: pickupLng }
      : null
    : destLat != null && destLng != null
      ? { lat: destLat, lng: destLng }
      : null;

  // ── Collapsible & draggable bottom sheet state ──────────
  const [sheetExpanded, setSheetExpanded] = useState(true);
  const [sheetDragOffset, setSheetDragOffset] = useState(0);
  const sheetDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    deltaY: number;
    moved: boolean;
  }>({ active: false, pointerId: null, startY: 0, deltaY: 0, moved: false });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (mapProvider === 'leaflet' && mapRef.current?.invalidateSize) {
        mapRef.current.invalidateSize();
      } else if (mapProvider === 'google' && mapRef.current && window.google?.maps?.event) {
        const center = mapRef.current.getCenter?.();
        const zoom = mapRef.current.getZoom?.();
        window.google.maps.event.trigger(mapRef.current, 'resize');
        if (center) mapRef.current.setCenter(center);
        if (zoom != null) mapRef.current.setZoom(zoom);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [sheetExpanded, mapProvider]);

  const handleSheetPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    sheetDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      deltaY: 0,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);

  const handleSheetPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = sheetDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dy = e.clientY - drag.startY;
    drag.deltaY = dy;
    if (Math.abs(dy) >= 6) {
      drag.moved = true;
    }
    if (sheetExpanded) {
      setSheetDragOffset(Math.max(0, Math.min(dy, 260)));
    } else {
      setSheetDragOffset(Math.min(0, Math.max(dy, -220)));
    }
  }, [sheetExpanded]);

  const handleSheetPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = sheetDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const { deltaY, moved } = drag;
    drag.active = false;
    drag.pointerId = null;
    setSheetDragOffset(0);

    if (!moved) {
      setSheetExpanded((prev) => !prev);
    } else if (sheetExpanded && deltaY >= 40) {
      setSheetExpanded(false);
    } else if (!sheetExpanded && deltaY <= -40) {
      setSheetExpanded(true);
    }
  }, [sheetExpanded]);

  // ── Loading state ──────────────────────────────────────
  if (loading) {
    return (
      <div className="h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-3.5rem)] relative -mx-4 -mt-6 -mb-6 p-4">
        <Skeleton className="w-full h-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-3.5rem)] relative flex flex-col -mx-4 -mt-6 -mb-6 overflow-hidden">
      
      {/* Top Floating Controls Bar (non-overlapping on mobile) */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none z-[1001]">
        <div>
          {isSimulating && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              className="pointer-events-auto bg-emerald-600 text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-1.5 rounded-full inline-flex items-center gap-2 shadow-lg whitespace-nowrap"
            >
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
              Trip Active
            </motion.div>
          )}
        </div>

        {/* Map Provider Toggle */}
        <div className="pointer-events-auto bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-md p-1 flex gap-1 shrink-0">
          <button
            onClick={() => setMapProvider('leaflet')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              mapProvider === 'leaflet' 
                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Leaflet
          </button>
          <button
            onClick={() => setMapProvider('google')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              mapProvider === 'google' 
                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Google Maps
          </button>
        </div>
      </div>

      {/* Full-Height Map Container underneath sheet */}
      <div className="absolute inset-0 w-full h-full bg-slate-100 dark:bg-slate-800 z-0">
        {shipment && (shipment.pickupLatitude ?? shipment.originLat) != null && (shipment.deliveryLatitude ?? shipment.destinationLat) != null ? (
          <div
            key={mapProvider}
            ref={setMapContainerRef}
            id="driver-route-map"
            className="w-full h-full"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-500">
            <MapPin className="w-12 h-12 mb-4 text-slate-300" />
            <p>
              {shipment
                ? 'Route coordinates have not been set for this shipment yet.'
                : 'No active assignment.'}
            </p>
          </div>
        )}
      </div>

      {/* Floating Collapsible Bottom Sheet */}
      {shipment && (
        <div
          style={{
            transform: sheetDragOffset !== 0 ? `translateY(${sheetDragOffset}px)` : undefined,
          }}
          className={`absolute bottom-0 left-0 right-0 z-[1001] bg-white dark:bg-slate-900 rounded-t-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.28)] border-t border-slate-200/80 dark:border-slate-800 flex flex-col ${
            sheetDragOffset === 0 ? 'transition-all duration-300 ease-out' : ''
          } ${
            sheetExpanded ? 'max-h-[58vh]' : 'h-[58px]'
          }`}
        >
          {/* Draggable + 1-Tap Header Strip (>= 48px touch target) */}
          <div
            role="button"
            tabIndex={0}
            aria-expanded={sheetExpanded}
            aria-label={sheetExpanded ? 'Collapse route details' : 'Expand route details'}
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSheetExpanded((prev) => !prev);
              }
            }}
            style={{ touchAction: 'none', overscrollBehaviorY: 'contain' }}
            className="shrink-0 min-h-[56px] px-5 pt-2.5 pb-2 cursor-grab active:cursor-grabbing select-none flex flex-col justify-between"
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-1.5" />
            <div className="max-w-md mx-auto w-full flex items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase shrink-0">
                  Current Route
                </p>
                {!sheetExpanded && shipment.destinationAddress && (
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                    · {shipment.destinationAddress}
                  </span>
                )}
              </div>
              <span className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0">
                {sheetExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
              </span>
            </div>
          </div>

          {sheetExpanded && (
            <div className="flex-1 overflow-y-auto px-5 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              <div className="max-w-md mx-auto w-full">
                <div className="relative pl-8 mb-5 space-y-4">
                  {/* Vertical dashed line */}
                  <div className="absolute left-3 top-5 bottom-5 w-0.5 border-l-2 border-dashed border-slate-200 dark:border-slate-700" />

                  <div className="relative">
                    <div className="absolute -left-8 top-1">
                      <MapPin className="w-5 h-5 text-emerald-500 fill-emerald-100 dark:fill-emerald-950" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">Pickup</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{shipment.originAddress}</p>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-8 top-1">
                      <MapPin className="w-5 h-5 text-red-500 fill-red-100 dark:fill-red-950" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">Dropoff</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{shipment.destinationAddress}</p>
                    </div>
                  </div>
                </div>

                {isDemoAccount && (
                  <button
                    onClick={handleTripToggle}
                    className={`w-full py-3.5 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-3 transition-colors ${
                      isSimulating
                        ? 'bg-red-600 hover:bg-red-700 shadow-red-600/20 shadow-lg'
                        : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 shadow-lg'
                    }`}
                  >
                    {isSimulating ? (
                      <>
                        <Square className="w-5 h-5 fill-current" />
                        End Trip
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5 fill-current" />
                        Start Trip
                      </>
                    )}
                  </button>
                )}

                {isActiveTrip && activeStopCoords && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeStopCoords.lat},${activeStopCoords.lng}&travelmode=driving`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full mt-3 py-3.5 px-4 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-colors"
                  >
                    <Navigation className="w-5 h-5 shrink-0" />
                    Navigate in Google Maps
                  </a>
                )}

                {shipment.status === 'EN_ROUTE_TO_PICKUP' && (
                  <button
                    onClick={() => setIsQrModalOpen(true)}
                    className="w-full mt-3 py-3.5 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-3 transition-colors bg-blue-600 hover:bg-blue-700 shadow-blue-600/20 shadow-lg"
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    Scan QR at Pickup
                  </button>
                )}

                {shipment.status === 'IN_TRANSIT' && (
                  <button
                    onClick={handleCompleteDeliveryClick}
                    className="w-full mt-3 py-3.5 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-3 transition-colors bg-blue-600 hover:bg-blue-700 shadow-blue-600/20 shadow-lg"
                  >
                    <CheckCircle className="w-5 h-5 shrink-0" />
                    Complete Delivery
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {isQrModalOpen && (
        <QrScannerModal
          shipment={shipment}
          onClose={() => setIsQrModalOpen(false)}
          onSuccess={handleQrSubmit}
        />
      )}

      {isPodModalOpen && (
        <PodModal
          shipment={shipment}
          onClose={() => setIsPodModalOpen(false)}
          onSubmit={handlePodSubmit}
        />
      )}
    </div>
  );
}
