'use client';

import React, { useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Radio,
  LogOut,
  Menu,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import ThemeToggle from '@/components/shared/ThemeToggle';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, path: '/admin' },
  { label: 'Fleet Managers', icon: Briefcase, path: '/admin/managers' },
  { label: 'Clients', icon: Users, path: '/admin/clients' },
  { label: 'Traccar Telemetry', icon: Radio, path: '/admin/telemetry' },
];

export default function AdminLayout({ children, title = 'Admin Console' }: AdminLayoutProps) {
  const { state: authState, logout } = useAuth();
  const { route, navigate } = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isRouteActive = (itemPath: string) => {
    if (itemPath === '/admin') {
      return route === '/admin' || route === '/admin/';
    }
    return route === itemPath || route.startsWith(itemPath + '/');
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full bg-slate-900 dark:bg-slate-950 text-slate-300 select-none">
      {/* Brand */}
      <div
        className={`h-16 flex items-center gap-3 px-4 border-b border-slate-800 ${
          collapsed && !isMobile ? 'justify-center' : ''
        }`}
      >
        <img src="/logo.png" alt="FleetVane" className="w-8 h-8 object-contain shrink-0" />
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-base text-white tracking-tight truncate">FleetVane</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 shrink-0">
              <ShieldCheck className="w-3 h-3" />
              Admin
            </span>
          </div>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                navigate(item.path);
                if (isMobile) setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom User & Collapse */}
      <div className="p-3 border-t border-slate-800 space-y-2">
        {(!collapsed || isMobile) && (
          <div className="px-2 py-1.5 rounded-xl bg-slate-800/60">
            <p className="text-xs font-semibold text-white truncate">
              {authState.user?.name || 'System Administrator'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{authState.user?.email}</p>
          </div>
        )}

        <div className={`flex items-center gap-2 ${collapsed && !isMobile ? 'flex-col' : ''}`}>
          <button
            type="button"
            onClick={logout}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-rose-600/90 text-slate-200 hover:text-white transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {(!collapsed || isMobile) && <span>Sign Out</span>}
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-slate-800 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-72 border-slate-800 bg-slate-900">
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          <SidebarContent isMobile />
        </SheetContent>
      </Sheet>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight truncate">{title}</h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  Admin
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 min-w-0 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
