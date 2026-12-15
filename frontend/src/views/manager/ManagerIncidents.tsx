'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  Wrench,
  FileWarning,
  Search,
  RefreshCw,
  User,
  MapPin,
  Package,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { fetchWithAuth } from '@/lib/fetchWithAuth';
import { normalizePageResponse } from '@/lib/utils';
import { useTrackingWebSocket } from '@/hooks/useTrackingWebSocket';
import type { IncidentReport, ReportType } from '@/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const TYPE_META: Record<
  ReportType,
  { label: string; badgeClass: string; iconBg: string; iconColor: string; Icon: React.ElementType }
> = {
  INCIDENT: {
    label: 'Incident',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800',
    iconBg: 'bg-red-50 dark:bg-red-900/30',
    iconColor: 'text-red-600 dark:text-red-400',
    Icon: AlertTriangle,
  },
  BREAKDOWN: {
    label: 'Breakdown',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800',
    iconBg: 'bg-orange-50 dark:bg-orange-900/30',
    iconColor: 'text-orange-600 dark:text-orange-400',
    Icon: Wrench,
  },
  DELAY: {
    label: 'Traffic Delay',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
    iconBg: 'bg-amber-50 dark:bg-amber-900/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
    Icon: Clock,
  },
  OTHER: {
    label: 'Other',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconColor: 'text-slate-600 dark:text-slate-400',
    Icon: FileWarning,
  },
};

function formatRelative(dateStr: string): string {
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function ManagerIncidents() {
  const { state: authState } = useAuth();
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'ALL' | ReportType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchIncidents = useCallback(async () => {
    if (!authState.token) return;
    try {
      const res = await fetchWithAuth('/api/incidents?size=50&sort=createdAt,desc', {
        headers: { Authorization: `Bearer ${authState.token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const page = normalizePageResponse<IncidentReport>(raw);
      const sorted = [...page.items].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setIncidents(sorted);
    } catch {
      toast.error('Failed to load driver incident reports');
    } finally {
      setLoading(false);
    }
  }, [authState.token]);

  useEffect(() => {
    fetchIncidents();
    const timer = setInterval(fetchIncidents, 15000);
    return () => clearInterval(timer);
  }, [fetchIncidents]);

  useTrackingWebSocket({
    token: authState.token,
    companyId: authState.user?.companyId,
    isAdmin: authState.user?.role === 'ADMIN',
    subscribeIncidents: true,
    onIncidentUpdate: (evt) => {
      if (
        authState.user?.companyId != null &&
        evt.companyId != null &&
        Number(evt.companyId) !== Number(authState.user.companyId)
      ) {
        return;
      }
      setIncidents((prev) => {
        if (prev.some((i) => String(i.id) === String(evt.id))) return prev;
        return [
          {
            id: evt.id,
            type: (evt.type as ReportType) || 'OTHER',
            description: evt.description,
            lat: evt.lat,
            lng: evt.lng,
            driverId: evt.driverId ?? '',
            driverName: evt.driverName,
            driverEmail: evt.driverEmail,
            shipmentId: evt.shipmentId ?? null,
            companyId: evt.companyId,
            createdAt: evt.createdAt,
          },
          ...prev,
        ];
      });
    },
  });

  const filtered = incidents.filter((item) => {
    if (filterType !== 'ALL' && item.type !== filterType) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (item.description || '').toLowerCase().includes(q) ||
      (item.driverName || '').toLowerCase().includes(q) ||
      (item.driverEmail || '').toLowerCase().includes(q) ||
      String(item.type).toLowerCase().includes(q) ||
      String(item.shipmentId || '').includes(q)
    );
  });

  const severeCount = incidents.filter((i) => i.type === 'INCIDENT' || i.type === 'BREAKDOWN').length;
  const delayCount = incidents.filter((i) => i.type === 'DELAY').length;

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Real-time road incidents, breakdowns, and delay notes submitted by drivers in your fleet.
        </p>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search note, driver, shipment..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={fetchIncidents}
            className="rounded-xl shrink-0"
            title="Refresh incidents"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Reports</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{incidents.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <FileWarning className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Incidents & Breakdowns</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-0.5">{severeCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Traffic Delays</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">{delayCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'INCIDENT', 'BREAKDOWN', 'DELAY', 'OTHER'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterType(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors border ${
              filterType === tab
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab === 'ALL' ? 'All Reports' : TYPE_META[tab].label}
          </button>
        ))}
      </div>

      {/* Incidents List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 py-16 px-6 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No Incident Reports</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Driver-reported delays, breakdowns, and road incidents will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item, idx) => {
            const meta = TYPE_META[item.type] || TYPE_META.OTHER;
            const Icon = meta.Icon;
            return (
              <motion.div
                key={String(item.id)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
                className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col sm:flex-row sm:items-start gap-4"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.iconBg} ${meta.iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`border ${meta.badgeClass}`}>{meta.label}</Badge>
                      <span className="text-xs font-mono text-slate-400">#{String(item.id)}</span>
                    </div>
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1.5" title={new Date(item.createdAt).toLocaleString()}>
                      <Calendar className="w-3.5 h-3.5" />
                      {formatRelative(item.createdAt)} · {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed break-words">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {item.driverName || `Driver #${item.driverId}`}
                      </span>
                      {item.driverEmail && <span className="text-slate-400">({item.driverEmail})</span>}
                    </span>

                    {item.shipmentId != null && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Package className="w-3.5 h-3.5 text-slate-400" />
                        Shipment #{item.shipmentId}
                      </span>
                    )}

                    {item.lat != null && item.lng != null && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
