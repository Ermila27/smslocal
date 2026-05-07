'use client';

import React, {
  useState, useEffect, useMemo, useCallback,
  useTransition, useRef,
} from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useActionToast } from '@/shared/hooks/use-action-toast';
import {
  createAcademicYearAction,
} from '@/modules/academic/actions';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import type { AcademicYearStatus } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import {
  Calendar, CheckCircle2, Clock3, Archive,
  ChevronRight, AlertTriangle, RotateCw,
  Sparkles, ChevronDown, ArrowRight,
  LayoutGrid, RefreshCw,
} from 'lucide-react';
import {
  getValidAcademicYearRange,
  getAcademicYearValidationError,
  toEthiopianLabel,
  getCurrentAcademicYearStart,
  getAcademicYearSuggestions,
} from '@/lib/ethio-calendar';
import { SmartGuidance } from '@/shared/components/layout/SmartGuidance';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { Input } from '@/shared/components/ui';

const STATUS_META: Record<
  AcademicYearStatus,
  { label: string; color: string; bg: string; dot: string }
> = {
  PLANNING:     { label: 'Planning',     color: '#475569', bg: '#f1f5f9', dot: '#94a3b8' },
  REGISTRATION: { label: 'Registration', color: '#2563eb', bg: '#eff6ff', dot: '#3b82f6' },
  ACTIVE:       { label: 'Active',       color: '#166534', bg: '#f0fdf4', dot: '#22c55e' },
  FINALIZED:    { label: 'Finalized',    color: '#92400e', bg: '#fffbeb', dot: '#f59e0b' },
  ARCHIVED:     { label: 'Archived',     color: '#64748b', bg: '#f8fafc', dot: '#cbd5e1' },
};

const STATUS_ORDER: Record<AcademicYearStatus, number> = {
  ACTIVE: 0, REGISTRATION: 1, PLANNING: 2, FINALIZED: 3, ARCHIVED: 4,
};

function StatusBadge({ status }: { status: AcademicYearStatus }) {
  const m = STATUS_META[status];
  if (!m) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold border bg-slate-100 text-slate-500">
        {status}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold border cursor-default"
      style={{ color: m.color, backgroundColor: m.bg, borderColor: m.bg }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: m.dot }} />
      {m.label}
    </span>
  );
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse border-b border-slate-100">
      <td className="px-6 py-4"><div className="h-5 w-20 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-24 rounded bg-slate-100" /></td>
      <td className="px-6 py-4"><div className="h-4 w-20 rounded bg-slate-100" /></td>
      <td className="px-6 py-4 text-right"><div className="h-7 w-20 rounded bg-slate-100 ml-auto" /></td>
    </tr>
  );
}

// ─── Main Component ───

export default function AcademicYearsPage() {
  const { 
    allYears: years, 
    isLoading: isSystemLoading, 
  } = useAcademicSystem();
  
  // Derived from allYears — the single source of truth
  const activeYear = years.find(y => y.status === 'ACTIVE') ?? null;

  const queryClient = useQueryClient();
  const loadYears = () => {
    // Invalidate the root academic key — covers all setup queries regardless of yearId
    queryClient.invalidateQueries({ queryKey: ['academic'] });
  };

  // State
  const [startYear, setStartYear] = useState('');
  const [isSubmitting, startSubmit] = useTransition();
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);
  const { handleAction } = useActionToast();

  // Calendar range
  const { minYear, maxYear, minLabel, maxLabel } = useMemo(() => getValidAcademicYearRange(), []);
  const currentAcademicStart = useMemo(() => getCurrentAcademicYearStart(), []);
  const suggestions = useMemo(() => getAcademicYearSuggestions(), []);

  // Derivations
  const startNum = useMemo(() => {
    const n = parseInt(startYear, 10);
    return Number.isFinite(n) ? n : null;
  }, [startYear]);

  const endNum = startNum ? startNum + 1 : null;
  const formError = startNum ? getAcademicYearValidationError(startNum) : null;
  const isFormValid = startNum !== null && formError === null;
  const label = startNum && endNum ? `${startNum}/${endNum}` : null;
  const ethioLabel = startNum ? toEthiopianLabel(startNum) : null;

  const sortedYears = useMemo(() => [...years].sort((a, b) => {
    const d = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    return d !== 0 ? d : (b.label ?? '').localeCompare(a.label ?? '');
  }), [years]);

  const isLoading = isSystemLoading;

  // Close suggest on outside click
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) setSuggestOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Handlers
  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !label) return;
    startSubmit(async () => {
      const res = await handleAction(
        () => createAcademicYearAction({ label }),
        { successMessage: `Academic year ${label} created` }
      );
      if (res.success) {
        setStartYear('');
        await loadYears();
      }
    });
  };

  // ─── Render ───

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
     
      {/* ── Page Body Grid ─────────────────────── */}
      <div className="flex-1 p-6 grid grid-cols-12 gap-6">
        
        {/* ── Left Sidebar ─────────────────────── */}
        <div className="col-span-12 lg:col-span-4 space-y-4">

          {/* Card 1: Create Form */}
          <div className="bg-white border rounded-md shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Registry Entry</h2>
            </div>
            <div className="p-4">
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <div className="grid grid-cols-[1fr_24px_1fr] items-center gap-1">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 block">Start Year</label>
                      <Input
                        type="number"
                        value={startYear}
                        onChange={(e) => setStartYear(e.target.value)}
                        placeholder={String(currentAcademicStart)}
                        min={minYear}
                        max={maxYear}
                        className="h-10 text-sm"
                      />
                    </div>
                    <div className="flex justify-center pt-5">
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 block">End Year</label>
                      <Input
                        type="number"
                        value={endNum ?? ''}
                        disabled
                        className="h-10 text-sm bg-slate-50 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Validation errors */}
                  {formError && (
                    <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 px-2.5 py-1.5 rounded border border-red-100 mt-3">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {formError}
                    </div>
                  )}
                </div>

                {/* Ethiopian label */}
                {ethioLabel && (
                  <div className="text-[11px] text-slate-400 font-medium px-1">
                    Ethiopian: {ethioLabel}
                  </div>
                )}

                {/* Suggestions */}
                <div className="relative" ref={suggestRef}>
                  <button
                    type="button"
                    onClick={() => setSuggestOpen(!suggestOpen)}
                    className="w-full inline-flex items-center justify-between px-3 py-2 text-xs font-medium border border-slate-200 rounded-md bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Quick Select
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${suggestOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {suggestOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-auto">
                      {suggestions.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex justify-between items-center cursor-pointer transition-colors"
                          onClick={() => { setStartYear(String(s.value)); setSuggestOpen(false); }}
                        >
                          <span>{s.label}</span>
                          <span className="text-slate-400">{s.ethioLabel}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white rounded-md transition-colors cursor-pointer"
                >
                  {isSubmitting && <RotateCw className="h-4 w-4 animate-spin" />}
                  Create Academic Year
                </button>
              </form>
            </div>
          </div>

          {/* Card 2: Stats */}
          <div className="bg-white border rounded-md shadow-sm p-4">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">System Registry</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-2xl font-bold text-slate-900">{years.length}</div>
                <div className="text-[11px] text-slate-400 font-medium">Total Years</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-600">{years.filter(y => y.status === 'ACTIVE').length}</div>
                <div className="text-[11px] text-slate-400 font-medium">Active</div>
              </div>
            </div>
          </div>

        </div>

        {/* ── Right Content: Year Registry Table ─────────────── */}
        <div className="col-span-12 lg:col-span-8">

          {/* Active / Registration Cards (unique section) */}
          {sortedYears.filter(y => y.status === 'ACTIVE' || y.status === 'REGISTRATION').length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-tight mb-3">Operational Years</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedYears
                  .filter(y => y.status === 'ACTIVE' || y.status === 'REGISTRATION')
                  .map((year) => (
                    <div key={year.id} className="bg-white border rounded-lg shadow-sm p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">{year.label}</h4>
                          {year.is_current && (
                            <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 font-bold rounded-full">
                              CURRENT
                            </span>
                          )}
                        </div>
                        <StatusBadge status={year.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {year.status === 'ACTIVE' 
                          ? 'This year is operational. All registrations and operations run here.'
                          : 'Registration is open. Students can now enroll.'}
                      </p>
                      <div className="flex justify-end pt-2">
                        <Link 
                          href={`/admin/academic/setup/years/${year.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                        >
                          Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Archived/Finalized Table (multiple years) */}
          <div className="bg-white border rounded-md shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b bg-slate-50/50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Year Registry</h2>
              <button
                onClick={() => loadYears()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wider">Year</th>
                    <th className="px-6 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wider text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {isLoading ? (
                    <>
                      <SkeletonRow />
                      <SkeletonRow />
                      <SkeletonRow />
                    </>
                  ) : sortedYears.length > 0 ? (
                    sortedYears.map((year) => (
                      <tr key={year.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              year.status === 'ACTIVE' ? "bg-emerald-500" : 
                              year.status === 'REGISTRATION' ? "bg-blue-500" : "bg-slate-300"
                            )} />
                            <span className="font-medium text-[14px] text-slate-900">{year.label}</span>
                            {year.is_current && (
                              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 font-bold rounded-full ml-2">
                                CURRENT
                              </span>
                            )}
                          </div>
                         </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={year.status} />
                         </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-slate-500">
                            {year.status === 'ACTIVE' || year.status === 'REGISTRATION' ? 'Operational' : 'Archived'}
                          </span>
                         </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/admin/academic/setup/years/${year.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                          >
                            Details
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                         </td>
                       </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400 text-sm">
                        No academic years found. Create one using the form.
                       </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}