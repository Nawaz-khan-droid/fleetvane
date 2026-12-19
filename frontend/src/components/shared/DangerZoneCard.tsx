'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Trash2, Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function DangerZoneCard() {
  const { state: authState, deleteAccount } = useAuth();
  const user = authState.user;

  const [open, setOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deleting, setDeleting] = useState(false);

  const isDemo = Boolean(user?.isDemo);
  const canDelete = Boolean(!isDemo && user?.email && confirmEmail.trim().toLowerCase() === user.email.toLowerCase());

  const handleDelete = async () => {
    if (isDemo || !canDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteAccount();
      toast.success('Your account and associated telemetry data have been permanently deleted.');
      window.location.href = '/login';
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete account';
      toast.error(msg);
      setDeleting(false);
    }
  };

  return (
    <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <h3 className="text-lg font-bold text-red-700 dark:text-red-400">Danger Zone</h3>
          <p className="text-sm text-red-600/85 dark:text-red-400/85 leading-relaxed">
            Permanently erase your account and all associated telemetry records, linked device identifiers, saved routes, and GPS history. This action cannot be undone.
          </p>
        </div>

        <Dialog
          open={open}
          onOpenChange={(next) => {
            if (isDemo) return;
            setOpen(next);
            if (!next) setConfirmEmail('');
          }}
        >
          <DialogTrigger asChild>
            <Button
              variant="destructive"
              disabled={isDemo}
              className="bg-red-600 hover:bg-red-700 gap-2 shrink-0 h-10 px-4 rounded-xl w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              Delete Account
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-2xl">
            <DialogHeader className="text-left pr-8">
              <DialogTitle>Permanently delete your account?</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                This action cannot be undone. Your account, active sessions, linked device identifiers, saved routes, and associated GPS telemetry logs will be permanently deleted.
              </p>
              <div className="space-y-2">
                <Label htmlFor="danger-confirm-email">
                  Type <span className="font-semibold text-slate-900 dark:text-slate-100 break-all">{user?.email}</span> to confirm
                </Label>
                <Input
                  id="danger-confirm-email"
                  type="email"
                  placeholder={user?.email || 'you@example.com'}
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <Button
                type="button"
                disabled={!canDelete || deleting}
                variant="destructive"
                className="w-full h-10 gap-2 rounded-xl"
                onClick={handleDelete}
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {deleting ? 'Deleting account & telemetry...' : 'Confirm Delete Account'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isDemo && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/90 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Account deletion is disabled for shared demo accounts.</span>
        </div>
      )}
    </div>
  );
}
