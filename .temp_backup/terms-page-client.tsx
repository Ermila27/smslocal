'use client';

import React, { useState, useMemo } from 'react';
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
import { resolveAccess } from '@/lib/access-resolver';
import { useLaunchCenterStore } from '@/modules/launch-center/store/launch-center.store';
import { SmartGuidance } from '@/shared/components/layout/SmartGuidance';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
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
  const { viewingYear, system } = useAcademicSystem();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [termNumber, setTermNumber] = useState<1 | 2 | 3>(1);

  // Use viewingYear.id for queries
  const yearIdToUse = viewingYear?.id || yearId || null;

  // Phase-based permissions from evaluateSystem
  const phase = system?.phase ?? 'PLANNING';
  const canCreateTerm = system ? resolveAccess(system.permissions['terms'], 'create') !== 'BLOCK' : false;
  const showCreateWarning = system ? resolveAccess(system.permissions['terms'], 'create') === 'WARN' : false;
  const isTermReadOnly = system ? resolveAccess(system.permissions['terms'], 'update') === 'BLOCK' : false;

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
      updateTermStatusAction({ termId, status }),
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.message || 'Status updated');
        queryClient.invalidateQueries({ queryKey: queryKeys.academic.terms(yearIdToUse || '') });
      } else {
        toast.error(result.error?.message || 'Failed to update status');
      }
    },
  });

  const activeTerms = safeTerms.filter((t: any) => t.status === 'active').length;
  const gradingTerms = safeTerms.filter((t: any) => t.status === 'grading').length;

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
            onClick={() => refetch()}
            disabled={loadingTerms}
            className="text-xs font-bold uppercase tracking-widest"
          >
            {loadingTerms ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Terms & Semesters</h1>
              <p className="text-sm text-slate-500 mt-1 font-medium">
                Define academic terms for {viewingYear?.label || yearLabel || 'current year'}
              </p>
            </div>

            <Button
              onClick={() => setShowCreateModal(true)}
              disabled={!canCreateTerm || createMutation.isPending}
              className={cn(
                "gap-2 text-xs font-bold uppercase tracking-widest",
                showCreateWarning && "border-amber-300 text-amber-700 hover:bg-amber-50"
              )}
            >
              {createMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
              Create Term
            </Button>
          </div>

          {showCreateWarning && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 font-medium">
                Warning: Creating terms in the current phase may have limitations. Review your academic setup before proceeding.
              </p>
            </div>
          )}

          <SmartGuidance />

          {/* Term List */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
            {loadingTerms ? (
              <div className="p-8 text-center text-slate-500 text-sm">Loading terms...</div>
            ) : safeTerms.length === 0 ? (
              <div className="p-8 text-center">
                <Clock className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-base font-semibold text-slate-900">No Terms Defined</h3>
                <p className="text-sm text-slate-500 mt-2 font-medium">
                  Create your first term to begin the academic cycle.
                </p>
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Term</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {safeTerms.map((term: any) => {
                    const config = STATUS_CONFIG[term.status] || STATUS_CONFIG.upcoming;
                    const transitions = TRANSITIONS[term.status] || [];

                    return (
                      <tr key={term.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={cn("h-8 w-8 rounded flex items-center justify-center border", config.bg)}>
                              {config.icon}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">Term {term.term_number}</p>
                              <p className="text-xs text-slate-500 font-medium">ID: {term.id.slice(0, 8)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn("text-xs font-bold px-2 py-1 rounded border", config.bg, config.color)}>
                            {config.label}
                          </span>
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
                                  className={cn(`h-8 text-xs gap-2 px-3 transition-all`, isBlocked ? 'opacity-30 border-dashed' : '')}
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
            )}
          </div>
        </div>
      </div>

      {/* Create Term Modal */}
      <Dialog
        open={showCreateModal}
        onClose={() => !createMutation.isPending && setShowCreateModal(false)}
        title="Create New Term"
        className="max-w-[400px]"
      >
        <div className="space-y-6 pt-2">
          <div className="p-4 rounded border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex justify-between items-center text-[11px] font-bold uppercase tracking-widest text-slate-400">
              <span>Year</span>
              <span className="text-slate-900 font-mono">{viewingYear?.label || yearLabel}</span>
            </div>
            <div className="h-px bg-slate-200" />
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed italic">
              Term will be created for the currently selected academic year.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Term Number</label>
            <div className="flex gap-2">
              {[1, 2, 3].map((num) => (
                <button
                  key={num}
                  onClick={() => setTermNumber(num as 1 | 2 | 3)}
                  className={cn(
                    "flex-1 py-2 rounded border text-sm font-bold transition-all",
                    termNumber === num
                      ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  )}
                >
                  Term {num}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={() => setShowCreateModal(false)}
              disabled={createMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest text-slate-400"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (yearIdToUse) {
                  createMutation.mutate({ academic_year_id: yearIdToUse, term_number: termNumber });
                }
              }}
              disabled={!yearIdToUse || createMutation.isPending}
              className="flex-1 h-11 text-[11px] font-bold uppercase tracking-widest"
            >
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Term'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
