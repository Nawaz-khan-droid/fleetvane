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
  LogOut,
  ShieldCheck,
  Radio,
  MapPin,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  UserCheck,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { fetchWithAuth } from '@/lib/fetchWithAuth';
import ThemeToggle from '@/components/shared/ThemeToggle';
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

type RoleFilter = 'ALL' | 'FLEET_MANAGER' | 'CLIENT';

function formatTimestamp(ts?: string | null): string {
  if (!ts) return 'Never';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString();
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

export default function AdminDashboard() {
  const { state: authState, logout } = useAuth();

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [directory, setDirectory] = useState<DirectoryPage | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingDirectory, setLoadingDirectory] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [page, setPage] = useState(0);
  const limit = 15;

  // Company Drill-Down Drawer State
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [companyDetails, setCompanyDetails] = useState<CompanyDetailsResponse | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Edit Quotas Modal State
  const [editingCompany, setEditingCompany] = useState<CompanyQuotaSummary | null>(null);
  const [maxVehiclesInput, setMaxVehiclesInput] = useState('20');
  const [maxDriversInput, setMaxDriversInput] = useState('20');
  const [maxDevicesInput, setMaxDevicesInput] = useState('20');
  const [savingLimits, setSavingLimits] = useState(false);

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

  const fetchDirectory = useCallback(async () => {
    setLoadingDirectory(true);
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        role: roleFilter,
        page: String(page),
        limit: String(limit),
      });
      const res = await fetchWithAuth(`/api/admin/directory?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load directory');
      setDirectory(await res.json());
    } catch {
      toast.error('Failed to load manager directory');
    } finally {
      setLoadingDirectory(false);
    }
  }, [debouncedSearch, roleFilter, page]);

  const fetchCompanyDetails = useCallback(async (companyId: number) => {
    setSelectedCompanyId(companyId);
    setLoadingDetails(true);
    try {
      const res = await fetchWithAuth(`/api/admin/companies/${companyId}/details`);
      if (!res.ok) throw new Error('Failed to load company details');
      setCompanyDetails(await res.json());
    } catch {
      toast.error('Failed to load company telemetry & details');
      setCompanyDetails(null);
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchDirectory();
  }, [fetchDirectory]);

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
      fetchDirectory();
      fetchOverview();
      if (selectedCompanyId === editingCompany.id) {
        fetchCompanyDetails(editingCompany.id);
      }
    } catch {
      toast.error('Failed to update company limits');
    } finally {
      setSavingLimits(false);
    }
  };

  const entries = directory?.items ?? [];
  const totalPages = directory?.totalPages ?? 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="FleetVane" className="w-8 h-8 object-contain" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight">FleetVane</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800">
                  <ShieldCheck className="w-3 h-3" />
                  Sole Admin
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Multi-Tenant Manager Directory, Quotas &amp; Traccar Telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {authState.user?.name || 'System Administrator'}
              </p>
              <p className="text-[11px] text-slate-500">{authState.user?.email}</p>
            </div>
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="rounded-xl gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Top KPI Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loadingOverview ? (
            [...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
          ) : (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Companies
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{overview?.totalCompanies ?? 0}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {overview?.totalVehicles ?? 0} total vehicles provisioned
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Fleet Managers
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{overview?.totalManagers ?? 0}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {overview?.totalDrivers ?? 0} active &amp; pending drivers
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Clients / Dispatchers
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{overview?.totalClients ?? 0}</p>
                <p className="text-xs text-slate-500 mt-1">Shippers &amp; tenant dispatchers</p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Connected Traccar Devices
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{overview?.totalConnectedDevices ?? 0}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {overview?.totalRegisteredDevices ?? 0} total registered sensors
                </p>
              </div>
            </>
          )}
        </section>

        {/* Manager & Client Directory */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold">Manager &amp; Client Directory</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any Fleet Manager&apos;s company to inspect drivers, Traccar GPS telemetry, clients, and edit quotas.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Role Filter Tabs */}
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {(
                  [
                    { key: 'ALL', label: 'All' },
                    { key: 'FLEET_MANAGER', label: 'Fleet Managers' },
                    { key: 'CLIENT', label: 'Clients' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setRoleFilter(tab.key);
                      setPage(0);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      roleFilter === tab.key
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search user, email, company..."
                  className="pl-9 rounded-xl h-9 text-sm"
                />
              </div>

              <Button
                variant="outline"
                size="icon"
                className="rounded-xl h-9 w-9 shrink-0"
                onClick={() => {
                  fetchOverview();
                  fetchDirectory();
                }}
                title="Refresh"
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
              <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="font-semibold">No Accounts Found</p>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search query or role filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Account</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Associated Company</th>
                    <th className="px-5 py-3.5">Quota Usage</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {entries.map((entry) => {
                    const c = entry.company;
                    return (
                      <tr
                        key={entry.userId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            {entry.fullName}
                            {entry.isDemo && (
                              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                Demo
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">{entry.email}</div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              entry.role === 'MANAGER'
                                ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                            }`}
                          >
                            {entry.role === 'MANAGER' ? 'Fleet Manager' : 'Client'}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {c ? (
                            <button
                              type="button"
                              onClick={() => fetchCompanyDetails(c.id)}
                              className="group text-left inline-flex items-center gap-2 font-medium text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              <Building2 className="w-4 h-4 shrink-0" />
                              <span>{c.name}</span>
                              <span className="text-[11px] text-slate-400 no-underline">
                                (#{c.id})
                              </span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              Independent Shipper
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          {c ? (
                            <div className="flex flex-wrap gap-1.5 text-xs">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                                {c.vehicleCount}/{c.maxVehicles} Vehicles
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                                {c.driverCount}/{c.maxDrivers} Drivers
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                                {c.deviceCount}/{c.maxDevices} Devices
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              entry.status?.toUpperCase() === 'ACTIVE'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                entry.status?.toUpperCase() === 'ACTIVE'
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                              }`}
                            />
                            {entry.status || 'UNKNOWN'}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          {c ? (
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-lg h-8 text-xs"
                                onClick={() => fetchCompanyDetails(c.id)}
                              >
                                Inspect
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="rounded-lg h-8 text-xs gap-1"
                                onClick={() => openEditQuotas(c)}
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                Edit Limits
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No Company</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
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
      </main>

      {/* Company Drill-Down Drawer */}
      {selectedCompanyId !== null && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-950 h-full overflow-y-auto shadow-2xl border-l border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <h2 className="text-xl font-bold">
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
              <div className="flex items-center gap-2">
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

            {loadingDetails || !companyDetails ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-40 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
              </div>
            ) : (
              <>
                {/* Capacity Bars */}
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

                {/* Associated Fleet Managers & Clients */}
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
                            className="text-xs rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 flex items-center justify-between"
                          >
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{m.fullName}</p>
                              <p className="text-slate-500">{m.email}</p>
                            </div>
                            <span className="text-[11px] font-medium text-emerald-600">{m.status}</span>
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
                            className="text-xs rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 flex items-center justify-between"
                          >
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">{cl.fullName}</p>
                              <p className="text-slate-500">{cl.email}</p>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {cl.associationType === 'SHIPMENT_CLIENT' ? 'Shipment Shipper' : 'Tenant Client'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Drivers & Traccar Telemetry Table */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      <Radio className="w-4 h-4 text-emerald-600" />
                      Drivers &amp; Traccar GPS Telemetry ({companyDetails.drivers.length})
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      Traccar Mobile Client fields only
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
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {drv.fullName}
                                </p>
                                <p className="text-slate-500">{drv.email}</p>
                              </td>
                              <td className="px-4 py-3">
                                {drv.vehiclePlate ? (
                                  <span className="inline-flex items-center gap-1 font-medium">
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
                                      <p className="text-[11px] font-sans text-slate-500">
                                        {drv.deviceName}
                                      </p>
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
                              <td className="px-4 py-3 text-slate-500">
                                {formatTimestamp(drv.lastPingAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Unassigned Traccar Devices in Company (if any) */}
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

      {/* Edit Quotas Modal */}
      <Dialog open={editingCompany !== null} onOpenChange={(open) => !open && setEditingCompany(null)}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Company Quotas</DialogTitle>
            <DialogDescription>
              Configure maximum Vehicles, Drivers, and Traccar Devices for{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {editingCompany?.name}
              </span>
              . Limits cannot be set below current usage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveQuotas} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>
                Max Vehicles (Current: {editingCompany?.vehicleCount ?? 0})
              </Label>
              <Input
                type="number"
                min={editingCompany?.vehicleCount ?? 0}
                value={maxVehiclesInput}
                onChange={(e) => setMaxVehiclesInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>
                Max Drivers (Current: {editingCompany?.driverCount ?? 0})
              </Label>
              <Input
                type="number"
                min={editingCompany?.driverCount ?? 0}
                value={maxDriversInput}
                onChange={(e) => setMaxDriversInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>
                Max Traccar Devices (Current: {editingCompany?.deviceCount ?? 0})
              </Label>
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
    </div>
  );
}
