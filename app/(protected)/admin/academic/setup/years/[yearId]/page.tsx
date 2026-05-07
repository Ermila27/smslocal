'use client';

import React, { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getAcademicSetupStatusAction,
  getTermsByAcademicYearAction,
  bulkCreateTermsAction,
  updateTermStatusAction,
  transitionAcademicYearStatusAction,
} from '@/modules/academic/actions';
import type { AcademicYear, Term, AcademicYearStatus } from '@/modules/academic/types/academic.types';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
import { Input } from '@/shared/components/ui/input';
import {
  Calendar, Loader2, ArrowLeft, ArrowRight, LayoutGrid,
  Clock, Play, FileText, Lock, ChevronRight, RotateCw,
  AlertCircle, CheckCircle2, TrendingUp, Briefcase,
  Users, BookOpen, Settings, Info, Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_META: Record<AcademicYearStatus, { label: string; color: string; bg: string; dot: string }> = {
  PLANNING:     { label: 'Planning',     color: '#475569', bg: '#f1f5f9', dot: '#94a3b8' },
  REGISTRATION: { label: 'Registration', color: '#2563eb', bg: '#eff6ff', dot: '#3b82f6' },
  ACTIVE:       { label: 'Active',       color: '#166534', bg: '#f0fdf4', dot: '#22c55e' },
  FINALIZED:    { label: 'Finalized',    color: '#92400e', bg: '#fffbeb', dot: '#f59e0b' },
  ARCHIVED:     { label: 'Archived',     color: '#64748b', bg: '#f8fafc', dot: '#cbd5e1' },
};

const NEXT_STATUS: Record<AcademicYearStatus, AcademicYearStatus | null> = {
  PLANNING: 'REGISTRATION', REGISTRATION: 'ACTIVE',
  ACTIVE: 'FINALIZED', FINALIZED: 'ARCHIVED', ARCHIVED: null,
};

const TRANSITION_ACTION_LABEL: Partial<Record<AcademicYearStatus, string>> = {
  REGISTRATION: 'Open Registration',
  ACTIVE:       'Activate Year',
  FINALIZED:    'Finalize Year',
  ARCHIVED:     'Archive Year',
};

const TERM_STATUS_CONFIG: Record<Term['status'], { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  upcoming: { label: 'Upcoming', color: 'text-slate-600', bg: 'bg-slate-50', icon: <Clock className="h-3.5 w-3.5" /> },
  active:   { label: 'Active',   color: 'text-emerald-600', bg: 'bg-emerald-50', icon: <Play className="h-3.5 w-3.5" /> },
  grading:  { label: 'Grading',  color: 'text-amber-600', bg: 'bg-amber-50', icon: <FileText className="h-3.5 w-3.5" /> },
  closed:   { label: 'Closed',   color: 'text-slate-500', bg: 'bg-slate-100', icon: <Lock className="h-3.5 w-3.5" /> },
};

const TERM_TRANSITIONS: Record<Term['status'], Array<{ next: Term['status']; label: string; icon: React.ReactNode }>> = {
  upcoming: [{ next: 'active', label: 'Activate', icon: <Play className="h-3 w-3" /> }],
  active:   [{ next: 'grading', label: 'Start Grading', icon: <FileText className="h-3 w-3" /> }],
  grading:  [{ next: 'closed', label: 'Close Term', icon: <Lock className="h-3 w-3" /> }],
  closed:   [],
};

// Helper Components
function StatusBadge({ status, size = 'md' }: { status: AcademicYearStatus; size?: 'sm' | 'md' }) {
  const m = STATUS_META[status];
  const padding = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';
  const dotSize = size === 'sm' ? 'h-1 w-1' : 'h-1.5 w-1.5';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium border ${padding}`} style={{ backgroundColor: m.bg, color: m.color, borderColor: `${m.color}20` }}>
      <span className={`${dotSize} rounded-full`} style={{ backgroundColor: m.dot }} />
      {m.label}
    </span>
  );
}

function TermCard({ term, terms, onUpdate, isPending }: { 
  term: Term; 
  terms: Term[];
  onUpdate: (termId: string, status: Term['status']) => void;
  isPending: boolean;
}) {
  const config = TERM_STATUS_CONFIG[term.status];
  const transitions = TERM_TRANSITIONS[term.status];
  
  const isActivateDisabled = transitions.some(t => t.next === 'active') && 
                             terms.some(t => t.status === 'active' );

  return (
    <div className="group relative bg-white border border-slate-200 rounded-lg hover:shadow-md transition-shadow duration-200">
      {/* Status indicator bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-lg ${config.bg} ${term.status === 'active' ? 'bg-emerald-500' : term.status === 'grading' ? 'bg-amber-500' : term.status === 'closed' ? 'bg-slate-400' : 'bg-slate-300'}`} />
      
      <div className="p-4 pt-5 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Term {term.term_number}</h4>
            <div className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${config.bg} ${config.color}`}>
              {config.icon}
              <span>{config.label}</span>
            </div>
          </div>
          {term.status === 'active' && (
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          )}
        </div>

        {/* Action Buttons */}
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
                title={isActivateDisabled ? 'Another term is currently active' : undefined}
              >
                {isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  transition.icon
                )}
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

export default function YearDetailsPage() {
  const params = useParams();
  const yearId = params.yearId as string;
  const router = useRouter();
  const queryClient = useQueryClient();

  const [modal, setModal] = useState({ open: false, targetStatus: null as AcademicYearStatus | null, confirmInput: '' });
  const [isConfirming, startConfirm] = useTransition();

  // Fetch Year Data
  const { data: setupData, isLoading: loadingYear } = useQuery({
    queryKey: queryKeys.academic.setup(yearId),
    queryFn: async () => {
      const res = await getAcademicSetupStatusAction(yearId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load year');
      return res.data;
    },
  });

  const year = setupData?.workingYear;
  const activeYear = setupData?.system.allYears.find(y => y.status === 'ACTIVE');

  // Fetch Terms Data
  const { data: terms = [], isLoading: loadingTerms } = useQuery({
    queryKey: queryKeys.academic.terms(yearId),
    queryFn: async () => {
      const res = await getTermsByAcademicYearAction(yearId);
      if (!res.success) throw new Error(res.error?.message || 'Failed to load terms');
      return res.data as Term[];
    },
  });

  // Mutations
  const bulkCreateMutation = useMutation({
    mutationFn: (count: number) => bulkCreateTermsAction({ yearId, count }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message);
        queryClient.invalidateQueries({ queryKey: ['academic'] });
      } else {
        toast.error(result.error?.message || 'Failed to create terms');
      }
    },
  });

  const updateTermMutation = useMutation({
    mutationFn: ({ termId, status }: { termId: string; status: Term['status'] }) =>
      updateTermStatusAction({ term_id: termId, status }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success('Term status updated');
        queryClient.invalidateQueries({ queryKey: ['academic'] });
      } else {
        toast.error(result.error?.message || 'Failed to update term');
      }
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ yearId, newStatus }: { yearId: string; newStatus: AcademicYearStatus }) =>
      transitionAcademicYearStatusAction({ year_id: yearId, new_status: newStatus }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Academic year transitioned successfully`);
        setModal({ open: false, targetStatus: null, confirmInput: '' });
        queryClient.invalidateQueries({ queryKey: ['academic'] });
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

  if (loadingYear) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
      </div>
    );
  }

  if (!year) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p className="text-slate-500">Academic year not found</p>
        <Link href="/admin/academic/setup/years" className="text-indigo-600 hover:text-indigo-700 text-sm">
          ← Back to Years
        </Link>
      </div>
    );
  }

  const nextStatus = NEXT_STATUS[year.status];
  const statusMeta = STATUS_META[year.status];
  const transitionBlockedByActive = nextStatus === 'ACTIVE' && activeYear && activeYear.id !== year.id;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/academic/setup/years"
              className="p-1.5 rounded-md hover:bg-slate-100 transition-colors text-slate-500 hover:text-slate-700"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <nav className="flex items-center gap-2 text-sm text-slate-500">
              <LayoutGrid className="h-4 w-4" />
              <span>Registry</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-slate-900 font-medium">{year.label}</span>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Year Overview Card */}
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
                    title={transitionBlockedByActive ? `"${activeYear?.label}" is currently active. Only one year can be active at a time.` : undefined}
                  >
                    {nextStatus === 'REGISTRATION' && 'Open Registration'}
                    {nextStatus === 'ACTIVE' && 'Activate Year'}
                    {nextStatus === 'FINALIZED' && 'Finalize Year'}
                    {nextStatus === 'ARCHIVED' && 'Archive Year'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {transitionBlockedByActive && nextStatus === 'ACTIVE' && (
                  <p className="text-xs text-amber-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {activeYear?.label} is currently active
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats */}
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
                <div className={`h-2 w-2 rounded-full ${statusMeta.dot.replace('#', 'bg-')}`} />
                <span className="text-sm font-medium text-slate-700">{statusMeta.label}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Term Management Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Term Pipeline</h2>
              <p className="text-xs text-slate-400 mt-0.5">Manage academic terms and their operational status</p>
            </div>
          </div>

          {loadingTerms ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
            </div>
          ) : terms.length === 0 ? (
            /* Initialization Panel */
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
                  {[
                    { count: 2, label: 'Semesters', icon: '📖' },
                    { count: 3, label: 'Trimesters', icon: '📚' },
                    { count: 4, label: 'Quarters', icon: '📅' }
                  ].map((option) => (
                    <button
                      key={option.count}
                      onClick={() => bulkCreateMutation.mutate(option.count)}
                      disabled={bulkCreateMutation.isPending}
                      className="group border-2 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 rounded-xl p-6 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
            /* Term Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[...terms].sort((a, b) => a.term_number - b.term_number).map((term) => (
                <TermCard
                  key={term.id}
                  term={term}
                  terms={terms}
                  onUpdate={(termId, status) => updateTermMutation.mutate({ termId, status })}
                  isPending={updateTermMutation.isPending && updateTermMutation.variables?.termId === term.id}
                />
              ))}
            </div>
          )}
        </div>

        {/* Info Panel */}
        <div className="bg-slate-100/50 rounded-lg p-4 border border-slate-200">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-500 space-y-1">
              <p className="font-medium text-slate-600">About Academic Years</p>
              <p>• <strong>Planning → Registration → Active → Finalized → Archived</strong> is the standard lifecycle</p>
              <p>• Only one year can be <strong>Active</strong> at a time (operational year)</p>
              <p>• Terms must be created before students can be enrolled</p>
            </div>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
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
                You are about to transition <strong className="text-slate-900">{year.label}</strong> from{' '}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-slate-100">
                  {STATUS_META[year.status].label}
                </span>{' '}
                to{' '}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ backgroundColor: STATUS_META[modal.targetStatus!].bg, color: STATUS_META[modal.targetStatus!].color }}>
                  {STATUS_META[modal.targetStatus!].label}
                </span>.
              </p>
              
              {modal.targetStatus !== 'ACTIVE' && (
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-600 block">
                    Type <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">{year.label}</code> to confirm
                  </label>
                  <input
                    type="text"
                    value={modal.confirmInput}
                    onChange={(e) => setModal(m => ({ ...m, confirmInput: e.target.value }))}
                    placeholder={year.label}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    autoFocus
                  />
                </div>
              )}
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setModal({ open: false, targetStatus: null, confirmInput: '' })}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  disabled={(modal.targetStatus !== 'ACTIVE' && modal.confirmInput !== year.label) || transitionMutation.isPending}
                  onClick={handleConfirm}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {transitionMutation.isPending && <Loader2 className="h-4 w-4 animate-spin inline mr-2" />}
                  Confirm Transition
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}