'use client';

import { useState, useMemo, useCallback } from 'react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { reviewSectionAction } from '@/modules/grading/actions/review-grading.action';
import { handleError } from '@/core/errors';
import type { SectionReviewResult, SubjectReview, MissingMarkDetail } from '@/modules/grading/types/grading-review.types';
import type { AppErrorResult } from '@/core/errors';
import {
  CheckCircle, AlertTriangle, XCircle, RefreshCw,
  ChevronDown, ChevronRight, ClipboardCheck, FileWarning,
  ExternalLink,
} from 'lucide-react';

interface ReviewViewProps {
  result: SectionReviewResult | null;
  error: AppErrorResult | null;
  gradeName: string;
  sectionLabel: string;
  selectedYearLabel: string;
  gradeId: string;
  sectionId: string;
  yearId: string;
}

const STATUS_CONFIG = {
  READY: { icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'All marks entered' },
  INCOMPLETE: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', label: 'Incomplete — Missing Marks' },
  INVALID_SETUP: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', label: 'Invalid Setup' },
} as const;

function StatusBanner({ status }: { status: SectionReviewResult['status'] }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <div className={`flex items-center gap-3 rounded-xl ${cfg.bg} border ${cfg.border} px-5 py-4`}>
      <Icon className={`h-6 w-6 ${cfg.color} flex-shrink-0`} />
      <div>
        <p className={`text-sm font-semibold ${cfg.color}`}>{cfg.label}</p>
        <p className="text-xs text-slate-500 mt-0.5">
          {status === 'READY' && 'All marks are entered.'}
          {status === 'INCOMPLETE' && 'Some marks are missing. Review the breakdown below.'}
          {status === 'INVALID_SETUP' && 'Configuration gaps must be resolved before marks can be reviewed.'}
        </p>
      </div>
    </div>
  );
}

function SummaryCards({ summary }: { summary: SectionReviewResult['summary'] }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="rounded-xl bg-white border border-slate-200 p-4">
        <p className="text-3xl font-bold text-slate-800">{summary.totalExpected}</p>
        <p className="text-xs text-slate-500 mt-1">Expected Marks</p>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 p-4">
        <p className="text-3xl font-bold text-emerald-600">{summary.totalActual}</p>
        <p className="text-xs text-slate-500 mt-1">Entered Marks</p>
        <p className="text-[10px] text-slate-400 mt-0.5">{summary.completionPercent}% complete</p>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 p-4">
        <p className="text-3xl font-bold text-amber-600">{summary.totalMissing}</p>
        <p className="text-xs text-slate-500 mt-1">Missing Marks</p>
      </div>
    </div>
  );
}

function SetupIssuesSection({ issues }: { issues: SectionReviewResult['setupIssues'] }) {
  if (issues.length === 0) return null;
  return (
    <div className="rounded-xl border border-red-200 overflow-hidden">
      <div className="flex items-center gap-2 bg-red-50 px-4 py-2.5 border-b border-red-200">
        <FileWarning className="h-4 w-4 text-red-600" />
        <h3 className="text-sm font-semibold text-red-800">Setup Issues ({issues.length})</h3>
      </div>
      <div className="divide-y divide-red-100">
        {issues.map((issue, i) => (
          <div key={i} className="flex items-start gap-3 px-4 py-2.5">
            <XCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm text-red-700">{issue.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function groupByStudent(details: MissingMarkDetail[]): { studentName: string; components: string[] }[] {
  const map = new Map<string, string[]>();
  for (const d of details) {
    const list = map.get(d.studentName) ?? [];
    list.push(d.componentName);
    map.set(d.studentName, list);
  }
  return Array.from(map.entries()).map(([studentName, components]) => ({ studentName, components }));
}

function ReviewTableRow({ subject }: { subject: SubjectReview }) {
  const [expanded, setExpanded] = useState(false);
  const hasMissing = subject.missingCount > 0;
  const grouped = useMemo(() => groupByStudent(subject.missingDetails), [subject.missingDetails]);

  return (
    <>
      <tr
        className={`border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors ${expanded ? 'bg-slate-50' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-3 text-sm font-medium text-slate-800">{subject.subjectName}</td>
        <td className="px-4 py-3 text-sm text-slate-500">{subject.termLabel}</td>
        <td className="px-4 py-3 text-sm text-slate-600">{subject.actualMarks}/{subject.expectedMarks}</td>
        <td className="px-4 py-3">
          {hasMissing ? (
            <Badge variant="warning" className="text-[10px]">{subject.missingCount} missing</Badge>
          ) : (
            <Badge variant="success" className="text-[10px]">Complete</Badge>
          )}
        </td>
        <td className="px-4 py-3 text-right">
          {expanded ? <ChevronDown className="h-4 w-4 text-slate-400 inline" /> : <ChevronRight className="h-4 w-4 text-slate-400 inline" />}
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={5} className="px-0 py-0">
            <div className="bg-slate-50/50 border-b border-slate-100">
              {hasMissing ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="px-8 py-2 w-1/2">Student</th>
                      <th className="px-4 py-2">Missing Components</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {grouped.map((g, i) => (
                      <tr key={i} className="hover:bg-white/50">
                        <td className="px-8 py-2 text-slate-700">{g.studentName}</td>
                        <td className="px-4 py-2 text-slate-400">{g.components.join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="px-8 py-3 text-xs text-slate-400 italic">All marks entered.</div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function ReviewView({
  result,
  error: initialError,
  gradeName,
  sectionLabel,
  selectedYearLabel,
  gradeId,
  sectionId,
  yearId,
}: ReviewViewProps) {
  const [data, setData] = useState(result);
  const [err, setErr] = useState(initialError);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await reviewSectionAction(sectionId);
      if (res.success && res.data) {
        setData(res.data);
        setErr(null);
      } else {
        setErr(res.error ?? { code: 'INTERNAL_ERROR', message: 'Review failed' });
      }
    } catch (error) {
      setErr(handleError(error));
    } finally {
      setRefreshing(false);
    }
  }, [sectionId]);

  if (err) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
        <XCircle className="h-8 w-8 text-red-400 mx-auto mb-3" />
        <p className="text-sm font-semibold text-red-700">{err.message}</p>
        <p className="text-xs text-red-500 mt-1 mb-4">Code: {err.code}</p>
        <Button variant="outline" onClick={handleRefresh} loading={refreshing} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <ClipboardCheck className="h-8 w-8 text-slate-300 mx-auto mb-3" />
        <p className="text-sm font-medium text-slate-500">No review data available</p>
        <Button variant="outline" onClick={handleRefresh} loading={refreshing} className="gap-2 mt-4">
          <RefreshCw className="h-4 w-4" />
          Run Review
        </Button>
      </div>
    );
  }

  const hasActiveTerms = data.subjectReviews.length > 0;

  const termsHref = `/admin/operations/grades/${gradeId}/sections/${sectionId}/terms?year=${yearId}`;

  const pageHeader = (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Readiness Review</h1>
        <p className="text-sm text-slate-500 mt-1">
          {gradeName} — Section {sectionLabel}
          <span className="mx-2">·</span>
          {selectedYearLabel}
        </p>
      </div>
      <Button variant="outline" onClick={handleRefresh} loading={refreshing} className="gap-2">
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
    </div>
  );

  if (!hasActiveTerms) {
    const hasSetupIssues = data.setupIssues.length > 0;
    const finalizedCount = data.terms.filter((t) => t.hasResults).length;
    const closedNonFinalized = data.terms.filter((t) => t.status === 'closed' && !t.hasResults).length;
    const upcomingCount = data.terms.filter((t) => t.status === 'upcoming').length;
    const allFinalized = data.terms.length > 0 && finalizedCount === data.terms.length;

    if (hasSetupIssues) {
      return (
        <div className="space-y-6">
          {pageHeader}
          <StatusBanner status="INVALID_SETUP" />
          <SetupIssuesSection issues={data.setupIssues} />
        </div>
      );
    }

    if (allFinalized) {
      return (
        <div className="space-y-6">
          {pageHeader}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center">
            <CheckCircle className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-emerald-800">Grading Complete</h2>
            <p className="text-sm text-emerald-600 mt-1 mb-5">
              All terms for this section have been finalized.
            </p>
            <a href={termsHref}>
              <Button variant="default" className="gap-2">
                <ExternalLink className="h-4 w-4" />
                Manage Terms
              </Button>
            </a>
          </div>
        </div>
      );
    }

    const parts: string[] = [];
    if (finalizedCount > 0) parts.push(`${finalizedCount} finalized`);
    if (closedNonFinalized > 0) parts.push(`${closedNonFinalized} closed (needs finalization)`);
    if (upcomingCount > 0) parts.push(`${upcomingCount} upcoming (not yet active)`);
    const stateSummary = parts.join(', ') + '.';

    return (
      <div className="space-y-6">
        {pageHeader}
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <ClipboardCheck className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">No Active Grading Terms</h2>
          <p className="text-sm text-slate-500 mt-2">{stateSummary}</p>
          <p className="text-sm text-slate-500 mb-5">
            Manage terms to finalize closed terms or activate upcoming terms.
          </p>
          <a href={termsHref}>
            <Button variant="default" className="gap-2">
              <ExternalLink className="h-4 w-4" />
              Manage Terms
            </Button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {pageHeader}

      <StatusBanner status={data.status} />
      <SummaryCards summary={data.summary} />
      <SetupIssuesSection issues={data.setupIssues} />

      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Term</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right"></th>
            </tr>
          </thead>
          <tbody>
            {data.subjectReviews.map((s) => (
              <ReviewTableRow key={`${s.taId}-${s.termId}`} subject={s} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
