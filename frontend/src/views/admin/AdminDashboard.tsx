'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Users,
  Briefcase,
  Smartphone,
  Truck,
  Search,
  SlidersHorizontal,
  Radio,
  MapPin,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  UserCheck,
  Loader2,
  Trash2,
  Package,
  Eye,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { fetchWithAuth } from '@/lib/fetchWithAuth';
import { useRouter } from '@/context/RouterContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface AdminOverview {
  totalCompanies: number;
  totalManagers: number;
  totalClients: number;
  totalVehicles: number;
  totalDrivers: number;
  totalConnectedDevices: number;
  totalRegisteredDevices: number;
}

interface CompanyQuotaSummary {
  id: number;
  name: string;
  type: string;
  status: string;
  isDemo: boolean;
  vehicleCount: number;
  maxVehicles: number;
  driverCount: number;
  maxDrivers: number;
  deviceCount: number;
  maxDevices: number;
  createdAt?: string | null;
}

interface DirectoryEntry {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  status: string;
  isDemo: boolean;
  phoneNumber?: string | null;
  createdAt?: string | null;
  company: CompanyQuotaSummary | null;
  organizationName?: string | null;
  totalShipments: number;
  activeShipments: number;
  providerNames: string[];
}

interface DirectoryPage {
  items: DirectoryEntry[];
  totalElements: number;
  totalPages: number;
  page: number;
  limit: number;
}

interface CompanyUserSummary {
  userId: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  status: string;
  associationType: string;
  createdAt?: string | null;
}

interface DriverTelemetryRow {
  driverId: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  status: string;
  licenseNumber?: string | null;
  isAvailable: boolean;
  vehicleId?: number | null;
  vehiclePlate?: string | null;
  vehicleModel?: string | null;
  deviceId?: number | null;
  deviceName?: string | null;
  traccarDeviceId?: string | null;
  isConnected: boolean;
  lastPingAt?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
}

interface UnassignedDeviceRow {
  deviceId: number;
  deviceName: string;
  traccarDeviceId: string;
  isConnected: boolean;
  lastPingAt?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
}

interface CompanyDetailsResponse {
  company: CompanyQuotaSummary;
  managers: CompanyUserSummary[];
  clients: CompanyUserSummary[];
  drivers: DriverTelemetryRow[];
  unassignedDevices: UnassignedDeviceRow[];
}

interface ClientShipmentRow {
  shipmentId: number;
  status: string;
  originAddress: string;
  destinationAddress: string;
  transportCompanyName?: string | null;
  weight?: number | null;
  createdAt?: string | null;
}

interface ClientDetailsResponse {
  userId: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  status: string;
  isDemo: boolean;
  organizationName?: string | null;
  createdAt?: string | null;
  totalShipments: number;
  activeShipments: number;
  recentShipments: ClientShipmentRow[];
}

interface PlatformDeviceRow {
  deviceId: number;
  deviceName: string;
  traccarDeviceId: string;
  companyId: number;
  companyName: string;
  driverId?: number | null;
  driverName?: string | null;
  driverEmail?: string | null;
  vehiclePlate?: string | null;
  isConnected: boolean;
  lastPingAt?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
}

function formatTimestamp(ts?: string | null): string {
  if (!ts) return 'Never';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString();
}

function formatAccountStatus(status?: string | null): { label: string; isActive: boolean } {
  const raw = (status || 'UNKNOWN').trim().toUpperCase();
  if (raw === 'ACTIVE') return { label: 'Active', isActive: true };
  if (raw === 'PENDING_ACTIVATION') return { label: 'Pending Activation', isActive: false };
  return {
    label: raw
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()),
    isActive: false,
  };
}

function QuotaBar({
  label,
  current,
  max,
  colorClass,
}: {
  label: string;
  current: number;
  max: number;
  colorClass: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((current / max) * 100)) : 100;
  const atLimit = current >= max;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
      <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
        <span className={atLimit ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}>
          {current} / {max}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${atLimit ? 'bg-amber-500' : colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function AdminDashboard({ activeRoute = '/admin' }: { activeRoute?: string }) {
  const { navigate } = useRouter();

  const viewMode: 'overview' | 'managers' | 'clients' | 'telemetry' =
    activeRoute.startsWith('/admin/managers')
      ? 'managers'
      : activeRoute.startsWith('/admin/clients')
      ? 'clients'
      : activeRoute.startsWith('/admin/telemetry')
      ? 'telemetry'
      : 'overview';

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [directory, setDirectory] = useState<DirectoryPage | null>(null);
  const [telemetryDevices, setTelemetryDevices] = useState<PlatformDeviceRow[]>([]);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [loadingTelemetry, setLoadingTelemetry] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [telemetryFilter, setTelemetryFilter] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [page, setPage] = useState(0);
  const limit = 15;

  // Company Drill-Down Drawer State
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [companyDetails, setCompanyDetails] = useState<CompanyDetailsResponse | null>(null);
  const [loadingCompanyDetails, setLoadingCompanyDetails] = useState(false);

  // Client Details Drawer State
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [clientDetails, setClientDetails] = useState<ClientDetailsResponse | null>(null);
  const [loadingClientDetails, setLoadingClientDetails] = useState(false);

  // Edit Quotas Modal State (opened exclusively from inside Inspect Drawer)
  const [editingCompany, setEditingCompany] = useState<CompanyQuotaSummary | null>(null);
  const [maxVehiclesInput, setMaxVehiclesInput] = useState('20');
  const [maxDriversInput, setMaxDriversInput] = useState('20');
  const [maxDevicesInput, setMaxDevicesInput] = useState('20');
  const [savingLimits, setSavingLimits] = useState(false);

  // Delete User Modal State
  const [deletingUser, setDeletingUser] = useState<DirectoryEntry | null>(null);
  const [deletingSubmitting, setDeletingSubmitting] = useState(false);

  useEffect(() => {
    setPage(0);
    setSearchInput('');
    setDebouncedSearch('');
  }, [viewMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetchWithAuth('/api/admin/overview');
      if (!res.ok) throw new Error('Failed to load overview');
      setOverview(await res.json());
    } catch {
      toast.error('Failed to load platform overview');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const fetchDirectory = useCallback(
    async (roleParam: 'FLEET_MANAGER' | 'CLIENT') => {
      setLoadingDirectory(true);
      try {
        const params = new URLSearchParams({
          search: debouncedSearch,
          role: roleParam,
          page: String(page),
          limit: String(limit),
        });
        const res = await fetchWithAuth(`/api/admin/directory?${params.toString()}`);
        if (!res.ok) throw new Error('Failed to load directory');
        setDirectory(await res.json());
      } catch {
        toast.error('Failed to load accounts');
      } finally {
        setLoadingDirectory(false);
      }
    },
    [debouncedSearch, page]
  );

  const fetchTelemetry = useCallback(async () => {
    setLoadingTelemetry(true);
    try {
      const res = await fetchWithAuth('/api/admin/telemetry');
      if (!res.ok) throw new Error('Failed to load telemetry');
      setTelemetryDevices(await res.json());
    } catch {
      toast.error('Failed to load Traccar telemetry');
    } finally {
      setLoadingTelemetry(false);
    }
  }, []);

  const fetchCompanyDetails = useCallback(async (companyId: number) => {
    setSelectedClientId(null);
    setSelectedCompanyId(companyId);
    setLoadingCompanyDetails(true);
    try {
      const res = await fetchWithAuth(`/api/admin/companies/${companyId}/details`);
      if (!res.ok) throw new Error('Failed to load company details');
      setCompanyDetails(await res.json());
    } catch {
      toast.error('Failed to load company telemetry & details');
      setCompanyDetails(null);
    } finally {
      setLoadingCompanyDetails(false);
    }
  }, []);

  const fetchClientDetails = useCallback(async (clientId: number) => {
    setSelectedCompanyId(null);
    setSelectedClientId(clientId);
    setLoadingClientDetails(true);
    try {
      const res = await fetchWithAuth(`/api/admin/clients/${clientId}/details`);
      if (!res.ok) throw new Error('Failed to load client details');
      setClientDetails(await res.json());
    } catch {
      toast.error('Failed to load client activity');
      setClientDetails(null);
    } finally {
      setLoadingClientDetails(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (viewMode === 'managers' || viewMode === 'overview') {
      fetchDirectory('FLEET_MANAGER');
    } else if (viewMode === 'clients') {
      fetchDirectory('CLIENT');
    }
  }, [viewMode, fetchDirectory]);

  useEffect(() => {
    if (viewMode === 'telemetry' || viewMode === 'overview') {
      fetchTelemetry();
    }
  }, [viewMode, fetchTelemetry]);

  const openEditQuotas = (company: CompanyQuotaSummary) => {
    setEditingCompany(company);
    setMaxVehiclesInput(String(company.maxVehicles));
    setMaxDriversInput(String(company.maxDrivers));
    setMaxDevicesInput(String(company.maxDevices));
  };

  const handleSaveQuotas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;

    const maxVehicles = Number(maxVehiclesInput);
    const maxDrivers = Number(maxDriversInput);
    const maxDevices = Number(maxDevicesInput);

    if (
      !Number.isInteger(maxVehicles) ||
      !Number.isInteger(maxDrivers) ||
      !Number.isInteger(maxDevices) ||
      maxVehicles < 0 ||
      maxDrivers < 0 ||
      maxDevices < 0
    ) {
      toast.error('All quota limits must be whole numbers >= 0');
      return;
    }

    setSavingLimits(true);
    try {
      const res = await fetchWithAuth(`/api/admin/companies/${editingCompany.id}/limits`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maxVehicles, maxDrivers, maxDevices }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(body?.message || body?.error || 'Failed to update company limits');
        return;
      }

      toast.success(`Updated quotas for ${editingCompany.name}`);
      setEditingCompany(null);
      fetchOverview();
      if (viewMode === 'managers' || viewMode === 'overview') {
        fetchDirectory('FLEET_MANAGER');
      }
      if (selectedCompanyId === editingCompany.id) {
        fetchCompanyDetails(editingCompany.id);
      }
    } catch {
      toast.error('Failed to update company limits');
    } finally {
      setSavingLimits(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deletingUser) return;
    setDeletingSubmitting(true);
    try {
      const res = await fetchWithAuth(`/api/admin/users/${deletingUser.userId}`, {
        method: 'DELETE',
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(body?.message || body?.error || 'Failed to delete user account');
        return;
      }

      toast.success(`Deleted account ${deletingUser.fullName} (${deletingUser.email})`);
      setDeletingUser(null);
      fetchOverview();
      if (viewMode === 'clients') {
        fetchDirectory('CLIENT');
      } else {
        fetchDirectory('FLEET_MANAGER');
      }
    } catch {
      toast.error('Failed to delete user account');
    } finally {
      setDeletingSubmitting(false);
    }
  };

  const entries = directory?.items ?? [];
  const totalPages = directory?.totalPages ?? 0;

  const filteredDevices = telemetryDevices.filter((dev) => {
    if (telemetryFilter === 'ONLINE' && !dev.isConnected) return false;
    if (telemetryFilter === 'OFFLINE' && dev.isConnected) return false;
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      const match =
        dev.deviceName.toLowerCase().includes(q) ||
        dev.traccarDeviceId.toLowerCase().includes(q) ||
        dev.companyName.toLowerCase().includes(q) ||
        (dev.driverName && dev.driverName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* ─── OVERVIEW PAGE ──────────────────────────────────────────── */}
      {viewMode === 'overview' && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {loadingOverview ? (
              [...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
            ) : (
              <>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Fleet Companies
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-3xl font-bold">{overview?.totalCompanies ?? 0}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {overview?.totalVehicles ?? 0} registered vehicles
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/admin/managers')}
                  className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-blue-400 dark:hover:border-blue-700 transition-colors flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Fleet Managers
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-end justify-between w-full">
                    <div>
                      <p className="text-3xl font-bold">{overview?.totalManagers ?? 0}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {overview?.totalDrivers ?? 0} drivers across fleets
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/admin/clients')}
                  className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Clients / Shippers
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-end justify-between w-full">
                    <div>
                      <p className="text-3xl font-bold">{overview?.totalClients ?? 0}</p>
                      <p className="text-xs text-slate-500 mt-1">Shippers &amp; consignment accounts</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/admin/telemetry')}
                  className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-amber-400 dark:hover:border-amber-700 transition-colors flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Traccar Sensors Online
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-end justify-between w-full">
                    <div>
                      <p className="text-3xl font-bold">{overview?.totalConnectedDevices ?? 0}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {overview?.totalRegisteredDevices ?? 0} total paired devices
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              </>
            )}
          </section>

          {/* Overview Quick Grid: Fleet Utilization + Recent Traccar Sensors */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">Fleet Companies &amp; Quota Utilization</h2>
                  <p className="text-xs text-slate-500">Click any company to inspect drivers or edit limits</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => navigate('/admin/managers')} className="text-xs">
                  View All
                </Button>
              </div>
              <div className="p-5 space-y-3">
                {loadingDirectory ? (
                  <Skeleton className="h-32 w-full rounded-xl" />
                ) : entries.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No fleet managers found.</p>
                ) : (
                  entries.slice(0, 5).map((m) => (
                    <div
                      key={m.userId}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm truncate">
                            {m.company?.name || 'Unassigned Company'}
                          </span>
                          {m.isDemo && (
                            <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              Demo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {m.fullName} &middot; {m.email}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {m.company && (
                          <div className="flex items-center gap-1.5 text-[11px] font-medium">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                              {m.company.vehicleCount}/{m.company.maxVehicles} Veh
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                              {m.company.driverCount}/{m.company.maxDrivers} Drv
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                              {m.company.deviceCount}/{m.company.maxDevices} GPS
                            </span>
                          </div>
                        )}
                        {m.company && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs rounded-lg"
                            onClick={() => fetchCompanyDetails(m.company!.id)}
                          >
                            Inspect
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">Platform Traccar Client Telemetry</h2>
                  <p className="text-xs text-slate-500">Hardware-free mobile GPS status (last 10 min = Online)</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => navigate('/admin/telemetry')} className="text-xs">
                  View All
                </Button>
              </div>
              <div className="p-5 space-y-3">
                {loadingTelemetry ? (
                  <Skeleton className="h-32 w-full rounded-xl" />
                ) : telemetryDevices.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No Traccar devices registered yet.</p>
                ) : (
                  telemetryDevices.slice(0, 5).map((dev) => (
                    <div
                      key={dev.deviceId}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{dev.deviceName}</span>
                          <span className="text-xs font-mono text-slate-500">#{dev.traccarDeviceId}</span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {dev.companyName} &middot; {dev.driverName || 'Unassigned driver'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            dev.isConnected
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              dev.isConnected ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {dev.isConnected ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* ─── FLEET MANAGERS PAGE ────────────────────────────────────── */}
      {viewMode === 'managers' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-base font-bold">Fleet Manager Accounts</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspect a Fleet Manager&apos;s company to view drivers, Traccar telemetry, clients, and edit resource quotas.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search manager, email, company..."
                  className="pl-9 rounded-xl h-9 text-sm"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 shrink-0"
                onClick={() => {
                  fetchOverview();
                  fetchDirectory('FLEET_MANAGER');
                }}
                title="Refresh Fleet Managers"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {loadingDirectory ? (
            <div className="p-6 space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="font-semibold">No Fleet Managers Found</p>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Fleet Manager</th>
                    <th className="px-5 py-3.5">Company</th>
                    <th className="px-5 py-3.5">Fleet Quota Usage</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {entries.map((entry) => {
                    const c = entry.company;
                    const st = formatAccountStatus(entry.status);
                    return (
                      <tr
                        key={entry.userId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-4 min-w-[200px]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {entry.fullName}
                            </span>
                            {entry.isDemo && (
                              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                Demo
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 break-all">{entry.email}</div>
                        </td>

                        <td className="px-5 py-4 min-w-[180px]">
                          {c ? (
                            <button
                              type="button"
                              onClick={() => fetchCompanyDetails(c.id)}
                              className="inline-flex items-center gap-2 font-medium text-blue-600 dark:text-blue-400 hover:underline text-left"
                            >
                              <Building2 className="w-4 h-4 shrink-0" />
                              <span>{c.name}</span>
                              <span className="text-[11px] text-slate-400 shrink-0">#{c.id}</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">No Company</span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          {c ? (
                            <div className="flex flex-wrap gap-1.5 text-xs">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium whitespace-nowrap">
                                {c.vehicleCount}/{c.maxVehicles} Vehicles
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium whitespace-nowrap">
                                {c.driverCount}/{c.maxDrivers} Drivers
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium whitespace-nowrap">
                                {c.deviceCount}/{c.maxDevices} Devices
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              st.isActive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                st.isActive ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            {st.label}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {c && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-lg h-8 text-xs gap-1.5"
                                onClick={() => fetchCompanyDetails(c.id)}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Inspect
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-lg h-8 text-xs gap-1.5 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                              onClick={() => setDeletingUser(entry)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Page {page + 1} of {totalPages} ({directory?.totalElements ?? 0} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="h-8 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 rounded-lg"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ─── CLIENTS / SHIPPERS PAGE (NO FLEET QUOTAS) ──────────────── */}
      {viewMode === 'clients' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-base font-bold">Client / Shipper Accounts</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clients book consignments with Fleet Managers and do not own fleet vehicles, drivers, or GPS hardware.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search client, email, carrier..."
                  className="pl-9 rounded-xl h-9 text-sm"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 shrink-0"
                onClick={() => {
                  fetchOverview();
                  fetchDirectory('CLIENT');
                }}
                title="Refresh Clients"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {loadingDirectory ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="font-semibold">No Clients Found</p>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search query.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Client Account</th>
                    <th className="px-5 py-3.5">Organization</th>
                    <th className="px-5 py-3.5">Shipments</th>
                    <th className="px-5 py-3.5">Transport Carriers Used</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {entries.map((entry) => {
                    const st = formatAccountStatus(entry.status);
                    return (
                      <tr
                        key={entry.userId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-4 min-w-[200px]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {entry.fullName}
                            </span>
                            {entry.isDemo && (
                              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                Demo
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 break-all">{entry.email}</div>
                        </td>

                        <td className="px-5 py-4 min-w-[160px]">
                          {entry.organizationName ? (
                            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                              <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              {entry.organizationName}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500 italic">Independent Shipper</span>
                          )}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                            <Package className="w-3.5 h-3.5 text-blue-600" />
                            <span>{entry.totalShipments} total</span>
                            <span className="text-slate-400">&middot;</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {entry.activeShipments} active
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {entry.providerNames && entry.providerNames.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {entry.providerNames.map((p) => (
                                <span
                                  key={p}
                                  className="text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800 whitespace-nowrap"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">None booked yet</span>
                          )}
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              st.isActive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                st.isActive ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            {st.label}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-lg h-8 text-xs gap-1.5"
                              onClick={() => fetchClientDetails(entry.userId)}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-lg h-8 text-xs gap-1.5 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                              onClick={() => setDeletingUser(entry)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Page {page + 1} of {totalPages} ({directory?.totalElements ?? 0} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="h-8 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 rounded-lg"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ─── TRACCAR TELEMETRY PAGE ─────────────────────────────────── */}
      {viewMode === 'telemetry' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-600" />
                Platform Traccar Client Devices
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time mobile GPS device connections across all transport companies (fields directly from gps_devices).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {(['ALL', 'ONLINE', 'OFFLINE'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTelemetryFilter(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      telemetryFilter === tab
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab === 'ALL' ? 'All' : tab === 'ONLINE' ? 'Online' : 'Offline'}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search ID, driver, company..."
                  className="pl-9 rounded-xl h-9 text-sm"
                />
              </div>

              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 shrink-0"
                onClick={fetchTelemetry}
                title="Refresh Telemetry"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {loadingTelemetry ? (
            <div className="p-6 space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="p-12 text-center">
              <Smartphone className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="font-semibold">No Traccar Devices Found</p>
              <p className="text-xs text-slate-500 mt-1">
                No registered Traccar devices match your current filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Device &amp; Traccar ID</th>
                    <th className="px-5 py-3.5">Company</th>
                    <th className="px-5 py-3.5">Driver &amp; Vehicle</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Last Coordinates</th>
                    <th className="px-5 py-3.5">Last Ping</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                  {filteredDevices.map((dev) => (
                    <tr key={dev.deviceId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <p className="font-semibold">{dev.deviceName}</p>
                        <p className="text-xs font-mono text-slate-500">ID: {dev.traccarDeviceId}</p>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => fetchCompanyDetails(dev.companyId)}
                          className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                        >
                          {dev.companyName}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        {dev.driverName ? (
                          <div>
                            <p className="font-medium">{dev.driverName}</p>
                            <p className="text-xs text-slate-500">
                              {dev.vehiclePlate ? `Vehicle: ${dev.vehiclePlate}` : dev.driverEmail}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            dev.isConnected
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              dev.isConnected ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {dev.isConnected ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs">
                        {dev.latitude != null && dev.longitude != null ? (
                          <div>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-blue-500" />
                              {dev.latitude.toFixed(5)}, {dev.longitude.toFixed(5)}
                            </span>
                            {dev.accuracy != null && (
                              <p className="text-[11px] text-slate-400">±{Math.round(dev.accuracy)}m accuracy</p>
                            )}
                          </div>
                        ) : (
                          <span className="font-sans text-slate-400">No GPS fix yet</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatTimestamp(dev.lastPingAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ─── COMPANY INSPECT DRAWER (CONTAINS EDIT QUOTAS) ───────────── */}
      {selectedCompanyId !== null && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-950 h-full overflow-y-auto shadow-2xl border-l border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Building2 className="w-5 h-5 text-blue-600 shrink-0" />
                  <h2 className="text-xl font-bold truncate">
                    {companyDetails?.company.name || `Company #${selectedCompanyId}`}
                  </h2>
                  {companyDetails?.company.isDemo && (
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      Demo Tenant
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Company ID #{selectedCompanyId} &middot; {companyDetails?.company.type || 'TRANSPORT'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {companyDetails?.company && (
                  <Button
                    size="sm"
                    onClick={() => openEditQuotas(companyDetails.company)}
                    className="rounded-xl gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Edit Quotas
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    setSelectedCompanyId(null);
                    setCompanyDetails(null);
                  }}
                  className="rounded-xl"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {loadingCompanyDetails || !companyDetails ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-40 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <QuotaBar
                    label="Vehicles"
                    current={companyDetails.company.vehicleCount}
                    max={companyDetails.company.maxVehicles}
                    colorClass="bg-blue-600"
                  />
                  <QuotaBar
                    label="Drivers"
                    current={companyDetails.company.driverCount}
                    max={companyDetails.company.maxDrivers}
                    colorClass="bg-indigo-600"
                  />
                  <QuotaBar
                    label="Traccar Devices"
                    current={companyDetails.company.deviceCount}
                    max={companyDetails.company.maxDevices}
                    colorClass="bg-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      Fleet Managers ({companyDetails.managers.length})
                    </h3>
                    {companyDetails.managers.length === 0 ? (
                      <p className="text-xs text-slate-400">No fleet managers assigned.</p>
                    ) : (
                      <div className="space-y-2">
                        {companyDetails.managers.map((m) => (
                          <div
                            key={m.userId}
                            className="text-xs rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">{m.fullName}</p>
                              <p className="text-slate-500 truncate">{m.email}</p>
                            </div>
                            <span className="text-[11px] font-medium text-emerald-600 shrink-0">
                              {formatAccountStatus(m.status).label}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Associated Clients ({companyDetails.clients.length})
                    </h3>
                    {companyDetails.clients.length === 0 ? (
                      <p className="text-xs text-slate-400">No clients associated with this company yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-44 overflow-y-auto">
                        {companyDetails.clients.map((cl) => (
                          <div
                            key={cl.userId}
                            className="text-xs rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">{cl.fullName}</p>
                              <p className="text-slate-500 truncate">{cl.email}</p>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                              {cl.associationType === 'SHIPMENT_CLIENT' ? 'Shipment Client' : 'Assigned Client'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Drivers & Traccar Telemetry Table */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      <Radio className="w-4 h-4 text-emerald-600" />
                      Drivers &amp; Traccar GPS Telemetry ({companyDetails.drivers.length})
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      Persisted Traccar payload fields only
                    </span>
                  </div>

                  {companyDetails.drivers.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No drivers registered in this company yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/40">
                            <th className="px-4 py-2.5">Driver</th>
                            <th className="px-4 py-2.5">Vehicle</th>
                            <th className="px-4 py-2.5">Traccar Device ID</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5">Last Coordinates</th>
                            <th className="px-4 py-2.5">Last Ping</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {companyDetails.drivers.map((drv) => (
                            <tr key={drv.driverId}>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-900 dark:text-white">{drv.fullName}</p>
                                <p className="text-slate-500">{drv.email}</p>
                              </td>
                              <td className="px-4 py-3">
                                {drv.vehiclePlate ? (
                                  <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap">
                                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                                    {drv.vehiclePlate}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">Unassigned</span>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono">
                                {drv.traccarDeviceId ? (
                                  <div>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                      {drv.traccarDeviceId}
                                    </span>
                                    {drv.deviceName && (
                                      <p className="text-[11px] font-sans text-slate-500">{drv.deviceName}</p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="font-sans text-slate-400">No Device</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {drv.traccarDeviceId ? (
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-semibold ${
                                      drv.isConnected
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        drv.isConnected ? 'bg-emerald-500' : 'bg-slate-400'
                                      }`}
                                    />
                                    {drv.isConnected ? 'Online' : 'Offline'}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono">
                                {drv.latitude != null && drv.longitude != null ? (
                                  <div>
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3 h-3 text-blue-500" />
                                      {drv.latitude.toFixed(5)}, {drv.longitude.toFixed(5)}
                                    </span>
                                    {drv.accuracy != null && (
                                      <p className="text-[10px] text-slate-400">
                                        ±{Math.round(drv.accuracy)}m accuracy
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="font-sans text-slate-400">No GPS fix yet</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                                {formatTimestamp(drv.lastPingAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {companyDetails.unassignedDevices.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Unassigned Traccar Devices ({companyDetails.unassignedDevices.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {companyDetails.unassignedDevices.map((dev) => (
                        <div
                          key={dev.deviceId}
                          className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 flex items-center justify-between"
                        >
                          <div>
                            <p className="font-semibold">{dev.deviceName}</p>
                            <p className="font-mono text-slate-500">ID: {dev.traccarDeviceId}</p>
                          </div>
                          <span className={dev.isConnected ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                            {dev.isConnected ? 'Online' : 'Offline'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── CLIENT INSPECT DRAWER (SHIPMENT ACTIVITY, NO QUOTAS) ───── */}
      {selectedClientId !== null && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-950 h-full overflow-y-auto shadow-2xl border-l border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Users className="w-5 h-5 text-emerald-600 shrink-0" />
                  <h2 className="text-xl font-bold truncate">
                    {clientDetails?.fullName || `Client #${selectedClientId}`}
                  </h2>
                  {clientDetails?.isDemo && (
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      Demo
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {clientDetails?.email} &middot; {clientDetails?.organizationName || 'Independent Shipper'}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  setSelectedClientId(null);
                  setClientDetails(null);
                }}
                className="rounded-xl shrink-0"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {loadingClientDetails || !clientDetails ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-52 w-full rounded-xl" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                    <p className="text-xs text-slate-500">Account Status</p>
                    <p className="text-sm font-bold mt-1">{formatAccountStatus(clientDetails.status).label}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                    <p className="text-xs text-slate-500">Total Shipments</p>
                    <p className="text-xl font-bold mt-0.5">{clientDetails.totalShipments}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                    <p className="text-xs text-slate-500">Active Shipments</p>
                    <p className="text-xl font-bold mt-0.5 text-emerald-600">{clientDetails.activeShipments}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Recent Shipments ({clientDetails.recentShipments.length})
                    </h3>
                  </div>

                  {clientDetails.recentShipments.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      This client has not booked any shipments yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {clientDetails.recentShipments.map((s) => (
                        <div key={s.shipmentId} className="p-4 text-xs space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              Shipment #{s.shipmentId}
                            </span>
                            <div className="flex items-center gap-2">
                              {s.transportCompanyName && (
                                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                  {s.transportCompanyName}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold">
                                {s.status}
                              </span>
                            </div>
                          </div>
                          <p className="text-slate-500">
                            {s.originAddress} &rarr; {s.destinationAddress}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── EDIT QUOTAS MODAL (OPENED INSIDE COMPANY INSPECT DRAWER) ─── */}
      <Dialog open={editingCompany !== null} onOpenChange={(open) => !open && setEditingCompany(null)}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Company Quotas</DialogTitle>
            <DialogDescription>
              Configure maximum Vehicles, Drivers, and Traccar Devices for{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {editingCompany?.name}
              </span>
              . Limits cannot be set below current active usage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveQuotas} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Max Vehicles (Current: {editingCompany?.vehicleCount ?? 0})</Label>
              <Input
                type="number"
                min={editingCompany?.vehicleCount ?? 0}
                value={maxVehiclesInput}
                onChange={(e) => setMaxVehiclesInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Max Drivers (Current: {editingCompany?.driverCount ?? 0})</Label>
              <Input
                type="number"
                min={editingCompany?.driverCount ?? 0}
                value={maxDriversInput}
                onChange={(e) => setMaxDriversInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Max Traccar Devices (Current: {editingCompany?.deviceCount ?? 0})</Label>
              <Input
                type="number"
                min={editingCompany?.deviceCount ?? 0}
                value={maxDevicesInput}
                onChange={(e) => setMaxDevicesInput(e.target.value)}
                required
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingCompany(null)}
                disabled={savingLimits}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingLimits}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {savingLimits ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Quotas'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DELETE USER CONFIRMATION MODAL ─────────────────────────── */}
      <Dialog open={deletingUser !== null} onOpenChange={(open) => !open && setDeletingUser(null)}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5" />
              Delete User Account
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {deletingUser?.fullName}
              </span>{' '}
              (<span className="font-mono text-xs">{deletingUser?.email}</span>)? This revokes all active
              sessions and removes their account records.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingUser(null)}
              disabled={deletingSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDeleteUser}
              disabled={deletingSubmitting}
            >
              {deletingSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Account'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
