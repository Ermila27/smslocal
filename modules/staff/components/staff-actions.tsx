'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  deactivateStaffAction,
  activateStaffAction,
} from '@/modules/staff/actions/staff.actions';
import { queryKeys } from '@/lib/query-keys';
import { Loader2, AlertTriangle } from 'lucide-react';

interface StaffActionsProps {
  staffId: string;
  isActive: boolean;
  staffName: string;
}

export function StaffActions({ staffId, isActive, staffName }: StaffActionsProps) {
  const queryClient = useQueryClient();
  const [showConfirm, setShowConfirm] = useState(false);

  const deactivateMutation = useMutation({
    mutationFn: deactivateStaffAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Staff member deactivated');
        queryClient.invalidateQueries({ queryKey: queryKeys.staff.detail(staffId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.staff.paginated({}) });
      } else {
        toast.error(result.error?.message || 'Failed to deactivate');
      }
    },
    onError: () => toast.error('Failed to deactivate staff member'),
    onSettled: () => setShowConfirm(false),
  });

  const activateMutation = useMutation({
    mutationFn: activateStaffAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Staff member activated');
        queryClient.invalidateQueries({ queryKey: queryKeys.staff.detail(staffId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.staff.paginated({}) });
      } else {
        toast.error(result.error?.message || 'Failed to activate');
      }
    },
    onError: () => toast.error('Failed to activate staff member'),
  });

  if (isActive) {
    return (
      <>
        <button
          onClick={() => setShowConfirm(true)}
          className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer"
        >
          Deactivate
        </button>

        {showConfirm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowConfirm(false)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Deactivate Staff</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{staffName}</p>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-sm text-amber-800">
                    This staff member will lose system access. Their teaching assignments and historical data will be preserved. This action can be reversed later.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowConfirm(false)}
                    disabled={deactivateMutation.isPending}
                    className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => deactivateMutation.mutate(staffId)}
                    disabled={deactivateMutation.isPending}
                    className="flex-1 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {deactivateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                    ) : (
                      'Deactivate'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      onClick={() => activateMutation.mutate(staffId)}
      disabled={activateMutation.isPending}
      className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-green-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
    >
      {activateMutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin mx-auto" />
      ) : (
        'Activate'
      )}
    </button>
  );
}
