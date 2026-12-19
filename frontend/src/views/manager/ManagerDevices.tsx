'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Smartphone,
  Plus,
  Search,
  Pencil,
  Trash2,
  Wifi,
  WifiOff,
  User,
  Phone,
  Radio,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { fetchWithAuth } from '@/lib/fetchWithAuth';
import { normalizePageResponse } from '@/lib/utils';
import { SPRING_URL } from '@/lib/springUrl';
import type { GpsDevice } from '@/types';
import { useCompanyQuotas } from '@/hooks/useCompanyQuotas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';

interface DriverOption {
  userId: number;
  name: string;
  email: string;
}

const TRACCAR_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=org.traccar.client&pcampaignid=web_share';

function formatLastSeen(iso?: string | null): string {
  if (!iso) return 'Never reported';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Never reported';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function ManagerDevices() {
  const { state: authState } = useAuth();
  const { quotas, refreshQuotas } = useCompanyQuotas(!!authState.token);
  const [devices, setDevices] = useState<GpsDevice[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state (shared for Add & Edit)
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<GpsDevice | null>(null);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [driverId, setDriverId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [traccarEndpoint, setTraccarEndpoint] = useState<string>(
    `${SPRING_URL.replace(/\/$/, '')}/api/gps/ping`
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  const fetchDevices = useCallback(async () => {
    if (!authState.token) return;
    try {
      const res = await fetchWithAuth('/api/devices', {
        headers: { Authorization: `Bearer ${authState.token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setDevices(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load GPS devices');
    } finally {
      setLoading(false);
    }
  }, [authState.token]);

  const fetchDrivers = useCallback(async () => {
    if (!authState.token) return;
    try {
      const res = await fetchWithAuth('/api/drivers?size=100', {
        headers: { Authorization: `Bearer ${authState.token}` },
      });
      if (!res.ok) return;
      const raw = await res.json();
      const page = normalizePageResponse<any>(raw);
      setDrivers(
        page.items.map((d: any) => ({
          userId: Number(d.userId ?? d.id),
          name: d.userName || d.name || 'Unnamed Driver',
          email: d.email || '',
        }))
      );
    } catch {
      // ignore background driver fetch failure
    }
  }, [authState.token]);

  useEffect(() => {
    fetchDevices();
    fetchDrivers();
    if (authState.token) {
      fetchWithAuth('/api/devices/server-info', {
        headers: { Authorization: `Bearer ${authState.token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((info) => {
          if (info?.traccarUrl) {
            setTraccarEndpoint(info.traccarUrl);
          }
        })
        .catch(() => {});
    }
    const timer = setInterval(fetchDevices, 15000);
    return () => clearInterval(timer);
  }, [fetchDevices, fetchDrivers, authState.token]);

  const openAddDialog = () => {
    setEditingDevice(null);
    setName('');
    setIdentifier('');
    setDriverId('');
    setDialogOpen(true);
    fetchDrivers();
  };

  const openEditDialog = (device: GpsDevice) => {
    setEditingDevice(device);
    setName(device.name);
    setIdentifier(device.identifier);
    setDriverId(device.driverId != null ? String(device.driverId) : '');
    setDialogOpen(true);
    fetchDrivers();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !identifier.trim()) {
      toast.error('Device Name and Identifier are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        identifier: identifier.trim(),
        driverId: driverId ? Number(driverId) : null,
      };
      const url = editingDevice ? `/api/devices/${editingDevice.id}` : '/api/devices';
      const method = editingDevice ? 'PUT' : 'POST';

      const res = await fetchWithAuth(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authState.token}`,
        },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.detail || body?.message || 'Failed to save device');
      }

      toast.success(editingDevice ? 'Device updated successfully' : 'Device added successfully');
      setDialogOpen(false);
      await fetchDevices();
      refreshQuotas();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save device');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (device: GpsDevice) => {
    if (!window.confirm(`Delete GPS device "${device.name}" (${device.identifier})?`)) return;
    try {
      const res = await fetchWithAuth(`/api/devices/${device.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authState.token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.detail || err?.message || 'Failed to delete device');
      }
      toast.success('Device removed');
      setDevices((prev) => prev.filter((d) => d.id !== device.id));
      refreshQuotas();
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete device');
    }
  };

  const filteredDevices = devices.filter((d) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.name.toLowerCase().includes(q) ||
      d.identifier.toLowerCase().includes(q) ||
      (d.driverName || '').toLowerCase().includes(q) ||
      (d.phone || '').toLowerCase().includes(q)
    );
  });

  const onlineCount = devices.filter((d) => d.online).length;

  const handleCopyTraccarUrl = async () => {
    try {
      await navigator.clipboard.writeText(traccarEndpoint);
      setCopiedUrl(true);
      toast.success('Traccar Server URL copied!');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast.error('Could not copy URL');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Register Traccar Client mobile sensors and link each device identifier to a driver.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
          <div className="relative flex-1 min-w-[180px] sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search name, identifier, driver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={fetchDevices}
            className="rounded-xl shrink-0"
            title="Refresh device statuses"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
          {(() => {
            const currentDevices = quotas?.deviceCount ?? devices.length;
            const maxDevices = quotas?.maxDevices ?? 20;
            const atLimit = currentDevices >= maxDevices;
            return (
              <Button
                disabled={atLimit}
                title={atLimit ? `Limit Reached (${currentDevices}/${maxDevices})` : undefined}
                onClick={openAddDialog}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-4 inline-flex items-center gap-2 shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                {atLimit ? `Limit Reached (${currentDevices}/${maxDevices})` : 'Add Device'}
              </Button>
            );
          })()}
        </div>
      </div>

      {/* Summary + Traccar Endpoint Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Registered Devices</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{devices.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Smartphone className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Online (Last 10m)</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{onlineCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Radio className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-center">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Traccar Client Server URL</p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleCopyTraccarUrl}
              className="h-6 px-2 text-xs text-slate-500 hover:text-blue-600"
              title="Copy Server URL"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
          </div>
          <code className="text-xs font-mono text-blue-600 dark:text-blue-400 mt-1 break-all">
            {traccarEndpoint}
          </code>
          <div className="flex items-center justify-between gap-2 mt-1.5 flex-wrap">
            <p className="text-[11px] text-slate-400">
              {traccarEndpoint.startsWith('https://')
                ? 'Paste this URL & Device Identifier in Traccar Client.'
                : 'Enter this LAN URL in the app on the same Wi-Fi.'}
            </p>
            <a
              href={TRACCAR_PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Download App
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Devices Table */}
      <div className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        {filteredDevices.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
              <Smartphone className="w-7 h-7 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No GPS Devices Found</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Add a Traccar Client device identifier and link it to a driver to stream live GPS locations onto the fleet map.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <th className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Identifier</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Users (Assigned Driver)</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredDevices.map((device, idx) => (
                  <motion.tr
                    key={device.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                          <Smartphone className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{device.name}</p>
                          {device.lastLatitude != null && device.lastLongitude != null && (
                            <p className="text-[11px] font-mono text-slate-400">
                              {device.lastLatitude.toFixed(4)}, {device.lastLongitude.toFixed(4)}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {device.identifier}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {device.driverName ? (
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{device.driverName}</p>
                            {device.vehiclePlate && (
                              <p className="text-xs font-mono text-slate-500">{device.vehiclePlate}</p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400 italic">Unlinked</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {device.phone ? (
                        <span className="text-sm text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {device.phone}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <Badge
                          className={
                            device.online
                              ? 'w-max bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800 gap-1.5'
                              : 'w-max bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 gap-1.5'
                          }
                        >
                          {device.online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                          {device.online ? 'Online' : 'Offline'}
                        </Badge>
                        <span className="text-[11px] text-slate-400">{formatLastSeen(device.lastLocationUpdate)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditDialog(device)}
                          className="h-8 w-8 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                          title="Edit Device"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(device)}
                          className="h-8 w-8 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          title="Delete Device"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Device Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] sm:max-w-[460px] flex flex-col overflow-hidden rounded-2xl p-0 gap-0">
          <DialogHeader className="px-6 py-4 pr-12 border-b border-slate-200 dark:border-slate-800 shrink-0 text-left">
            <DialogTitle className="text-xl flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-blue-600" />
              {editingDevice ? 'Edit GPS Device' : 'Add GPS Device'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 custom-scrollbar">
            <div className="space-y-1.5">
              <Label htmlFor="device-name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="device-name"
                placeholder="e.g. Driver1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border-slate-200 dark:border-slate-700"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="device-identifier">
                Identifier <span className="text-red-500">*</span>
              </Label>
              <Input
                id="device-identifier"
                placeholder="e.g. 16475675"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="rounded-xl border-slate-200 dark:border-slate-700 font-mono"
                required
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Paste the exact <span className="font-medium">Device identifier</span> from your{' '}
                <a
                  href={TRACCAR_PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
                >
                  Traccar Client
                  <ExternalLink className="w-3 h-3" />
                </a>{' '}
                mobile app, alongside the Server URL shown on the Devices page.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="device-driver">Assign Driver</Label>
              <select
                id="device-driver"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Unassigned (link later)</option>
                {drivers.map((d) => (
                  <option key={d.userId} value={d.userId}>
                    {d.name} ({d.email})
                  </option>
                ))}
              </select>
            </div>

            </div>
            <DialogFooter className="shrink-0 px-6 py-4 border-t border-slate-200 dark:border-slate-800 gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline" className="rounded-xl">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={saving || !name.trim() || !identifier.trim()}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
