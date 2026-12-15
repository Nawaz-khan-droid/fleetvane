'use client'

import React, { useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { RouterProvider, useRouter } from '@/context/RouterContext';
import { ProtectedRoute } from '@/components/fleet/ProtectedRoute';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import LandingPage from '@/views/LandingPage';
import LoginPage from '@/views/auth/LoginPage';
import SignupPage from '@/views/auth/SignupPage';
import OnboardingPage from '@/views/auth/OnboardingPage';

// Client pages
import ClientLayout from '@/views/client/ClientLayout';
import ClientDashboard from '@/views/client/ClientDashboard';
import ClientTrackPage from '@/views/client/ClientTrackPage';
import ClientProfile from '@/views/client/ClientProfile';

// Driver pages
import DriverLayout from '@/views/driver/DriverLayout';
import DriverDashboard from '@/views/driver/DriverDashboard';
import DriverRoute from '@/views/driver/DriverRoute';
import DriverReport from '@/views/driver/DriverReport';
import DriverProfile from '@/views/driver/DriverProfile';

// Legal & informational pages
import AboutPage from '@/views/AboutPage';
import LegalPrivacyPage from '@/views/LegalPrivacyPage';
import LegalTermsPage from '@/views/LegalTermsPage';

// Manager pages
import ManagerLayout from '@/views/manager/ManagerLayout';
import ManagerDashboard from '@/views/manager/ManagerDashboard';
import ManagerFleet from '@/views/manager/ManagerFleet';
import ManagerShipments from '@/views/manager/ManagerShipments';
import ManagerDrivers from '@/views/manager/ManagerDrivers';
import ManagerSettings from '@/views/manager/ManagerSettings';
import ManagerProfile from '@/views/manager/ManagerProfile';
import ManagerDirectory from '@/views/manager/ManagerDirectory';
import ManagerDevices from '@/views/manager/ManagerDevices';
import ManagerIncidents from '@/views/manager/ManagerIncidents';
import AdminLayout from '@/views/admin/AdminLayout';
import AdminDashboard from '@/views/admin/AdminDashboard';
import CommandPalette from '@/components/shared/CommandPalette';

import t from '@/locales/en.json';

/** Map routes to locale-based page titles */
function getPageTitle(route: string): string {
  const map: Record<string, string> = {
    '/client/dashboard': t.client.dashboardTitle,
    '/client/track': t.client.trackPageTitle,
    '/client/profile': t.client.profileTitle,
    '/driver/dashboard': t.driver.dashboardTitle,
    '/driver/route': t.driver.routeTitle,
    '/driver/report': t.driver.reportTitle,
    '/driver/profile': t.driver.profileTitle,
    '/manager/dashboard': t.manager.dashboardTitle,
    '/manager/fleet': t.manager.fleetTitle,
    '/manager/shipments': t.manager.shipmentsTitle,
    '/manager/drivers': t.manager.driversTitle,
    '/manager/incidents': 'Incident Reports',
    '/manager/devices': 'GPS Devices',
    '/manager/settings': t.manager.settingsTitle,
    '/manager/profile': t.manager.profileTitle,
    '/manager/directory': 'Directory',
  };
  return map[route] || 'Dashboard';
}

function RoleRedirect({ target }: { target: 'dashboard' | 'settings' }) {
  const { state } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (state.isLoading) return;
    if (!state.user) {
      navigate('/login');
      return;
    }
    if (state.user.role === 'ADMIN') {
      navigate('/admin');
    } else if (state.user.role === 'CLIENT') {
      navigate(target === 'settings' ? '/client/profile' : '/client/dashboard');
    } else if (state.user.role === 'DRIVER') {
      navigate(target === 'settings' ? '/driver/profile' : '/driver/dashboard');
    } else {
      navigate(target === 'settings' ? '/manager/settings' : '/manager/dashboard');
    }
  }, [state.isLoading, state.user, navigate, target]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
    </div>
  );
}

/**
 * AppRouter — Maps clean path-based URLs deterministically across public and role consoles.
 */
function AppRouter() {
  const { route } = useRouter();

  const content = useMemo(() => {
    // ─── PUBLIC ROUTES ──────────────────────────────────────────
    if (route === '/') return <LandingPage />;
    if (route === '/login') return <LoginPage />;
    if (route === '/signup') return <SignupPage />;
    if (route === '/onboarding') return <ProtectedRoute allowedRoles={['CLIENT']}><OnboardingPage /></ProtectedRoute>;
    if (route === '/about') return <AboutPage />;
    if (route === '/privacy') return <LegalPrivacyPage />;
    if (route === '/terms') return <LegalTermsPage />;
    if (route === '/dashboard') return <RoleRedirect target="dashboard" />;
    if (route === '/settings') return <RoleRedirect target="settings" />;

    // ─── CLIENT BRANCH ──────────────────────────────────────────
    if (route === '/client' || route.startsWith('/client/')) {
      const activeRoute = route === '/client' ? '/client/dashboard' : route;
      return (
        <ProtectedRoute allowedRoles={['CLIENT']}>
          <ClientLayout title={getPageTitle(activeRoute)}>
            {activeRoute === '/client/track' ? (
              <ClientTrackPage />
            ) : activeRoute === '/client/profile' ? (
              <ClientProfile />
            ) : (
              <ClientDashboard />
            )}
          </ClientLayout>
        </ProtectedRoute>
      );
    }

    // ─── DRIVER BRANCH ──────────────────────────────────────────
    if (route === '/driver' || route.startsWith('/driver/')) {
      const activeRoute =
        route === '/driver'
          ? '/driver/dashboard'
          : route === '/driver/reports'
            ? '/driver/report'
            : route;
      return (
        <ProtectedRoute allowedRoles={['DRIVER']}>
          <DriverLayout title={getPageTitle(activeRoute)}>
            {activeRoute === '/driver/route' ? (
              <DriverRoute />
            ) : activeRoute === '/driver/report' ? (
              <DriverReport />
            ) : activeRoute === '/driver/profile' ? (
              <DriverProfile />
            ) : (
              <DriverDashboard />
            )}
          </DriverLayout>
        </ProtectedRoute>
      );
    }

    // ─── ADMIN BRANCH (Dedicated Admin Console Pages) ──────────
    if (route === '/admin' || route.startsWith('/admin/')) {
      const adminTitles: Record<string, string> = {
        '/admin': 'Platform Overview',
        '/admin/managers': 'Fleet Managers Directory',
        '/admin/clients': 'Clients & Shippers',
        '/admin/telemetry': 'Traccar GPS Telemetry',
      };
      return (
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminLayout title={adminTitles[route] || 'Admin Console'}>
            <AdminDashboard activeRoute={route} />
          </AdminLayout>
        </ProtectedRoute>
      );
    }

    // ─── MANAGER BRANCH ─────────────────────────────────────────
    if (route === '/manager' || route.startsWith('/manager/')) {
      const activeRoute = route === '/manager' ? '/manager/dashboard' : route;
      return (
        <ProtectedRoute allowedRoles={['MANAGER', 'ADMIN']}>
          <ManagerLayout title={getPageTitle(activeRoute)}>
            {activeRoute === '/manager/fleet' ? (
              <ManagerFleet />
            ) : activeRoute === '/manager/shipments' ? (
              <ManagerShipments />
            ) : activeRoute === '/manager/drivers' ? (
              <ManagerDrivers />
            ) : activeRoute === '/manager/incidents' ? (
              <ManagerIncidents />
            ) : activeRoute === '/manager/devices' ? (
              <ManagerDevices />
            ) : activeRoute === '/manager/settings' ? (
              <ManagerSettings />
            ) : activeRoute === '/manager/profile' ? (
              <ManagerProfile />
            ) : activeRoute === '/manager/directory' ? (
              <ManagerDirectory />
            ) : (
              <ManagerDashboard />
            )}
          </ManagerLayout>
        </ProtectedRoute>
      );
    }

    // ─── FALLBACK ───────────────────────────────────────────────
    return <LandingPage />;
  }, [route]);

  return <div key={route}>{content}</div>;
}

export default function Home() {
  const pathname = usePathname() || '/';

  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <RouterProvider initialRoute={pathname}>
            <AppRouter />
            <CommandPalette />
          </RouterProvider>
        </NotificationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
