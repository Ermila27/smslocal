"use client";

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MarkEntryGrid } from '@/modules/grading/components/mark-entry-grid';
import { StudentInsightDrawer } from '@/modules/grading/components/student-insight-drawer';
import type { MarkEntryContext, TermOption } from '@/modules/grading/types/grading.types';
import { ChevronDown, Lock, CheckCircle2, Clock, GraduationCap } from 'lucide-react';

const termStatusConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  active:  { label: 'Active',  icon: <CheckCircle2 className="w-3.5 h-3.5" />, color: 'text-green-600 bg-green-50 border-green-200' },
  grading: { label: 'Grading', icon: <GraduationCap className="w-3.5 h-3.5" />, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  closed:  { label: 'Closed',  icon: <Lock className="w-3.5 h-3.5" />,         color: 'text-slate-500 bg-slate-100 border-slate-200' },
  upcoming:{ label: 'Upcoming',icon: <Clock className="w-3.5 h-3.5" />,        color: 'text-blue-600 bg-blue-50 border-blue-200' },
};

function TermSelector({ terms, currentTermId }: { terms: TermOption[]; currentTermId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentTerm = terms.find(t => t.id === currentTermId) ?? terms[0];
  const config = termStatusConfig[currentTerm.status] ?? termStatusConfig.upcoming;
  const isReadOnly = currentTerm.status !== 'active' && currentTerm.status !== 'grading';

  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <select
          value={currentTermId}
          onChange={(e) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('termId', e.target.value);
            router.push(`?${params.toString()}`);
          }}
          className="appearance-none bg-background border border-border rounded-lg pl-3 pr-8 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
        >
          {terms.map((t) => {
            const cfg = termStatusConfig[t.status] ?? termStatusConfig.upcoming;
            return (
              <option key={t.id} value={t.id}>
                Term {t.termNumber} — {cfg.label}
              </option>
            );
          })}
        </select>
        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>

      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.color}`}>
        {config.icon}
        {config.label}
        {isReadOnly && ' (Read-only)'}
      </span>
    </div>
  );
}

export function MarkEntryClient({
  context,
  currentTeacherId,
}: {
  context: MarkEntryContext;
  currentTeacherId: string;
}) {
  const [insightEnrollmentId, setInsightEnrollmentId] = useState<string | null>(null);
  const currentTerm = context.terms.find(t => t.id === context.termId) ?? context.terms[0];
  const isReadOnly = currentTerm.status !== 'active' && currentTerm.status !== 'grading';

  return (
    <>
      <div className="flex items-center justify-between">
        <TermSelector terms={context.terms} currentTermId={context.termId} />
        {isReadOnly && (
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            This term is closed. Marks are view-only.
          </p>
        )}
      </div>

      <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
        <MarkEntryGrid
          context={context}
          onInsightClick={setInsightEnrollmentId}
          isReadOnly={isReadOnly}
        />
      </div>

      <StudentInsightDrawer
        open={!!insightEnrollmentId}
        onClose={() => setInsightEnrollmentId(null)}
        enrollmentId={insightEnrollmentId}
        context={context}
      />
    </>
  );
}
