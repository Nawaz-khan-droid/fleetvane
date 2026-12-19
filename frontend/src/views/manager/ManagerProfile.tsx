'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Calendar, Building } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import DangerZoneCard from '@/components/shared/DangerZoneCard';

function formatDate(dateStr?: string): string {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function ManagerProfile() {
  const { state: authState } = useAuth();
  const user = authState.user;

  const initials = user?.name
    ?.split(' ')
    .map((n) => n.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'M';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden py-0 gap-0">
          <CardContent className="p-0">
            {/* Top Banner */}
            <div className="relative h-28 sm:h-32 w-full bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 overflow-hidden">
              <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-12 left-10 w-36 h-36 rounded-full bg-cyan-300/15 blur-2xl pointer-events-none" />
            </div>
            
            {/* Profile Content */}
            <div className="px-5 sm:px-8 pb-6 sm:pb-8">
              {/* Avatar */}
              <div className="relative -mt-10 mb-4 flex items-end justify-between gap-3">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-2xl font-bold text-white border-4 border-white dark:border-slate-900 shadow-md shrink-0">
                  {initials}
                </div>
                <span className="mb-1 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
                  {user?.role || 'MANAGER'}
                </span>
              </div>

              {/* Name & Email */}
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                  {user?.name || 'Manager'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 break-all">
                  {user?.email || 'manager@fleetvane.com'}
                </p>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-100/80 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 block">Account Type</span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      Fleet Manager
                    </p>
                  </div>
                </div>
                
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-100/80 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 block">Joined Date</span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {user?.createdAt ? formatDate(user.createdAt) : 'Active Member'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-100/80 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                    <Building className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 block">Company</span>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {user?.companyName || 'FleetVane Workspace'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
      >
        <DangerZoneCard />
      </motion.div>
    </div>
  );
}
