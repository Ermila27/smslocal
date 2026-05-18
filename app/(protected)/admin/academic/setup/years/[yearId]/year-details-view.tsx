'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAllAcademicYearsAction,
  getTermsByAcademicYearAction,
  bulkCreateTermsAction,
  transitionTermStatusAction,
  transitionAcademicYearStatusAction,
} from '@/modules/academic/actions';
import type { AcademicYear, Term } from '@/modules/academic/types/academic.types';
import { queryKeys } from '@/lib/query-keys';
import {
  Calendar, Loader2, ArrowRight,
  Clock, Play, FileText, Lock,
  AlertCircle, CheckCircle2, Info, AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ACADEMIC_STATUS_CONFIG } from '@/modules/academic/config/academic-status.config';


type YearStatus = 'PLANNING' | 'REGISTRATION' | 'ACTIVE' | 'FINALIZED' | 'ARCHIVED';
type TermStatus = 'upcoming' | 'active' | 'grading' | 'closed';

const NEXT_STATUS: Record<string, YearStatus | null> = {
  PLANNING: 'REGISTRATION', REGISTRATION: 'ACTIVE',
  ACTIVE: 'FINALIZED', FINALIZED: 'ARCHIVED', ARCHIVED: null,
};

const TERM_STATUS_CONFIG: Record<string, { label: string; classes: string; icon: React.ReactNode }> = {
  upcoming: { label: 'Upcoming', classes: 'text-slate-600 bg-slate-50', icon: <Clock className="h-3.5 w-3.5" /> },
  active:   { label: 'Active',   classes: 'text-emerald-600 bg-emerald-50', icon: <Play className="h-3.5 w-3.5" /> },
  grading:  { label: 'Grading',  classes: 'text-amber-600 bg-amber-50', icon: <FileText className="h-3.5 w-3.5" /> },
  closed:   { label: 'Closed',   classes: 'text-slate-500 bg-slate-100', icon: <Lock className="h-3.5 w-3.5" /> },
};

const TERM_TRANSITIONS: Record<string, Array<{ next: TermStatus; label: string; icon: React.ReactNode }>> = {
  upcoming: [{ next: 'active', label: 'Activate', icon: <Play className="h-3 w-3" /> }],
  active:   [{ next: 'grading', label: 'Start Grading', icon: <FileText className="h-3 w-3" /> }],
  grading:  [{ next: 'closed', label: 'Close Term', icon: <Lock className="h-3 w-3" /> }],
  closed:   [],
};

function StatusBadge({ status, size = 'md' }: { status: string; size?: 'sm' | 'md' }) {
  const m = ACADEMIC_STATUS_CONFIG[status as keyof typeof ACADEMIC_STATUS_CONFIG];
  if (!m) return null;
  const padding = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';
  const dotSize = size === 'sm' ? 'h-1 w-1' : 'h-1.5 w-1.5';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium border ${padding} ${m.classes}`}>
      <span className={`${dotSize} rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function TermCard({ term, onUpdate, isPending, hasActiveTerm, isActivatingTerm }: { 
  term: Term; 
  onUpdate: (termId: string, status: string) => void;
  isPending: boolean;
  hasActiveTerm: boolean;
  isActivatingTerm: boolean;
}) {
  const config = TERM_STATUS_CONFIG[term.status ?? 'upcoming'];
  const transitions = TERM_TRANSITIONS[term.status ?? 'upcoming'];
  
  const isActivateDisabled = transitions.some(t => t.next === 'active') && 
                             (hasActiveTerm || isActivatingTerm);

  return (
    <div className="group relative bg-white border border-slate-200 rounded-lg hover:shadow-md transition-shadow duration-200">
      <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-lg ${term.status === 'active' ? 'bg-emerald-500' : term.status === 'grading' ? 'bg-amber-500' : term.status === 'closed' ? 'bg-slate-400' : 'bg-slate-300'}`} />
      
      <div className="p-4 pt-5 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Term {term.term_number}</h4>
            <div className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${config.classes}`}>
              {config.icon}
              <span>{config.label}</span>
            </div>
          </div>
          {term.status === 'active' && (
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          )}
        </div>

        {transitions.length > 0 && (
          <div className="pt-2">
            {transitions.map((transition) => (
              <button
                key={transition.next}
                onClick={() => onUpdate(term.id, transition.next)}
                disabled={isPending || isActivateDisabled}
                className={cn(
                  "w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer",
                  "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
                title={isActivateDisabled ? 'Another term is currently active or activating' : undefined}
              >
                {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : transition.icon}
                {transition.label}
              </button>
            ))}
          </div>
        )}

        {term.status === 'closed' && (
          <div className="pt-2">
            <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-100 text-slate-500">
              <Lock className="h-3 w-3" />
              Completed
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function YearDetailsView({
  initialYear,
  initialActiveYear,
  initialAllYears,
}: {
  initialYear: AcademicYear;
  initialActiveYear: AcademicYear | null;
  initialAllYears: AcademicYear[];
}) {
  const params = useParams();
  const yearId = params.yearId as string;
  const queryClient = useQueryClient();


  const [modal, setModal] = useState({ open: false, targetStatus: null as YearStatus | null, confirmInput: '' });

  // Fetch Year Data (seeded from server to avoid double-fetch)
  const { data: allYears, isLoading: loadingYear, isError: yearsLoadError, refetch } = useQuery({
    queryKey: queryKeys.academic.years,
    queryFn: async () => {
      const res = await getAllAcademicYearsAction();
      if (!res.success) throw new Error(res.error?.message ?? 'Failed to load years');
      return res.data as AcademicYear[];
    },
    initialData: initialAllYears,
    staleTime: 30 * 60 * 1000,
  });

  const yearsLoadFailed = yearsLoadError && !allYears;
  const year = allYears?.find(y => y.id === yearId) ?? initialYear;
  const activeYear = allYears?.find(y => y.status === 'ACTIVE') ?? initialActiveYear;

  // Fetch Terms Data
  const { data: terms = [], isLoading: loadingTerms, isError: termsError } = useQuery({
    queryKey: queryKeys.academic.terms(yearId),
    queryFn: async () => {
      const res = await getTermsByAcademicYearAction(yearId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load terms');
      return res.data as Term[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Mutations
  const bulkCreateMutation = useMutation({
    mutationFn: (count: number) => bulkCreateTermsAction({ year_id: yearId, count }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(yearId) });
      } else {
        toast.error(result.error?.message || 'Failed to create terms');
      }
    },
  });

  const updateTermMutation = useMutation({
    mutationFn: ({ termId, status }: { termId: string; status: TermStatus }) =>
      transitionTermStatusAction({ term_id: termId, status }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Term status updated');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(yearId) });
      } else {
        toast.error(result.error?.message || 'Failed to update term');
      }
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ yearId, newStatus }: { yearId: string; newStatus: YearStatus }) =>
      transitionAcademicYearStatusAction({ year_id: yearId, status: newStatus }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Academic year transitioned successfully`);
        setModal({ open: false, targetStatus: null, confirmInput: '' });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.years });
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(yearId) });
      } else {
        toast.error(result.error?.message || 'Transition failed');
      }
    },
  });

  // Handlers
  const openModal = () => {
    if (!year) return;
    const target = NEXT_STATUS[year.status];
    setModal({ open: true, targetStatus: target, confirmInput: '' });
  };

  const handleConfirm = () => {
    if (!year || !modal.targetStatus) return;
    transitionMutation.mutate({ yearId: year.id, newStatus: modal.targetStatus });
  };

  const isTransitionDisabled = () => {
    if (!year) return true;
    const next = NEXT_STATUS[year.status];
    if (!next) return true;
    if (next === 'ACTIVE' && activeYear && activeYear.id !== year.id) return true;
    return false;
  };

  if (loadingYear || loadingTerms) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-48 bg-slate-200 rounded" />
                  <div className="h-5 w-20 bg-slate-200 rounded-full" />
                </div>
                <div className="h-4 w-72 bg-slate-200 rounded" />
              </div>
              <div className="h-9 w-32 bg-slate-200 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="px-6 py-4 space-y-2">
                <div className="h-3 w-16 bg-slate-200 rounded" />
                <div className="h-7 w-10 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-4 w-36 bg-slate-200 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg p-4 pt-5 space-y-3">
                <div className="space-y-2">
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-5 w-16 bg-slate-200 rounded-full" />
                </div>
                <div className="h-9 w-full bg-slate-200 rounded-md mt-3" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (yearsLoadFailed) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertTriangle className="h-12 w-12 text-red-300" />
        <p className="text-sm font-medium text-slate-700">Failed to load academic years</p>
        <p className="text-xs text-slate-500">A network or server error occurred.</p>
        <button onClick={() => refetch()} className="px-4 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors cursor-pointer">
          Retry
        </button>
        <Link href="/admin/academic/setup/years" className="text-xs text-slate-400 hover:text-slate-600 underline">
          ← Back to Years
        </Link>
      </div>
    );
  }

  if (!year) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p className="text-slate-500">Academic year not found</p>
        <Link href="/admin/academic/setup/years" className="text-indigo-600 hover:text-indigo-700 text-sm underline">
          ← Back to Years
        </Link>
      </div>
    );
  }

  const hasActiveTerm = terms.some(t => t.status === 'active');
  const isActivatingTerm = updateTermMutation.isPending && updateTermMutation.variables?.status === 'active';

  const nextStatus = NEXT_STATUS[year.status];
  const statusMeta = ACADEMIC_STATUS_CONFIG[year.status as keyof typeof ACADEMIC_STATUS_CONFIG];
  const transitionBlockedByActive = nextStatus === 'ACTIVE' && activeYear && activeYear.id !== year.id;

  return (
    <div>
      <div className="space-y-8">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold text-slate-900">{year.label}</h1>
                  <StatusBadge status={year.status} />
                  {year.is_current && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Current
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 max-w-xl">
                  Manage the lifecycle, term structure, and operational settings for this academic period.
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                {nextStatus && (
                  <button
                    onClick={openModal}
                    disabled={isTransitionDisabled()}
                    className={cn(
                      "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 cursor-pointer",
                      "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm",
                      "disabled:opacity-50 disabled:cursor-not-allowed"
                    )}
                    title={transitionBlockedByActive ? `"${activeYear?.label}" is currently active.` : undefined}
                  >
                    {nextStatus === 'REGISTRATION' && 'Open Registration'}
                    {nextStatus === 'ACTIVE' && 'Activate Year'}
                    {nextStatus === 'FINALIZED' && 'Finalize Year'}
                    {nextStatus === 'ARCHIVED' && 'Archive Year'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100 bg-slate-50/50">
            <div className="px-6 py-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Total Terms</p>
              <p className="text-2xl font-bold text-slate-900">{terms.length}</p>
            </div>
            <div className="px-6 py-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Active Term</p>
              <p className="text-2xl font-bold text-emerald-600">
                {terms.filter(t => t.status === 'active').length}
              </p>
            </div>
            <div className="px-6 py-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Completion</p>
              <p className="text-2xl font-bold text-slate-900">
                {terms.length > 0 ? Math.round((terms.filter(t => t.status === 'closed').length / terms.length) * 100) : 0}%
              </p>
            </div>
            <div className="px-6 py-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Status</p>
              <div className="flex items-center gap-2 mt-1">
                <div className={`h-2 w-2 rounded-full ${statusMeta?.dot || 'bg-slate-300'}`} />
                <span className="text-sm font-medium text-slate-700">{statusMeta?.label || 'Unknown'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Term Pipeline</h2>
            <p className="text-xs text-slate-400 mt-0.5">Manage academic terms and their operational status</p>
          </div>

          {termsError && !loadingTerms ? (
            <div className="bg-white rounded-xl border border-red-200 shadow-sm p-8 text-center">
              <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700 mb-1">Failed to load terms</p>
              <p className="text-xs text-slate-500">Could not retrieve term data for {year.label}.</p>
            </div>
          ) : terms.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-8 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-50 mb-4">
                  <Calendar className="h-8 w-8 text-indigo-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Initialize Term Structure</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto mb-8">
                  No terms configured for {year.label}. Select a term structure to automatically generate the academic timeline.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto">
                  {[{ count: 2, label: 'Semesters', icon: '📖' }, { count: 3, label: 'Trimesters', icon: '📚' }, { count: 4, label: 'Quarters', icon: '📅' }].map((option) => (
                    <button
                      key={option.count}
                      onClick={() => bulkCreateMutation.mutate(option.count)}
                      disabled={bulkCreateMutation.isPending}
                      className="group border-2 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 rounded-xl p-6 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <span className="text-3xl mb-2 block">{option.icon}</span>
                      <span className="text-2xl font-bold text-slate-800 group-hover:text-indigo-700 block">{option.count}</span>
                      <span className="text-xs font-medium text-slate-500 group-hover:text-indigo-600">{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[...terms].sort((a, b) => a.term_number - b.term_number).map((term) => (
                <TermCard
                  key={term.id}
                  term={term}
                  onUpdate={(termId, status) => updateTermMutation.mutate({ termId, status: status as TermStatus })}
                  isPending={updateTermMutation.isPending && updateTermMutation.variables?.termId === term.id}
                  hasActiveTerm={hasActiveTerm}
                  isActivatingTerm={isActivatingTerm}
                />
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-100/50 rounded-lg p-4 border border-slate-200">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-500 space-y-1">
              <p className="font-medium text-slate-600">About Academic Years</p>
              <p>• <strong>Planning → Registration → Active → Finalized → Archived</strong> lifecycle</p>
              <p>• Only one year can be <strong>Active</strong> at a time</p>
            </div>
          </div>
        </div>
      </div>

      {modal.open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setModal(m => ({ ...m, open: false }))}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-50 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Confirm Status Transition</h3>
              </div>
              <p className="text-sm text-slate-600">
                Transition <strong className="text-slate-900">{year.label}</strong> to{' '}
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${ACADEMIC_STATUS_CONFIG[modal.targetStatus! as keyof typeof ACADEMIC_STATUS_CONFIG].classes}`}>
                  {ACADEMIC_STATUS_CONFIG[modal.targetStatus! as keyof typeof ACADEMIC_STATUS_CONFIG].label}
                </span>?
              </p>
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-600 block">Type <code className="px-1.5 py-0.5 bg-slate-100 rounded">{year.label}</code> to confirm</label>
                <input type="text" value={modal.confirmInput} onChange={(e) => setModal(m => ({ ...m, confirmInput: e.target.value }))} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" autoFocus />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setModal({ open: false, targetStatus: null, confirmInput: '' })} className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                <button disabled={modal.confirmInput !== year.label || transitionMutation.isPending} onClick={handleConfirm} className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {transitionMutation.isPending ? 'Processing...' : 'Confirm Transition'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
