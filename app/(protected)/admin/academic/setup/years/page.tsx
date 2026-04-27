'use client';

import React, {
  useState, useEffect, useMemo, useCallback,
  useTransition, useRef,
} from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  createAcademicYearAction,
  activateAcademicYearAction,
  transitionAcademicYearStatusAction,
} from '@/modules/academic/actions';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { useLaunchCenterRefresh } from '@/shared/components/providers/launch-center-provider';
import type { AcademicYear, AcademicYearStatus } from '@/modules/academic/types/academic.types';
import { Button }  from '@/shared/components/ui/button';
import { Input }   from '@/shared/components/ui/input';
import { Dialog }  from '@/shared/components/ui/dialog';
import { YearGuidance } from '@/modules/academic/components/year-guidance';
import { SmartGuidance } from '@/shared/components/layout/smart-guidance';
import {
  Calendar, CheckCircle2, Clock3, Archive,
  ChevronRight, AlertTriangle, RotateCcw,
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

// ─── Static config (unchanged) ────────────────────────────────────────────────

const STATUS_META: Record<
  AcademicYearStatus,
  { label: string; color: string; bg: string; dot: string; icon: React.ElementType }
> = {
  PLANNING:     { label: 'Planning',     color: '#475569', bg: '#f1f5f9', dot: '#94a3b8', icon: Clock3       },
  REGISTRATION: { label: 'Registration', color: '#2563eb', bg: '#eff6ff', dot: '#3b82f6', icon: Clock3       },
  ACTIVE:       { label: 'Active',       color: '#166534', bg: '#f0fdf4', dot: '#22c55e', icon: CheckCircle2 },
  FINALIZED:    { label: 'Finalized',    color: '#92400e', bg: '#fffbeb', dot: '#f59e0b', icon: Archive      },
  ARCHIVED:     { label: 'Archived',     color: '#64748b', bg: '#f8fafc', dot: '#cbd5e1', icon: Archive      },
  SETUP:        { label: 'Setup',        color: '#475569', bg: '#f1f5f9', dot: '#94a3b8', icon: Clock3       },
  INTAKE:       { label: 'Intake',       color: '#2563eb', bg: '#eff6ff', dot: '#3b82f6', icon: Clock3       },
  OPERATIONS:    { label: 'Operations',    color: '#166534', bg: '#f0fdf4', dot: '#22c55e', icon: CheckCircle2 },
};

const STATUS_ORDER: Record<AcademicYearStatus, number> = {
  ACTIVE: 0, REGISTRATION: 1, PLANNING: 2, FINALIZED: 3, ARCHIVED: 4, SETUP: 2, INTAKE: 1, OPERATIONS: 0,
};

const NEXT_STATUS: Record<AcademicYearStatus, AcademicYearStatus | null> = {
  PLANNING: 'REGISTRATION', REGISTRATION: 'ACTIVE',
  ACTIVE: 'FINALIZED', FINALIZED: 'ARCHIVED', ARCHIVED: null,
  SETUP: 'INTAKE', INTAKE: 'OPERATIONS', OPERATIONS: 'FINALIZED',
};

const TRANSITION_ACTION_LABEL: Partial<Record<AcademicYearStatus, string>> = {
  REGISTRATION: 'Open Registration',
  ACTIVE:       'Activate',
  FINALIZED:    'Finalize',
  ARCHIVED:     'Archive',
  INTAKE:      'Open Intake',
  OPERATIONS:   'Operations',
};

// ─── Small primitives (UI-only components) ─────────────────────────────────────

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
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold border"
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

// ─── Main Component (ALL LOGIC UNCHANGED) ─────────────────────────────────────

export default function AcademicYearsPage() {
  const { 
    allYears: years, 
    activeYear, 
    isLoading: isSystemLoading, 
    isHydrated 
  } = useAcademicSystem();
  
  const { refreshStatus: loadYears } = useLaunchCenterRefresh();

  // State (unchanged)
  const [startYear, setStartYear] = useState('');
  const [isSubmitting, startSubmit] = useTransition();
  const [suggestOpen, setSuggestOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);
  const [modal, setModal] = useState({ open: false, type: null, year: null, targetStatus: null, confirmInput: '' } as any);
  const [isConfirming, startConfirm] = useTransition();

  // Calendar range (unchanged)
  const { minYear, maxYear, minLabel, maxLabel } = useMemo(() => getValidAcademicYearRange(), []);
  const currentAcademicStart = useMemo(() => getCurrentAcademicYearStart(), []);
  const suggestions = useMemo(() => getAcademicYearSuggestions(), []);

  // Derivations (unchanged)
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

  const fetchState = isSystemLoading && !isHydrated ? 'loading' : 'idle';

  // Close suggest on outside click (unchanged)
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) setSuggestOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Handlers (unchanged)
  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !label) return;
    startSubmit(async () => {
      const res = await createAcademicYearAction({ label });
      if (res.success) {
        toast.success(`Academic year ${label} created`);
        setStartYear('');
        await loadYears();
      } else {
        toast.error(res.error?.message);
      }
    });
  };

  const handleConfirm = () => {
    if (!modal.year) return;
    startConfirm(async () => {
      let res;
      if (modal.type === 'activate') {
        res = await activateAcademicYearAction({ year_id: modal.year.id });
      } else {
        res = await transitionAcademicYearStatusAction({ year_id: modal.year.id, new_status: modal.targetStatus });
      }
      if (res.success) {
        toast.success(res.message ?? 'Operation successful');
        setModal({ open: false, type: null, year: null, targetStatus: null, confirmInput: '' });
        await loadYears();
      } else {
        toast.error(res.error?.message);
      }
    });
  };

  const openModal = (year: AcademicYear, type: 'activate' | 'transition') => {
    const target = NEXT_STATUS[year.status];
    setModal({ open: true, type, year, targetStatus: target, confirmInput: '' });
  };

  // Row capability checks (unchanged)
  const canTransition = (year: AcademicYear) => {
    const next = NEXT_STATUS[year.status];
    if (!next) return false;
    if (next === 'ACTIVE' && activeYear && activeYear.id !== year.id) return false;
    return true;
  };
  const canActivate = (year: AcademicYear) => year.status === 'REGISTRATION' && !activeYear;

  const isLoading = fetchState === 'loading';

  // ─── Render — Uses shared AutoHeader from layout ─────────────

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="px-6 pt-6">
        <SmartGuidance />
      </div>

      {/* ── Page Body Grid (matches terms page) ─────────────────────── */}
      <div className="flex-1 p-6 grid grid-cols-12 gap-6">

        {/* ── Left Sidebar ────────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-4 space-y-4">

          {/* Card 1: Create Form */}
          <div className="bg-white border rounded-md shadow-sm">
            <div className="px-4 py-3 border-b bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Registry Entry</h2>
            </div>
            <div className="p-4">
              <form onSubmit={handleCreate} className="space-y-4">

                {/* Dual year inputs */}
                <div>
                  <div className="grid grid-cols-[1fr_24px_1fr] items-center">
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
                        readOnly
                        tabIndex={-1}
                        className="h-10 text-sm bg-slate-50 text-slate-400 cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>

                {/* Field error */}
                {startYear && formError && (
                  <div className="flex items-start gap-2 p-3 rounded bg-red-50 border border-red-100 text-[11px] text-red-600 leading-relaxed">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {formError}
                  </div>
                )}

                {/* Label preview */}
                {isFormValid && label && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Computed Label</span>
                      <span className="font-mono font-bold text-slate-800">{label}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Ethiopian (E.C.)</span>
                      <span className="font-medium text-slate-600">{ethioLabel}</span>
                    </div>
                  </div>
                )}

                {/* Suggestions dropdown */}
                <div className="relative" ref={suggestRef}>
                  <button
                    type="button"
                    onClick={() => setSuggestOpen(!suggestOpen)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded border border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                      Suggest Available Years
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${suggestOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {suggestOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
                      <div className="px-3 py-2 border-b bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Available Slots
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {suggestions.map((s) => {
                          const exists = years.some((y) => y.label === s.value);
                          return (
                            <button
                              key={s.value}
                              type="button"
                              disabled={exists}
                              onClick={() => { setStartYear(s.value.split('/')[0]); setSuggestOpen(false); }}
                              className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <div className="flex flex-col">
                                <span className="text-xs font-mono font-bold text-slate-700">{s.value}</span>
                                <span className="text-[10px] text-slate-400">{s.ethioLabel}</span>
                              </div>
                              {s.isCurrent && (
                                <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold uppercase">Current</span>
                              )}
                              {exists && (
                                <span className="text-[9px] text-slate-400 font-medium">Exists</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700 py-5 shadow-sm shadow-indigo-100"
                >
                  {isSubmitting ? (
                    <RotateCcw className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Calendar className="h-4 w-4" />
                      Create Academic Year
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>

          {/* Card 2: Year Lifecycle */}
          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Year Lifecycle</h3>
            <div className="space-y-3">
              {(['PLANNING', 'REGISTRATION', 'ACTIVE', 'FINALIZED', 'ARCHIVED'] as AcademicYearStatus[]).map((status, idx) => {
                const m = STATUS_META[status];
                const next = NEXT_STATUS[status];
                if (!m) return null;
                return (
                  <div key={status} className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center border"
                      style={{ backgroundColor: m.bg, borderColor: m.bg }}
                    >
                      <span className="text-[10px] font-bold" style={{ color: m.color }}>{idx + 1}</span>
                    </div>
                    <span className="text-sm font-medium" style={{ color: m.color }}>{m.label}</span>
                    {next && <ArrowRight className="h-3 w-3 text-slate-300 ml-auto" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 3: System Constraints */}
          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Institutional Rules</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Only one year can be in <span className="font-semibold text-emerald-600 ml-1">Active</span> status.
              </li>
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Transitions follow the lifecycle order strictly.
              </li>
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Valid range: <span className="font-semibold text-slate-700 mx-1">{minLabel}</span> to <span className="font-semibold text-slate-700 mx-1">{maxLabel}</span>.
              </li>
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Current E.C. cycle: <span className="font-semibold text-indigo-600 ml-1">{currentAcademicStart}/{currentAcademicStart + 1}</span>.
              </li>
            </ul>
          </div>
        </div>

        {/* ── Main Content Area ────────────────────────────────────────── */}
        <div className="col-span-12 lg:col-span-8 bg-white border rounded-md shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">
              Year Registry {activeYear && <span className="normal-case font-normal text-slate-400 ml-1">— {activeYear.label} active</span>}
            </h2>
            <span className="text-xs text-slate-400">{years.length} {years.length === 1 ? 'record' : 'records'}</span>
          </div>

          {/* Active year banner inside main card */}
          {activeYear && (
            <div className="px-6 py-3 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Current Operational Cycle</p>
                  <p className="text-sm font-bold text-slate-900 font-mono">
                    {activeYear.label}
                    <span className="ml-2 text-xs font-normal text-slate-400 font-sans">
                      ({toEthiopianLabel(parseInt(activeYear.label.split('/')[0]))})
                    </span>
                  </p>
                </div>
              </div>
              {canTransition(activeYear) && (
                <button
                  onClick={() => openModal(activeYear, 'transition')}
                  className="px-3 py-1.5 rounded bg-white border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-all cursor-pointer"
                >
                  Finalize Cycle
                </button>
              )}
            </div>
          )}

          {/* Table */}
          <div className="overflow-auto flex-1">
            {fetchState === 'loading' ? (
              <table className="w-full text-left">
                <tbody><SkeletonRow /><SkeletonRow /><SkeletonRow /></tbody>
              </table>
            ) : sortedYears.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-20 px-8 text-center">
                <Calendar className="h-12 w-12 text-slate-200 mb-3" />
                <p className="text-sm text-slate-400 font-medium">No academic years registered</p>
                <p className="text-xs text-slate-400 mt-1">Use the form on the left to create your first entry</p>
              </div>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Year</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Ethiopian (E.C.)</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedYears.map((year) => {
                    const isActive    = year.status === 'ACTIVE';
                    const showTransition = !isActive && canTransition(year);
                    const showActivate   = !isActive && canActivate(year);
                    const targetStatus   = NEXT_STATUS[year.status];

                    return (
                      <tr
                        key={year.id}
                        className={`transition-colors ${isActive ? 'bg-emerald-50/30' : 'hover:bg-slate-50/50'}`}
                      >
                        <td className="px-6 py-4">
                          <StatusBadge status={year.status} />
                          {year.status !== 'FINALIZED' && year.status !== 'ARCHIVED' && (
                            <div className="mt-1">
                              <YearGuidance 
                                yearId={year.id} 
                                yearStatus={year.status as any} 
                              />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`font-mono font-bold text-sm ${isActive ? 'text-emerald-700' : 'text-slate-800'}`}>
                            {year.label}
                          </span>
                          {isActive && (
                            <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 uppercase">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-500">
                            {year.label
                              ? toEthiopianLabel(parseInt(year.label.split('/')[0], 10))
                              : '—'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isActive ? (
                              <span className="text-xs text-slate-400 italic">Operational</span>
                            ) : showTransition && targetStatus ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openModal(year, 'transition')}
                                className="h-8 text-xs gap-1.5"
                              >
                                {TRANSITION_ACTION_LABEL[targetStatus] ?? 'Advance'}
                                <ChevronRight className="h-3 w-3" />
                              </Button>
                            ) : showActivate ? (
                              <Button
                                size="sm"
                                onClick={() => openModal(year, 'activate')}
                                className="h-8 text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700"
                              >
                                Activate
                                <ChevronRight className="h-3 w-3" />
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-200">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* ── Confirmation Dialog (ALL LOGIC UNCHANGED) ───────────────────── */}
      <Dialog
        open={modal.open}
        onClose={() => !isConfirming && setModal({ ...modal, open: false })}
        title={modal.type === 'activate' ? 'Confirm Activation' : 'Transition Year Status'}
        className="max-w-md"
      >
        <div className="space-y-4 pt-2">
          {/* Summary block */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500">Subject Year</span>
              <span className="font-mono font-bold text-slate-900">{modal.year?.label}</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/60">
              <span className="text-slate-500">Transition</span>
              <div className="flex items-center gap-2">
                {modal.year?.status && <StatusBadge status={modal.year.status} />}
                <ArrowRight className="h-3 w-3 text-slate-300" />
                {modal.targetStatus && <StatusBadge status={modal.targetStatus} />}
              </div>
            </div>
          </div>

          {/* Confirm input */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Type <code className="font-mono bg-slate-100 px-1 rounded text-slate-700">{modal.year?.label}</code> to confirm
            </label>
            <Input
              value={modal.confirmInput}
              onChange={(e) => setModal({ ...modal, confirmInput: e.target.value })}
              placeholder={modal.year?.label}
              className="h-10 font-mono text-sm"
              autoFocus
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <Button
              variant="outline"
              onClick={() => setModal({ ...modal, open: false })}
              disabled={isConfirming}
              className="flex-1 h-10"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={modal.confirmInput !== modal.year?.label || isConfirming}
              className="flex-1 h-10 bg-indigo-600 hover:bg-indigo-700"
            >
              {isConfirming ? <RotateCcw className="h-4 w-4 animate-spin" /> : 'Confirm'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}