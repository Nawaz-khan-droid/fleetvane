'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Trash2, Loader2 } from 'lucide-react';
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

  const canDelete = Boolean(user?.email && confirmEmail.trim().toLowerCase() === user.email.toLowerCase());

  const handleDelete = async () => {
    if (!canDelete || deleting) return;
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
    <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-2xl p-6">
      <h3 className="text-lg font-bold text-red-700 dark:text-red-400 mb-2">Danger Zone</h3>
      <p className="text-sm text-red-600/85 dark:text-red-400/85 mb-4">
        Users can permanently erase their account and all associated telemetry records immediately via the Danger Zone in Settings. This removes your account, linked Traccar device IDs, saved shipment routes, and GPS telemetry logs from our servers and logs you out immediately.
      </p>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirmEmail('');
        }}
      >
        <DialogTrigger asChild>
          <Button variant="destructive" className="bg-red-600 hover:bg-red-700 gap-2">
            <Trash2 className="w-4 h-4" />
            Delete Account
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Permanently delete your account?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This action cannot be undone. Your account, active sessions, linked Traccar device identifiers, saved routes, and associated GPS telemetry logs will be permanently deleted.
            </p>
            <div className="space-y-2">
              <Label htmlFor="danger-confirm-email">
                Type <span className="font-semibold text-slate-900 dark:text-slate-100">{user?.email}</span> to confirm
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
              className="w-full gap-2"
              onClick={handleDelete}
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              {deleting ? 'Deleting account & telemetry...' : 'Confirm Delete Account'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
