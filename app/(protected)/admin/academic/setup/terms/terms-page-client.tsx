'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getTermsByAcademicYearAction,
  createTermAction,
  updateTermStatusAction,
} from '@/modules/academic/actions';
import { useAcademicSystem } from '@/modules/academic/hooks/use-academic-system';
import { YearContextSwitcher } from '@/modules/academic/components/year-context-switcher';
import { isBlocked, showWarning, isReadOnly } from '@/modules/academic/hooks/use-phase-permission';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { SmartGuidance } from '@/shared/components/layout/smart-guidance';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  Calendar,
  Loader2,
  Plus,
  X,
  ChevronRight,
  LayoutGrid,
  RefreshCw,
  Play,
  FileText,
  Lock,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import type { Term } from '@/infrastructure/supabase/database.types';

interface TermsPageClientProps {
  yearId: string | undefined;
  yearLabel: string;
}

function Clock({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

const STATUS_CONFIG: Record<Term['status'], { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  upcoming: { 
    label: 'Upcoming', 
    color: 'text-slate-600', 
    bg: 'bg-slate-100 border-slate-200',
    icon: <Clock className="h-4 w-4" />
  },
  active: { 
    label: 'Active', 
    color: 'text-emerald-600', 
    bg: 'bg-emerald-100 border-emerald-200',
    icon: <Play className="h-4 w-4" />
  },
  grading: { 
    label: 'Grading', 
    color: 'text-amber-600', 
    bg: 'bg-amber-100 border-amber-200',
    icon: <FileText className="h-4 w-4" />
  },
  closed: { 
    label: 'Closed', 
    color: 'text-red-600', 
    bg: 'bg-red-100 border-red-200',
    icon: <Lock className="h-4 w-4" />
  },
};

const TRANSITIONS: Record<Term['status'], Array<{ next: Term['status']; label: string; icon: React.ReactNode }>> = {
  upcoming: [{ next: 'active' as const, label: 'Activate', icon: <Play className="h-4 w-4" /> }],
  active: [{ next: 'grading' as const, label: 'Start Grading', icon: <FileText className="h-4 w-4" /> }],
  grading: [{ next: 'closed' as const, label: 'Close Term', icon: <Lock className="h-4 w-4" /> }],
  closed: [],
};

export default function TermsPageClient({ yearId, yearLabel }: TermsPageClientProps) {
  const { viewingYear } = useAcademicSystem();
  
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [termNumber, setTermNumber] = useState<1 | 2 | 3>(1);

const yearIdFromUrl = viewingYear?.id || yearId || null;
    
  // Subscribe to Zustand store for direct reactivity  
  const viewingYearIdFromStore = useLaunchCenterStore((s) => s.viewingYearId);
    
// Use whichever is available - store takes priority, fallback to URL
  const yearIdToUse = viewingYearIdFromStore || yearIdFromUrl;
  
  // Force refetch when year changes
  const [yearKey, setYearKey] = React.useState(0);
  React.useEffect(() => {
    if (yearIdToUse) {
      setYearKey(k => k + 1);
    }
  }, [yearIdToUse]);
  
  // Query with dynamic key - changes on year switch
  const { data: terms = [], isLoading: loadingTerms, refetch } = useQuery({
    queryKey: ['terms', yearIdToUse, yearKey],
    queryFn: async () => {
      const result = await getTermsByAcademicYearAction(yearIdToUse!);
      return result.success ? result.data || [] : [];
    },
    enabled: !!yearIdToUse,
  });
   
  // Safe array check
  const safeTerms = Array.isArray(terms) ? terms : [];

  const nextTermNumber = useMemo(() => {
    if (!safeTerms || safeTerms.length === 0) return 1;
    const maxTerm = Math.max(...safeTerms.map((t: any) => t.term_number || 0));
    return Math.min((maxTerm || 0) + 1, 3) as 1 | 2 | 3;
  }, [safeTerms]);

  const createMutation = useMutation({
    mutationFn: createTermAction,
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Term created');
        setShowCreateModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(yearIdToUse || '') });
      } else {
        toast.error(result.error?.message || 'Failed to create term');
      }
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ termId, status }: { termId: string; status: Term['status'] }) =>
      updateTermStatusAction({ year_id: termId, status }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Status updated');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(yearIdToUse || '') });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
  });

  // Phase-based permissions - single source of truth from config
  const phase = viewingYear?.status as 'PLANNING' | 'REGISTRATION' | 'ACTIVE' | 'FINALIZED' | 'ARCHIVED';
  const canCreateTerm = !isBlocked(phase, 'terms', 'create');
  const showCreateWarning = showWarning(phase, 'terms', 'create');
  const isTermReadOnly = isReadOnly(phase, 'terms');

  const activeTerms = safeTerms.filter((t: any) => t.status === 'active').length;
  const gradingTerms = safeTerms.filter((t: any) => t.status === 'grading').length;

  // Already hydrated - no loading state shown
  const currentYearLabel = viewingYear?.label || yearLabel;

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <LayoutGrid className="h-4 w-4" />
            <span>Academic</span>
            <ChevronRight className="h-3 w-3" />
            <Link href="/admin/academic/setup" className="hover:text-slate-700">Setup</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-semibold">Terms</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <YearContextSwitcher />
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: queryKeys.academic.years });
              refetch();
            }} 
            disabled={loadingTerms} 
            className="h-8 text-xs"
          >
            <RefreshCw className={`mr-2 h-3 w-3 ${loadingTerms ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="px-6 pt-6">
        <SmartGuidance />
      </div>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border rounded-md shadow-sm">
            <div className="px-4 py-3 border-b bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Current Context</h2>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Academic Year</label>
                <span className="text-xs text-slate-400 uppercase tracking-wider">
                  {viewingYear?.status ?? 'N/A'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm font-bold text-slate-800">
                  {currentYearLabel || 'No Year Selected'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Use the header dropdown to change year
                </p>
              </div>

              {safeTerms.length > 0 && (
                <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                  <p className="text-xs font-semibold text-slate-600 uppercase">Year Status</p>
                  <div className="flex items-center gap-2 text-xs">
                    {activeTerms > 0 && (
                      <span className="text-emerald-600 font-medium">{activeTerms} active term</span>
                    )}
                    {gradingTerms > 0 && (
                      <span className="text-amber-600 font-medium">{gradingTerms} grading term</span>
                    )}
                    {activeTerms === 0 && gradingTerms === 0 && (
                      <span className="text-slate-500">No active terms</span>
                    )}
                  </div>
                </div>
              )}

              <Button
                onClick={() => {
                  setTermNumber(nextTermNumber);
                  setShowCreateModal(true);
                }}
                disabled={!yearIdToUse || nextTermNumber > 3 || !canCreateTerm}
                className={cn(
                  "w-full gap-2 py-5 shadow-sm transition-all",
                  showCreateWarning 
                    ? "bg-amber-500 hover:bg-amber-600 shadow-amber-100" 
                    : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100"
                )}
              >
                {showCreateWarning ? <AlertTriangle className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {showCreateWarning ? `Bypass_Wait: Add Term ${nextTermNumber}` : `Add Term ${nextTermNumber}`}
              </Button>
              {showCreateWarning && (
                <p className="text-[10px] text-amber-600 font-bold uppercase tracking-tight text-center mt-2 px-2 leading-tight">
                  Institutional Protocol: Terms typically initialized in PLANNING phase. Proceed with caution.
                </p>
              )}
            </div>
          </div>

          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Term Lifecycle</h3>
            <div className="space-y-3">
              {(['upcoming', 'active', 'grading', 'closed'] as Term['status'][]).map((status, idx) => {
                const config = STATUS_CONFIG[status];
                const transitions = TRANSITIONS[status];
                return (
                  <div key={status} className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${config.bg}`}>
                      <span className={`${config.color} text-[10px] font-bold`}>{idx + 1}</span>
                    </div>
                    <span className={`text-sm ${config.color} font-medium`}>{config.label}</span>
                    {transitions.length > 0 && (
                      <ArrowRight className="h-3 w-3 text-slate-300 ml-auto" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 border rounded-md bg-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Institutional Rules</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Only one Academic Term can be <span className="font-semibold text-emerald-600">Active</span>.
              </li>
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Only one Academic Term can be in <span className="font-semibold text-amber-600">Grading</span>.
              </li>
              <li className="flex gap-2">
                <div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                Closed terms are archived and immutable.
              </li>
            </ul>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8 bg-white border rounded-md shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">
              Registry for {currentYearLabel || 'No Year Selected'}
            </h2>
          </div>

          {!yearIdToUse ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 px-8 text-center">
              <Calendar className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-sm text-slate-400 font-medium uppercase tracking-widest">Context Required</p>
              <p className="text-xs text-slate-400 mt-1">Please select an academic year to manage internal terms</p>
            </div>
          ) : safeTerms.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 px-8 text-center">
              <Calendar className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-sm text-slate-400 font-medium">Registry Unitialized</p>
              <p className="text-xs text-slate-400 mt-1">No terms have been registered for {currentYearLabel || 'this year'}</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Workflow State</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Term Identity</th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Registry Lock</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeTerms.map((term: any) => {
                    const config = STATUS_CONFIG[term.status] ?? STATUS_CONFIG.upcoming;
                    const transitions = TRANSITIONS[term.status] ?? [];
                    return (
                      <tr key={term.id} className="hover:bg-slate-50/20 transition-colors">
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold border ${config.bg} ${config.color} uppercase`}>
                            {config.icon}
                            {config.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-800 text-sm italic">Academic Term {term.term_number ?? '?'}</span>
                        </td>
                        <td className="px-6 py-4">
                          {term.is_locked ? (
                            <Lock className="h-4 w-4 text-red-500" />
                          ) : (
                            <span className="text-slate-200 h-1 w-4 bg-slate-100 rounded-full block" />
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {transitions.map((transition) => {
                              const isBlocked = 
                                (transition.next === 'active' && activeTerms > 0) ||
                                (transition.next === 'grading' && gradingTerms > 0);
                              
                              return (
                                <Button
                                  key={transition.next}
                                  size="sm"
                                  variant="outline"
                                  onClick={() => statusMutation.mutate({ termId: term.id, status: transition.next })}
                                  disabled={statusMutation.isPending || isBlocked}
                                  className={`h-8 text-xs gap-2 px-3 transition-all ${isBlocked ? 'opacity-30 border-dashed' : ''}`}
                                >
                                  {statusMutation.isPending && statusMutation.variables?.termId === term.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    transition.icon
                                  )}
                                  {transition.label}
                                </Button>
                              );
                            })}
                            {!transitions.length && term.status === 'closed' && (
                              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic">Lifecycle Finished</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showCreateModal} onClose={() => !createMutation.isPending && setShowCreateModal(false)} title="" className="max-w-md p-0 overflow-hidden rounded-xl border-none shadow-2xl">
        <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between text-white">
          <h3 className="font-bold text-sm uppercase tracking-widest flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Registry Intake
          </h3>
          <button onClick={() => setShowCreateModal(false)} className="p-1 rounded-full hover:bg-white/10 cursor-pointer transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <div className="p-6 space-y-6 bg-white">
          <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 border">
            <div className="h-12 w-12 rounded-full border-4 border-indigo-100 flex items-center justify-center bg-white shadow-sm">
              <span className="text-xl font-black text-indigo-600">{termNumber ?? '?'}</span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Proposed Sequence</p>
              <p className="text-sm font-bold text-slate-700">Term {termNumber ?? '?'} Assignment</p>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Initializing <strong>Term {termNumber ?? '?'}</strong> for registry context <span className="font-bold text-slate-700 underline decoration-indigo-200 underline-offset-4">{currentYearLabel || 'this year'}</span>. This operation sets the initial workflow state to <span className="font-semibold text-slate-600 italic">"Upcoming"</span>.
          </p>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} disabled={createMutation.isPending} className="flex-1 h-11 border-slate-200 text-slate-600">Abandon</Button>
            <Button 
              onClick={() => createMutation.mutate({
                academic_year_id: yearIdToUse!,
                term_number: termNumber,
              })} 
              disabled={createMutation.isPending} 
              className="flex-1 h-11 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-100 font-bold"
            >
              {createMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Initializing...</> : 'Confirm Intake'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}