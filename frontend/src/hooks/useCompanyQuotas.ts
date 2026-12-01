'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/fetchWithAuth';

export interface CompanyQuotas {
  companyId: number;
  companyName: string;
  vehicleCount: number;
  maxVehicles: number;
  driverCount: number;
  maxDrivers: number;
  deviceCount: number;
  maxDevices: number;
}

export function useCompanyQuotas(enabled: boolean = true) {
  const [quotas, setQuotas] = useState<CompanyQuotas | null>(null);

  const refreshQuotas = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetchWithAuth('/api/companies/me/quotas');
      if (res.ok) {
        const data = (await res.json()) as CompanyQuotas;
        setQuotas(data);
      }
    } catch {
      // Keep UI responsive even if quota metadata request is transient
    }
  }, [enabled]);

  useEffect(() => {
    refreshQuotas();
  }, [refreshQuotas]);

  return { quotas, refreshQuotas };
}
