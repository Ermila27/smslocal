'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  createAcademicYearAction,
  setCurrentAcademicYearAction,
  getAllAcademicYearsAction
} from '@/modules/academic/actions/academic.actions';
import type { AcademicYear } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog } from '@/shared/components/ui/dialog';
import {
  CheckCircle, Loader2, ShieldAlert,
  History, RefreshCw, ChevronRight, LayoutGrid, List, AlertTriangle
} from 'lucide-react';

export default function AcademicYearsPage() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activating, setActivating] = useState(false);

  const [startYear, setStartYear] = useState('');
  const [endYear, setEndYear] = useState('');

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    year: AcademicYear | null;
    confirmText: string;
  }>({ open: false, year: null, confirmText: '' });

  const suggestions = useMemo(() => {
    const current = new Date().getFullYear();
    return [`${current-1}/${current}`, `${current}/${current+1}`, `${current+1}/${current+2}`];
  }, []);

  const sortedYears = useMemo(() => {
    return [...years].sort((a, b) => {
      if (a.is_current) return -1;
      if (b.is_current) return 1;
      return parseInt(b.label) - parseInt(a.label);
    });
  }, [years]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAllAcademicYearsAction();
      if (result.success && result.data) setYears(result.data as AcademicYear[]);
    } catch (e) {
      toast.error('Failed to load academic years');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await createAcademicYearAction({ label: `${startYear}/${endYear}` });
    if (result.success) {
      toast.success(result.message || 'Academic year created successfully');
      setStartYear('');
      setEndYear('');
      loadData();
    } else {
      const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
      toast.error(errorMsg || 'Failed to create academic year');
    }
    setSubmitting(false);
  };

  const handleActivateClick = (year: AcademicYear) => {
    setConfirmDialog({ open: true, year, confirmText: '' });
  };

  const handleConfirmActivate = async () => {
    const year = confirmDialog.year;
    if (!year || confirmDialog.confirmText !== year.label) return;

    setActivating(true);
    setConfirmDialog(prev => ({ ...prev, open: false }));

    const result = await setCurrentAcademicYearAction({ year_id: year.id });
    if (result.success) {
      toast.success(result.message || 'Academic year activated');
      loadData();
    } else {
      const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
      toast.error(errorMsg || 'Failed to activate year');
    }
    setActivating(false);
  };

  const isConfirmValid = confirmDialog.confirmText === confirmDialog.year?.label;

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">

      {/* Top Utility Bar (ERP Style) */}
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/setup" className="hover:text-slate-700">Setup</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Years</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Sync Database
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6">

        {/* Sidebar: Control Panel */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border rounded-md shadow-sm">
            <div className="px-4 py-3 border-b bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">New Cycle Entry</h2>
            </div>
            <div className="p-4 space-y-4">
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-slate-500 uppercase ml-1">Quick Presets</span>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => { setStartYear(s.split('/')[0]); setEndYear(s.split('/')[1]); }}
                        className="px-2 py-1 text-[11px] font-medium border rounded bg-white hover:bg-slate-50 text-slate-600"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">Start Year</label>
                    <Input
                      placeholder="YYYY"
                      value={startYear}
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setStartYear(val);
                        if (val.length === 4) setEndYear(String(Number(val) + 1));
                      }}
                      className="h-9 text-sm rounded-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">End Year</label>
                    <Input readOnly value={endYear} className="h-9 text-sm rounded-sm bg-slate-50" />
                  </div>
                </div>

                <Button className="w-full h-9 bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold rounded-sm" disabled={submitting || startYear.length < 4}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Record'}
                </Button>
              </form>
            </div>
          </div>

          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">System Rules</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Only one "Current" cycle is allowed at any time.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> End year must be exactly Start Year + 1.</li>
            </ul>
          </div>
        </div>

        {/* Main: Data Grid */}
        <div className="col-span-12 lg:col-span-8 bg-white border rounded-md shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Active Registries</h2>
            <List className="h-4 w-4 text-slate-400" />
          </div>

          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />)}
            </div>
          ) : years.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20">
              <History className="h-10 w-10 text-slate-200 mb-2" />
              <p className="text-sm text-slate-400 font-medium">No records initialized</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Year Label</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Internal ID</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sortedYears.map((year) => (
                    <tr key={year.id} className={`hover:bg-slate-50/80 transition-colors ${year.is_current ? 'bg-indigo-50/30' : ''}`}>
                      <td className="px-6 py-4">
                        {year.is_current ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200 uppercase">Current</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 uppercase tracking-tighter">Inactive</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-700">{year.label}</td>
                      <td className="px-6 py-4 text-xs text-slate-400 font-mono">{year.id.slice(0, 12)}...</td>
                      <td className="px-6 py-4 text-right">
                        {!year.is_current && (
                          <button
                            onClick={() => handleActivateClick(year)}
                            disabled={activating}
                            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline underline-offset-4 disabled:opacity-50"
                          >
                            {activating ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={confirmDialog.open}
        onClose={() => setConfirmDialog(prev => ({ ...prev, open: false }))}
        title=""
        className="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-amber-600">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="text-lg font-semibold">Confirm Academic Year Activation</h3>
          </div>

          <div className="space-y-3 text-sm text-slate-600">
            <p className="font-medium text-slate-800">
              You are about to set <span className="text-indigo-600 font-bold">{confirmDialog.year?.label}</span> as the current academic year.
            </p>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-amber-800">This is a critical system operation:</p>
                  <ul className="list-disc list-inside space-y-0.5 text-amber-700">
                    <li>All grading and enrollment will be scoped to this year</li>
                    <li>The previous current year will be deactivated</li>
                    <li>This affects all active users immediately</li>
                  </ul>
                </div>
              </div>
            </div>
            <p className="text-slate-700">
              Type <span className="font-mono font-bold bg-slate-100 px-1 rounded">{confirmDialog.year?.label}</span> to confirm:
            </p>
            <Input
              value={confirmDialog.confirmText}
              onChange={(e) => setConfirmDialog(prev => ({ ...prev, confirmText: e.target.value }))}
              placeholder="Type year label to confirm"
              className="font-mono"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setConfirmDialog(prev => ({ ...prev, open: false }))}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmActivate}
              disabled={!isConfirmValid || activating}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {activating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Confirm Activation
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
