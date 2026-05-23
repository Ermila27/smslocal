'use client';

import React, {
  useState, useEffect, useMemo, useRef,
} from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useActionToast } from '@/shared/hooks/use-action-toast';
import { queryKeys } from '@/lib/query-keys';
import {
  createAcademicYearAction,
  getAllAcademicYearsAction,
} from '@/modules/academic/actions';

import { 
  AlertTriangle, RotateCw,
  Sparkles, ChevronDown, ArrowRight,
  RefreshCw, Plus, Calendar, Activity,
} from 'lucide-react';
import {
  getValidAcademicYearRange,
  getAcademicYearValidationError,
  toEthiopianLabel,
  getAcademicYearSuggestions,
} from '@/lib/ethio-calendar';
import { ACADEMIC_STATUS_CONFIG } from '@/modules/academic/config/academic-status.config';
import { cn } from '@/lib/utils';
import { Input } from '@/shared/components/ui';

const STATUS_ORDER: Record<string, number> = {
  ACTIVE: 0, REGISTRATION: 1, PLANNING: 2, FINALIZED: 3, ARCHIVED: 4,
};

function StatusBadge({ status }: { status: string }) {
  const m = ACADEMIC_STATUS_CONFIG[status as keyof typeof ACADEMIC_STATUS_CONFIG];
  if (!m) return <span className="px-2 py-0.5 rounded-full text-[11px] border bg-slate-100 text-slate-500 font-medium">{status}</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border shadow-sm transition-all ${m.classes}`}>
      <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${m.dot}`} />
      {m.label}
    </span>
  );
}

export function AcademicYearsView() {
  const queryClient = useQueryClient();
  
  const { data: yearsResult, isLoading: isSystemLoading, isError: yearsError, refetch } = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: async () => {
      const res = await getAllAcademicYearsAction();
      if (!res.success) throw new Error(res.error?.message ?? 'Failed to load years');
      return res.data;
    },
    staleTime: 30 * 60 * 1000,
  });
  
  const years = yearsResult ?? [];
  const [startYear, setStartYear] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);
  const { handleAction } = useActionToast();

  const { minYear, maxYear } = useMemo(() => getValidAcademicYearRange(), []);
  const suggestions = useMemo(() => getAcademicYearSuggestions(), []);

  const startNum = useMemo(() => {
    const n = parseInt(startYear, 10);
    return Number.isFinite(n) ? n : null;
  }, [startYear]);

  const endNum = startNum ? startNum + 1 : null;
  const formError = startNum ? getAcademicYearValidationError(startNum) : null;
  const isFormValid = startNum !== null && formError === null;
  const ethioLabel = startNum ? toEthiopianLabel(startNum) : null;

  const sortedYears = useMemo(() => [...years].sort((a, b) => {
    const d = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    return d !== 0 ? d : (b.label ?? '').localeCompare(a.label ?? '');
  }), [years]);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) setSuggestOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !startNum || !endNum || isSubmitting) return;
    setIsSubmitting(true);
    const label = `${startNum}/${endNum}`;
    const res = await handleAction(() => createAcademicYearAction({ label }), { successMessage: `Year ${label} created` });
    if (res.success) {
      setStartYear('');
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.years });
    }
    setIsSubmitting(false);
  };

  if (isSystemLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-6 w-44 bg-slate-200 rounded" />
            <div className="h-4 w-64 bg-slate-200 rounded" />
          </div>
          <div className="h-8 w-8 bg-slate-200 rounded-lg" />
        </div>
        <div className="grid grid-cols-12 gap-8">
          <div className="col-span-12 lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <div className="h-4 w-24 bg-slate-200 rounded" />
              </div>
              <div className="p-5 space-y-5">
                <div className="grid grid-cols-[1fr_24px_1fr] gap-2">
                  <div className="space-y-2">
                    <div className="h-3 w-16 bg-slate-200 rounded" />
                    <div className="h-9 w-full bg-slate-200 rounded-md" />
                  </div>
                  <div className="flex justify-center pt-5"><div className="h-3 w-3 bg-slate-200 rounded" /></div>
                  <div className="space-y-2">
                    <div className="h-3 w-12 bg-slate-200 rounded" />
                    <div className="h-9 w-full bg-slate-200 rounded-md" />
                  </div>
                </div>
                <div className="h-9 w-full bg-slate-200 rounded-md" />
                <div className="h-9 w-full bg-slate-200 rounded-md" />
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
              <div className="h-3 w-20 bg-slate-200 rounded mb-5" />
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-slate-50 space-y-1">
                  <div className="h-7 w-8 bg-slate-200 rounded" />
                  <div className="h-3 w-16 bg-slate-200 rounded" />
                </div>
                <div className="p-3 rounded-lg bg-slate-50 space-y-1">
                  <div className="h-7 w-8 bg-slate-200 rounded" />
                  <div className="h-3 w-16 bg-slate-200 rounded" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-span-12 lg:col-span-8 space-y-8">
            <div className="space-y-4">
              <div className="h-4 w-32 bg-slate-200 rounded" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-24 bg-slate-200 rounded" />
                      <div className="h-5 w-16 bg-slate-200 rounded-full" />
                    </div>
                    <div className="h-3 w-full bg-slate-200 rounded" />
                    <div className="border-t border-slate-100 pt-4 flex justify-between">
                      <div className="h-3 w-16 bg-slate-200 rounded" />
                      <div className="h-3 w-12 bg-slate-200 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <div className="h-4 w-32 bg-slate-200 rounded" />
              </div>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-6 py-4 flex items-center gap-3 border-b border-slate-100">
                  <div className="h-4 w-1 bg-slate-200 rounded-full" />
                  <div className="h-4 w-32 bg-slate-200 rounded" />
                  <div className="h-5 w-16 bg-slate-200 rounded-full ml-auto" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (yearsError) {
    return (
      <div className="bg-white border border-red-200 rounded-md p-6 text-center">
        <div className="mx-auto mb-3 h-10 w-10 rounded-full bg-red-50 flex items-center justify-center">
          <AlertTriangle className="h-5 w-5 text-red-500" />
        </div>
        <p className="text-sm font-medium text-slate-700 mb-1">Failed to load academic years</p>
        <p className="text-xs text-slate-500 mb-4">A network or server error occurred. Please try again.</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Academic Years</h1>
          <p className="text-xs text-slate-500 font-medium">Manage institutional timelines and system-wide periods.</p>
        </div>
        <button 
            onClick={() => queryClient.invalidateQueries({ queryKey: queryKeys.academic.years })} 
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white hover:shadow-sm rounded-lg transition-all border border-transparent hover:border-slate-200 cursor-pointer"
        >
          <RefreshCw className={cn("h-4 w-4", isSystemLoading && "animate-spin")} />
        </button>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Sidebar / Form */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2 bg-white">
              <Plus className="h-4 w-4 text-indigo-500" />
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">New Registry</h2>
            </div>
            <div className="p-5">
              <form onSubmit={handleCreate} className="space-y-5">
                <div className="grid grid-cols-[1fr_24px_1fr] items-center gap-2">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide px-0.5">Start Year</label>
                    <Input 
                      type="number" 
                      value={startYear} 
                      onChange={(e) => setStartYear(e.target.value)} 
                      min={minYear} max={maxYear} 
                      className="h-9 text-sm border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 rounded-md" 
                    />
                  </div>
                  <div className="flex justify-center pt-5 text-slate-400"><ArrowRight className="h-3 w-3" /></div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide px-0.5">End Year</label>
                    <Input 
                      type="number" 
                      value={endNum ?? ''} 
                      disabled 
                      className="h-9 text-sm bg-slate-50 border-slate-200 text-slate-400 rounded-md" 
                    />
                  </div>
                </div>

                {formError && (
                  <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-md border border-red-100 animate-in fade-in slide-in-from-top-1">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {formError}
                  </div>
                )}

                {ethioLabel && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[11px] font-semibold border border-indigo-100">
                    <Calendar className="h-3 w-3" />
                    Ethiopian: {ethioLabel}
                  </div>
                )}

                <div className="relative pt-2" ref={suggestRef}>
                  <button 
                    type="button" 
                    onClick={() => setSuggestOpen(!suggestOpen)} 
                    className="w-full inline-flex items-center justify-between px-3 py-2 text-xs font-semibold border border-slate-200 rounded-md bg-white hover:border-indigo-500 text-slate-600 transition-all cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-indigo-500" />Magic Suggestions</span>
                    <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200 text-slate-400", suggestOpen && "rotate-180")} />
                  </button>
                  {suggestOpen && (
                    <div className="absolute z-20 w-full bg-white border border-slate-200 rounded-lg shadow-xl p-1 animate-in zoom-in-95 duration-100">
                      {suggestions.map((s) => (
                        <button 
                          key={s.value} 
                          type="button" 
                          className="w-full text-left px-3 py-2.5 text-xs hover:bg-slate-50 rounded-md flex justify-between items-center transition-colors group cursor-pointer" 
                          onClick={() => { setStartYear(String(s.value)); setSuggestOpen(false); }}
                        >
                          <span className="font-semibold text-slate-800">{s.label}</span>
                          <span className="text-slate-400 group-hover:text-indigo-500 font-medium">{s.ethioLabel}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button 
                  type="submit" 
                  disabled={!isFormValid || isSubmitting} 
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-md shadow-sm transition-all active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmitting ? <RotateCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Register Academic Year
                </button>
              </form>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-5">
              <Activity className="h-3.5 w-3.5 text-indigo-500" />
              Quick Stats
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-2xl font-bold text-slate-800">{years.length}</div>
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Registered</div>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                <div className="text-2xl font-bold text-emerald-600">{years.filter(y => y.status === 'ACTIVE').length}</div>
                <div className="text-[10px] text-emerald-600/70 font-bold uppercase tracking-wide">Active Now</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
          {/* Active Cards */}
          {sortedYears.filter(y => y.status === 'ACTIVE' || y.status === 'REGISTRATION').length > 0 && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                <div className="h-1.5 w-1.5 bg-indigo-500 rounded-full" />
                Operational Status
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {sortedYears.filter(y => y.status === 'ACTIVE' || y.status === 'REGISTRATION').map((year) => (
                  <div key={year.id} className="group relative bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between">
                    <div className="absolute top-0 right-0 p-1">
                       {year.is_current && <span className="text-[9px] bg-indigo-600 text-white px-2 py-0.5 font-bold rounded-bl-lg">LIVE</span>}
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <h4 className="text-lg font-bold text-slate-800">{year.label}</h4>
                          <StatusBadge status={year.status} />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {year.status === 'ACTIVE' ? 'Year is currently handling all academic sessions and grading operations.' : 'Admission and registration processes are currently open.'}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                       <span className="text-[10px] font-bold text-slate-400">Ref ID: {year.id.split('-')[0]}</span>
                       <Link 
                        href={`/admin/academic/setup/years/${year.id}`} 
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
                      >
                        Settings <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Historical Registry</h2>
              <div className="flex gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-500" title="Active" />
                <div className="h-2 w-2 rounded-full bg-blue-500" title="Registration" />
                <div className="h-2 w-2 rounded-full bg-slate-200" title="Other" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-3 font-bold text-slate-500 text-[11px] uppercase tracking-wider">Academic Year</th>
                    <th className="px-6 py-3 font-bold text-slate-500 text-[11px] uppercase tracking-wider">System Status</th>
                    <th className="px-6 py-3 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedYears.length > 0 ? sortedYears.map((year) => (
                    <tr key={year.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-1 h-4 rounded-full transition-all group-hover:h-6", 
                            year.status === 'ACTIVE' ? "bg-emerald-500" : year.status === 'REGISTRATION' ? "bg-blue-500" : "bg-slate-200"
                          )} />
                          <span className="font-bold text-sm text-slate-800">{year.label}</span>
                          {year.is_current && (
                            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 font-bold rounded-md border border-indigo-100 ml-2">
                              CURRENT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={year.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link 
                          href={`/admin/academic/setup/years/${year.id}`} 
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-200 rounded-md transition-all"
                        >
                          View <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center text-slate-400 text-sm">
                        No academic years found. Use the registry form to get started.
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