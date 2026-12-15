/**
 * useTrackingWebSocket.ts
 *
 * Real-time STOMP/SockJS hook for FleetVane live tracking.
 *
 * Subscribes to scoped backend topics:
 *   /topic/fleet.vehicles             — real DB vehicle & Traccar GPS frames
 *   /topic/simulation.vehicles        — pure in-memory simulated vehicle frames
 *   /topic/shipment.{id}.tracking     — per-shipment milestone & live location events
 */

import { useEffect, useRef, useCallback } from 'react';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

export interface VehicleLocationEvent {
  vehicleId: number | null;
  plateNumber: string;
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  status: string;
  currentShipmentId?: number | null;
  activeShipmentId: number | null;
  driverId?: number | null;
  deviceId?: number | null;
  deviceName?: string | null;
  companyId?: number | null;
  simulated?: boolean;
}

export interface IncidentAlertEvent {
  id: number;
  type: string;
  description: string;
  lat?: number | null;
  lng?: number | null;
  driverId?: number | null;
  driverName?: string | null;
  driverEmail?: string | null;
  shipmentId?: number | null;
  companyId?: number | null;
  createdAt: string;
}

export type MilestoneMessage = string;

interface UseTrackingWebSocketOptions {
  token: string | null;
  companyId?: string | number | null;
  isAdmin?: boolean;
  onVehicleUpdate?: (event: VehicleLocationEvent) => void;
  onSimulationUpdate?: (event: VehicleLocationEvent) => void;
  onIncidentUpdate?: (event: IncidentAlertEvent) => void;
  shipmentId?: string | number | null;
  onMilestone?: (message: MilestoneMessage) => void;
  wsUrl?: string;
  subscribeFleet?: boolean;
  subscribeSimulation?: boolean;
  subscribeIncidents?: boolean;
}

const DEFAULT_WS_URL =
  (typeof process !== 'undefined' && (process.env as any).NEXT_PUBLIC_WS_URL) ||
  `${(typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SPRING_BOOT_URL) || 'http://localhost:8080'}/ws-fleetvane`;

export function useTrackingWebSocket({
  token,
  companyId,
  isAdmin = false,
  onVehicleUpdate,
  onSimulationUpdate,
  onIncidentUpdate,
  shipmentId,
  onMilestone,
  wsUrl = DEFAULT_WS_URL,
  subscribeFleet = false,
  subscribeSimulation = false,
  subscribeIncidents = false,
}: UseTrackingWebSocketOptions): void {
  const clientRef = useRef<Client | null>(null);
  const vehicleSubRef = useRef<StompSubscription | null>(null);
  const simSubRef = useRef<StompSubscription | null>(null);
  const incidentSubRef = useRef<StompSubscription | null>(null);
  const shipmentSubRef = useRef<StompSubscription | null>(null);

  const onVehicleUpdateRef = useRef(onVehicleUpdate);
  const onSimulationUpdateRef = useRef(onSimulationUpdate);
  const onIncidentUpdateRef = useRef(onIncidentUpdate);
  const onMilestoneRef = useRef(onMilestone);

  useEffect(() => { onVehicleUpdateRef.current = onVehicleUpdate; }, [onVehicleUpdate]);
  useEffect(() => { onSimulationUpdateRef.current = onSimulationUpdate; }, [onSimulationUpdate]);
  useEffect(() => { onIncidentUpdateRef.current = onIncidentUpdate; }, [onIncidentUpdate]);
  useEffect(() => { onMilestoneRef.current = onMilestone; }, [onMilestone]);

  const handleVehicleFrame = useCallback((msg: IMessage) => {
    try {
      const event: VehicleLocationEvent = JSON.parse(msg.body);
      onVehicleUpdateRef.current?.(event);
    } catch {
      // ignore malformed frame
    }
  }, []);

  const handleSimulationFrame = useCallback((msg: IMessage) => {
    try {
      const event: VehicleLocationEvent = JSON.parse(msg.body);
      onSimulationUpdateRef.current?.(event);
    } catch {
      // ignore malformed frame
    }
  }, []);

  const handleIncidentFrame = useCallback((msg: IMessage) => {
    try {
      const event: IncidentAlertEvent = JSON.parse(msg.body);
      onIncidentUpdateRef.current?.(event);
    } catch {
      // ignore malformed frame
    }
  }, []);

  const handleShipmentFrame = useCallback((msg: IMessage) => {
    try {
      const trimmed = msg.body.trim();
      if (trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          onVehicleUpdateRef.current?.(parsed as VehicleLocationEvent);
          return;
        }
      }
      const text = trimmed.startsWith('"') ? JSON.parse(trimmed) : trimmed;
      onMilestoneRef.current?.(text);
    } catch {
      onMilestoneRef.current?.(msg.body);
    }
  }, []);

  const isJwtExpiringSoon = (jwt: string, leewaySeconds = 15): boolean => {
    try {
      const parts = jwt.split('.');
    if (parts.length < 2) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
    const claims = JSON.parse(json) as { exp?: unknown };
    if (typeof claims?.exp !== 'number') return true;
    return claims.exp <= Math.floor(Date.now() / 1000) + leewaySeconds;
  } catch {
    return true;
  }
}

  useEffect(() => {
    if (!token) return;

    if (isJwtExpiringSoon(token, 15)) {
      window.dispatchEvent(new CustomEvent('fleetvane:refresh-token'));
      return;
    }

    const stompClient = new Client({
      webSocketFactory: () => new SockJS(wsUrl) as WebSocket,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        const vehicleTopic = companyId != null
          ? `/topic/company.${companyId}.vehicles`
          : (isAdmin ? '/topic/fleet.vehicles' : null);
        const incidentTopic = companyId != null
          ? `/topic/company.${companyId}.incidents`
          : (isAdmin ? '/topic/fleet.incidents' : null);

        if (subscribeFleet && vehicleTopic) {
          vehicleSubRef.current = stompClient.subscribe(
            vehicleTopic,
            handleVehicleFrame,
          );
        }
        if (subscribeSimulation) {
          simSubRef.current = stompClient.subscribe(
            '/topic/simulation.vehicles',
            handleSimulationFrame,
          );
        }
        if (subscribeIncidents && incidentTopic) {
          incidentSubRef.current = stompClient.subscribe(
            incidentTopic,
            handleIncidentFrame,
          );
        }
        if (shipmentId != null) {
          shipmentSubRef.current = stompClient.subscribe(
            `/topic/shipment.${shipmentId}.tracking`,
            handleShipmentFrame,
          );
        }
      },
      onStompError: (frame) => {
        const msg = frame.headers['message'] || frame.body || 'STOMP broker error';
        if (msg.toLowerCase().includes('authentication')) {
          console.warn('[WS] STOMP authentication expired or invalid, refreshing session:', msg);
          void stompClient.deactivate();
          window.dispatchEvent(new CustomEvent('fleetvane:refresh-token'));
        } else {
          console.warn('[WS] STOMP error:', msg, frame.body);
        }
      },
      onDisconnect: () => {
        vehicleSubRef.current = null;
        simSubRef.current = null;
        incidentSubRef.current = null;
        shipmentSubRef.current = null;
      },
    });

    stompClient.activate();
    clientRef.current = stompClient;

    return () => {
      vehicleSubRef.current?.unsubscribe();
      simSubRef.current?.unsubscribe();
      incidentSubRef.current?.unsubscribe();
      shipmentSubRef.current?.unsubscribe();
      vehicleSubRef.current = null;
      simSubRef.current = null;
      incidentSubRef.current = null;
      shipmentSubRef.current = null;
      stompClient.deactivate();
      clientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, companyId, isAdmin, shipmentId, wsUrl, subscribeFleet, subscribeSimulation, subscribeIncidents]);
}
