'use client';

import { useState, useCallback } from 'react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { ConfirmModal } from '@/shared/components/ui/modal';
import { finalizeTermResultsAction } from '@/modules/grading/actions/finalize-results.action';
import { handleError } from '@/core/errors';
import type { TermReviewOverview } from '@/modules/grading/types/grading-review.types';
import type { AppErrorResult } from '@/core/errors';
import {
  CheckCircle, XCircle, Trophy, ExternalLink, Layers,
} from 'lucide-react';

interface TermsViewProps {
  terms: TermReviewOverview[];
  error: AppErrorResult | null;
  gradeName: string;
  sectionLabel: string;
  selectedYearLabel: string;
  gradeId: string;
  sectionId: string;
  yearId: string;
}

const STATUS_STYLES: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  upcoming: { label: 'Upcoming', color: 'text-slate-500', bg: 'bg-slate-100', dot: 'bg-slate-400' },
  active: { label: 'Active', color: 'text-blue-600', bg: 'bg-blue-50', dot: 'bg-blue-500' },
  grading: { label: 'Grading', color: 'text-amber-600', bg: 'bg-amber-50', dot: 'bg-amber-500' },
  closed: { label: 'Closed', color: 'text-slate-600', bg: 'bg-slate-100', dot: 'bg-slate-500' },
};

export function TermsView({
  terms: initialTerms,
  error: initialError,
  gradeName,
  sectionLabel,
  selectedYearLabel,
  gradeId,
  sectionId,
  yearId,
}: TermsViewProps) {
  const [terms, setTerms] = useState(initialTerms);
  const [err] = useState(initialError);
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const [finalizeSuccess, setFinalizeSuccess] = useState<string | null>(null);

  const selectedTerm = selectedTermId ? terms.find((t) => t.id === selectedTermId) ?? null : null;

  const handleFinalizeClick = (termId: string) => {
    setSelectedTermId(termId);
    setFinalizeError(null);
    setFinalizeSuccess(null);
    setShowConfirm(true);
  };

  const handleFinalize = useCallback(async () => {
    if (!selectedTermId) return;
    setShowConfirm(false);
    setFinalizing(true);
    setFinalizeError(null);
    setFinalizeSuccess(null);
    try {
      const res = await finalizeTermResultsAction(sectionId, selectedTermId);
      if (res.success) {
        setTerms((prev) => prev.map((t) =>
          t.id === selectedTermId ? { ...t, hasResults: true } : t,
        ));
        setFinalizeSuccess(`"${selectedTerm?.label ?? ''}" finalized successfully.`);
      } else {
        setFinalizeError(res.error?.message ?? 'Finalization failed');
      }
    } catch (error) {
      setFinalizeError(handleError(error).message);
    } finally {
      setFinalizing(false);
    }
  }, [sectionId, selectedTermId, selectedTerm]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Term Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            {gradeName} — Section {sectionLabel}
            <span className="mx-2">·</span>
            {selectedYearLabel}
          </p>
        </div>
      </div>

      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-red-500" />
            <span className="text-sm text-red-700">{err.message}</span>
          </div>
        </div>
      )}

      {finalizeSuccess && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <CheckCircle className="h-4 w-4 text-emerald-600" />
          <span className="text-sm font-medium text-emerald-700">{finalizeSuccess}</span>
        </div>
      )}

      {finalizeError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <XCircle className="h-4 w-4 text-red-500" />
          <span className="text-sm text-red-700">{finalizeError}</span>
        </div>
      )}

      {terms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <Layers className="h-8 w-8 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No terms defined for this academic year.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {terms.map((term) => {
            const style = STATUS_STYLES[term.status] ?? STATUS_STYLES.upcoming;
            const isFinalized = term.hasResults;

            let action: React.ReactNode = null;

            if (term.status === 'closed') {
              if (isFinalized) {
                action = (
                  <a
                    href={`/admin/operations/grades/${gradeId}/sections/${sectionId}/results/${term.id}?year=${yearId}`}
                  >
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                      <ExternalLink className="h-3.5 w-3.5" />
                      View Results
                    </Button>
                  </a>
                );
              } else {
                action = (
                  <Button
                    variant="default"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => handleFinalizeClick(term.id)}
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    Finalize
                  </Button>
                );
              }
            } else {
              action = (
                <Badge variant="secondary" className="text-[10px]">
                  {term.status === 'active' || term.status === 'grading' ? 'In Progress' : 'Pending'}
                </Badge>
              );
            }

            return (
              <div
                key={term.id}
                className="rounded-xl border border-slate-200 bg-white px-5 py-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{term.label}</p>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${style.bg} ${style.color} mt-0.5`}
                    >
                      {style.label}
                      {isFinalized && (
                        <span className="ml-1 text-emerald-600">· Finalized</span>
                      )}
                    </span>
                  </div>
                </div>
                <div className="flex-shrink-0">{action}</div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleFinalize}
        title="Finalize Term Results"
        description={`This will compute final averages, rank students, and snapshot all results for ${selectedTerm?.label ?? ''} in ${sectionLabel}. This action is irreversible.`}
        confirmText="Finalize"
        variant="default"
        loading={finalizing}
      />
    </div>
  );
}
