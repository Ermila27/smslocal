// app/(protected)/admin/academic/setup/terms/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  getAllAcademicYearsAction,
  getTermsByAcademicYearAction,
  createTermAction,
  updateTermStatusAction,
} from '@/modules/academic/actions/academic.actions';
import type { AcademicYear, Term } from '@/modules/academic/types/academic.types';
import { Button } from '@/shared/components/ui/button';
import { Dialog } from '@/shared/components/ui/dialog';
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
} from 'lucide-react';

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

function Clock({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export default function TermsPage() {
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [loadingYears, setLoadingYears] = useState(true);
  const [loadingTerms, setLoadingTerms] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedYear, setSelectedYear] = useState<AcademicYear | null>(null);
  const [termNumber, setTermNumber] = useState<1 | 2 | 3>(1);
  const [creating, setCreating] = useState(false);

  const loadAcademicYears = useCallback(async () => {
    setLoadingYears(true);
    try {
      const result = await getAllAcademicYearsAction();
      if (result.success && result.data) {
        const years = result.data as AcademicYear[];
        setAcademicYears(years);
        if (years.length > 0) {
          const current = years.find((y) => y.is_current === true);
          setSelectedYear(current || years[0]);
        }
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load academic years');
      }
    } catch {
      toast.error('Failed to load academic years');
    }
    setLoadingYears(false);
  }, []);

  const loadTerms = useCallback(async (yearId: string) => {
    setLoadingTerms(true);
    try {
      const result = await getTermsByAcademicYearAction(yearId);
      if (result.success && result.data) {
        const terms = result.data as Term[];
        setTerms(terms);
        const nextTerm = Math.min(terms.length + 1, 3) as 1 | 2 | 3;
        setTermNumber(nextTerm);
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to load terms');
      }
    } catch {
      toast.error('Failed to load terms');
    }
    setLoadingTerms(false);
  }, []);

  useEffect(() => { 
    loadAcademicYears(); 
  }, [loadAcademicYears]);

  useEffect(() => {
    if (selectedYear) {
      loadTerms(selectedYear.id);
    } else {
      setTerms([]);
    }
  }, [selectedYear, loadTerms]);

  const handleStatusChange = async (term: Term, newStatus: Term['status']) => {
    setSubmitting(term.id);
    
    try {
      const result = await updateTermStatusAction({
        term_id: term.id,
        status: newStatus,
      });

      if (result.success) {
        toast.success(result.message || `Term status changed to '${newStatus}'`);
        if (selectedYear) {
          loadTerms(selectedYear.id);
        }
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to update term status');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      toast.error(errorMessage);
    }
    
    setSubmitting(null);
  };

  const handleCreate = async () => {
    if (!selectedYear) return;

    setCreating(true);
    try {
      const result = await createTermAction({
        academic_year_id: selectedYear.id,
        term_number: termNumber,
      });

      if (result.success) {
        toast.success(result.message || 'Term created');
        setShowCreateModal(false);
        loadTerms(selectedYear.id);
      } else {
        const errorMsg = typeof result.error === 'string' ? result.error : result.error?.message;
        toast.error(errorMsg || 'Failed to create term');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      toast.error(errorMessage);
    }
    setCreating(false);
  };

  const handleYearChange = (yearId: string) => {
    const year = academicYears.find(y => y.id === yearId);
    setSelectedYear(year || null);
  };

  const activeTerms = terms.filter(t => t.status === 'active').length;
  const gradingTerms = terms.filter(t => t.status === 'grading').length;

  return (
    <div className="flex flex-col h-full bg-slate-50 min-h-screen font-sans text-slate-900">
      {/* Top Bar */}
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
          <Button variant="outline" size="sm" onClick={loadAcademicYears} disabled={loadingYears} className="h-8 text-xs">
            <RefreshCw className={`mr-2 h-3 w-3 ${loadingYears || loadingTerms ? 'animate-spin' : ''}`} />
            Sync
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6">
        {/* Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border rounded-md shadow-sm">
            <div className="px-4 py-3 border-b bg-slate-50/50">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Quick Actions</h2>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Academic Year</label>
                {loadingYears ? (
                  <div className="h-10 bg-slate-100 rounded animate-pulse" />
                ) : (
                  <select
                    value={selectedYear?.id || ''}
                    onChange={(e) => handleYearChange(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg bg-white text-sm"
                  >
                    <option value="">Select Year</option>
                    {academicYears.map(year => (
                      <option key={year.id} value={year.id}>
                        {year.label} {year.is_current ? '(Current)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              
              {/* Status Summary */}
              {terms.length > 0 && (
                <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                  <p className="text-xs font-semibold text-slate-600 uppercase">Year Status</p>
                  <div className="flex items-center gap-2 text-xs">
                    {activeTerms > 0 && (
                      <span className="text-emerald-600">{activeTerms} active</span>
                    )}
                    {gradingTerms > 0 && (
                      <span className="text-amber-600">{gradingTerms} grading</span>
                    )}
                    {activeTerms === 0 && gradingTerms === 0 && (
                      <span className="text-slate-500">No active terms</span>
                    )}
                  </div>
                </div>
              )}

              <Button
                onClick={() => setShowCreateModal(true)}
                disabled={!selectedYear || termNumber > 3}
                className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Term {termNumber}
              </Button>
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
                      <span className={`${config.color} text-xs font-bold`}>{idx + 1}</span>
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
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Rules</h3>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed">
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Only one Active term per year.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Only one Grading term per year.</li>
              <li className="flex gap-2"><div className="h-1 w-1 rounded-full bg-slate-300 mt-1.5 shrink-0" /> Closed terms cannot be modified.</li>
            </ul>
          </div>
        </div>

        {/* Main Content */}
        <div className="col-span-12 lg:col-span-8 bg-white border rounded-md shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">
              Terms for {selectedYear?.label || 'No Year Selected'}
            </h2>
          </div>

          {!selectedYear ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20">
              <Calendar className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-sm text-slate-400 font-medium">Select an academic year</p>
              <p className="text-xs text-slate-400 mt-1">Choose a year from the dropdown to see terms</p>
            </div>
          ) : loadingTerms ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-100 rounded animate-pulse" />)}
            </div>
          ) : terms.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20">
              <Calendar className="h-12 w-12 text-slate-200 mb-3" />
              <p className="text-sm text-slate-400 font-medium">No terms configured</p>
              <p className="text-xs text-slate-400 mt-1">Click &quot;Add Term&quot; to create one</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Term</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider">Locked</th>
                    <th className="px-6 py-3 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {terms.map((term) => {
                    const config = STATUS_CONFIG[term.status];
                    const transitions = TRANSITIONS[term.status];
                    return (
                      <tr key={term.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border ${config.bg} ${config.color}`}>
                            {config.icon}
                            {config.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold text-slate-800">Term {term.term_number}</span>
                        </td>
                        <td className="px-6 py-4">
                          {term.is_locked ? (
                            <Lock className="h-4 w-4 text-red-500" />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {transitions.map((transition) => (
                              <Button
                                key={transition.next}
                                size="sm"
                                variant="outline"
                                onClick={() => handleStatusChange(term, transition.next)}
                                disabled={submitting === term.id}
                                className="h-8 text-xs gap-1"
                              >
                                {submitting === term.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  transition.icon
                                )}
                                {transition.label}
                              </Button>
                            ))}
                            {!transitions.length && term.status !== 'closed' && (
                              <span className="text-xs text-slate-400">No actions available</span>
                            )}
                            {term.status === 'closed' && (
                              <span className="text-xs text-slate-400 italic">Term completed</span>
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

      {/* Create Modal */}
      <Dialog open={showCreateModal} onClose={() => setShowCreateModal(false)} title="" className="max-w-md">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5 text-indigo-600" />
              Add Term
            </h3>
            <button onClick={() => setShowCreateModal(false)} className="p-1 rounded hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="text-sm text-slate-500">
            Creating <strong>Term {termNumber}</strong> for <span className="font-semibold text-slate-700">{selectedYear?.label}</span>
          </p>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Term Number</label>
              <select
                value={termNumber}
                onChange={(e) => setTermNumber(parseInt(e.target.value) as 1 | 2 | 3)}
                className="mt-1 w-full px-3 py-2 border rounded-lg bg-white"
              >
                <option value={1}>Term 1</option>
                <option value={2}>Term 2</option>
                <option value={3}>Term 3</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCreateModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleCreate} disabled={creating} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
              {creating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating...</> : 'Create Term'}
            </Button>
          </div>
        </div>
      </Dialog>

    </div>
  );
}
