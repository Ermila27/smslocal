'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { resetStaffPasswordAction } from '@/modules/auth/actions/auth.actions';
import { queryKeys } from '@/lib/query-keys';
import {
  Loader2,
  AlertTriangle,
  KeyRound,
  Copy,
  Check,
  X,
} from 'lucide-react';

interface ResetStaffPasswordProps {
  staffId: string;
  staffName: string;
  isActive: boolean;
}

export function ResetStaffPassword({ staffId, staffName, isActive }: ResetStaffPasswordProps) {
  const queryClient = useQueryClient();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [copied, setCopied] = useState(false);

  const resetMutation = useMutation({
    mutationFn: () => resetStaffPasswordAction({ staffId }),
    onSuccess: (result) => {
      if (result.success && result.data) {
        setTempPassword(result.data.temporaryPassword);
        setShowConfirm(false);
        setShowPassword(true);
        queryClient.invalidateQueries({ queryKey: queryKeys.staff.detail(staffId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.staff.paginated({}) });
        toast.success('Password reset successful');
      } else {
        toast.error(result.error?.message || 'Failed to reset password');
      }
    },
    onError: () => toast.error('Failed to reset password'),
  });

  const copyPassword = () => {
    navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        disabled={!isActive}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        title={!isActive ? 'Cannot reset password for inactive staff' : 'Reset password'}
      >
        <KeyRound className="h-3.5 w-3.5" />
        Reset Password
      </button>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowConfirm(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Reset Password</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{staffName}</p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
                <p className="text-sm text-amber-800">
                  A new temporary password will be generated. The staff member will be forced to change it on next login.
                </p>
                <p className="text-xs text-amber-700 font-medium">
                  The new password will be shown once. Share it securely with the staff member.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowConfirm(false)}
                  disabled={resetMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => resetMutation.mutate()}
                  disabled={resetMutation.isPending}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {resetMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                  ) : (
                    'Reset Password'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* One-time Password Display */}
      {showPassword && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowPassword(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center">
                  <KeyRound className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">New Password Generated</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Share with {staffName} securely</p>
                </div>
                <button
                  onClick={() => setShowPassword(false)}
                  className="ml-auto p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-[11px] text-amber-700 font-medium">
                  Security Notice: This password will not be shown again. Staff must change it on first login.
                </p>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wide mb-1">
                  Temporary Password
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-slate-700 select-all">
                    {tempPassword}
                  </code>
                  <button
                    onClick={copyPassword}
                    className="p-2 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Copy password"
                  >
                    {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowPassword(false)}
                  className="px-5 py-2 text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
